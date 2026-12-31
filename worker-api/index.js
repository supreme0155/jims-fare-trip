// Jim's fare trip — Travelpayouts (Aviasales Data API) Cloudflare Worker 代理
// 功能：
// 1. 安全保存 env.TRAVELPAYOUTS_TOKEN（encrypted Secret，絕不暴露在前端）
// 2. 支援單一城市 (?origin=TPE&destination=SGN) 與整個區域 (?origin=TPE&destinations=SGN,HAN,DAD,...)
// 3. 自動將 Travelpayouts 回傳的資料補齊為前端完整格式（中文航空名稱、請假天數、週末判斷、均價參考）
// 4. 內建 Cloudflare Cache API 30 分鐘快取與完整 CORS 支援

const ALLOWED_ORIGINS = new Set([
  "https://supreme0155.cc.cd",
  "https://jims-fare-trip.shin7143.workers.dev"
]);

const AIRLINE_NAMES = {
  // 台灣／港澳
  BR: "長榮航空", CI: "中華航空", JX: "星宇航空", IT: "台灣虎航", B7: "立榮航空", AE: "華信航空",
  CX: "國泰航空", HX: "香港航空", UO: "香港快運", HB: "大灣區航空", NX: "澳門航空",
  // 泰國
  TG: "泰國航空", FD: "泰國亞航", VZ: "泰越捷航空", SL: "泰獅航", PG: "曼谷航空", DD: "皇雀航空",
  // 日本
  JL: "日本航空", NH: "全日空", MM: "樂桃航空", GK: "捷星日本", ZG: "ZIPAIR", "7G": "星悅航空", BC: "天馬航空",
  // 韓國
  KE: "大韓航空", OZ: "韓亞航空", "7C": "濟州航空", TW: "德威航空", LJ: "真航空", BX: "釜山航空", ZE: "易斯達航空", RS: "首爾航空", RF: "可依航空", YP: "Air Premia",
  // 東南亞
  VJ: "越捷航空", VN: "越南航空", QH: "越竹航空", "9G": "太陽富國航空", VU: "越旅航空",
  AK: "亞洲航空", D7: "亞航 X", MH: "馬來西亞航空", OD: "峇迪航空",
  TR: "酷航", SQ: "新加坡航空",
  PR: "菲律賓航空", Z2: "菲律賓亞航", "5J": "宿霧太平洋航空",
  GA: "嘉魯達印尼航空", QZ: "印尼亞航", ID: "峇迪航空",
  // 中國大陸
  CA: "中國國際航空", MU: "中國東方航空", CZ: "中國南方航空", "9C": "春秋航空", HO: "吉祥航空", AQ: "九元航空",
  MF: "廈門航空", HU: "海南航空", "3U": "四川航空", ZH: "深圳航空", FM: "上海航空", SC: "山東航空",
  GS: "天津航空", JD: "首都航空", GJ: "長龍航空", PN: "西部航空", TV: "西藏航空", KN: "中國聯合航空",
  // 長程／中東
  EK: "阿聯酋航空", QR: "卡達航空", EY: "阿提哈德航空", TK: "土耳其航空",
  QF: "澳洲航空", JQ: "捷星航空", UA: "聯合航空", DL: "達美航空", AA: "美國航空",
  BA: "英國航空", AF: "法國航空", KL: "荷蘭皇家航空", LH: "漢莎航空"
};

const LCC_CODES = new Set([
  "IT", "UO", "HB", "FD", "VZ", "SL", "DD", "MM", "GK", "ZG", "7G", "7C", "TW", "LJ", "BX", "ZE", "RS", "RF",
  "VJ", "9G", "AK", "D7", "TR", "Z2", "5J", "QZ", "9C", "AQ", "JQ"
]);

// 方案 2 熱門航線白名單（以高雄出發、日韓優先為主；冷門航線不消耗 SerpApi 額度，由前端直接引導至 Google Flights）
const SERPAPI_HOT_ORIGINS = new Set(["KHH", "TPE"]);
const SERPAPI_HOT_DESTS = new Set([
  "NRT", "HND", "KIX", "OKA", "FUK", "CTS",  // 日本優先
  "ICN", "GMP", "PUS", "CJU",                // 韓國優先
  "BKK", "CNX", "HAN", "SGN", "DAD", "HKG"   // 熱門東南亞＆香港
]);

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  const allow = ALLOWED_ORIGINS.has(origin) ? origin : "https://supreme0155.cc.cd";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function fmtDateLabel(iso) {
  if (!iso || iso.length < 10) return "";
  const d = new Date(iso.slice(0, 10) + "T00:00:00Z");
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const w = ["日", "一", "二", "三", "四", "五", "六"][d.getUTCDay()];
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}（${w}）`;
}

function calcTripAndLeave(departISO, returnISO) {
  if (!departISO || !returnISO) return { tripDays: 5, leaveDays: 2, weekend: false };
  const s = new Date(departISO.slice(0, 10) + "T00:00:00Z");
  const e = new Date(returnISO.slice(0, 10) + "T00:00:00Z");
  const diff = Math.max(1, Math.round((e - s) / 86400000) + 1);
  let workdays = 0;
  for (let i = 0; i < diff; i++) {
    const cur = new Date(s.getTime() + i * 86400000);
    const dow = cur.getUTCDay();
    if (dow !== 0 && dow !== 6) workdays++;
  }
  const leaveDays = Math.max(0, Math.min(workdays, diff));
  const dowStart = s.getUTCDay();
  const weekend = (dowStart === 4 || dowStart === 5 || dowStart === 6) && diff <= 5;
  return { tripDays: diff, leaveDays, weekend };
}

function mapItem(item, idx, avgByDest) {
  const departISO = (item.departure_at || "").slice(0, 10);
  const returnISO = (item.return_at || "").slice(0, 10);
  const { tripDays, leaveDays, weekend } = calcTripAndLeave(departISO, returnISO);
  const code = (item.airline || "").toUpperCase();
  const carrierType = LCC_CODES.has(code) ? "lcc" : "fsc";
  const price = Math.round(Number(item.price) || 0);
  const refAvg = Math.max(price, Math.round((avgByDest.get(item.destination) || price * 1.15)));
  const discountPct = refAvg > price ? Math.round(((refAvg - price) / refAvg) * 100) : 0;
  const month = departISO.length >= 7 ? Number(departISO.slice(5, 7)) : 1;
  const stops = Number(item.transfers ?? 0);

  return {
    id: `${item.origin}-${item.destination}-${departISO}-${code}-${idx}`,
    origin: item.origin,
    destination: item.destination,
    airlineCode: code,
    airline: AIRLINE_NAMES[code] || code || "綜合航空",
    carrierType,
    price,
    avgPrice: refAvg,
    discountPct,
    departISO,
    returnISO,
    departLabel: fmtDateLabel(departISO),
    returnLabel: fmtDateLabel(returnISO),
    month,
    tripDays,
    leaveDays,
    weekend,
    stops,
    stopLabel: stops === 0 ? "直飛" : `轉機 ${stops} 次`,
    link: item.link ? `https://www.aviasales.com${item.link}` : ""
  };
}

function fmtIsoUTC(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function pickSampleDatesForMonth(departureAt) {
  const now = new Date();
  const minStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 7));
  let start = null;

  if (/^\d{4}-\d{2}$/.test(departureAt)) {
    const [yStr, mStr] = departureAt.split("-");
    const year = Number(yStr);
    const monthIdx = Number(mStr) - 1;
    const lastDay = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
    // 優先選該月中後段的週五（17~25 號），週末出國最實用
    for (let day = 17; day <= Math.min(lastDay - 4, 25); day++) {
      const cand = new Date(Date.UTC(year, monthIdx, day));
      if (cand.getUTCDay() === 5 && cand >= minStart) {
        start = cand;
        break;
      }
    }
    if (!start) {
      const fallback = new Date(Date.UTC(year, monthIdx, Math.min(15, Math.max(1, lastDay - 4))));
      start = fallback >= minStart ? fallback : minStart;
    }
  } else {
    start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 21));
    // 調整到最近的週五
    const diffToFri = (5 - start.getUTCDay() + 7) % 7;
    start = new Date(start.getTime() + diffToFri * 86400000);
  }

  const end = new Date(start.getTime() + 4 * 86400000); // 5 天 4 夜
  return { outboundDate: fmtIsoUTC(start), returnDate: fmtIsoUTC(end) };
}

function mapSerpApiDeals(serpJson, origin, destination, outboundDate, returnDate) {
  const best = Array.isArray(serpJson?.best_flights) ? serpJson.best_flights : [];
  const other = Array.isArray(serpJson?.other_flights) ? serpJson.other_flights : [];
  const combined = [...best, ...other];
  const gfUrl = serpJson?.search_metadata?.google_flights_url ||
    `https://www.google.com/travel/flights?q=${encodeURIComponent(`Flights from ${origin} to ${destination} on ${outboundDate} through ${returnDate}`)}&curr=TWD&hl=zh-TW`;

  const prices = combined.map((f) => Number(f?.price) || 0).filter((p) => p > 0);
  const avgPrice = prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : 0;
  const { tripDays, leaveDays, weekend } = calcTripAndLeave(outboundDate, returnDate);
  const month = Number(outboundDate.slice(5, 7));

  const out = [];
  combined.forEach((f, idx) => {
    const price = Math.round(Number(f?.price) || 0);
    if (!price) return;
    const legs = Array.isArray(f?.flights) ? f.flights : [];
    const firstLeg = legs[0] || {};
    const flightNo = String(firstLeg.flight_number || "").trim();
    const code = flightNo.split(/\s+/)[0]?.toUpperCase() || "";
    const rawAirline = String(firstLeg.airline || "").trim();
    const airline = AIRLINE_NAMES[code] || rawAirline || code || "綜合航空";
    const isLccByName = /越捷|虎航|亞航|亞洲航空|泰獅|快運|樂桃|捷星|酷航|濟州|德威|真航空|釜山航空|易斯達|宿霧|春秋|大灣區|vietjet|airasia|tigerair|scoot|peach|jetstar|hk express|lion air|zipair/i.test(rawAirline);
    const carrierType = (LCC_CODES.has(code) || isLccByName) ? "lcc" : "fsc";
    const refAvg = Math.max(price, avgPrice || Math.round(price * 1.15));
    const discountPct = refAvg > price ? Math.round(((refAvg - price) / refAvg) * 100) : 0;
    const stops = Math.max(0, legs.length - 1);

    out.push({
      id: `serp-${origin}-${destination}-${outboundDate}-${code || idx}-${idx}`,
      origin,
      destination,
      airlineCode: code,
      airline: flightNo ? `${airline} (${flightNo})` : airline,
      carrierType,
      price,
      avgPrice: refAvg,
      discountPct,
      departISO: outboundDate,
      returnISO: returnDate,
      departLabel: fmtDateLabel(outboundDate),
      returnLabel: fmtDateLabel(returnDate),
      month,
      tripDays,
      leaveDays,
      weekend,
      stops,
      stopLabel: stops === 0 ? "直飛" : `轉機 ${stops} 次`,
      link: gfUrl
    });
  });

  return out;
}

async function fetchSerpApiFallback(origin, destination, departureAt, currency, env, ctx) {
  if (!env.SERPAPI_KEY || !destination) return null;
  const { outboundDate, returnDate } = pickSampleDatesForMonth(departureAt);
  const curUpper = (currency || "TWD").toUpperCase();

  const cache = caches.default;
  // 快取鍵不包含 carrier，切換廉航／傳航 0 額度消耗，並快取 24 小時省額度
  const cacheKey = new Request(
    `https://cache.jims-fare-trip.internal/serpapi-gf-v1?origin=${origin}&dest=${destination}&out=${outboundDate}&ret=${returnDate}&cur=${curUpper}`,
    { method: "GET" }
  );

  let serpJson = null;
  let cacheStatus = "MISS";
  const cached = await cache.match(cacheKey);
  if (cached) {
    serpJson = await cached.json();
    cacheStatus = "HIT";
  } else {
    const serpUrl = new URL("https://serpapi.com/search.json");
    serpUrl.searchParams.set("engine", "google_flights");
    serpUrl.searchParams.set("departure_id", origin);
    serpUrl.searchParams.set("arrival_id", destination);
    serpUrl.searchParams.set("outbound_date", outboundDate);
    serpUrl.searchParams.set("return_date", returnDate);
    serpUrl.searchParams.set("currency", curUpper);
    serpUrl.searchParams.set("hl", "zh-tw");
    serpUrl.searchParams.set("gl", "tw");
    serpUrl.searchParams.set("type", "1");
    serpUrl.searchParams.set("api_key", env.SERPAPI_KEY);

    const res = await fetch(serpUrl.toString());
    if (!res.ok) return null;
    serpJson = await res.json();
    if (serpJson?.error) return null;

    const cacheResp = new Response(JSON.stringify(serpJson), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=86400" }
    });
    ctx.waitUntil(cache.put(cacheKey, cacheResp));
  }

  const deals = mapSerpApiDeals(serpJson, origin, destination, outboundDate, returnDate);
  return { deals, cacheStatus, outboundDate, returnDate };
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    const url = new URL(request.url);
    const origin = (url.searchParams.get("origin") || "TPE").toUpperCase();
    const destination = (url.searchParams.get("destination") || "").toUpperCase();
    const destinationsParam = (url.searchParams.get("destinations") || "").toUpperCase();
    const carrierFilter = (url.searchParams.get("carrier") || "").toLowerCase(); // lcc | fsc | ""
    const currency = (url.searchParams.get("currency") || "twd").toLowerCase();
    const departureAt = (url.searchParams.get("departure_at") || "").trim(); // e.g. 2027-03

    if (!env.TRAVELPAYOUTS_TOKEN) {
      return new Response(
        JSON.stringify({ error: "TRAVELPAYOUTS_TOKEN secret is not configured" }),
        { status: 503, headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(request) } }
      );
    }

    // 查詢 Travelpayouts Data API v3
    const tpUrl = new URL("https://api.travelpayouts.com/aviasales/v3/prices_for_dates");
    tpUrl.searchParams.set("origin", origin);
    if (destination) {
      tpUrl.searchParams.set("destination", destination);
      tpUrl.searchParams.set("limit", "30");
    } else {
      tpUrl.searchParams.set("limit", "100");
    }
    if (/^\d{4}-\d{2}$/.test(departureAt)) {
      tpUrl.searchParams.set("departure_at", departureAt);
    }
    tpUrl.searchParams.set("currency", currency);
    tpUrl.searchParams.set("sorting", "price");
    tpUrl.searchParams.set("one_way", "false");
    tpUrl.searchParams.set("token", env.TRAVELPAYOUTS_TOKEN);

    const cache = caches.default;
    const cacheKey = new Request(
      `https://cache.jims-fare-trip.internal/v3?origin=${origin}&dest=${destination || "ALL"}&cur=${currency}&dep=${departureAt || "ALL"}`,
      { method: "GET" }
    );

    let tpJson = null;
    let cacheStatus = "MISS";
    const cached = await cache.match(cacheKey);
    if (cached) {
      tpJson = await cached.json();
      cacheStatus = "HIT";
    } else {
      const tpRes = await fetch(tpUrl.toString());
      if (!tpRes.ok) {
        const errText = await tpRes.text().catch(() => "");
        return new Response(
          JSON.stringify({ error: "Travelpayouts API error", status: tpRes.status, detail: errText.slice(0, 300) }),
          { status: 502, headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(request) } }
        );
      }
      tpJson = await tpRes.json();
      const cacheResp = new Response(JSON.stringify(tpJson), {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=1800" }
      });
      ctx.waitUntil(cache.put(cacheKey, cacheResp));
    }

    let raw = Array.isArray(tpJson?.data) ? tpJson.data : [];
    if (!destination && destinationsParam) {
      const allowSet = new Set(destinationsParam.split(",").map((s) => s.trim()).filter(Boolean));
      raw = raw.filter((item) => allowSet.has((item.destination || "").toUpperCase()));
    }

    // 依目的地計算簡單均價以供「低於均價 %」參考
    const groups = new Map();
    for (const item of raw) {
      const p = Number(item.price) || 0;
      if (!p) continue;
      if (!groups.has(item.destination)) groups.set(item.destination, []);
      groups.get(item.destination).push(p);
    }
    const avgByDest = new Map();
    for (const [k, arr] of groups.entries()) {
      avgByDest.set(k, arr.reduce((a, b) => a + b, 0) / arr.length);
    }

    let deals = raw.map((item, idx) => mapItem(item, idx, avgByDest));
    let source = "travelpayouts";
    const isHotRoute = SERPAPI_HOT_ORIGINS.has(origin) && SERPAPI_HOT_DESTS.has(destination);
    let nicheRoute = Boolean(destination && !isHotRoute);

    // 僅針對「熱門航線白名單（高雄／台北 → 日韓泰越港）」在 Travelpayouts 無結果時啟用 SerpApi（24 小時快取）
    // 冷門航線不消耗免費額度，由前端直接引導使用者前往 Google Flights 查詢真實票價
    if (destination && deals.length === 0 && isHotRoute && env.SERPAPI_KEY) {
      const serp = await fetchSerpApiFallback(origin, destination, departureAt, currency, env, ctx);
      if (serp && serp.deals.length > 0) {
        deals = serp.deals;
        source = "serpapi-google-flights";
        cacheStatus = serp.cacheStatus;
      }
    }

    if (carrierFilter === "lcc" || carrierFilter === "fsc") {
      deals = deals.filter((d) => d.carrierType === carrierFilter);
    }

    return new Response(
      JSON.stringify({
        source,
        cache: cacheStatus,
        nicheRoute,
        updated: new Date().toISOString(),
        origin,
        destination: destination || null,
        totalRaw: raw.length,
        deals
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=300",
          "X-Cache": cacheStatus,
          ...corsHeaders(request)
        }
      }
    );
  }
};
