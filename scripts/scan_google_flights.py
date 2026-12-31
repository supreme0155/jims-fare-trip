#!/usr/bin/env python3
"""
Jim's fare trip — 每日自動掃描 Google Flights 真實票價（使用 fast-flights，全免費）
用法：
  pip install fast-flights
  python scripts/scan_google_flights.py
  python scripts/scan_google_flights.py --origins TPE,KHH --dests BKK,HAN,NRT --months 6
"""

from __future__ import annotations

import argparse
import calendar
import datetime as dt
import json
import os
import re
import time
import urllib.parse
from pathlib import Path

# 相容 fast-flights 新版 (FlightQuery / create_query) 與舊版 (FlightData / create_filter)
try:
    from fast_flights import FlightQuery as _FlightLeg, Passengers, create_query as _create_query, get_flights
    _API_MODE = "v2"
except ImportError:
    from fast_flights import FlightData as _FlightLeg, Passengers, create_filter as _create_query, get_flights
    _API_MODE = "v1"

DEFAULT_ORIGINS = ["TPE", "KHH", "RMQ"]
DEFAULT_DESTS = [
    "BKK", "CNX",           # 泰國
    "NRT", "KIX", "OKA", "FUK",  # 日本
    "ICN", "PUS",           # 韓國
    "SGN", "HAN", "DAD",    # 越南
    "HKG", "MFM",           # 港澳
    "SIN", "KUL",           # 新馬
    "PVG",                  # 中國大陸
]

# 常見廉航關鍵字／代碼（同時涵蓋英文與中文名稱）
LCC_KEYWORDS = (
    "vietjet", "越捷", "airasia", "亞航", "亞洲航空", "tigerair", "台灣虎航", "虎航",
    "thai lion", "泰獅", "lion air", "peach", "樂桃", "jetstar", "捷星", "zipair",
    "scoot", "酷航", "hk express", "香港快運", "greater bay", "大灣區", "jeju air", "濟州航空",
    "t'way", "tway", "德威", "jin air", "真航空", "air busan", "釜山航空", "eastar", "易斯達",
    "air seoul", "首爾航空", "cebu pacific", "宿霧太平洋", "nok air", "皇雀", "spring airlines", "春秋",
    "9 air", "九元", "starflyer", "星悅", "aero k", "可依",
)

AIRLINE_ZH_MAP = {
    "EVA Air": "長榮航空",
    "China Airlines": "中華航空",
    "STARLUX Airlines": "星宇航空",
    "Tigerair Taiwan": "台灣虎航",
    "Cathay Pacific": "國泰航空",
    "Hong Kong Airlines": "香港航空",
    "HK Express": "香港快運",
    "Greater Bay Airlines": "大灣區航空",
    "Air Macau": "澳門航空",
    "Thai Airways": "泰國航空",
    "Thai AirAsia": "泰國亞航",
    "Thai Vietjet Air": "泰越捷航空",
    "Thai Lion Air": "泰獅航",
    "Bangkok Airways": "曼谷航空",
    "Nok Air": "皇雀航空",
    "Vietjet Air": "越捷航空",
    "VietJet Air": "越捷航空",
    "Vietnam Airlines": "越南航空",
    "Bamboo Airways": "越竹航空",
    "AirAsia": "亞洲航空",
    "AirAsia X": "亞航 X",
    "Malaysia Airlines": "馬來西亞航空",
    "Batik Air": "峇迪航空",
    "Scoot": "酷航",
    "Singapore Airlines": "新加坡航空",
    "Philippine Airlines": "菲律賓航空",
    "Cebu Pacific": "宿霧太平洋航空",
    "JAL": "日本航空",
    "Japan Airlines": "日本航空",
    "ANA": "全日空",
    "Peach": "樂桃航空",
    "Jetstar Japan": "捷星日本",
    "ZIPAIR": "ZIPAIR",
    "Korean Air": "大韓航空",
    "Asiana Airlines": "韓亞航空",
    "Jeju Air": "濟州航空",
    "T'way Air": "德威航空",
    "Jin Air": "真航空",
    "Air Busan": "釜山航空",
    "Eastar Jet": "易斯達航空",
    "China Eastern": "中國東方航空",
    "China Southern": "中國南方航空",
    "Air China": "中國國際航空",
    "Spring Airlines": "春秋航空",
    "Juneyao Air": "吉祥航空",
}

WEEKDAYS_ZH = ["一", "二", "三", "四", "五", "六", "日"]


def parse_price(raw_price) -> int:
    if isinstance(raw_price, (int, float)):
        return int(round(raw_price))
    digits = re.sub(r"[^\d]", "", str(raw_price or ""))
    return int(digits) if digits else 0


def is_lcc(airline_name: str) -> bool:
    low = (airline_name or "").lower()
    return any(k in low for k in LCC_KEYWORDS)


def to_zh_airline(name: str) -> str:
    if not name:
        return "綜合航空"
    for en, zh in AIRLINE_ZH_MAP.items():
        if en.lower() == name.lower():
            return zh
    for en, zh in AIRLINE_ZH_MAP.items():
        if en.lower() in name.lower():
            return zh
    return name


def fmt_date_label(d: dt.date) -> str:
    return f"{d.month}/{d.day}（{WEEKDAYS_ZH[d.weekday()]}）"


def calc_leave_days(start: dt.date, end: dt.date) -> tuple[int, int, bool]:
    trip_days = max(1, (end - start).days + 1)
    workdays = 0
    for i in range(trip_days):
        cur = start + dt.timedelta(days=i)
        if cur.weekday() < 5:  # 週一～週五
            workdays += 1
    weekend = start.weekday() in (3, 4, 5) and trip_days <= 5
    return trip_days, workdays, weekend


def build_google_flights_url(origin: str, dest: str, dep: dt.date, ret: dt.date) -> str:
    q = f"Flights to {dest} from {origin} on {dep.isoformat()} through {ret.isoformat()}"
    return f"https://www.google.com/travel/flights?q={urllib.parse.quote(q)}&curr=TWD&hl=zh-TW"


def sample_dates_for_month(year: int, month: int, today: dt.date) -> list[tuple[dt.date, dt.date]]:
    """每個月挑選 2 組具代表性的 5 天 4 夜來回日期（1 組週五出發週末團、1 組週三平日出發）"""
    last_day = calendar.monthrange(year, month)[1]
    min_start = today + dt.timedelta(days=7)
    pairs: list[tuple[dt.date, dt.date]] = []

    # 找該月中後段的週三（平日便宜票代表）
    for day in (10, 11, 12, 13, 14, 15, 16):
        if day > last_day:
            break
        d = dt.date(year, month, day)
        if d.weekday() == 2 and d >= min_start:
            pairs.append((d, d + dt.timedelta(days=4)))
            break

    # 找該月週五（週末出國代表）
    for day in range(17, min(last_day, 26)):
        d = dt.date(year, month, day)
        if d.weekday() == 4 and d >= min_start:
            pairs.append((d, d + dt.timedelta(days=4)))
            break

    # 若本月日期已接近月底無法取到上述兩組，補一組可行日期
    if not pairs:
        candidate = max(dt.date(year, month, 1), min_start)
        if candidate.month == month and candidate.day <= last_day - 4:
            pairs.append((candidate, candidate + dt.timedelta(days=4)))

    return pairs


import inspect
import traceback
from itertools import chain

try:
    from fast_flights.fetcher import fetch_flights_html as _fetch_flights_html
except Exception:
    _fetch_flights_html = None

try:
    from selectolax.lexbor import LexborHTMLParser as _HTMLParser
except Exception:
    _HTMLParser = None


def _tolerant_parse_ds1(html: str, debug: bool = False) -> list[dict]:
    """容錯解析 Google Flights <script class='ds:1'> JSON，避開 fast-flights 3.1.0 payload[7] 越界 Bug"""
    if not html or _HTMLParser is None:
        return []
    parser = _HTMLParser(html)
    script = parser.css_first(r"script.ds\:1")
    if script is None:
        if debug:
            print(f"  [debug] no script.ds:1 found (html len={len(html)})")
        return []
    js = script.text() or ""
    if "data:" not in js:
        return []
    data = js.split("data:", 1)[1].rsplit(",", 1)[0]
    if data.endswith("errorHasStatus: true"):
        return []
    payload = json.loads(data)
    if not isinstance(payload, list) or len(payload) < 3:
        if debug:
            print(f"  [debug] unexpected payload len={len(payload) if isinstance(payload, list) else type(payload)}")
        return []

    groups = []
    for section in payload[2:4]:
        if isinstance(section, list) and len(section) > 0 and isinstance(section[0], list):
            groups.append(section[0])

    rows: list[dict] = []
    for k in chain.from_iterable(groups):
        try:
            flight = k[0]
            fare = k[1][0] if (len(k) > 1 and isinstance(k[1], list) and len(k[1]) > 0) else []
            price = fare[1] if (isinstance(fare, list) and len(fare) > 1) else None
            price_int = parse_price(price)
            if price_int <= 0:
                continue
            airlines = flight[1] if (isinstance(flight, list) and len(flight) > 1) else []
            segs = flight[2] if (isinstance(flight, list) and len(flight) > 2 and isinstance(flight[2], list)) else []
            stops = max(0, len(segs) - 1)
            rows.append({
                "price": price_int,
                "airlines": airlines,
                "stops": stops,
            })
        except Exception:
            continue

    if debug and not rows:
        print(f"  [debug] payload len={len(payload)}, sections={len(groups)}, rows=0")
    return rows


def fetch_route_date(origin: str, dest: str, dep: dt.date, ret: dt.date, debug: bool = False) -> list[dict]:
    leg_out = _FlightLeg(date=dep.isoformat(), from_airport=origin, to_airport=dest)
    leg_ret = _FlightLeg(date=ret.isoformat(), from_airport=dest, to_airport=origin)
    pax = Passengers(adults=1, children=0, infants_in_seat=0, infants_on_lap=0)

    raw_rows: list[dict] = []
    if _API_MODE == "v2":
        q = _create_query(
            flights=[leg_out, leg_ret],
            trip="round-trip",
            seat="economy",
            passengers=pax,
            currency="TWD",
        )
        if _fetch_flights_html is not None:
            html = _fetch_flights_html(q)
            raw_rows = _tolerant_parse_ds1(html, debug=debug)
        else:
            res = get_flights(q)
            for item in (list(res) if res is not None else []):
                raw_rows.append({
                    "price": parse_price(getattr(item, "price", 0)),
                    "airlines": getattr(item, "airlines", None) or getattr(item, "name", ""),
                    "stops": getattr(item, "stops", 0),
                })
    else:
        f = _create_query(
            flight_data=[leg_out, leg_ret],
            trip="round-trip",
            seat="economy",
            passengers=pax,
            currency="TWD",
        )
        res = get_flights(f)
        for item in (list(res) if res is not None else []):
            raw_rows.append({
                "price": parse_price(getattr(item, "price", 0)),
                "airlines": getattr(item, "airlines", None) or getattr(item, "name", ""),
                "stops": getattr(item, "stops", 0),
            })

    parsed: list[dict] = []
    seen_carrier_types: set[str] = set()

    for item in raw_rows[:12]:
        price = parse_price(item.get("price", 0))
        if price <= 0:
            continue

        airlines_attr = item.get("airlines", "")
        if isinstance(airlines_attr, list):
            raw_airline = str(airlines_attr[0]) if airlines_attr else ""
        else:
            raw_airline = str(airlines_attr or "")

        airline_zh = to_zh_airline(raw_airline)
        carrier_type = "lcc" if is_lcc(f"{raw_airline} {airline_zh}") else "fsc"

        # 同一組日期各保留最便宜的一筆 LCC 與一筆 FSC
        if carrier_type in seen_carrier_types:
            continue
        seen_carrier_types.add(carrier_type)

        stops_val = item.get("stops", 0)
        try:
            stops = int(stops_val) if str(stops_val).isdigit() else (0 if "nonstop" in str(stops_val).lower() else 1)
        except Exception:
            stops = 0

        trip_days, leave_days, weekend = calc_leave_days(dep, ret)
        parsed.append({
            "origin": origin,
            "destination": dest,
            "airlineCode": "",
            "airline": airline_zh,
            "carrierType": carrier_type,
            "price": price,
            "departISO": dep.isoformat(),
            "returnISO": ret.isoformat(),
            "departLabel": fmt_date_label(dep),
            "returnLabel": fmt_date_label(ret),
            "month": dep.month,
            "tripDays": trip_days,
            "leaveDays": leave_days,
            "weekend": weekend,
            "stops": stops,
            "stopLabel": "直飛" if stops == 0 else f"轉機 {stops} 次",
            "link": build_google_flights_url(origin, dest, dep, ret),
        })

    return parsed


def main() -> None:
    parser = argparse.ArgumentParser(description="掃描 Google Flights 未來數月最低價")
    parser.add_argument("--origins", default=",".join(DEFAULT_ORIGINS))
    parser.add_argument("--dests", default=",".join(DEFAULT_DESTS))
    parser.add_argument("--months", type=int, default=6)
    parser.add_argument("--sleep", type=float, default=1.2, help="每次查詢間隔秒數，避免觸發限流")
    parser.add_argument("--debug", action="store_true", help="印出詳細除錯訊息與 traceback")
    args = parser.parse_args()

    origins = [x.strip().upper() for x in args.origins.split(",") if x.strip()]
    dests = [x.strip().upper() for x in args.dests.split(",") if x.strip()]
    today = dt.date.today()

    month_list: list[tuple[int, int]] = []
    for offset in range(args.months):
        y = today.year + (today.month - 1 + offset) // 12
        m = ((today.month - 1 + offset) % 12) + 1
        month_list.append((y, m))

    all_deals: list[dict] = []
    errors = 0
    total_queries = 0

    print(f"[scan] fast-flights mode={_API_MODE} | origins={origins} | dests={len(dests)} | months={month_list}")

    for origin in origins:
        for dest in dests:
            if origin == dest:
                continue
            for y, m in month_list:
                for dep, ret in sample_dates_for_month(y, m, today):
                    total_queries += 1
                    try:
                        found = fetch_route_date(origin, dest, dep, ret, debug=args.debug)
                        all_deals.extend(found)
                        if found:
                            low = min(d["price"] for d in found)
                            print(f"  OK {origin}->{dest} {dep}..{ret} ({len(found)} deals, low NT${low:,})")
                    except Exception as exc:
                        errors += 1
                        print(f"  ERR {origin}->{dest} {dep}: {exc}")
                        if args.debug:
                            traceback.print_exc()
                    time.sleep(args.sleep)

    # 依「出發地 + 目的地 + 航空類型」計算均價與低於均價折扣 %
    groups: dict[tuple[str, str, str], list[int]] = {}
    for d in all_deals:
        key = (d["origin"], d["destination"], d["carrierType"])
        groups.setdefault(key, []).append(d["price"])

    for idx, d in enumerate(all_deals):
        key = (d["origin"], d["destination"], d["carrierType"])
        prices = groups.get(key, [d["price"]])
        avg = max(d["price"], round(sum(prices) / len(prices)))
        pct = round(((avg - d["price"]) / avg) * 100) if avg > d["price"] else 0
        d["id"] = f"gf-{d['origin']}-{d['destination']}-{d['departISO']}-{d['carrierType']}-{idx}"
        d["avgPrice"] = avg
        d["discountPct"] = pct

    all_deals.sort(key=lambda x: (x["origin"], x["destination"], x["price"], x["departISO"]))

    payload = {
        "source": "google-flights",
        "updated": dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z"),
        "scannedRoutes": sorted({f"{d['origin']}-{d['destination']}" for d in all_deals}),
        "totalQueries": total_queries,
        "errors": errors,
        "totalDeals": len(all_deals),
        "deals": all_deals,
    }

    root = Path(__file__).resolve().parent.parent
    out_paths = [
        root / "data" / "google-flights-deals.json",
        root / "dist-public" / "jimsfaretrip" / "data" / "google-flights-deals.json",
    ]
    for p in out_paths:
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"[saved] {p} ({len(all_deals)} deals)")


if __name__ == "__main__":
    main()
