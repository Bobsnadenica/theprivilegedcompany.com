"""Rebuild the separate 2022–24 Lyulin district SEBRA extract, Python 3.10+.

python3 tools/history.py /path/to/private-cache     # check the published snapshot
python3 tools/history.py /path/to/private-cache --write
The cache holds raw national files. Keep it outside the repository. Never publish it.
Dates below are publication dates, not dates of transfers. The record count
includes the header. Q1 2024 has two exports. Use only its ZIP to avoid duplication.
"""
import argparse
import csv
import hashlib
import io
import json
import re
import subprocess
import zipfile
from datetime import date, datetime
from decimal import Decimal
from pathlib import Path
from tempfile import TemporaryDirectory

from payments import BASE, ROOT, describe

PAYER = '4221002120'
# https://data.egov.bg/data/view/57f1e2e7-b235-45e8-94c4-4d69f0b1a690
RESOURCES = {
    '2223': ('bf12dd30-9a88-4bb1-8961-ebbc527d3e01', '2024-06-18', 610364, 'Anonymized_DD_2022-2023.csv'),
    '241': ('572389b6-b004-4f64-a2d4-648c99b23c9b', '2024-06-18', 92376, 'Anonymized_DD_01-03_2024.csv'),
    '242': ('09415b99-3566-423d-831c-2dd80b485ab7', '2024-08-13', 122379, None),
    '243': ('400e2853-6c8a-46de-bdc8-189fb6d4cce8', '2024-11-18', 86959, None),
    '244': ('ba1361d0-0fe0-472d-bc03-7e078d483939', '2025-02-05', 156003, None),
}

# Exact reviewed organizations only. New, truncated or unclear names stay hidden.
ORGANIZATIONS = set("""
'ГЕОРЕСУРС' ЕООД
А ЖАР ООД
АГРОИНСЕКТ ЕООД
АКАДЕМИ ВИЕНА ЕООД
АЛПРОЕКТ ООД
АНСТРОЙ 16 ЕООД
АРХ ИДЕИ ЕООД
АСАП ЕООД
АТС БЪЛГАРИЯ ООД
БЕА ГРУП ДЗЗД
БИБО 69 ЕООД
БМ ИНЖЕНЕРИНГ ДЗЗД
БУРГ БГ ДЗЗД
ВИЙОМ ЕООД
ВИЛРОС ЕООД
ГРАВИТИ ДИЗАЙН ООД
ГРАФИТИ ДИЗАЙН ООД
ДЗЗД "ПЛЕЙГРАУНД"
ДЗЗД "ТОЙС"
ДЗЗД НАДЗОР САНДАНСКИ
ДЗЗД ПЛЕЙГРАУНД
ДИЛА 1 ООД
ЕКО БУЛ ПАРК ООД
ЕКОСТАНД ЕООД
ЕЛЕКТРОХОЛД ПРОДАЖБИ АД
ЕЛЕКТРОХОЛД ТРЕЙД ЕАД
ЕМ ЕР ИНТЕРИОР ООД
ЗАД "ОЗК ЗАСТРАХОВАНЕ" АД
ЗАД ОЗК-ЗАСТРАХОВАНЕ АД
ЗЕ КЛИМА ЕООД
ЗК УНИКА АД
ИНТЕЛ СЕКЮРИТИ ЕООД
ИНТЕРПОЛИС ЕООД
ИНФО ГАРАНТ ООД
ИНФОКОЛ ООД
КАН УЧТЕХСПОРТ БЪЛГАРИЯ ЕООД
КЕЙ ПИ ЕМ ТЕХНОЛАДЖИС ООД
КОМТЕХСИС ЕООД
КОНСОРЦИУМ БУЛ Г СТРОЙ ДЗЗД
КУЛТУРЕН ЦЕНТЪР "ЛЮЛИН"
КУЛТУРЕН ЦЕНТЪР 'ЛЮЛИН'
КУЛТУРЕН ЦЕНТЪР ЛЮЛИН
МАРИБОР СТРОЙ ЕООД
МАРИБОР-СТРОЙ ЕООД
МЛМ-КОНСУЛТ ЕООД
НЕО ИНЖЕНЕРИНГ ООД
НИВЕЛ СТРОЙ - ЕООД
НИВЕЛ СТРОЙ ЕООД
НОВ ПЛАМЪК - НП ЕООД
НОВ ПЛАМЪК НП ЕООД
ОБЕЛИКС ФУД ЕООД
ОСТРУМ - ЕООД
ОСТРУМ ЕООД
ПЕРУН ККБ ЕООД
ПЕТПУЛС ООД
ПРИЗМА ЛАЙТИНГ ООД
ПРИНТРЕФИЛ ЕООД
ПРОЕКТТА СТУДИО ООД
РУБО КОМПАКТ ЕООД
РУНИК ГРУП ЕООД
С ЛИФТ ООД
СИНЕМА СЪРВИСИЗ ООД
СКАЙ ЛАЙТ ЕООД
СО РАЙОН ЛЮЛИН
СОДЕКСО ПАСС БЪЛГАРИЯ ЕООД
СОФЕКОСТРОЙ ЕАД
СОФИНВЕСТ ЕАД
СОФИНВЕСТ ЕООД
СОФИЯ ГРАФИТИ ТУР ЕООД
СПОНЦА ЕООД
СПФ БЪЛГАРИЯ ООД
СТИЛ ГРУП Б И В ООД
Т/0 АРХИТЕКТИ ЕООД
ТО АРХИТЕКТИ ЕООД
ТОМБОУ БЪЛГАРИЯ ЕООД
ТОП ЕЛАНА ООД
ТОПЛОФИКАЦИЯ СОФИЯ
ТОПЛОФИКАЦИЯ СОФИЯ ЕАД
ЦПОО ЕООД
ЧИТАЛИЩЕ "ПЛАМЪК 1984"
ЧИТАЛИЩЕ "ПРОСВЕТА 1925"
ЧИТАЛИЩЕ "РОМА 1956"
ЧИТАЛИЩЕ 'ПЛАМЪК 1984'
ЧИТАЛИЩЕ ПЛАМЪК 1984
ЧИТАЛИЩЕ ПРОСВЕТА 1925
ЧИТАЛИЩЕ ПРОСВЕТА-1925
ЯНКУЛА ПРО АРХ ЕООД
""".strip().splitlines())


def fetch(work, key, url, zipped):
    path = work / (key + ('.zip' if zipped else '.csv'))
    if not path.exists():
        with TemporaryDirectory(dir=work) as tmp:
            part = Path(tmp) / 'source'
            subprocess.run(['curl', '-fsSL', '--max-time', '720', '--retry', '1',
                            '--output', str(part), url], check=True)
            if part.stat().st_size < 1_000_000 or zipped != zipfile.is_zipfile(part):
                raise ValueError(f'Check export {key}.')
            part.chmod(0o600)
            part.replace(path)
    return path.read_bytes()


def rows_for(key, stream):
    # The portal's Q4 export also has a BOM inside the first quoted header.
    reader = csv.reader(io.TextIOWrapper(stream, encoding='utf-8-sig', newline=''), strict=True)
    header = next(reader)
    header[0] = header[0].lstrip('\ufeff')
    # Only use fields through SEBRA_PAY_CODE. The final fields (including
    # PRIMARY_ORG_CODE) are shifted in some files, e.g. Q3 2024.
    if header[:13] != ('SETTLEMENT_DATE CLIENT_RECEIVER_NAME CLIENT_RECEIVER_ACC '
                      'CLIENT_RECEIVER_BIC FIN_CODE FIN_NAME AMOUNT CURRENCY REASON1 REASON2 '
                      'REG_DATE REG_NO SEBRA_PAY_CODE').split():
        raise ValueError(f'Unexpected CSV layout in {key}.')
    result, seen = [], set()
    number = 1
    for number, row in enumerate(reader, 2):
        if len(row) < 5:
            raise ValueError((key, number, 'Missing payer column'))
        if row[4].strip() != PAYER:
            continue
        if len(row) != len(header) or row[5].strip().upper() != 'РАЙОН ЛЮЛИН':
            raise ValueError((key, number, 'Check payer or columns'))
        if tuple(row) in seen:
            raise ValueError((key, number, 'Duplicate district row'))
        seen.add(tuple(row))
        day = datetime.strptime(row[0].strip(), '%d.%m.%Y').date()
        if key == '2223':
            within = date(2022, 7, 1) <= day <= date(2023, 12, 31)
        else:
            within = day.year == 2024 and key == f'24{1+(day.month-1)//3}'
        amount = Decimal(row[6].strip().replace(',', '.'))
        kind = row[12].strip()
        # In this one source row a blank field precedes REG_DATE. The
        # settlement date, amount and payer fields are unaffected. Check
        # the entire shifted suffix before interpreting the payment type.
        shifted = key == '244' and number == 133356
        if shifted:
            if not (row[10] == '' and re.fullmatch(r'\d{2}\.\d{2}\.\d{4}', row[11])
                    and row[13] == '50' and row[14].strip().upper() == 'РАЙОН ЛЮЛИН'
                    and row[16] == '422' and amount == 37125 and day == date(2024, 12, 13)):
                raise ValueError('Review the shifted columns in 244/133356')
            kind = row[13]
        if not (within and row[7].strip() == 'BGN' and amount >= 5000
                and amount == amount.quantize(Decimal('.01')) and re.fullmatch(r'[1-8][0-9]|90', kind)):
            raise ValueError((key, number, 'Check date, amount, currency or type'))
        # Only the fixed labels from describe may leave the private workspace.
        category, title = describe(row[8] + ' ' + row[9], kind)
        entry = dict(id=f'hist-{key}-{number}', source=f'hist-{key}', scope='district',
                     type='district', authority='Район „Люлин“', year=day.year, month=f'{day.month:02}',
                     date=day.isoformat(), title=title, category=category, currency='BGN',
                     paid=float(amount), status='Платено',
                     ref=f'CSV · запис {number} (заглавията са № 1) · вид {kind}')
        if shifted:
            entry['ref'] += ' (в колона 14 след празна колона 11)'
        name = ' '.join(row[1].upper().split())
        if name in ORGANIZATIONS:
            entry['company'] = name
        result.append(entry)
    if number != RESOURCES[key][2]:
        raise ValueError(f'Incomplete or changed source {key}.')
    return result


def build(work):
    sources, rows = [], []
    for key, (uid, published, _, member) in RESOURCES.items():
        link = BASE + 'resource/download/' + ('zip/' + uid if member else uid + '/csv')
        data = fetch(work, key, link, bool(member))
        period = 'юли 2022 – декември 2023 г.' if key == '2223' else f'{key[-1]} тримесечие 2024 г.'
        sources.append(dict(id=f'hist-{key}', title='СЕБРА · индивидуални плащания · ' + period,
                            url=BASE + 'data/resourceView/' + uid, download=link, date=published,
                            org='Министерство на иновациите и дигиталната трансформация',
                            accessed='2026-12-29', currency='BGN', sha256=hashlib.sha256(data).hexdigest()))
        if member:
            with zipfile.ZipFile(io.BytesIO(data)) as archive:
                if archive.namelist() != [member]:
                    raise ValueError(f'Archive changed for {key}.')
                with archive.open(member) as csv_file:
                    rows.extend(rows_for(key, csv_file))
        else:
            rows.extend(rows_for(key, io.BytesIO(data)))
    rows.sort(key=lambda r: (r['date'], r['id']))
    return dict(sources=sources, rows=rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('private_directory', type=Path)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    work = args.private_directory.resolve()
    if work.is_relative_to(ROOT.parents[1]):
        raise ValueError('Keep source exports outside the repository.')
    work.mkdir(parents=True, mode=0o700, exist_ok=True)
    data = build(work)
    expected = {2022: (100, '4690538.89'), 2023: (176, '8473770.91'), 2024: (163, '5264930.31')}
    for year, (count, value) in expected.items():
        rows = [r for r in data['rows'] if r['year'] == year]
        total = sum(Decimal(str(r['paid'])) for r in rows)
        months = {int(row['month']) for row in rows}
        if (len(rows) != count or total != Decimal(value) or
                months != set(range(7 if year == 2022 else 1, 13))):
            raise ValueError(f'Check totals or coverage in {year}')
        print(year, len(rows), total, rows[0]['date'], rows[-1]['date'])
    output = ROOT / 'data/history.json'
    content = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
    if args.write:
        output.write_text(content, encoding='utf-8')
    elif output.read_text(encoding='utf-8') != content:
        raise ValueError('Review the archive and source hashes before publishing changes.')


if __name__ == '__main__':
    main()
