"""Build the in-game index from the Lyulin buyer profile and the NAG mirror.
Usage: python3 tools/records.py /outside/site [--fetch] [--check]
Only the public business fields and neutral building descriptions are exported.
"""
import csv
from datetime import date, datetime
from decimal import Decimal, ROUND_HALF_UP
import html
import json
from pathlib import Path
import re
import subprocess
import sys
import time

root = Path(__file__).resolve().parents[1]
src = Path(sys.argv[1]).resolve()
assert root.parents[1] not in src.parents and src != root.parents[1]
src.mkdir(exist_ok=True, parents=True)
checked = '2026-12-30'
api = 'https://service.eop.bg/api/v1/'
org = 27287
known = {int(r['contract']): r for r in json.loads(
    (root.parent/'public-money/data/contracts.json').read_text())['rows']
    if r.get('contract') and 'Люлин' in r['authority']}


def download(url, name, query=None):
    cmd = ['curl', '-fsSL', '--retry', '3', '--max-time', '60']
    if query:
        cmd += ['-H', 'Content-Type: application/json', '--data', json.dumps(query)]
    time.sleep(.4)
    content = subprocess.check_output(cmd+[url])
    if not name.endswith('.csv'):
        json.loads(content)
    (src/name).write_bytes(content)


def read(name):
    return json.loads((src/name).read_text())


def fetch():
    for k in ('permits', 'act16'):
        download('https://akt16.org/downloads/'+k+'.csv', k+'.csv')
    for start in range(1, 10001, 100):
        page = str(start)+'.json'
        download(api+'PublicBuyerProfile/GetPublicBuyerProfileTendersBySpecified', page, {
            'OrganizationId': org, 'SearchParameters': {
                'StartIndex': start, 'EndIndex': start+99, 'OrderColumn': 'CreatedDate',
                'OrderAscending': False, 'PropertyFilters': [], 'Keywords': [],
                'SearchText': None, 'SearchProperty': None, 'UserId': None}})
        result = read(page)
        if result['ResultsCount'] < start+100:
            break
    for t in tenders():
        for suffix, kind in (('c', 'ContractListItems'), ('d', 'TenderDetails')):
            if suffix == 'd':
                detail = read(f'{t}.c')
                if not any(g['ContractListItems'] for g in [detail]+detail['Lots']):
                    continue
            download(api+f'PublishedTenders/GetPublished{kind}?tenderId={t}&ianaTimeZone=Europe/Sofia',
                     f'{t}.{suffix}')


def tenders():
    count = read('1.json')['ResultsCount']
    items = [r for i in range(1, count+1, 100)
             for r in read(f'{i}.json')['CurrentPageResults']]
    assert len(items) == len(set(r['TenderId'] for r in items)) == count
    assert all(r['OrganizationId'] == org for r in items)
    return [r['TenderId'] for r in items]


# Keep a specific subject where the object starts with a recognised phrase.
# The rest can contain a unit number, a resident's name or a street address.
heading = re.compile(
    r'(?:(?:многофамилна |еднофамилна )?жилищна сграда(?: с (?:подземен гараж|гаражи|магазини|офиси))?'
    r'|жилищни сгради|сграда със смесено предназначение|реконструкция на детска площадка'
    r'|детска площадка|детска градина|открита спортна площадка|физкултурен салон'
    r'|(?:автономна )?фотоволтаична (?:инсталация|(?:електрическа )?централа|електроцентрала|система)'
    r'|(?:вътрешно )?преустройство(?: (?:и |с )(?:смяна|промяна) на предназначението'
    r'| на (?:магазин|офис|жилище|апартамент|гараж|склад|ресторант|търговски обект))?'
    r'|(?:смяна|промяна) на предназначението|складова (?:база|сграда)|склад|плътна ограда'
    r'|временен открит паркинг|подпорна стена|гараж|производствено-складова сграда'
    r'|въвеждане на мерки за енергийна ефективност|допълващо застрояване|пристройка|надстройка)\b')


# The source includes free-text addresses and names. Do not copy those fields
# or infer land ownership, an approval, or an exact location from a street.
def construction():
    for kind in ('permits', 'act16'):
        with (src/(kind+'.csv')).open(encoding='utf-8-sig') as file:
            for r in csv.DictReader(file):
                if r['Район'] != 'Люлин':
                    continue
                assert r['Номер'].isdigit()
                if kind == 'permits':
                    assert r['Статус'] == 'Влязъл в сила'
                else:
                    assert r['Вид документ'] == 'Удостоверение за въвеждане в експлоатация на строеж'
                day = datetime.strptime(r['Дата'], '%d.%m.%Y').date().isoformat()
                ref = r['Линк']
                assert re.fullmatch('https://akt16.org/register/'+kind+'/[0-9-]+/', ref)
                slug = ref.split('/')[-2]
                subject = heading.match(' '.join(r['Строеж'].lower().split()).lstrip('„" '))
                parcels = [p for p in r['Идентификатор КККР'].split()
                           if re.fullmatch(r'68134\.\d+\.\d+', p)]
                yield dict(kind=kind, slug=slug, number=r['Номер'], date=day, area=r['Квартал'],
                           title=subject[0].capitalize() if subject else r['Тип (автоматично)'],
                           parcels=list(dict.fromkeys(parcels)))


months = 'януари февруари март април май юни юли август септември октомври ноември декември'.split()


def day(s):
    d, m, y = s.lower().split('-')
    return date(int(y), months.index(m)+1, int(d)).isoformat()


def euro(n, currency):
    assert currency in ('BGN', 'EUR')
    v = Decimal(str(n)) / (Decimal('1.95583') if currency == 'BGN' else 1)
    return float(v.quantize(Decimal('.01'), rounding=ROUND_HALF_UP))


def notices(data):
    for doc in data['TenderPublicationDetails']:
        if doc['HtmlPreview']:
            lines = html.unescape(re.sub('<[^>]+>', '\n', doc['HtmlPreview'])).splitlines()
            yield doc['TenderPublicationId'], '\n'.join(' '.join(t.split()) for t in lines if t.strip())


# Short Bulgarian subjects checked against the individual lots, for narrow screens.
subjects = {
    1749: 'Пешеходен мост между „Люлин“ и Западен парк',
    4701: 'Ремонт на коридор в 27. СУ · корпус А, етаж 3',
    6533: 'Ремонт на спортните игрища в 33. ОУ „Санкт Петербург“',
    14338: 'Мебели и оборудване за детска градина във Филиповци',
    16643: 'Доставка на топъл обяд за уязвими групи',
    30510: 'Отопление на административни сгради и детски градини',
    39913: 'Доставка на топъл обяд за уязвими групи',
    42197: 'Поддръжка и ремонт на пътни съоръжения',
    44948: 'Кухненска посуда за новата сграда на ДГ №47 „Незабравка“',
    46100: 'Проектиране и изграждане на пет детски площадки',
    49863: 'Мебели и оборудване за новата сграда на ДГ №47 „Незабравка“',
    49865: 'Обновяване на площадка и нов фитнес на открито',
    63742: 'Паркинги с тревна фуга между блоковете',
    68373: 'Текущ ремонт на улици, тротоари и междублокови пространства',
    68389: 'Поддръжка и ремонт на пътни съоръжения',
    69916: 'Доставка на топъл обяд за уязвими групи',
    82192: 'Ваучери за персонала на детските градини',
    82193: 'Ваучери за дежурните по Районния съвет за сигурност',
    82194: 'Електроенергия и балансиране на ниско напрежение',
    96387: 'Ремонт на детски и спортни съоръжения и паркова мебел',
    103610: 'Поддръжка на компютри и техника на районната администрация',
    103613: 'Детска площадка зад бл. 429',
    103614: 'Детска площадка между бл. 001, 004 и 005',
    103615: 'Ремонт на детски и спортни съоръжения и паркова мебел',
    103616: 'Мебели и оборудване за детска градина на ул. „309“',
    104261: 'Обновяване на спортната площадка в 40. СУ „Луи Пастьор“',
    104265: 'Кухненска посуда за нова детска градина',
    107952: 'Детска площадка зад бл. 406',
    107953: 'Детска площадка зад бл. 311',
    107954: 'Детска площадка зад бл. 331',
    107955: 'Детска площадка зад бл. 421',
    107956: 'Детска площадка между бл. 517 и 543',
    107957: 'Детска площадка зад БИЛЛА в „Люлин 5“',
    109555: 'Ремонт на осем площадки в ДГ №200 „Цветен рай“',
    109556: 'Тротоар и две площадки в ДГ №55 „Иглика“',
    109557: 'Детска площадка зад бл. 102 и 103',
    109558: 'Детска площадка до бл. 915',
    109559: 'Детска площадка между бл. 805 и 806',
    109561: 'Детска площадка зад бл. 735',
    109562: 'Детска площадка пред бл. 443',
    109563: 'Детска площадка пред бл. 030',
    109564: 'Ремонт на спортната площадка срещу бл. 225',
    117347: 'Ремонт и поддръжка на уличното осветление',
    138211: 'Отопление на административни сгради и детски градини',
}


def contract(r, tender, docs):
    key = r['Id']
    review = known.get(key)
    firms = list(dict.fromkeys(' '.join(s['OrganizationName'].split()) for s in r['ContractSuppliers']))
    assert firms and all(re.search(r'ООД|АД|ДЗЗД', s) for s in firms)
    c = dict(id=key, tender=tender, title=review['title'] if review else subjects[key],
             company=' · '.join(firms), annexes=[a['Id'] for a in r['Annexes']])
    if review:
        c.update(record=review['id'], date=review['date'],
                 company=review.get('company') or c['company'], notice=int(review['source'][3:]))
        if 'agreed' in review:
            c['agreed'] = euro(review['agreed'], review['currency'])
        if 'amended' in review:
            c['amended'] = euro(review['amended'], review['amendedCurrency'])
        if key == 231371:
            c['rate'] = review['unitPrice']
        # The older notices in the register describe amendments, not the award.
        if key in (49862, 109553, 175395):
            c['notice'] = {49862: 302120, 109553: 424811, 175395: 623079}[key]
            if key == 175395:
                assert '6.90 BGN' in docs[c['notice']]
                c['lunch'] = euro('6.90', 'BGN')
            else:
                value = re.search(r'Обща стойност на поръчката/обособената позиция\n([\d.]+)\nВалута\nBGN', docs[c['notice']])
                c['agreed'] = euro(value[1], 'BGN')
        assert c['notice'] in docs
    if r['CurrentEndDate']:
        c['until'] = r['CurrentEndDate'][:10]
        if r['EndDate'] and c['until'] != r['EndDate'][:10]:
            c['previous'] = r['EndDate'][:10]
    for f, text in docs.items():
        # A closure is an execution report, not a transfer with a bank date.
        number = re.search(r'Номер на договора\n(\d+)\nот\n(.*)', text)
        if number and int(number[1]) == key and 'изплатената сума' in text.lower():
            assert 'closed' not in c
            paid = re.search(r'изплатената сума.*\nСтойност без ДДС:\n([\d.]+)\nВалута:\n(BGN|EUR)', text, re.I)
            state = re.search(r'ПРИКЛЮЧВАНЕ НА ДОГОВОРА\nдоговорът е (.*)', text)[1]
            assert state in ('изпълнен', 'предсрочно прекратен', 'развален')
            c.update(closed=day(re.search(r'Дата на приключване:\nДата:\n(.*)', text)[1]),
                     paid=euro(paid[1], paid[2]), state=state.capitalize(), report=f)
            if 'date' in c:
                assert c['date'] == day(number[2])
            c['date'] = day(number[2])
        if review:
            continue
        if key == 138211 and f == 513442:
            assert '(BT-150-Contract)\n138211' in text and '(BT-720-Tender)\n2600000.00 BGN' in text
            c.update(date=day(re.search(r'\(BT-145-Contract\)\n(.*)', text)[1]),
                     agreed=euro(2600000, 'BGN'), notice=f)
        for part in text.split('Раздел V:')[1:]:
            # The first three use local numbers. Match only their reviewed notices.
            legacy = {4701: 125694, 16643: 100996, 68389: 121593}
            if not (f == legacy.get(key) or '\n'+str(key)+'\n' in part):
                continue
            d = re.search(r'Дата на сключване на договора\nДата\n(.*)', part)
            v = re.search(r'Обща стойност на поръчката/обособената позиция\n([\d.]+)\nВалута\n(BGN|EUR)', part)
            if not d or not v:
                continue
            assert 'notice' not in c and c.get('date', day(d[1])) == day(d[1])
            c.update(date=day(d[1]), notice=f)
            if key in (68389, 42197, 82194):
                # Field V.2 and III.7 may be a schedule of rates or a ceiling.
                c['quoted'] = euro(v[1], v[2])
            else:
                assert r['Currency'] == 3 and v[2] == 'BGN' and float(v[1]) == r['Value']
                c['agreed'] = euro(v[1], v[2])
    if key in (68389, 42197):
        value = re.search(r'Стойност, посочена в договора.*\nСтойност без ДДС:\n([\d.]+)\nВалута:\n(BGN|EUR)', docs[c['report']])
        c['field'] = euro(value[1], value[2])
    assert c['notice'] and c['date'] <= c.get('closed', checked)
    return c


def contracts():
    for t in tenders():
        data = read(f'{t}.c')
        if not any(group['ContractListItems'] for group in [data]+data['Lots']):
            continue
        profile = read(f'{t}.d')
        assert profile['OrganizationId'] == org and profile['TenderId'] == t
        docs = dict(notices(profile))
        for group in [data]+data['Lots']:
            for row in group['ContractListItems']:
                assert row['MainTenderId'] == t
                yield contract(row, t, docs)


# Reviewed by object description, lot and location. A shared parcel alone is
# insufficient (for example 4361.117 has both housing and playground works).
# Number in buyer profile, permit URL slug, commissioning URL slug, parcel.
related = {
    222662: ('113-31072026', '', '4360.425'),
    104261: ('62-09122022', '', '4358.171'),
    200547: ('42-03092026', '', '4359.210'),
    200467: ('53-23102025', '', '4361.117'),
    189160: ('44-12092025', '1233-06112026', '4356.96'),
    194375: ('36-17102024', '', '4361.180'),
    103613: ('33-26072023', '1080-04102023', '4361.106'),
    103614: ('32-26072023', '1081-04102023', '4356.50'),
    107952: ('62-25092023', '1529-19122023', '4361.117'),
    107953: ('54-07092023', '1518-18122023', '4361.72'),
    107954: ('55-07092023', '1517-18122023', '4361.53'),
    107955: ('57-07092023', '1516-18122023', '4361.202'),
    107956: ('56-07092023', '1509-18122023', '4361.161'),
    107957: ('58-07092023', '1531-19122023', '4361.156'),
    109557: ('48-17082023', '1311-13112023', '4359.162'),
    109558: ('47-17082023', '1301-10112023', '4358.561'),
    109559: ('46-17082023', '1303-10112023', '4358.124'),
    109561: ('45-17082023', '1308-13112023', '4360.279'),
    109562: ('44-17082023', '1319-14112023', '4361.532'),
    # Do not join the certificate at 4358.90. The descriptions agree but
    # the parcel numbers differ. Keep the two source links side by side.
    109563: ('43-17082023', '', '4356.90'),
}


def connections(files, deals):
    docs = {(r['kind'], r['slug']): r for r in files}
    matched = {d['id']: d for d in deals}
    for key, (permit, certificate, parcel) in related.items():
        for kind, slug in [('permits', permit), ('act16', certificate)]:
            if slug:
                doc = docs[kind, slug]
                assert '68134.'+parcel in doc['parcels'] and 'contract' not in doc
                doc['contract'] = key
                doc['title'] = matched[key]['title']
    other = docs['act16', '1299-10112023']
    assert other['parcels'] == ['68134.4358.90'] and 'contract' not in other
    other['title'] = 'Детска площадка пред бл. 030'
    for k in ('59-22122025-2', '323-06042026'):
        docs['permits' if k.startswith('59') else 'act16', k]['title'] = 'Физкултурен салон на 40. СУ „Луи Пастьор“'


if '--fetch' in sys.argv:
    fetch()
files = sorted(construction(), key=lambda r: r['date'], reverse=True)
deals = sorted(contracts(), key=lambda r: r['date'], reverse=True)
connections(files, deals)
assert len(files) == len({(r['kind'], r['number'], r['date']) for r in files}) == 537
assert len(deals) == len(set(c['id'] for c in deals)) == 63
assert len(set(c['id'] for c in deals) & known.keys()) == len(known)
print(len(files), len(deals), 'contracts, of which', sum('paid' in r for r in deals), 'with reports')
out = json.dumps(dict(checked=checked, tenders=len(tenders()), documents=files, deals=deals),
                 ensure_ascii=False, separators=(',', ':'))+'\n'
path = root/'records.json'
if '--check' in sys.argv:
    assert path.read_text() == out
else:
    path.write_text(out)
