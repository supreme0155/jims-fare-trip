#!/usr/bin/env python3
"""
Jim's fare trip — 方案 2 混合模式：SerpApi Google Flights 定期掃描（高雄出發・日韓優先）
預設：KHH -> NRT, KIX, OKA, FUK, ICN, PUS（6 條日韓熱門航線）× 未來 3 個月（每月 1 組週五出發 5 天 4 夜）= 18 次查詢
每週掃描 2 次（週一、週四 06:00 UTC+8），每月約消耗 144～162 次額度，保留約 90～100 次免費額度給即時按需查詢。

用法：
  SERPAPI_KEY=xxx python scripts/scan_google_flights.py
  SERPAPI_KEY=xxx python scripts/scan_google_flights.py --origins KHH --dests NRT,KIX,OKA,FUK,ICN,PUS --months 3
"""

from __future__ import annotations

import argparse
import calendar
import datetime as dt
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

DEFAULT_ORIGINS = ["KHH"]
# 高雄出發・日韓優先（6 大熱門航線）
DEFAULT_DESTS = ["NRT", "KIX", "OKA", "FUK", "ICN", "PUS"]

LCC_CODES = {
    "IT", "UO", "HB", "FD", "VZ", "SL", "DD", "MM", "GK", "ZG", "7G",
    "7C", "TW", "LJ", "BX", "ZE", "RS", "RF",
    "VJ", "9G", "AK", "D7", "TR", "Z2", "5J", "QZ", "9C", "AQ", "JQ",
}

LCC_KEYWORDS = (
    "vietjet", "越捷", "airasia", "亞航", "亞洲航空", "tigerair", "台灣虎航", "虎航",
    "thai lion", "泰獅", "lion air", "peach", "樂桃", "jetstar", "捷星", "zipair",
    "scoot", "酷航", "hk express", "香港快運", "greater bay", "大灣區", "jeju air", "濟州航空",
    "t'way", "tway", "德威", "jin air", "真航空", "air busan", "釜山航空", "eastar", "易斯達",
    "air seoul", "首爾航空", "cebu pacific", "宿霧太平洋", "nok air", "皇雀", "spring airlines", "春秋",
    "9 air", "九元", "starflyer", "星悅", "aero k", "可依",
)

AIRLINE_NAMES = {
    "BR": "長榮航空", "CI": "中華航空", "JX": "星宇航空", "IT": "台灣虎航", "B7": "立榮航空", "AE": "華信航空",
    "CX": "國泰航空", "HX": "香港航空", "UO": "香港快運", "HB": "大灣區航空", "NX": "澳門航空",
    "TG": "泰國航空", "FD": "泰國亞航", "VZ": "泰越捷航空", "SL": "泰獅航", "PG": "曼谷航空", "DD": "皇雀航空",
    "JL": "日本航空", "NH": "全日空", "MM": "樂桃航空", "GK": "捷星日本", "ZG": "ZIPAIR", "7G": "星悅航空",
    "KE": "大韓航空", "OZ": "韓亞航空", "7C": "濟州航空", "TW": "德威航空", "LJ": "真航空",
    "BX": "釜山航空", "ZE": "易斯達航空", "RS": "首爾航空", "RF": "可依航空",
    "VJ": "越捷航空", "VN": "越南航空", "QH": "越竹航空", "AK": "亞洲航空", "TR": "酷航", "SQ": "新加坡航空",
}

WEEKDAYS_ZH = ["一", "二", "三", "四", "五", "六", "日"]


def fmt_date_label(d: dt.date) -> str:
    return f"{d.month}/{d.day}（{WEEKDAYS_ZH[d.weekday()]}）"


def calc_leave_days(start: dt.date, end: dt.date) -> tuple[int, int, bool]:
    trip_days = max(1, (end - start).days + 1)
    workdays = sum(1 for i in range(trip_days) if (start + dt.timedelta(days=i)).weekday() < 5)
    weekend = start.weekday() in (3, 4, 5) and trip_days <= 5
    return trip_days, workdays, weekend


def pick_month_pair(year: int, month: int, today: dt.date) -> tuple[dt.date, dt.date] | None:
    """每月挑選 1 組具代表性的週五出發 5 天 4 夜來回日期（兼顧週末出國與節省額度）"""
    last_day = calendar.monthrange(year, month)[1]
    min_start = today + dt.timedelta(days=7)

    for day in range(17, min(last_day - 4, 25) + 1):
        d = dt.date(year, month, day)
        if d.weekday() == 4 and d >= min_start:  # 週五
            return (d, d + dt.timedelta(days=4))

    for day in range(1, last_day - 4 + 1):
        d = dt.date(year, month, day)
        if d.weekday() == 4 and d >= min_start:
            return (d, d + dt.timedelta(days=4))

    cand = max(dt.date(year, month, 1), min_start)
    if cand.month == month and cand.day <= last_day - 4:
        return (cand, cand + dt.timedelta(days=4))
    return None


def is_lcc(code: str, raw_name: str) -> bool:
    if code in LCC_CODES:
        return True
    low = (raw_name or "").lower()
    return any(k in low for k in LCC_KEYWORDS)


def query_serpapi(origin: str, dest: str, dep: dt.date, ret: dt.date, api_key: str) -> list[dict]:
    params = urllib.parse.urlencode({
        "engine": "google_flights",
        "departure_id": origin,
        "arrival_id": dest,
        "outbound_date": dep.isoformat(),
        "return_date": ret.isoformat(),
        "currency": "TWD",
        "hl": "zh-tw",
        "gl": "tw",
        "type": "1",
        "api_key": api_key,
    })
    url = f"https://serpapi.com/search.json?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": "JimsFareTripScanner/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    if data.get("error"):
        raise RuntimeError(str(data["error"]))

    best = data.get("best_flights") or []
    other = data.get("other_flights") or []
    combined = list(best) + list(other)
    gf_url = (data.get("search_metadata") or {}).get("google_flights_url") or (
        f"https://www.google.com/travel/flights?q={urllib.parse.quote(f'Flights from {origin} to {dest} on {dep.isoformat()} through {ret.isoformat()}')}&curr=TWD&hl=zh-TW"
    )

    trip_days, leave_days, weekend = calc_leave_days(dep, ret)
    out: list[dict] = []

    for idx, f in enumerate(combined[:12]):
        price = int(round(float(f.get("price") or 0)))
        if price <= 0:
            continue
        legs = f.get("flights") or []
        first_leg = legs[0] if legs else {}
        flight_no = str(first_leg.get("flight_number") or "").strip()
        code = (flight_no.split()[0].upper() if flight_no else "")
        raw_airline = str(first_leg.get("airline") or "").strip()
        airline_zh = AIRLINE_NAMES.get(code) or raw_airline or code or "綜合航空"
        carrier_type = "lcc" if is_lcc(code, f"{raw_airline} {airline_zh}") else "fsc"
        stops = max(0, len(legs) - 1)

        out.append({
            "origin": origin,
            "destination": dest,
            "airlineCode": code,
            "airline": f"{airline_zh} ({flight_no})" if flight_no else airline_zh,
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
            "link": gf_url,
        })

    return out


def main() -> None:
    parser = argparse.ArgumentParser(description="SerpApi Google Flights 定期掃描（高雄出發・日韓優先）")
    parser.add_argument("--origins", default=",".join(DEFAULT_ORIGINS))
    parser.add_argument("--dests", default=",".join(DEFAULT_DESTS))
    parser.add_argument("--months", type=int, default=3, help="掃描未來幾個月（從下個月起算，預設 3 個月涵蓋 1～3 月）")
    parser.add_argument("--sleep", type=float, default=0.6)
    args = parser.parse_args()

    api_key = os.environ.get("SERPAPI_KEY", "").strip()
    if not api_key:
        print("ERROR: SERPAPI_KEY environment variable is required.", file=sys.stderr)
        sys.exit(1)

    origins = [x.strip().upper() for x in args.origins.split(",") if x.strip()]
    dests = [x.strip().upper() for x in args.dests.split(",") if x.strip()]
    today = dt.date.today()

    # 若今日已接近月底（>= 24 號），直接從下個月開始掃（確保涵蓋 1月、2月、3月）
    start_offset = 1 if today.day >= 24 else 0
    month_list: list[tuple[int, int]] = []
    for i in range(args.months):
        offset = start_offset + i
        y = today.year + (today.month - 1 + offset) // 12
        m = ((today.month - 1 + offset) % 12) + 1
        month_list.append((y, m))

    all_deals: list[dict] = []
    errors = 0
    total_queries = 0

    print(f"[serpapi-scan] origins={origins} | dests={dests} | months={month_list}")

    for origin in origins:
        for dest in dests:
            if origin == dest:
                continue
            for y, m in month_list:
                pair = pick_month_pair(y, m, today)
                if not pair:
                    continue
                dep, ret = pair
                total_queries += 1
                try:
                    found = query_serpapi(origin, dest, dep, ret, api_key)
                    all_deals.extend(found)
                    if found:
                        low = min(d["price"] for d in found)
                        print(f"  OK {origin}->{dest} {dep}..{ret} ({len(found)} deals, low NT${low:,})")
                    else:
                        print(f"  EMPTY {origin}->{dest} {dep}..{ret}")
                except Exception as exc:
                    errors += 1
                    print(f"  ERR {origin}->{dest} {dep}: {exc}")
                time.sleep(args.sleep)

    # 計算各「航線 + 航空類型」均價與折扣幅度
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
        "source": "serpapi-google-flights-scheduled",
        "updated": dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z"),
        "scannedRoutes": sorted({f"{d['origin']}-{d['destination']}" for d in all_deals}),
        "totalQueries": total_queries,
        "errors": errors,
        "totalDeals": len(all_deals),
        "deals": all_deals,
    }

    root = Path(__file__).resolve().parent.parent
    for p in (
        root / "data" / "google-flights-deals.json",
        root / "dist-public" / "jimsfaretrip" / "data" / "google-flights-deals.json",
    ):
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"[saved] {p} ({len(all_deals)} deals, {total_queries} queries)")


if __name__ == "__main__":
    main()
