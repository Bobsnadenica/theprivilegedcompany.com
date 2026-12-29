"""Публични обявления на АОП. Python 3.10+, beautifulsoup4. Кеш извън сайта.

python3 tools/contracts.py /tmp/lyulin-eop --refresh
python3 tools/contracts.py /tmp/lyulin-eop > /tmp/contracts.json

Обновяването изтегля профилите на възложителите и досиетата им, без вход.
Новите поръчки изискват преглед и редакторска класификация преди публикуване.
При промяна на формата прекъсваме, вместо да създаваме неточни числа.
"""
import datetime as dt
import json
import re
import subprocess
import sys
import time
from pathlib import Path
from bs4 import BeautifulSoup
from functools import lru_cache

cache = Path(sys.argv[1]).resolve()
site=Path(__file__).resolve().parents[3]
if cache==site or site in cache.parents:
    raise ValueError('Кешът трябва да е извън сайта.')
cache.mkdir(parents=True, exist_ok=True)
api = 'https://service.eop.bg/api/v1/'
def get(method, payload=None):
    cmd = ['curl','-fsSL','--max-time','60','--retry','3']
    if payload:
        cmd += ['-H','Content-Type: application/json','--data',json.dumps(payload)]
    time.sleep(.25)
    return json.loads(subprocess.check_output(cmd+[api+method]))

def refresh():
    for org in (27287,1240):
        start, seen = 1, set()
        while True:
            page = get('PublicBuyerProfile/GetPublicBuyerProfileTendersBySpecified', {
                'OrganizationId': org, 'SearchParameters': {
                    'StartIndex':start, 'EndIndex':start+99, 'OrderColumn':'CreatedDate',
                    'OrderAscending':False, 'PropertyFilters':[], 'Keywords':[],
                    'SearchText':None, 'SearchProperty':None, 'UserId':None}})
            items = page['CurrentPageResults']
            if not items:
                break
            for item in items:
                if org==1240 and 'люлин' not in (item['TenderName'] + (item['TenderDescription'] or '')).lower():
                    continue
                t = item['TenderId']
                if t in seen:
                    continue
                seen.add(t)
                print(t,item['SpecialNumber'],item['TenderName'][:100],file=sys.stderr)
                for key,method in [('d','TenderDetails'),('c','ContractListItems')]:
                    data = get(f'PublishedTenders/GetPublished{method}?tenderId={t}&ianaTimeZone=Europe/Sofia')
                    (cache/f'{t}.{key}').write_text(json.dumps(data,ensure_ascii=False))
            start += len(items)
            if start>page['ResultsCount'] or (org==1240 and items[-1]['PublicationDate']<'2024'):
                break

if '--refresh' in sys.argv:
    refresh()
    sys.exit()

sources, rows = {}, []
months='януари февруари март април май юни юли август септември октомври ноември декември'.split()
def date(s):
    d,m,y=s.strip().lower().split('-')
    return dt.date(int(y),months.index(m)+1,int(d)).isoformat()

def after(s,label):
    return s.split(label+'\n',1)[1].splitlines()[0]

def bt(s,k):
    return after(s,'('+k+')')

def num(s):
    return float(s.split()[0])

@lru_cache(maxsize=8)
def dossier(t):
    return json.loads((cache/f'{t}.d').read_text())
def notice(t,f):
    doc=next(x for x in dossier(t)['TenderPublicationDetails'] if x['TenderPublicationId']==f)
    return '\n'.join(' '.join(t.split())for t in BeautifulSoup(doc['HtmlPreview'],'html.parser').stripped_strings)
def source(t,f,currency,title):
    doc=next(x for x in dossier(t)['TenderPublicationDetails'] if x['TenderPublicationId']==f)
    dates=[d['StatusChangedDate'][:10] for d in doc['TenderPublicationAuthorityResultCollection'] if d['StatusChangedDate'] and d['PublicationAuthorityId'] in (4,5)]
    key=f'c-f{f}'
    sources[key]=dict(id=key,title=f'ЦАИС ЕОП · F-{f} · {title}',org='Агенция по обществени поръчки',
        url=f'https://app.eop.bg/today/{t}',date=dates[0] if dates else None,
        accessed=dt.date.fromtimestamp((cache/f'{t}.d').stat().st_mtime).isoformat(),currency=currency)
    return key

schools='Образователни сгради'
parks='Площадки и междублокови пространства'
green='Екология и благоустройство'
energy='Енергийна ефективност'
streets='Улична мрежа'
soc='Социални дейности'
admin='Администрация'
groups={453574:'ДЗЗД „Три Евро“',478421:'ДЗЗД „МК Инженеринг“',554972:'ДЗЗД „Люлин 2026“',317967:'ДЗЗД „БМ Инженеринг“'}
def row(t,f,title,category,address=None,micro=None,*,lot=None,lotnotice=None,extra='',funding=None,quantity=None,
        company=False,close=None,status=None,exclude=False,year=None,other=None):
    a=dossier(t)
    shared=a['OrganizationId']==1240
    assert a['OrganizationId'] in (27287,1240)
    currency={1:'EUR',3:'BGN'}[a['CurrencyType']]
    estimate=a['EstimatedValue']
    note=[]
    ref=[f'F-{f}']
    detail=notice(t,f)
    if lot:
        ln=notice(t,lotnotice or f)
        values=[num(x) for x in re.findall(r'\(BT-27-Lot\)\n([^\n]+)',ln)]
        assert abs(sum(values)-estimate)<.01
        estimate=values[lot-1]
        ref.append(f'позиция {lot} · BT-27-Lot · F-{lotnotice or f}')
    data={}
    if lotnotice:
        source(t,lotnotice,currency,'Прогнозна стойност по обособени позиции')
    if company:
        c=json.loads((cache/f'{t}.c').read_text())
        contracts=c['ContractListItems'] if not lot else next(x for x in c['Lots'] if x['LotNumber']==lot)['ContractListItems']
        assert len(contracts)==1
        contract=contracts[0]
        if '(BT-145-Contract)' in detail:
            amount=bt(detail,'BT-720-Tender')
            unit=amount.split()[-1] if ' ' in amount else detail.split('(BT-720-Tender)\n')[1].splitlines()[2]
            signed=date(bt(detail,'BT-145-Contract'))
            assert bt(detail,'BT-150-Contract')==str(contract['Id'])
            offers=int(bt(detail,'BT-759-LotResult')) if '(BT-759-LotResult)' in detail else None
            ref.append('BT-150, BT-145, BT-720')
        else:
            amount=after(detail,'\nОбща стойност на поръчката/обособената позиция')
            unit=detail.split('\nОбща стойност на поръчката/обособената позиция\n')[1].splitlines()[2]
            signed=date(after(detail,'Дата на сключване на договора\nДата'))
            offers=int(after(detail,'Брой на получените оферти'))
            ref.append('раздел V.2')
        assert unit in ('BGN','EUR')
        data.update(contract=str(contract['Id']),date=signed)
        if t==517814:
            data['unitPrice']=num(amount)
            note.append('Критерият е търговска надбавка за 1 МВтч. Не е установена общата цена на доставките.')
            exclude=True
        else:
            data['agreed']=num(amount)
        if offers is not None:
            data['offers']=offers
            note.append(f'Получени оферти по обявлението: {offers}.')
        parties={p['RegistryNumber']:' '.join(p['OrganizationName'].split()) for p in contract['ContractSuppliers']}
        if t in groups:
            assert len(parties)>1
            data['company']=groups[t]
            note.append('Посочени в досието организации: '+', '.join(f'{v} ({k})' for k,v in parties.items())+'. Сумата не е разпределена по членове.')
        else:
            assert len(parties)==1,(t,parties)
            data['eik'],data['company']=next(iter(parties.items()))
        if contract['CurrentStartDate']:data['start']=contract['CurrentStartDate'][:10]
        if contract['CurrentEndDate'] and not contract['Annexes']:data['end']=contract['CurrentEndDate'][:10]
        if estimate and unit!=currency:
            initial = next(x['TenderPublicationId'] for x in a['TenderPublicationDetails'] if x['PublicationFormType'] in (33,74,32))
            source(t,initial,currency,'Първоначална прогноза по поръчката')
            ref.append(f'прогноза F-{initial}')
            note.append(f'Първоначална прогноза по профила: {estimate:.2f} {currency} без ДДС. Обявлението за резултата е в {unit}.')
            estimate=None
        currency=unit
        year=year or int(signed[:4])
        status=status or 'Сключен договор'
        if close:
            final=notice(t,close)
            paid=after(final,'Информация за изплатената сума по договора (в цифри)\nСтойност без ДДС:')
            assert f'{paid}\nВалута:\n{currency}' in final
            data['paid']=float(paid)
            finish=date(after(final,'Дата на приключване:\nДата:'))
            data['completedOn']=finish
            note.append('Датите на отделните преводи не са посочени.')
            status='Приключен договор'
            source(t,close,currency,'Приключване на договор')
            ref.append(f'F-{close} · IV.6')
    else:
        status=status or 'Публикувана прогноза'
        ref.append('прогнозна стойност без ДДС')
    if shared:
        note.insert(0,'Сумите са общи за повече от един район. Делът за „Люлин“ не е установен. Изключено от сборовете.')
        exclude=True
    if other:
        for addition in other:
            source(t,addition,'EUR' if 'EUR' in notice(t,addition) else currency,'Изменение на договора')
            ref.append(f'F-{addition} · BT-202')
            if addition==910032:
                # The published plan is separate from the annex's 12 months
                # from protocol 2a. Neither field is an acceptance date.
                planned=date(bt(notice(t,addition),'BT-537-Lot'))
                assert planned==contract['CurrentEndDate'][:10]
                data.update(plannedEnd=planned,endSource=f'c-f{addition}')
                ref.append('BT-537-Lot')
    if estimate is not None:
        data['estimate']=estimate
    if extra:note.append(extra)
    titlefull=title if not shared else 'Общо за няколко района · '+title
    key=source(t,f,currency,' '.join(a['TenderName'].split()))
    record=dict(id=f'c-{t}'+(f'-{lot}'if lot else ''),source=key,ref=' · '.join(ref),
        year=year or int(a['PublicationDate'][:4]),title=titlefull,category=category,
        authority='Столична община' if shared else 'Район „Люлин“',address=address,
        micro=str(micro) if micro else None,order=a['SpecialNumber'] or None,currency=currency,
        vat='без ДДС',note=' '.join(note),funding=funding,quantity=quantity,status=status,
        kind='договор' if company else 'поръчка',exclude=exclude,**data)
    rows.append({k:v for k,v in record.items() if v is not None and v!=''})


# C-numbered scans in public ZIPs are transcribed manually. The printed
# values take precedence over the machine-readable tender price when they differ.
def amendment(t,annex,file_id,amount,agreement,signature,pages):
    r=rows[-1]
    c=json.loads((cache/f'{t}.c').read_text())['ContractListItems'][0]
    assert str(c['Id'])==r['contract'] and len(c['Annexes'])==1 and c['Annexes'][0]['Id']==annex
    key=f'c-a{annex}'
    sources[key]=dict(id=key,title=f'Анекс C{annex} · {agreement} · {pages}',
        org='Район „Люлин“ · ЦАИС ЕОП',url=sources[r['source']]['url'],date=signature,
        accessed='2026-12-29',currency='EUR')
    r.update(amended=amount,amendedCurrency='EUR',amendedSource=key,amendedDate=signature,
             status='Изменен договор')
    r['ref']+=f' · Договори → Анекси → Покажи → C{annex} → Публикувани документи → PDF ({file_id}), {pages}'

row(388081,657257,'Поддръжка на зелени площи и междублокови пространства',green,company=True)
row(436483,670345,'Енергийно обновяване на бл. 017',energy,'ул. „Дончо Фесчиев“, бл. 017',1,company=True,other=[885209],
    extra='Анекс № 1 от 15.07.2026 г. към РЛН25-ДГ55-16 променя цената заради отоплението, вентилацията и ВиК. Проектиране и надзор 30 940,95 € плюс строителство 884 416,02 € дават 915 356,97 € без ДДС (+16,53% спрямо първоначалната сума по курс 1,95583). Това съвпада с BT-161 във F-885209. BT-720 показва първоначалните 785 529,42 €. Това не е отчетено плащане.')
amendment(436483,260591,57259143,915356.97,'Бл. 017, споразумение № 1 към РЛН25-ДГ55-16','2026-07-15','с. 1 и 3–4, § 1')
row(453574,685697,'Вертикална планировка пред бл. 549',parks,'бл. 549 откъм бул. „Панчо Владигеров“',5,company=True,
    extra='При предишната процедура 01263-2024-0004 за същия обект няма възлагане според F-626529 на https://app.eop.bg/today/440880. Това не е доказателство за повторно плащане.')
for i,f,block,micro in [(1,703079,'408, вх. А',4),(2,703277,'134',10)]:
    row(466555,f,'Енергийно обновяване на бл. '+block,energy,'бл. '+block,micro,lot=i,lotnotice=653254,company=True,funding='НПВУ · BG-RRP-4.023')
row(478421,708141,'Укрепване на конструкцията на ДГ № 64 „1 юни“',schools,'ДГ № 64 „1 юни“',7,company=True,other=[921516],
    extra='Анекс № 1 от 18.09.2026 г. към РЛН25-ДГ55-39 увеличава сумата за допълнителни строителни работи на 1 126 757,90 € без ДДС (+47,77% спрямо първоначалната сума по курс 1,95583). Срокът се удължава от 360 на 540 дни. Във F-921516 полетата BT-161 и BT-720 показват първоначалните 762 505,57 €. Използвана е цената от подписания анекс. Това не е отчетено плащане.')
amendment(478421,272106,59770764,1126757.90,'ДГ № 64, споразумение № 1 към РЛН25-ДГ55-39','2026-09-18','с. 1 и 3, § 1–2')
rows[-1]['eik']='181376659'  # БУЛСТАТ на обединението, анекс C272106, с. 1
row(517814,792777,'Доставка на електроенергия и балансиране',admin,company=True,quantity='1 МВтч · надбавка')
row(518038,785270,'ДГ № 47 „Незабравка“ · първа процедура',schools,'ДГ № 47 „Незабравка“',status='Без избран изпълнител',exclude=True,
    extra='Всички оферти са отхвърлени (BT-144). Следва нова процедура 01263-2026-0001. Прогнозата е изключена от сборовете.')
row(538268,770205,'Парк с детски и спортни площадки „Люлин градина“',green,company=True,other=[910032],
    extra='F-910032 уточнява от кой момент тече срокът за изпълнение. Възлагане по изключение.')
row(541288,794545,'Топлинна енергия за администрацията и детски градини',admin,company=True,extra='Двугодишен договор. Стойността не е отчет на потреблението.')
row(546188,863590,'Игрова зона за деца със специфични нужди',parks,'ПИ 69134.4360.483 според заглавието',company=True,quantity='100 м²',
    extra='Провери идентификатора на имота. В F-783940 прогнозата е в BGN, а в F-863590 V.2.4 същото число е означено в EUR. Разчетът на м² е по договорната цена и площта от заглавието.')
rows[-1]['unitPrice']=round(rows[-1]['agreed']/100,2)
row(546420,808282,'Употребяван самосвал с кран и щипка',admin,quantity='1 автомобил',company=True,
    extra='В F-786641 прогнозата е в BGN, а в F-808282 V.2.4 същото число е означено в EUR.')
row(550545,863523,'Укрепване на конструкцията на ДГ № 47 „Незабравка“',schools,'ДГ № 47 „Незабравка“',company=True)
row(554972,863389,'Ремонт на улици, тротоари и междублокови пространства',streets,company=True)
row(538788,891215,'Хранителни продукти за детски заведения',schools,company=True)
row(563218,898088,'Поддръжка на зелени площи и благоустройство',green,company=True)
row(571290,832775,'Озеленяване, алеи и детска площадка при бл. 234 и 235',parks,'бл. 234 и 235, ПИ 68134.4356.436',2,company=True)
row(596867,921597,'96 СУ „Лев Николаевич Толстой“ · първа процедура',schools,'96 СУ',exclude=True,status='Без избран изпълнител',
    extra='Всички оферти са отхвърлени (BT-144). Следва процедура 01263-2026-0013. Не се сумират двете прогнози.')
row(611058,908361,'Достъпен вход и асансьор за районната администрация и НАП',admin)
row(610958,910797,'Обновяване на пространствата между бл. 430–433',parks,'бл. 430, 431, 432, 433')
for i,(micro,q) in enumerate([(1,76),(5,14),(9,102)],1):
    row(610683,914673,f'Обновяване на междублоково пространство в кв. {q}',parks,f'Люлин {micro}, кв. {q}',micro,lot=i)
row(609658,912328,'Ремонт около бл. 017',parks,'бл. 017, м. „Баба Парашкева“, ПИ 68134.4356.96',1)
row(613042,921670,'Кални точки и паркинги · първа процедура',parks,exclude=True,status='Без избран изпълнител',
    extra='Технически или процедурни грешки според BT-144. Следва процедура 01263-2026-0012. Прогнозата е изключена от сборовете.')
for i,address in enumerate(['бл. 29, ул. „Ген. Васил Кутинчев“','между бл. 217 и XII ДКЦ','бл. 322','бл. 434','бл. 532','зад бл. 624','бл. 702','пред бл. 815','ул. „Крим“, срещу бл. 981','зад бл. 147, 148 и 149'],1):
    title='Паркинг с тревна фуга' if i==2 else 'Облагородяване на кално пространство'
    row(616925,921457,title+' · '+address,parks,address,i,lot=i)
for i,title in enumerate(['Кухненско обзавеждане','Кухненско оборудване'],1):
    row(616738,929680,title+' за ДГ № 64 „1 юни“',schools,'ДГ № 64 „1 юни“',7,lot=i)
row(617339,921976,'Енергийна ефективност на 96 СУ „Лев Николаевич Толстой“',schools,'96 СУ')
for t,f,addr,m in [(622831,931733,'източно от бл. 32',None),(623621,932944,'източно от бл. 321',3),(623638,932981,'между бл. 403, 404 и 405',4),(623681,933019,'между бл. 625, 627 и 628',6),(623692,933044,'между бл. 902, 903 и 904',9)]:
    row(t,f,'Нова детска площадка '+addr,parks,addr,m)
row(613115,912856,'Изграждане на парк „Св. Климент Охридски“',green,'Люлин Център, кв. 10, УПИ II')
row(619962,926271,'Полуподземен паркинг на две нива',streets,'ул. „Ген. Казимир Ернрот“, до бл. 956, 957, 958 и 959',9)
row(394141,577760,'Програма за купони и детско хранене в три комплекса',soc,company=True,close=780989,year=2025)
row(462583,711809,'Климатици за домакинства, включително във Филиповци',green,'кв. „Филиповци“',company=True,close=712370)
row(468878,783476,'Почистване на офиси и бюра за социални услуги',soc,'ул. „Батошево“, до бл. 428',company=True,extra='Бюрото в Люлин е обект № 16 с площ 143 м².')
row(553165,800437,'Сметосъбиране и почистване в Люлин, Красна поляна и Красно село',green,company=True,other=[837435],
    extra='СОА25-ДГ55-857/23.12.2025. F-837435 предвижда авансово плащане.')
row(545534,856845,'Фотоволтаици в пет социални услуги',soc,'ул. „Крим“ № 26–28 и № 30–30а',company=True,close=899935)
row(464805,729749,'Сметосъбиране · шеста зона, Люлин и Красно село',green,lot=6,extra='Посочена е прогнозата за позиция 6. Обявленията за резултати в други зони не определят получател за Люлин.')

# Older contracts are retained only as context for the year of the public
# announcement. No older contract or payment enters the annual subtotals.
def context(t,f,name,cat,reason,amendments,addr=None,micro=None):
    a=dossier(t)
    text=notice(t,f)
    cid=bt(text,'BT-150-Contract')
    signed=date(bt(text,'BT-145-Contract'))
    key=source(t,f,'BGN','Изменение на договор · '+name)
    supplier=json.loads((cache/f'{t}.c').read_text())['ContractListItems'][0]
    assert str(supplier['Id'])==cid
    party=supplier['ContractSuppliers'][0]
    for annex,currency in amendments:
        source(t,annex,currency,'Изменение на договор · '+name)
    rowdata=dict(id=f'c-{t}-context',source=key,ref=' · '.join([f'F-{f}']+[f'F-{i}' for i,_ in amendments]+['BT-202']),
        year=2025,title=name,category=cat,authority='Район „Люлин“',currency='BGN',
        date=signed,contract=cid,order=a['SpecialNumber'],status='Изменение на по-стар договор',
        exclude=True,note=reason+' Извън сбора за нови договори.',kind='изменение',
        company=groups.get(t,party['OrganizationName']))
    if t not in groups:rowdata['eik']=party['RegistryNumber']
    if addr:rowdata.update(address=addr,micro=micro)
    rows.append(rowdata)

context(195020,644993,'Доставка на храни за детски заведения · индексация',schools,
        'В F-644993 е индексиран остатъкът по договора към 31.12.2024 г. от 1 362 244,72 лв. на 1 400 387,57 лв. без ДДС (+2,8%). Това е промяна на остатъка, а не превод. F-890978 удължава срока до сключване на договор по поръчка 01263-2026-0003.',
        [(633904,'BGN'),(890978,'EUR')])
context(317967,680342,'Допълнителни строителни работи за спортната зала на 56 СУ','Култура и спорт',
        'Двете съобщения описват допълнителни дейности по един и същ договор. Допълнителните работи са описани в подписаните споразумения.',
        [(680698,'BGN')],'ул. „Търново“ № 37, 56 СУ','8')
context(424765,764634,'Топъл обяд за уязвими групи · продължаване на договора',soc,
        'Публикациите от 2025 г. описват продължаване на срока. F-885187 от 2026 г. посочва промяна и на дневната ставка. Дневната ставка не е общо плащане.',
        [(789899,'BGN'),(803153,'EUR'),(885187,'EUR')])
source(308723,721194,'BGN','Съоръжения и паркова мебел · договорът е приключил през 2024 г.')
source(440880,626529,'BGN','Бл. 549 · процедура без възлагане')
assert len(set(x['id'] for x in rows))==len(rows)
print(json.dumps(dict(sources=list(sources.values()), rows=rows, notes=[
    'При изменения на стари договори годината е тази на първото разгледано изменение от периода. Съобщение F-721194 от 22.07.2025 г. отчита дейности, приключили на 09.12.2024 г., поради което не е включено в плащанията за 2025 г.',
    'ЦАИС ЕОП · годината е тази на подписване, при липса на договор — на откриване. При общински договор от 2024 г. с отчет през 2025 г. се използва годината на приключване.',
    'Договорените стойности са по първоначалното обявление за възлагане без ДДС. Една оферта по обявление не означава непременно един кандидат в открита процедура.',
    'Възложените от Столична община договори за няколко района са извън сборовете. Раздел IV.6 показва платеното за целия договор, без разбивка по райони и платежни дати.',
    'Прегледът на централните поръчки търси „Люлин“ в заглавията и описанията на профил 1240. Възможни са други поръчки без изрично споменаване на района.',
]),ensure_ascii=False,indent=2))
