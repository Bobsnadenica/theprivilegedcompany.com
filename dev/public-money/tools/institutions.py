"""Rebuild two administrative location references for the official SEBRA extract.

Run without arguments for an offline comparison, --write to regenerate, or
--verify-sources to compare the municipal documents and INSPIRE parcel centroids.
No third-party packages. Published coordinates identify the institution only.
"""
import argparse
from decimal import Decimal
from hashlib import sha256
import json
from pathlib import Path
import subprocess
from urllib.parse import urlencode

DATA = Path(__file__).resolve().parents[1] / "data"
OUT = DATA / "institutions.json"
INSPIRE = "https://inspire.cadastre.bg/arcgis/rest/services/Cadastral_Parcel/MapServer/0/query?"
REVIEWED = "2026-12-29"
# Source-currency controls are kept in hundredths by settlement year.
PLACES = [
    dict(
        id="institution-122", title="ДГ № 122 „Синева“ · имот и сграда",
        label="ДГ № 122 „Синева“", authority="Детска градина 122", micro="6",
        org="Столичен общински съвет", date="2022-07-21",
        ref="Решение № 677 от 21.07.2022 г., с. 1, т. 1–2. Ул. „Полк. Никола Попов“ № 5. Бившият филиал на ДГ № 47 е предоставен на самостоятелната ДГ № 122.",
        url="https://council.sofia.bg/documents/20182/1147990/R.677.pdf/85d986bf-b73c-43d3-aeee-a8eba2f41724#page=1",
        secondary="https://www.sofia.bg/documents/d/guest/2024-02-12-dg-122-aerobika-i-gimnastika#page=1",
        documentSha256="25490ae7ba9267fcb85d8091f98b84dadb400d3ee2dbbf2615a2dfb0102e0bbf",
        parcel="68134.4360.349", position=[42.712378, 23.253632],
        controls={2025: (33, 34975078), 2026: (12, 6679070)},
    ),
    dict(
        id="institution-41", title="СДЯ № 41 „Ябълкова градина“ · терен на яслата",
        label="СДЯ № 41 „Ябълкова градина“",
        authority="Самостоятелна детска ясла № 41 „Ябълкова градина“", micro="1",
        org="Столична община · доклад до СОС", date=None,
        ref="Доклад СОА22-ВК66-2977, с. 2. Терен на планираното разширение при съществуващата ясла. СДЯ № 41 и ДГ № 101 са различни наредители.",
        url="https://council.sofia.bg/documents/20182/880994/%D0%A1%D0%9E%D0%9022-%D0%92%D0%9A66-2977-%D0%91%D0%B0%D1%80%D0%B1%D0%B0%D0%BB%D0%BE%D0%B2.pdf/71756000-b23f-4559-ac4e-d012f35d9365#page=2",
        secondary="https://www.sofia.bg/en/w/nov-korpus-k-m-41-sda-v-lulin-se-otvori-mesta-za-ose-4-grupi-deca",
        documentSha256="dc8eea2bc529d48716e5633309b0942009eea66f411d2b11346d4fee66062682",
        parcel="68134.4356.99", position=[42.727812, 23.256984],
        controls={2025: (13, 8296802), 2026: (11, 3143586)},
    ),
]


def fetch(url):
    return subprocess.check_output(["curl", "-fsSL", "--max-time", "40", url])


def verify(source, position):
    if sha256(fetch(source["url"])).hexdigest() != source["documentSha256"]:
        raise ValueError(f"{source['id']}: review the municipal document")
    feature, = json.loads(fetch(source["locationUrl"]))["features"]
    if (feature["properties"]["nationalcadastralref"] != source["parcel"]
            or feature["geometry"]["type"] != "Polygon"):
        raise ValueError("Check parcel identifier and geometry")
    # Centroid of one closed WGS84 ring. Shift the origin to keep precision.
    ring, = feature["geometry"]["coordinates"]
    if len(ring) < 4 or ring[0] != ring[-1]:
        raise ValueError("Check exterior ring")
    x0, y0 = ring[0]
    points = [(x-x0, y-y0) for x, y in ring]
    area = sx = sy = 0.0
    for (x, y), (a, b) in zip(points, points[1:]):
        weight = x*b - a*y
        area += weight
        sx += (x+a)*weight
        sy += (y+b)*weight
    if not area or [round(y0+sy/(3*area), 6), round(x0+sx/(3*area), 6)] != position:
        raise ValueError(f"{source['id']}: inspect changed parcel geometry")


def build(online):
    rows = json.loads((DATA / "payments.json").read_text(encoding="utf-8"), parse_float=Decimal)["rows"]
    sources = []
    used = set()
    for place in PLACES:
        source = place.copy()
        payer = source["authority"]
        micro = source.pop("micro")
        label = source.pop("label")
        position = source.pop("position")
        controls = source.pop("controls")
        records = [r for r in rows if r["scope"] == "school" and r["authority"] == payer]
        ids = sorted(r["id"] for r in records)
        if (len(set(ids)) != len(ids) or used.intersection(ids)
                or any(r["micro"] != micro or r["year"] not in controls
                       or r["currency"] != ("BGN" if r["year"] == 2025 else "EUR")
                       or not r["id"].startswith("p-") for r in records)):
            raise ValueError(f"Check payer or new period for {payer}")
        for year, expected in controls.items():
            amounts = [r["paid"] for r in records if r["year"] == year]
            if (len(amounts), sum(amounts)*100) != expected:
                raise ValueError(f"Review {year} SEBRA totals for {payer}")
        used.update(ids)
        source.update(
            accessed=REVIEWED, ids=ids, locationType="institution",
            landmark=position+[source["id"], label, micro],
            locationUrl=INSPIRE + urlencode(dict(
                where=f"nationalcadastralref IN ('{source['parcel']}')",
                outFields="nationalcadastralref", outSR=4326, f="geojson")),
        )
        source["ref"] += (f" Ориентир по центъра на ПИ {source['parcel']} от Кадастър INSPIRE."
                          " Показва институцията наредител. Мястото на изпълнение може да е друго.")
        if online:
            verify(source, position)
        sources.append(source)
    return json.dumps({"sources": sources}, ensure_ascii=False, indent=2) + "\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify-sources", action="store_true")
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    output = build(args.verify_sources)
    if args.write:
        OUT.write_text(output, encoding="utf-8")
    elif OUT.read_text(encoding="utf-8") != output:
        raise SystemExit("Check the differences, then regenerate with --write")
    print("Institution references verified", [(x["id"], len(x["ids"])) for x in json.loads(output)["sources"]])
