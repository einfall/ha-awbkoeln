from collections import Counter
from datetime import date, timedelta
import re

DOMAIN = "awb_koeln"
BINS = {"grey": "Restmüll", "brown": "Bio", "blue": "Papier", "wertstoff": "Wertstoff"}


async def fetch(session, path, **params):
    async with session.get("https://www.awbkoeln.de/api/" + path,
                           params=dict(params, form="json"), timeout=20) as response:
        response.raise_for_status()
        result = await response.json(content_type=None)
        if not isinstance(result, dict) or not isinstance(result.get("data"), list):
            raise ValueError("Ungültige AWB-Antwort")
        if result.get("blacklisted"):
            raise ValueError("Adresse gesperrt")
        return result["data"]


async def lookup(session, line):
    match = re.fullmatch(r"(.+?)\s+(\d+)\s*([a-zA-Z]?)", line)
    if not match:
        return {}
    street, number, suffix = match.groups()
    rows = await fetch(session, "streets", street_name=street.strip().lower(),
                       building_number=number, building_number_addition=suffix.lower())
    choices = {}
    for row in rows:
        house = str(row["building_number"])
        if house.replace(" ", "").lower() != number + suffix.lower():
            continue
        code = str(row["street_code"])
        key = code + "_" + house.lower()
        label = f"{row['street_name']} {house}, {row['zipcode']} Köln-{row['district']}"
        choices[key] = dict(key=key, label=label, code=code, house=house)
    return choices


async def schedule(session, address, year):
    rows = await fetch(session, "calendar", street_code=address["code"],
                       building_number=address["house"], start_year=year,
                       end_year=year, start_month=1, end_month=12)
    return {(date(int(r["year"]), int(r["month"]), int(r["day"])), str(r["type"]))
            for r in rows if int(r["year"]) == year}


def events(rows):
    result = []
    for day, kind in sorted(rows):
        neighbors = Counter(d.weekday() for d, k in rows
                            if k == kind and 0 < abs((d-day).days) <= 84)
        note = ""
        if neighbors:
            weekday, count = neighbors.most_common(1)[0]
            delta = (weekday - day.weekday() + 3) % 7 - 3
            normal = day + timedelta(days=delta)
            if (count >= 3 and count >= 0.65 * sum(neighbors.values())
                    and delta and (normal, kind) not in rows):
                direction = "vorverlegt" if delta > 0 else "verschoben"
                note = f"vermutlich {direction} vom {normal:%d.%m.%Y}"
        result.append((day, kind, note))
    return result


def countdown(days):
    return {0: "Heute", 1: "Morgen"}.get(days, f"In {days} Tagen")


def title(item):
    _, kind, note = item
    return BINS.get(kind, kind) + (" – " + note if note else "")
