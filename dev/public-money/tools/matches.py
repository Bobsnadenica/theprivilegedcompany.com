"""Reproduce the reviewed links from local CAIS archives and the SEBRA extract.

Usage: python3 tools/matches.py /path/to/archives
Open the cited tender at app.eop.bg, choose Договори, open the relevant lot
and download that contract's ZIP. ZIP names do not matter. The digest manifest
identifies the reviewed PDFs without publishing personal or banking details.
Payment references were read in REASON1 and REASON2 at the cited SEBRA row.
Never infer a link from supplier or amount alone.
"""
from pathlib import Path
from decimal import Decimal
from hashlib import sha256
from zipfile import ZipFile
import re
import sys
import json

DATA = Path(__file__).resolve().parents[1] / 'data'
ACCESSED = '2026-12-29'
HASHES = {
    43933196: "c6e5bb086678254a9c8c6725a3737642e4d7cf8229c6933172657b505720dc8b",
    43934667: "4aebaed326466df2b1eb8f947e17b000ff517da1c4c2672a71c002b3a7b3edba",
    46060070: "420eb4cc677ccf4fce822703d68bfe9685ba58da80f2a655f6d3a132472b2b3e",
    47292206: "8101ba64227e84186b0fba9badf8ce5cb0b2425be0992aa115645124cc52e8f5",
    47292234: "717f002b139caebb2634138d5f070d86bfa153e21722815091b9e34ad1309551",
    51725213: "bbfa5c831510a4f5a3b61a54f5e29b0bb599d6c6ab52a71f2c9d50658055a123",
    53437583: "c0ecbc65e9a6ce68a9825cd89f7ea607cb5e9fb2e07d392f661dcd092268cb8a",
    53437780: "e1846719047679cd7a96902d1a4a0fc38f7e0b0ddfef9691efad558b92c232cd",
    53481687: "d8b7d421053d5224ba49d5b92b08700376ecd385b9db6d995a35b26d71db7e8a",
    54166604: "ff53364b07ad826047bc8bbd7a5f9481edd61a11117eeb59a1c73cad7ec04216",
    54753767: "5c352821e568fc72974ddf3da43033db053442ece4eace46721337adf5cd60ed",
    56252663: "9f63f68969460fe427ed07f0012070087f4fcabd7e195f10aa8a0fd3595e2c62",
    56350425: "506afe8c84dd25b4039cff81422d7e84c69fd0359ac00401bb4a2f5c6b7ac941",
}


def verify_files(cache):
    found = set()
    for path in cache.glob('*.zip'):
        with ZipFile(path) as archive:
            for name in archive.namelist():
                match = re.search(r'\((\d+)\)\.pdf$', name, re.I)
                if match and int(match[1]) in HASHES:
                    n = int(match[1])
                    assert sha256(archive.read(name)).hexdigest() == HASHES[n], n
                    found.add(n)
    assert found == HASHES.keys(), HASHES.keys() - found


def build():
    index = {r['id']: r for name in ('eu', 'payments')
             for r in json.loads((DATA / (name + '.json')).read_text())['rows']}
    sources, items, used = [], [], set()

    def add(cid, pdf, pages, total, pay, note, project=None, compare='', signed=None):
        row = index[f'eu-c{cid}']
        key = f'm-{pdf}'
        assert pdf in HASHES
        tender = int(row['source'].removeprefix('eu-t'))
        ref = f'Договори → C{cid} → Публикувани документи → PDF {pdf} · {pages}'
        sources.append(dict(id=key, title=f'ЦАИС ЕОП · {row["title"]} · C{cid}',
                            org='Агенция по обществени поръчки', ref=ref,
                            date=signed or row['date'], accessed=ACCESSED,
                            url=f'https://app.eop.bg/today/{tender}'))
        ids = ['p-' + s for s in pay.split()]
        others = ['p-' + s for s in compare.split()]
        assert not used.intersection(ids) and not set(others).intersection(ids)
        used.update(ids)
        for pid in ids + others:
            p = index[pid]
            assert p['scope'] == 'school' and p['authority'].split()[0] == row['title'].split()[0]
            assert p['company'] and p['date'] >= row['date']
            if p.get('projectId') and project:
                assert p['projectId'] == 'BG-RRP-1.015-' + project
        # Controls are in the native source currency before conversion.
        assert len({index[pid]['currency'] for pid in ids}) <= 1
        assert sum(Decimal(str(index[pid]['paid'])) for pid in ids) == Decimal(total)
        item = dict(id=row['id'], source=key, ref=ref, payments=ids, comparison=others, note=note)
        if project:
            item['projectId'] = 'BG-RRP-1.015-' + project
        items.append(item)

    add(255269, 56252663, 'с. 1–2, чл. 2–3', '55515.95',
        '263-78759 263-78765 263-78768',
        '79 СУ · Договор № 35 от 05.06.2026 г. Трите превода към „Грийн-2010“ са за ремонт и сочат същия номер и дата. Плащането е по отделни възлагания. Не е доказано, че това са всички плащания.')
    add(255788, 56350425, 'с. 1–3, чл. 5, ал. 1, 6 и 7', '62040',
        '263-78709 263-78708',
        '37 СУ · Договор № 399 от 22.06.2026 г. Двата превода сочат този номер, дата и фактура № 09 от 03.08.2026 г. Към цената с ДДС от 56 400,00 € има 5 640,00 € за непредвидени разходи. Договорът допуска до 10% след одобрение. Поискай одобрението и протокола за извършените работи.')
    add(240837, 53437780, 'с. 1, 3–4, чл. 6–7', '136781.48',
        '261-96712 262-102356 262-102357',
        '40 СУ · Договор № 349 от 10.03.2026 г. Трите превода към „Барионикс“ посочват № 349. Само авансът съдържа и датата. Авансът и фактура № 0059 покриват цената с ДДС от 112 910,76 €. Отделно е посочен ремонт на тоалетни по фактура № 0060 за 23 870,72 €. Нужно е уточнение на основанието за последния превод.')
    add(240835, 53437583, 'с. 1 и 3, чл. 6, ал. 1', '8543.18',
        '262-102342',
        '40 СУ · Договор № 348 от 10.03.2026 г. за STEM ремонт. В СЕБРА са посочени същият проект, вид работа и получател. Сумата съвпада до цент с цената с ДДС. В превода липсва номер на договора.', '1620')
    add(194516, 43933196, 'с. 1, позиция 4', '19705.06', '253-81649',
        '90 СУ · Договор № 15 от 15.04.2025 г. за учебници от „Просвета Плюс“. Преводът посочва учебници, същия издател и точната дата на договора. Номерът липсва в основанието.')
    add(194527, 43934667, 'с. 1, позиция 12', '12514.10', '253-81648',
        '90 СУ · Договор № 23 от 15.04.2025 г. за учебници от „Просвета-София“. Преводът посочва учебници, същия издател и точната дата на договора. Номерът липсва в основанието.')
    add(210300, 47292206, 'с. 1–2, чл. 2–3', '35293.71', '253-81687',
        '103 ОУ · Договор № 1 от 08.08.2025 г. Получателят, основният код на проекта и сумата съвпадат с аванса от 30% за позиция 1. В превода липсва номер на договора. В документа е посочена версия C01, а в превода C02. Друг превод е равен на остатъка, но съдържа само данни за фактура.', '1281', '254-145191')
    add(210302, 47292234, 'с. 1–2, чл. 2–3', '12311.89', '253-81688',
        '103 ОУ · Преводът сочи аванс по договор № 2, същия получател и основен код на проекта. Сумата съвпада точно с аванса от 30% за позиция 2. В документа е посочена версия C01, а в превода C02. Друг превод е равен на остатъка, но съдържа само данни за фактура.', '1281', '254-145190')
    add(241058, 53481687, 'с. 1 и 3, чл. 6', '79731.10', '263-78741',
        '56 СУ · Изпълнителят, идентификаторът на STEM проекта и цялата цена с ДДС от 79 731,10 € съвпадат. В превода е посочен договорът за финансиране, без номера на договора за строителство.', '2059')
    add(246357, 54753767, 'с. 1–2, чл. 3', '194345.11', '263-78742',
        '56 СУ · Проектът и изпълнителят съвпадат. Преводът покрива точно изписаните 194 345,11 € с ДДС. До същия изпълнител има и други преводи по проекта. Без отделно основание не ги отнасяме към тази доставка.', '2059')
    add(231751, 51725213, 'с. 1–3, чл. 3', '0', '',
        '56 СУ · Същият получател и STEM проект, но без номер на договора в превода. Цената с ДДС по чл. 3 се преизчислява на 40 291,23 €. Преводът е с един цент по-малък. За връзката е нужна фактурата.', '2059', '263-78744')
    add(243996, 54166604, 'с. 1 и 3, чл. 8', '0', '',
        '33 ОУ · Договор № 494. Четирите превода за строителство по същия проект към същия изпълнител дават 37 668,86 €. В чл. 8 е посочена цена с ДДС 37 668,87 €. Разликата е един цент. В основанията няма номер на изпълнителския договор.', '1384', '262-102326 262-102327 262-102330 262-102331')
    add(204841, 46060070, 'с. 1–2, чл. 3', '93350.76', '254-145182 254-145187',
        '97 СУ · Договор № 89. Двете части на фактура № 13835 от 01.10.2025 г. за строителни работи до същия изпълнител дават точно цената с ДДС по чл. 3. Вторият превод посочва STEM проекта. В документа е изписано 04.07.2025 г., а в СИГМА е посочено 07.07.2025 г.', '1465', signed='2025-07-04')
    assert set(HASHES) == {int(s['id'][2:]) for s in sources}
    return dict(sources=sources, items=items)


if __name__ == '__main__':
    verify_files(Path(sys.argv[1]))
    (DATA / 'matches.json').write_text(json.dumps(build(), ensure_ascii=False, indent=2) + '\n')
