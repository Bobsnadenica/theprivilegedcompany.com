"""Rebuild reviewed Lyulin project + school procurement records.

python3 tools/eu.py /path/to/cache
Cache public SIGMA CSVs and CAIS dossiers outside the website. Review changes in
sources, supplier IDs and amounts before advancing the snapshot date. The grants
are hand-transcribed, not inferred from procurements or state transfers.
"""
import csv
import json
import re
import sys
import time
from decimal import Decimal
from pathlib import Path
from urllib.request import urlopen

ACCESSED = "2026-12-29"
DISTRICT = "Район „Люлин“"
DATA = Path(__file__).resolve().parents[1] / "data"
auth={103:'000668529',27:'000674974',33:'831908909',37:'000667983',40:'000668003',56:'000668131',77:'000668341',79:'000675154',90:'000674472',96:'000668476',97:'000667531',137:'831902370'}
schools = {
    27: ("6", "ул. „Полк. Никола Попов“ № 4"),
    33: ("3", "ул. 309 № 8"),
    37: ("9", "ул. „Шабан“ № 1"),
    40: ("9", "ул. „Кореняк“ № 17"),
    56: ("8", "ул. „В. Търново“ № 37"),
    77: (None, "кв. „Филиповци“, ул. „Трети март“ № 45"),
    79: ("7", "ул. „Полк. Стоян Топузов“ № 6"),
    90: ("2", "ул. „Стефана Клинчарова“ № 3"),
    96: ("4", "ул. „Н. Беловеждов“ № 1"),
    97: ("5", "ул. 504 № 1"),
    103: (None, "кв. „Филиповци“"),
    137: ("1", "ул. „335-та“"),
}
# Tender link on each SIGMA contract, keyed by unique public order number.
tenders = {
    "02430-2025-0001": 502962,
    "05483-2025-0002": 494409,
    "05483-2025-0003": 530686,
    "05483-2026-0001": 563758,
    "06302-2026-0002": 572732,
    "03384-2024-0004": 447125,
    "03384-2025-0001": 480511,
    "03384-2025-0002": 482001,
    "03384-2025-0004": 508351,
    "03384-2026-0001": 557413,
    "03384-2026-0003": 581912,
    "03384-2026-0002": 568776,
    "03384-2026-0004": 623538,
    "02464-2025-0001": 480349,
    "02464-2025-0003": 535764,
    "02464-2025-0002": 535372,
    "02464-2025-0004": 545936,
    "02464-2026-0001": 580941,
    "05191-2024-0001": 444486,
    "02445-2025-0001": 474932,
    "02445-2026-0001": 553240,
    "02445-2026-0002": 583822,
    "02445-2026-0003": 583729,
    "04060-2025-0001": 483858,
    "04060-2025-0003": 505278,
    "04060-2025-0004": 505669,
    "04060-2026-0002": 575645,
    "04060-2026-0003": 581119,
    "04060-2026-0005": 590300,
    "04055-2025-0001": 469361,
    "04055-2025-0002": 479989,
    "04055-2025-0003": 483862,
    "04055-2025-0004": 512025,
    "04055-2026-0001": 579486,
    "05440-2025-0001": 476960,
    "05440-2025-0002": 496463,
    "05440-2025-0004": 511911,
    "05440-2025-0005": 518649,
    "05440-2025-0006": 540932,
    "05440-2026-0001": 580050,
    "05440-2026-0002": 584696,
    "05440-2026-0003": 605183,
    "05440-2026-0004": 623613,
    "03189-2025-0001": 457821,
    "03189-2025-0004": 508266,
    "03189-2026-0001": 581631,
}


def cached(path, url):
    if not path.exists():
        with urlopen(url, timeout=40) as response:
            path.write_bytes(response.read())
        time.sleep(0.5)
    return path


def source(id_, title, org, url, currency="EUR", date=None):
    return dict(id=id_, title=title, org=org, url=url, currency=currency,
                date=date, accessed=ACCESSED)


def projects():
    sources = [
        source("eu-schools", "Училища на територията на район „Люлин“", DISTRICT,
               "https://lyulin.sofia.bg/dokumenti/uchilishta-na-teritoriata-na-rayon-lyulin/",
               date="2026-09-20"),
        source("eu-meal", "Топъл обяд в район Люлин · договор C12", DISTRICT,
               "https://lyulin.sofia.bg/dokumenti/programa-hrani-i-osnovno-materialno-podpomagane-2021-2027-g/",
               date="2026-09-20"),
    ]
    rows = []

    def add(key, code, name, category, start, end, amount, funding, note, **kwargs):
        rows.append(dict(id="eu-p-" + key, source="eu-" + key, ref=code + " · Финансиране",
                         year=2026, title=name, category=category, projectId=code,
                         start=start, end=end, authority=DISTRICT, scope="project",
                         currency="EUR", projectTotal=amount, funding=funding, note=note,
                         status="Многогодишен проект", exclude=True, **kwargs))

    add("meal", "BG05SFPR003-1.001-0188", "Топъл обяд в район „Люлин“", "Социални дейности",
        "2022-12-01", "2027-07-16", 333551.29, "ЕСФ+ · Храни и основно материално подпомагане",
        "Помощ за целия срок по договор C12. Капацитетът е до 180 души. Отделните преводи към района не се прибавят към тази стойност.",
        contract="BG05SFPR003-1.001-0188-C12", address="Район „Люлин“")
    rows[-1]["ref"] = "Договор BG05SFPR003-1.001-0188-C12 · Срокове за изпълнение"
    add("talent", "BG05SFPR001-2.003-0066", "Академия за млади таланти Люлин", "Училища",
        "2026-07-28", "2029-07-28", 289086.88, "Програма „Образование“",
        "Очакват се около 1 900 ученици. Посоченото изплащане е натрупано по проекта според OPData. Решение № 1026 на СОС се отнася до кандидатстването.",
        reported=57817.37, address="Училища и детски градини в района",
        url="https://council.sofia.bg/documents/d/guest/r-1026-2025")
    for key, block, micro, day, value in [
        ("3001", "бл. 408, вх. А", "4", "17", 696113.24),
        ("3032", "бл. 134", "10", "18", 902426.34),
    ]:
        add(key, "BG-RRP-4.039-" + key, "Енергийно обновяване на " + block, "Енергийна ефективност",
            "2026-08-" + day, "2029-02-" + day, value, "План за възстановяване и устойчивост",
            "Обща стойност на проекта според OPData. Няма публикувана изплатена сума в тази справка. Договорите за същия блок не се добавят към бюджета.",
            address="Люлин " + micro + ", " + block, micro=micro)
    for row, index in zip(rows[1:], [663090, 1914145, 1996832]):
        sources.append(source(row["source"], row["title"] + " · " + row["projectId"],
                              "OPData · данни от ИСУН, вторичен източник",
                              f"https://opdata.eu/evropeyski-proekti/{index}"))
    return sources, rows


def summary(subject):
    s = subject.casefold().replace("стем", "stem")
    if "учебни" in s and ("учебниц" in s or "помагал" in s):
        return "Учебници и учебни помагала"
    if "stem" in s:
        if re.search("ремонт|строител", s):
            return "Ремонт за STEM център"
        if "обзавеждане" in s:
            return "Обзавеждане за STEM център"
        return "Оборудване за STEM център" if "оборудване" in s else "Изграждане на STEM център"
    for token, label in [
        ("физкултур", "Ремонт на физкултурен салон"), ("дограма", "Подмяна на дограма"),
        ("закуски", "Закуски за I–IV клас"), ("оборудване", "Технологично оборудване"),
        ("топлинна", "Топлинна енергия"), ("мебел", "Мебели"),
        ("сутерен", "Ремонт на сутерен"), ("актова зала", "Ремонт на актова зала"),
        ("класни стаи", "Ремонт на класни стаи"), ("ремонт", "Текущ ремонт"),
        ("смр", "Строителни работи"),
    ]:
        if token in s:
            return label
    raise ValueError(subject)


def build(cache):
    if cache.resolve().is_relative_to(DATA.parents[2]):
        raise ValueError("Кешът трябва да е извън сайта.")
    cache.mkdir(parents=True, exist_ok=True)
    sources, rows = projects()
    orders = {}
    seen = set()
    for number, eik in auth.items():
        csv_url = "https://sigma.midt.bg/contracts.csv?authority=" + eik
        path = cached(cache / f"csv{number}", csv_url)
        micro, street = schools[number]
        school = f"{number} " + ("ОУ" if number in (33, 77, 103) else "СУ")
        with path.open(encoding="utf-8-sig", newline="") as stream:
            for r in csv.DictReader(stream):
                date = r["signed_at"][:10]
                if date[:4] not in ("2025", "2026") or date > ACCESSED:
                    continue
                assert r["authority_eik"] == eik
                unp = r["unp"]
                t = tenders[unp]
                sid = f"eu-t{t}"
                cid = r["id"].split(":")[2]
                if t not in orders:
                    api = f"https://service.eop.bg/api/v1/PublishedTenders/GetPublishedContractListItems?tenderId={t}&ianaTimeZone=Europe/Sofia"
                    raw = json.loads(cached(cache / f"{t}.c", api).read_text())
                    # The final component of a SIGMA ID is not a reliable lot number.
                    cs = raw["ContractListItems"] + [
                        dict(c, LotNumber=group["LotNumber"])
                        for group in raw["Lots"] for c in group["ContractListItems"]
                    ]
                    orders[t] = {str(c["Id"]): c for c in cs}
                    units = {{3: "BGN", 1: "EUR"}[c["Currency"]] for c in cs}
                    assert len(units) == 1
                    sources.append(source(sid, f"ЦАИС ЕОП · {school} · {unp}",
                                          "Агенция по обществени поръчки", f"https://app.eop.bg/today/{t}", units.pop()))
                c = orders[t][cid]
                assert cid not in seen and len(c["ContractSuppliers"]) == 1
                seen.add(cid)
                assert c["ContractSuppliers"][0]["RegistryNumber"] == r["contractor_eik"]
                currency = {3: "BGN", 1: "EUR"}[c["Currency"]]
                factor = Decimal("1.95583") if currency == "BGN" else Decimal(1)
                assert abs(Decimal(str(c["CurrentContractValue"])) / factor - Decimal(r["value_eur"])) < Decimal(".01")
                lot = c.get("LotNumber")
                suffix = "" if lot is None else f" · позиция {lot}"
                row = dict(id="eu-c" + cid, source=sid, ref=f"Договор № {cid}{suffix} · УНП {unp}",
                           title=school + " · " + summary(r["subject"]) + suffix, category="Училища",
                           year=int(date[:4]), date=date, authority=r["authority"], micro=micro,
                           address=school + ", " + street, company=r["contractor"], eik=r["contractor_eik"],
                           order=unp, contract=cid, currency=currency, status="Сключен договор",
                           note=" ".join(r["subject"].split()), scope="school", exclude=True,
                           url="https://sigma.midt.bg/contracts/" + r["id"], vat="без ДДС")
                if r["eu_funded"] == "1":
                    row["funding"] = "Европейско финансиране по данни на СИГМА"
                if r["contractor"].startswith("ЕТ "):
                    row.update(company="Едноличен търговец", eik="")
                if cid == "243465":
                    details = json.loads(cached(cache / f"{t}.d", f"https://service.eop.bg/api/v1/PublishedTenders/GetPublishedTenderDetails?tenderId={t}&ianaTimeZone=Europe/Sofia").read_text())
                    assert details["CurrencyType"] == 1 and c["Value"] == 0.55
                    row.update(estimate=details["EstimatedValue"], status="Стойност за проверка",
                               note=row["note"] + ". Регистърът посочва 0,55 € по договора. Възможно е да е единична цена, затова показваме само прогнозата за цялата поръчка.")
                else:
                    row["agreed"] = c["Value"]
                    if cid == "253975":
                        row["note"] += ". СИГМА маркира ниската стойност за проверка. В ЦАИС ЕОП сумата се отнася до позиция 7."
                if c["Annexes"]:
                    row.update(amended=c["CurrentContractValue"], amendedDate=max(a["StatusChangedDate"][:10] for a in c["Annexes"]),
                               amendedSource=sid, amendedCurrency=currency, status="Договор с анекс")
                for tag, field in [("start", "StartDate"), ("end", "EndDate")]:
                    v = c["Current" + field] or c[field]
                    if v:
                        row[tag] = v[:10]
                rows.append(row)
    assert len(seen) == 131 and len(orders) == 46
    notes = [
        "Проверени са възложителите на 12 училища по ЕИК в СИГМА. За 11 от тях са открити договори, подписани през 2025 и 2026 г. Адресите са по списъка на района.",
        "За всеки договор датата на подписване и УНП са от СИГМА. Номерът, изпълнителят, валутата и стойността са сверени с ЦАИС ЕОП. При анекс се показва актуалната стойност отделно. Договорите не доказват плащане.",
        "Проектите показват бюджета за целия срок, както е публикуван през 2026 г. Справките от OPData са вторични и се показват отделно от годишните разходи. Не събирайте финансирането, договорите и плащанията за един обект.",
    ]
    return dict(sources=sources, rows=rows, notes=notes)


if __name__ == "__main__":
    result = build(Path(sys.argv[1]))
    (DATA / "eu.json").write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
