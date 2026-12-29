"""Rebuild the public signed-contract index (Python 3, stdlib only).

Manual transcription of the cited PDFs. On each eop.bg/today page choose
Договори, then C… and download the archive. File IDs in parentheses in PDF
names distinguish the signed scans from offers. Pass --archives DIR to also
check those files in locally downloaded <tender>-<index>.zip archives.
No scans, signatures, bank details or individual names are redistributed.
"""
import argparse
import json
import re
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from zipfile import ZipFile

DATA = Path(__file__).resolve().parents[1] / 'data'
ACCESSED = '2026-12-29'


def euro(bgn):
    amount = (Decimal(str(bgn)) / Decimal('1.95583')).quantize(Decimal('.01'), rounding=ROUND_HALF_UP)
    return f'{amount:,.2f}'.replace(',', ' ').replace('.', ',') + ' €'


def read_rows(stem):
    rows = json.loads((DATA / f'{stem}.json').read_text(encoding='utf-8'))['rows']
    assert len({r['id'] for r in rows}) == len(rows)
    return {r['id']: r for r in rows}


def build(archives=None):
    contracts = read_rows('contracts')
    payments = read_rows('payments')
    sources, links = [], []
    verified = {'p-253-80378', 'p-253-80381', 'p-253-80389'}

    def add(key, number, doc, pages, note, *, conflicts=(), currency=None):
        row = contracts[f'c-{key}']
        tender = str(key).split('-')[0]
        code = f"РЛН{row['date'][2:4]}-ДГ55-{number}"
        eop = f"C{row['contract']}"
        ref = f'Договори → {eop} → Публикувани документи → PDF {doc}, с. {pages}'
        if archives:
            ids = set()
            for archive in archives.glob(f'{tender}-*.zip'):
                with ZipFile(archive) as z:
                    ids.update(re.findall(r'\((\d+)\)\.pdf', '\n'.join(z.namelist()), re.I))
            assert set(re.findall(r'PDF (\d+)', ref)) <= ids, (eop, ref)
        source = f'd-{doc}'
        sources.append(dict(id=source, org='Район „Люлин“ · ЦАИС ЕОП',
                            title=f'{code} · {row["title"]}', ref=ref,
                            url=f'https://app.eop.bg/today/{tender}',
                            date=row['date'], accessed=ACCESSED, currency=currency or row['currency']))
        matched = []
        for pid, p in payments.items():
            if p.get('contract') != code or p['scope'] != 'district':
                continue
            # Re-review any future candidate before accepting it. These three CSV
            # rows also specify 04.03.2025 and the counterparty in C186275.
            assert pid in verified and row['id'] == 'c-388081', (pid, code)
            assert p['company'].replace('.', '') == row['company'].replace('.', '')
            assert p['authority'] == row['authority'] and p['date'] >= row['date']
            matched.append(pid)
        for pid in conflicts:
            assert payments[pid]['contract'] != code
        links.append(dict(id=row['id'], source=source, ref=ref, local=code,
                          payments=matched, conflicts=list(conflicts), note=note))

    add(388081, 10, 42093059, '1–2, чл. 3 и 6',
        f'Договорът определя таван {euro(3000000)} без ДДС. В обявлението F-657257 е посочено {euro(2799990)} без ДДС. Плаща се за работа, приета с протокол. '
        'До две години от регистрацията или до изчерпване на сумата. Началото изисква писмено уведомяване за финансиране. '
        'В три превода от СЕБРА съвпадат договорът от 04.03.2025 г. и получателят. Няма разбивка по зелени площи.')
    add(436483, 16, 42788635, '1–2, чл. 1–2',
        f'Преди анекса строителните работи са за {euro("1475846.75")}, проектирането за {euro("55515.25")}, а надзорът за {euro(5000)} без ДДС. '
        'Гаранционните срокове зависят от вида работа по Наредба № 2 от 2003 г. и текат от разрешението за ползване.')
    add(453574, 26, 43889876, '1, 3–4',
        'Мястото е в „Люлин 5“, кв. 12А, имот 68134.4361.180. '
        'Предвидени са финансиране и възлагателно писмо. Срокът от 30 календарни дни тече от протокола за откриване на строителната площадка.')
    add('466555-1', 35, 45138637, '1–2, чл. 1–2',
        'Позиция 1 обхваща вход А на бл. 408 в „Люлин 4“. '
        f'Строителство {euro(975000)}, проектиране {euro(40000)}, авторски надзор {euro(5000)} без ДДС.')
    add('466555-2', 34, 45145976, '1–2, чл. 1–2',
        'Позиция 2 е за бл. 134 в „Люлин 10“. '
        f'Строителство {euro(1328000)}, проектиране {euro(37520)}, авторски надзор {euro(13280)} без ДДС.')
    add(478421, 39, 45535158, '1',
        'За ДГ № 64 подписаният договор е № 39. В запис 80380 от СЕБРА е посочен № 19. '
        'Въпреки еднаквата дата и изпълнител не отнасяме превода към детската градина.',
        conflicts=['p-253-80380'])
    add(517814, 100, 51660228, '1–3, чл. 3 и 6',
        f'Договор за 24 месеца. Надбавката е {euro("9.89")} за МВтч без ДДС. Борсовата цена и мрежовите услуги се начисляват отделно.',
        currency='BGN')
    add(538268, 63, 49922538, '1–2 · анекс № 1, PDF 58986236, с. 1–2',
        'Паркът е в „Люлин 6“, кв. 8, имот 68134.4360.425. Договорът включва 10% непредвидени разходи. '
        'Предвижда 20% аванс без непредвидените разходи, по 35% при 30% и 70% изпълнение и 10% при приемане. Това е график за разплащане. '
        'Анексът от 11.09.2026 г. уточнява, че 12-те месеца започват от протокола за откриване на площадката (обр. 2а).')
    add(541288, 81, 51754324, '1',
        'Доставката на топлинна енергия се идентифицира и с № 300014611 при доставчика. Реалното потребление се отчита отделно.')
    add(546188, 13, 55856804, '1, 4 и 8, чл. 23–24',
        'Срокът за зоната от 100 м² е 90 дни от протокола за започване на строителството. Гаранциите по Наредба № 2 от 2003 г. започват от подписването на протокол обр. 19.')
    add(546420, 4, 52618517, '1 и 3, т. 4.3–4.4',
        'Доставка до районната администрация на бул. „Захари Стоянов“ № 15. Гаранция от шест месеца от приемането с протокол.')
    add(550545, 31, 55853299, '1–2, чл. 2, ал. 2',
        'От договорените 791 370 € без ДДС за ДГ № 47 строителството е 765 990 €. Останалите 25 380 € са за проектиране и авторски надзор, от които 2 490 € за надзор.')
    add(554972, 27, 55840768, '1 и 4, чл. 5',
        'Срок до 36 месеца или до изчерпване на сумата. Работата започва до три календарни дни от получаване на възлагателното писмо. Всеки обект има отделен срок.')
    add(538788, 37, 57682125, '1–3, чл. 1–5',
        'Доставки до 21 адреса, включително филиала на ДГ № 139 и ясла № 128. Плаща се само за заявени и доставени продукти. '
        'Договор за 48 месеца с възможност за удължаване с 12 месеца. Цените зависят от бюлетините на САПИ. '
        'В договора прогнозата е 4 581 120 € без ДДС. Обявлението F-891215 посочва 4 022 830,83 € без ДДС. Двете стойности не се събират.')
    add(563218, 44, 58176288, '1–2, чл. 4, 5 и 7',
        'Договорният таван е 2 250 000 € без ДДС. Плащането изисква приемане на работата с протокол и фактура. '
        'До две години от регистрацията или до изчерпване на сумата. За започване се изискват уведомяване за финансиране и гаранция.')
    add(571290, 8, 53875503, '1–3, чл. 2 и 4',
        'Цената включва 10% непредвидени разходи. При подписване финансирането предстои да се осигури по дейност 622 „Озеленяване“. '
        'Срокът от 12 месеца за работите при блокове 234 и 235 започва след писмено уведомление и протокол за откриване на площадката.')
    add('195020-context', 35, 15465031, '1 и 3',
        'Първоначалният срок за доставка на храни е 48 месеца. По-късните изменения засягат остатъка и срока.')
    add('317967-context', 77, 27135571,
        '1–2, чл. 3 · анекс № 1, PDF 43400824, с. 1 и 3, PDF 43400842, с. 1 · анекс № 2, PDF 43447991, с. 1–2, PDF 43447995, с. 1',
        f'Спортна зала на 56 СУ. Първоначален договор за {euro("5885947.65")} без ДДС. '
        f'Анекс № 1 от 30.08.2024 г. добавя {euro(9000)} за 60 м кабел и {euro(110000)} за трибуни и кошове. '
        f'Анекс № 2 от 31.03.2025 г. добавя {euro(225000)} за 150 м топлопровод. Общо допълнителни работи за {euro(344000)} без ДДС. '
        'В запис 80392 на СЕБРА фигурира РЛН23-ДГ55-17. Номерът се различава от договора РЛН23-ДГ55-77 и анекса РЛН25-ДГ55-17. Не отнасяме превода към залата.',
        conflicts=['p-253-80392'])
    add('424765-context', 54, 39977603, '1–2 · споразумение № 4, PDF 57257953, с. 2–3',
        'Топъл обяд за човек на ден с ДДС по споразумение № 4 — 1,86 € до 31.07.2026 г. и 2,10 € от 01.08.2026 г. Срок до 16.07.2027 г. или до изчерпване на средствата.')
    # Durations transcribed from the cited contracts. Preserve the event
    # that starts each term instead of counting from signature by default.
    terms = {
        '388081': 'До 2 години от регистрацията или до изчерпване на сумата',
        '453574': '30 календарни дни от протокола за откриване на площадката',
        '478421': '540 дни според анекс № 1 от 18.09.2026 г.',
        '517814': '24 месеца',
        '538268': '12 месеца от протокола за откриване на площадката (обр. 2а)',
        '546188': '90 дни от протокола за започване на строителството',
        '554972': 'До 36 месеца или до изчерпване на сумата',
        '538788': '48 месеца с възможност за удължаване с 12 месеца',
        '563218': 'До 2 години от регистрацията или до изчерпване на сумата',
        '571290': '12 месеца след писмено уведомление и протокол за откриване на площадката',
        '424765-context': 'До 16.07.2027 г. или до изчерпване на средствата',
    }
    by_id = {item['id']: item for item in links}
    for key, term in terms.items():
        by_id[f'c-{key}']['term'] = term
    sources.append(dict(
        id='garden-groundbreaking', org='Район „Люлин“ · съобщение в БТА',
        title='Начало на строителството на „Люлин градина“',
        url='https://www.bta.bg/bg/news/bulgaria/oficial-messages/1192322-stolichna-obshtina-rayon-lyulin-kmetat-georgi-todorov-napravi-parva-kopka-na-',
        date='2026-08-26', accessed=ACCESSED))
    by_id['c-538268']['startNotice'] = 'garden-groundbreaking'
    assert {pid for link in links for pid in link['payments']} == verified
    assert len({link['local'] for link in links}) == len(links)
    return dict(sources=sources, links=links)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archives', type=Path)
    output = build(parser.parse_args().archives)
    (DATA / 'dossiers.json').write_text(json.dumps(output, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f"{len(output['links'])} signed contracts, {sum(len(link['payments']) for link in output['links'])} verified payments")
