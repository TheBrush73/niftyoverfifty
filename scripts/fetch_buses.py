"""Build data/buses.json: scheduled departures from Rush Main Street for the next 8 days.

Source: NTA GTFS timetables (Dublin Bus + Go-Ahead Ireland), CC BY 4.0,
https://www.transportforireland.ie/transitData/PT_Data.html
Runs daily on GitHub Actions (see .github/workflows/buses.yml).
"""
import csv
import io
import json
import sys
import urllib.request
import zipfile
from datetime import date, datetime, timedelta, timezone

OUT = sys.argv[1] if len(sys.argv) > 1 else "data/buses.json"
FEEDS = [
    "https://www.transportforireland.ie/transitData/Data/GTFS_Dublin_Bus.zip",
    "https://www.transportforireland.ie/transitData/Data/GTFS_GoAhead.zip",
]
# Rush Main Street: towards Dublin/Airport, and towards Skerries/Balbriggan
STOPS = {
    "8240DB003837": "dublin",
    "8240DB003778": "north",
    "8240DB007690": "north",
}
STOP_CODES = {"3837": "dublin", "3778": "north", "7690": "north"}
DAYS = 8


def rows(z, name):
    with z.open(name) as f:
        yield from csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig"))


def process(url, result, today):
    print("downloading", url)
    req = urllib.request.Request(url, headers={"User-Agent": "niftyoverfifty.ie"})
    with urllib.request.urlopen(req, timeout=300) as r:
        z = zipfile.ZipFile(io.BytesIO(r.read()))

    stop_dir = {}
    for s in rows(z, "stops.txt"):
        d = STOPS.get(s["stop_id"]) or STOP_CODES.get((s.get("stop_code") or "").strip())
        if d:
            stop_dir[s["stop_id"]] = d
    print("  stops found:", stop_dir)
    if not stop_dir:
        return

    hits = {}  # trip_id -> (direction, departure_time, stop_headsign)
    for st in rows(z, "stop_times.txt"):
        d = stop_dir.get(st["stop_id"])
        if d:
            hits[st["trip_id"]] = (d, st["departure_time"], st.get("stop_headsign") or "")
    print("  stop_times hits:", len(hits))

    routes = {r["route_id"]: r.get("route_short_name") or "" for r in rows(z, "routes.txt")}
    trips = {}
    for t in rows(z, "trips.txt"):
        if t["trip_id"] in hits:
            trips[t["trip_id"]] = (t["service_id"], routes.get(t["route_id"], ""), t.get("trip_headsign") or "")

    # Which service_ids run on which dates
    window = [today + timedelta(days=i) for i in range(DAYS)]
    runs = {day: set() for day in window}
    names = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
    if "calendar.txt" in z.namelist():
        for c in rows(z, "calendar.txt"):
            start = datetime.strptime(c["start_date"], "%Y%m%d").date()
            end = datetime.strptime(c["end_date"], "%Y%m%d").date()
            for day in window:
                if start <= day <= end and c[names[day.weekday()]] == "1":
                    runs[day].add(c["service_id"])
    if "calendar_dates.txt" in z.namelist():
        for c in rows(z, "calendar_dates.txt"):
            day = datetime.strptime(c["date"], "%Y%m%d").date()
            if day in runs:
                if c["exception_type"] == "1":
                    runs[day].add(c["service_id"])
                else:
                    runs[day].discard(c["service_id"])

    for trip_id, (direction, dep, stop_hs) in hits.items():
        if trip_id not in trips:
            continue
        service, route, headsign = trips[trip_id]
        h, m = int(dep[:2]), int(dep[3:5])
        for day in window:
            if service in runs[day]:
                when = datetime(day.year, day.month, day.day) + timedelta(hours=h, minutes=m)
                result[direction].append([when.strftime("%Y-%m-%dT%H:%M"), route, (stop_hs or headsign).strip()])


def main():
    today = datetime.now(timezone.utc).date()
    result = {"dublin": [], "north": []}
    for url in FEEDS:
        try:
            process(url, result, today)
        except Exception as e:
            print("  FAILED", url, repr(e))
    for k in result:
        result[k] = sorted(set(tuple(x) for x in result[k]))
        print(k, len(result[k]), "departures")
    if not result["dublin"] and not result["north"]:
        print("No departures found; leaving existing file alone")
        sys.exit(1)
    out = {"updated": today.isoformat(), "dublin": result["dublin"], "north": result["north"]}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", OUT)


main()
