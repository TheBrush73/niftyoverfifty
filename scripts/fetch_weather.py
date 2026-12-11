"""Fetch weather for the website and save it as data/weather.json.

Runs on GitHub Actions every 30 minutes (see .github/workflows/deploy.yml).
- Warnings: Met Éireann open data (national feed), kept if they cover Dublin (EI07).
- Forecast: Open-Meteo, for Rush (CC BY 4.0).
If a source fails, the rest still gets written so the site never breaks.
"""
import json
import sys
import urllib.request
from datetime import datetime, timezone

OUT = sys.argv[1] if len(sys.argv) > 1 else "data/weather.json"
UA = {"User-Agent": "niftyoverfifty.ie weather widget"}

WARNINGS_URL = "https://www.met.ie/Open_Data/json/warning_IRELAND.json"
DUBLIN = "EI07"  # Met Éireann region code for county Dublin
FORECAST_URL = (
    "https://api.open-meteo.com/v1/forecast?latitude=53.522&longitude=-6.093"
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,"
    "precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max"
    "&timezone=Europe%2FDublin&forecast_days=4&wind_speed_unit=kmh"
)


def get_json(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        raw = r.read().decode("utf-8").strip()
    return json.loads(raw) if raw else []


def level_of(w):
    text = " ".join(str(w.get(k, "")) for k in ("level", "awarenessLevel", "headline", "severity")).lower()
    for colour in ("red", "orange", "yellow"):
        if colour in text:
            return colour
    return "yellow"


def warnings():
    data = get_json(WARNINGS_URL)
    if isinstance(data, dict):
        data = data.get("warnings") or [data]
    out = []
    for w in data or []:
        if not isinstance(w, dict):
            continue
        print("  warning keys:", sorted(w.keys()), "regions:", w.get("regions"))
        regions = w.get("regions") or []
        if isinstance(regions, str):
            regions = [regions]
        text = (str(w.get("headline", "")) + " " + str(w.get("description", ""))).lower()
        nationwide = "ireland" in text and "small craft" not in text and "gale" not in text
        if DUBLIN not in regions and "dublin" not in text and not nationwide:
            continue
        out.append({
            "level": level_of(w),
            "type": w.get("type") or w.get("awarenessType") or "",
            "headline": w.get("headline") or "",
            "description": w.get("description") or "",
            "onset": w.get("onset") or "",
            "expiry": w.get("expiry") or "",
        })
    order = {"red": 0, "orange": 1, "yellow": 2}
    return sorted(out, key=lambda x: order.get(x["level"], 3))


def forecast():
    d = get_json(FORECAST_URL)["daily"]
    days = []
    for i, date in enumerate(d["time"]):
        days.append({
            "date": date,
            "code": d["weather_code"][i],
            "max": d["temperature_2m_max"][i],
            "min": d["temperature_2m_min"][i],
            "rain": d["precipitation_probability_max"][i],
            "wind": d["wind_speed_10m_max"][i],
            "gust": d["wind_gusts_10m_max"][i],
        })
    return days


result = {"updated": datetime.now(timezone.utc).isoformat(timespec="minutes")}
for name, fn in (("warnings", warnings), ("forecast", forecast)):
    try:
        result[name] = fn()
        print(f"{name}: ok ({len(result[name])})")
    except Exception as e:  # keep going; the page copes with missing parts
        print(f"{name}: FAILED {e!r}")
        result[name] = None

with open(OUT, "w", encoding="utf-8") as f:
    json.dump(result, f, ensure_ascii=False, indent=1)
print("wrote", OUT)
