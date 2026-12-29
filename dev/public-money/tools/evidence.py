"""Reproduce the reviewed line items from CAIS public files.
Use Python 3.10+ with xlrd and pymupdf. In each eop.bg tender, choose
Договори and download the archive containing the cited contract. Place
the ZIPs named <tender>-0.zip outside the repository. No PDF, DOCX,
signature, bank account or raw archive is distributed.
"""
import argparse
import io
import json
import re
from decimal import Decimal as D, ROUND_HALF_UP
from hashlib import sha256
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

import pymupdf
import xlrd

DATA = Path(__file__).resolve().parents[1] / 'data'
EUR = D(1)
BGN = D('1.95583')
HASHES = {
    27135568: 'c0112be5f04c7b48eb537c68b79d2c5bbb612747410ccc73a00d8f5f77f169c0',
    45535162: 'b10d8c11200bda2668d1df8b1a71b9d4de43f5ffb5c10377782557604878e9f4',
    42121554: '2ef5ac79302e3027a74e14f85490a2c708e23c6ebb195df28b37cd531c186700',
    58176330: '58d5d3cc3ac21016b3341e8c28fa3461c1d46399cd0b855a6ed57390df505445',
    57682137: '58bdde634edc21090580454334f7d12e58e7f95e309ac2a58eef65c3492771e4',
    55840768: 'adf3128fdbea09d8fca23f6310e8a844c28c3c88202cb3070c33ef8bd9ed541e',
}


def num(value):
    return D(''.join(str(value).split()).replace(',', '.'))


def rnd(value):
    return value.quantize(D('0.01'), rounding=ROUND_HALF_UP)


def clean(text):
    return ' '.join(text.split()).replace(';', ',').replace('м2', 'м²').replace('м3', 'м³')


def line(name, unit, quantity, price, amount, rate, times=1):
    quantity, price, amount = map(num, (quantity, price, amount))
    assert rnd(quantity * price) == amount, (name, quantity, price, amount)
    count = format(quantity.normalize(), 'f').replace('.', ',')
    if times > 1:
        count = f'{times} × {count}'
    per = f'{rnd(price / rate):,.2f}'.replace(',', ' ').replace('.', ',')
    return clean(f'{name} · {count} {unit} × {per} €'), amount * times


def gym_rows(doc):
    # The PDF prints columns 1–5 on pages 1–30 and the corresponding
    # monetary totals on pages 31–60. Match their shared row boundaries.
    assert len(doc) == 60
    for i in range(30):
        p = doc[i]
        words, sums = p.get_text('words'), doc[i+30].get_text('words')
        edges = sorted({b['rect'].y0 for b in p.get_drawings()
                        if b['rect'].height < 1.6 and b['rect'].width > 110})
        for y1, y2 in zip(edges, edges[1:]):
            if y2-y1 < 2:
                continue

            def cell(x1, x2, field):
                return ' '.join(s for x, y, a, b, s, *_ in field
                                if x1 <= (x+a)/2 < x2 and y1 <= (y+b)/2 < y2)
            cuts = [0, 55, 351, 382, 451, 550]
            rr = [cell(x, k, words) for x, k in zip(cuts, cuts[1:])]
            yield [i+1, *rr, cell(30, 130, sums)]


def gym(pdf):
    rows = list(gym_rows(pymupdf.open(stream=pdf, filetype='pdf')))
    assert len(rows) == 727
    parts = ['Архитектура', 'Конструкция', 'Водоснабдяване и канализация',
             'Електрическа инсталация', 'Пожароизвестяване',
             'Отопление, вентилация и климатизация', 'Растителност', 'Паркоустройство']
    boundaries = [2, 125, 158, 287, 418, 435, 695, 715, 721]
    blocks = []
    for name, a, b in zip(parts, boundaries, boundaries[1:]):
        lines = []
        for k in range(a+1, b):
            page, pos, label, unit, quantity, price, amount = rows[k]
            if not amount:
                continue
            if k in (248, 249, 269, 270):
                label = ('Изкоп за водопровод ' if k < 260 else 'Изкоп за канализация ') + label
            ref = f'С. {page}' + (f', № {pos.rstrip(".")}' if pos else '')
            lines.append(line(f'{ref} · {label}', unit, quantity, price, amount, BGN))
        assert sum(x for _, x in lines) == num(rows[b][-1])
        first, last = rows[a+1][0], rows[b][0]
        ref = f'с. {first}–{last} и {first+30}–{last+30}' if first < last else f'с. {last} и {last+30}'
        blocks.append((name, ref, lines))
    assert sum(len(lines) for _, _, lines in blocks) == 616
    assert num(rows[722][-1]) == D('5350861.50')
    assert num(rows[724][-1]) == D('5885947.65')
    return blocks


def kindergarten(raw):
    s = xlrd.open_workbook(file_contents=raw).sheet_by_name('КСС')
    parts = ['Архитектура', 'Конструкция', 'Електрическа инсталация',
             'Водоснабдяване и канализация', 'Отопление, вентилация и климатизация', 'Геодезия и настилки']
    boundaries = [5, 68, 149, 232, 367, 416, 436]
    blocks = []
    for name, a, b in zip(parts, boundaries, boundaries[1:]):
        lines = []
        for i in range(a, b):
            _, label, unit, quantity, price, amount = s.row_values(i-1)
            if not isinstance(quantity, float):
                continue
            if i in (234, 242):
                # Component prices are on the two immediately following rows.
                assert amount == '' and sum(num(s.cell_value(k, 3)) for k in [i, i+1]) == num(quantity)
                continue
            if i in (243, 244):
                label = 'Обратен насип ' + label
            # One connection's bill is repeated 41 and 115 times, respectively.
            times = 41 if 72 <= i <= 86 else 115 if 91 <= i <= 104 else 1
            if times > 1:
                label = ('Връзки при втори етаж · ' if times == 41 else 'Връзки при покриви · ') + label
            lines.append(line(f'Ред {i} · {label}', unit or 'м³', quantity, price, amount, BGN, times))
        blocks.append((name, f'редове {a}–{b-1}', lines))
    assert num(s.cell_value(435, 5)) == D('1355755.70')
    assert num(s.cell_value(437, 5)) == D('1491331.27')
    return blocks


def parks(raw, rate):
    with ZipFile(io.BytesIO(raw)) as z:
        root = ET.fromstring(z.read('word/document.xml'))
    table = root.findall('.//{*}tbl')[2]
    lines = []
    for i, row in enumerate(table.findall('{*}tr')[2:], 3):
        cells = [''.join(t.text or '' for t in c.iterfind('.//{*}t')) for c in row.findall('{*}tc')]
        label, unit, quantity, price, amount = cells[-5:]
        lines.append(line(f'Ред {i} · {label}', unit, quantity, price, amount, rate))
    return lines



def build(archives):
    contracts = {r['id']: r for r in json.loads((DATA / 'contracts.json').read_text())['rows']}
    sources, items = [], []

    def source(tender, doc_id, description, suffix='', ext='PDF'):
        with ZipFile(archives / f'{tender}-0.zip') as archive:
            filename, = [n for n in archive.namelist() if f'({doc_id}).' in n]
            raw = archive.read(filename)
        if sha256(raw).hexdigest() != HASHES[doc_id]:
            raise ValueError(f'Check original before publishing document {doc_id}')
        row = contracts[f'c-{tender}{suffix}']
        ref = f'Договори → C{row["contract"]} → Публикувани документи → {ext} {doc_id}'
        src = dict(id=f'e-{doc_id}', title=description, org='Район „Люлин“ · ЦАИС ЕОП',
                   url=f'https://app.eop.bg/today/{tender}', date=None, accessed='2026-12-29',
                   ref=ref, sha256=HASHES[doc_id])
        sources.append(src)

        def item(title, where, note, lines, rate=EUR, *, additive=True):
            obj = dict(ids=[row['id']], source=src['id'], ref=f'{ref} · {where}', title=title, note=note,
                       lines=[dict(label=k, eur=float(rnd(n / rate))) for k, n in lines])
            if additive:
                obj['total'] = float(rnd(sum(n for k, n in lines) / rate))
            items.append(obj)
        return raw, item

    for tender, doc_id, title, ext, ref, expected in [
        (478421, 45535162, 'ДГ № 64', 'XLS', 'лист „КСС“, редове 436–440', '1491331.27'),
        (317967, 27135568, 'Спортна зала на 56 СУ', 'PDF', 'с. 30 и 60', '5885947.65'),
    ]:
        raw, item = source(tender, doc_id, f'{title} · количествено-стойностна сметка',
                           '-context' if tender == 317967 else '', ext)
        groups = kindergarten(raw) if tender == 478421 else gym(raw)
        subtotals = [(name, sum(v for _, v in lines)) for name, _, lines in groups]
        net = sum(v for _, v in subtotals)
        reserve = rnd(net * D('.1'))
        assert net + reserve == D(expected)
        item(f'{title} · цена преди анексите', ref,
             'Първоначална сметка без ДДС. Резервът е предвиден в цената. '
             'Разбивките по-долу описват същите разходи и не се прибавят втори път. '
             'Изпълнението и изплащането се проверяват отделно.',
             subtotals + [('Предвидени 10% за непредвидени разходи', reserve)], BGN)
        for name, pages, lines in groups:
            extra = ''
            if tender == 317967:
                extra = 'Втората страница от всяка двойка съдържа сумите за съответните редове. '
            if tender == 478421 and name == 'Конструкция':
                extra = 'Работите за една връзка са умножени по 41 при втория етаж и по 115 при покривите. '
            item(f'{title} · {name}', f'КСС · {pages}',
                 f'{len(lines)} позиции преди анексите, без ДДС. {extra}'
                 'Единичните цени, сумите по редове и сборът са превалутирани и закръглени поотделно.',
                 lines, BGN)

    for tender, doc_id, year, rate, expected in [
        (388081, 42121554, 2025, BGN, '2799990.00'),
        (563218, 58176330, 2026, EUR, '1998895.00'),
    ]:
        raw, item = source(tender, doc_id, f'Зелени площи · ценово предложение за {year} г.', ext='DOCX')
        lines = parks(raw, rate)
        assert sum(v for _, v in lines) == D(expected)
        item(f'Зелени площи · {len(lines)} услуги в офертата за {year} г.',
             'таблица с прогнозни количества, броено с двата заглавни реда',
             'Цени без ДДС за оценка на офертата. Общата цена е изчислена с прогнозни количества. '
             'Договорът има отделен таван. За действително извършените работи са нужни приемателни протоколи.'
             + (' Цените и сборовете са превалутирани и закръглени поотделно.' if rate == BGN else ''),
             lines, rate)

    _, item = source(538788, 57682137, 'Доставки на храни · ценово предложение на изпълнителя')
    item('Храни · възможни допълнителни доставки', 'с. 1 · т. 1–4',
         'Офертата за 48 месеца е за сравнение на участниците. Предвиден е общ лимит на опциите без ДДС. '
         'Неизползвана част от втората позиция може да се прехвърли към първата. '
         'Не е установено дали опциите са използвани.',
         [('Допълнителни доставки в срока или при удължаване до 12 месеца', D(1030752)),
          ('Продукти извън техническата спецификация', D(114528))])

    _, item = source(554972, 55840768, 'Улици и тротоари · условия за приемане и ценообразуване')
    item('Улици и тротоари · как се проверява фактурата', 'с. 1–2',
         'Изискват се количествени сметки, схема на местата и акт обр. 19. Плащането е до 30 дни след подписване '
         'на акта и представяне на фактура. В калкулацията са посочени 80% допълнителни разходи върху труда, '
         '30% върху механизацията, 10% доставно-складови разходи и 10% печалба. '
         'Гаранцията обезпечава изпълнението и не се добавя към цената.',
         [('Средна часова ставка при формиране на цените', D('5.40')),
          ('Гаранция за изпълнение · 2% от цената без ДДС', D(46310))], additive=False)

    assert len({s['id'] for s in sources}) == len(sources) == len(HASHES)
    assert sum(len(i['lines']) for i in items[:16]) == 1006
    return dict(sources=sources, items=items)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('archives', type=Path)
    result = build(args.parse_args().archives)
    (DATA / 'evidence.json').write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print(len(result['sources']), 'sources,', len(result['items']), 'groups')
