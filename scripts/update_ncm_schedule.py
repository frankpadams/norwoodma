#!/usr/bin/env python3
"""Publish NCM's Cablecast schedules for the coming week.

Cablecast renders its public guide with JavaScript, but embeds the actual
``scheduleItems`` JSON in the initial document. Reading that payload avoids a
browser dependency and lets one refresh publish several days at once.
"""
import datetime
import json
from pathlib import Path
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

TZ = ZoneInfo("America/New_York")
CHANNELS = {
    "community": {"site": 1, "url": "https://norwoodcommunitymedia.org/programs/site/community-1/broadcast/"},
    "government": {"site": 3, "url": "https://norwoodcommunitymedia.org/programs/site/government-3/broadcast/"},
    "schools": {"site": 2, "url": "https://norwoodcommunitymedia.org/programs/site/school-2/broadcast/"},
}
CABLECAST = "https://reflect-npa.cablecast.tv/internetchannel/?channel=1&site={site}&currentDay={date}"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; NorwoodmaSchedule/1.0)"}


def embedded_schedule(url):
    request = Request(url, headers=HEADERS)
    with urlopen(request, timeout=30) as response:
        document = response.read().decode("utf-8", "replace")
    marker = '"scheduleItems":'
    start = document.find(marker)
    if start < 0:
        raise RuntimeError("Cablecast page did not include scheduleItems")
    value, _ = json.JSONDecoder().raw_decode(document[start + len(marker):])
    if not isinstance(value, list):
        raise RuntimeError("Cablecast scheduleItems was not an array")
    return value


def schedule_for_day(site, day):
    url = CABLECAST.format(site=site, date=day.isoformat())
    slots = []
    for item in embedded_schedule(url):
        stamp = str(item.get("runDateTime") or "")
        if not stamp.startswith(day.isoformat()):
            continue
        try:
            time = datetime.datetime.fromisoformat(stamp).astimezone(TZ).time()
        except ValueError:
            continue
        title = str(item.get("title") or "").strip()
        if title:
            slots.append({"minute": time.hour * 60 + time.minute, "title": title})
    unique = {}
    for slot in sorted(slots, key=lambda s: s["minute"]):
        unique.setdefault(slot["minute"], slot)
    return list(unique.values()), url


def main():
    now = datetime.datetime.now(TZ)
    start_day = now.date()
    path = Path("data/ncm-now-playing.json")
    try:
        previous = json.loads(path.read_text())
    except (OSError, ValueError):
        previous = {}

    days = {}
    # NCM publishes ahead. Keeping a week prevents a daily midnight gap if
    # GitHub runs a scheduled workflow later than requested.
    for offset in range(8):
        day = start_day + datetime.timedelta(days=offset)
        key = day.isoformat()
        output = {"updated_at": now.isoformat(), "date": key, "timezone": "America/New_York", "channels": {}}
        prior = previous.get("days", {}).get(key, {})
        for channel, info in CHANNELS.items():
            entry = {"status": "unavailable", "title": None, "url": info["url"], "slots": []}
            try:
                slots, source = schedule_for_day(info["site"], day)
                if slots:
                    entry.update(status="scheduled", slots=slots, source=source)
                    if day == start_day:
                        current_minutes = now.hour * 60 + now.minute
                        current = [slot for slot in slots if slot["minute"] <= current_minutes]
                        entry["title"] = current[-1]["title"] if current else slots[0]["title"]
            except Exception as exc:
                print(f"{channel} {key}: {str(exc)[:160]}")
            if entry["status"] != "scheduled" and prior.get("channels", {}).get(channel, {}).get("slots"):
                entry = prior["channels"][channel]
            output["channels"][channel] = entry
        days[key] = output

    output = {**days[start_day.isoformat()], "days": days}
    path.write_text(json.dumps(output, indent=2) + "\n")
    print({day: {name: len(data["channels"][name]["slots"]) for name in CHANNELS} for day, data in days.items()})


if __name__ == "__main__":
    main()
