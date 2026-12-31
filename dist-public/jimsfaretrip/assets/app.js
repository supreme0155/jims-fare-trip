// Jim's fare trip — 主頁互動邏輯
// 設計重點：
// 1. 使用 requestId + AbortController 防止快速切換目的地／航空類型時的競態錯位。
// 2. 支援「區域級篩選」與「單一城市篩選」雙模式。
// 3. 所有城市文案（天氣、匯率、預算、住宿、實用工具、準備清單）皆依當前目的地動態同步，無跨國文案殘留。

(function () {
  "use strict";

  const state = {
    origin: "KHH",
    region: "japan",       // all | thailand | japan | korea | sea | china | taiwan | longhaul
    mode: "region",        // "region"（瀏覽整區）或 "city"（瀏覽單一城市）
    destination: "NRT",    // 當前用於城市工具區的城市
    carrier: "lcc",        // lcc | fsc
    leave: "all",          // all | 0 | 1 | 2 | weekend
    month: "all",          // all | 1..12
    sortBy: "price",       // price | date
    onlyBelowAvg: false,   // 只看低於均價的組合
    hasSearched: false,    // 是否已按下搜尋按鈕顯示結果
    dirty: false,          // 是否有未搜尋的新變更條件
    requestId: 0,
    dealsAbort: null,
    weatherAbort: null,
    currentLowestPrice: 0,
    lastDeals: [],
    lastApiSource: "",
    lastApiUpdated: "",
    lastIsNicheRoute: false,
    gfLoaded: false,
    gfDeals: [],
    gfUpdated: "",
    liveRates: null,         // TWD -> { THB: ..., JPY: ... } from open.er-api.com
    liveRatesUpdated: ""
  };

  const els = {
    originSelect: document.getElementById("originSelect"),
    destSelect: document.getElementById("destSelect"),
    btnLcc: document.getElementById("btnLcc"),
    btnFsc: document.getElementById("btnFsc"),
    btnSearch: document.getElementById("btnSearch"),
    btnRandomTrip: document.getElementById("btnRandomTrip"),
    pendingHint: document.getElementById("pendingHint"),
    regionTabs: document.getElementById("regionTabs"),
    regionSummaryCount: document.getElementById("regionSummaryCount"),
    quickCityRow: document.getElementById("quickCityRow"),
    btnOpenRank: document.getElementById("btnOpenRank"),
    btnToggleAdvanced: document.getElementById("btnToggleAdvanced"),
    advancedPanel: document.getElementById("advancedPanel"),
    btnSortToggle: document.getElementById("btnSortToggle"),
    btnBelowAvgToggle: document.getElementById("btnBelowAvgToggle"),
    btnRefresh: document.getElementById("btnRefresh"),
    bugFareBanner: document.getElementById("bugFareBanner"),
    leaveFilters: document.getElementById("leaveFilters"),
    monthFilters: document.getElementById("monthFilters"),
    resultsTitle: document.getElementById("resultsTitle"),
    resultsCount: document.getElementById("resultsCount"),
    loadingIndicator: document.getElementById("loadingIndicator"),
    heroDealContainer: document.getElementById("heroDealContainer"),
    featuredSection: document.getElementById("featuredSection"),
    featuredGrid: document.getElementById("featuredGrid"),
    allDealsSection: document.getElementById("allDealsSection"),
    allDealsSubtitle: document.getElementById("allDealsSubtitle"),
    allDealsList: document.getElementById("allDealsList"),
    emptyStateContainer: document.getElementById("emptyStateContainer"),
    weatherTitle: document.getElementById("weatherTitle"),
    weatherEmoji: document.getElementById("weatherEmoji"),
    weatherTemp: document.getElementById("weatherTemp"),
    weatherDesc: document.getElementById("weatherDesc"),
    weatherMeta: document.getElementById("weatherMeta"),
    fxTitle: document.getElementById("fxTitle"),
    fxTwd: document.getElementById("fxTwd"),
    fxLocal: document.getElementById("fxLocal"),
    fxLocalLabel: document.getElementById("fxLocalLabel"),
    fxRateNote: document.getElementById("fxRateNote"),
    budgetTitle: document.getElementById("budgetTitle"),
    budgetDays: document.getElementById("budgetDays"),
    budgetStyle: document.getElementById("budgetStyle"),
    budgetTotal: document.getElementById("budgetTotal"),
    budgetCityPill: document.getElementById("budgetCityPill"),
    budgetBreakdown: document.getElementById("budgetBreakdown"),
    hotelTitle: document.getElementById("hotelTitle"),
    hotelSubtitle: document.getElementById("hotelSubtitle"),
    hotelList: document.getElementById("hotelList"),
    hotelSearchLink: document.getElementById("hotelSearchLink"),
    toolsTitle: document.getElementById("toolsTitle"),
    toolsGrid: document.getElementById("toolsGrid"),
    checklistTitle: document.getElementById("checklistTitle"),
    checklistProgress: document.getElementById("checklistProgress"),
    checklistItems: document.getElementById("checklistItems"),
    btnResetChecklist: document.getElementById("btnResetChecklist"),
    rankModal: document.getElementById("rankModal"),
    rankModalTitle: document.getElementById("rankModalTitle"),
    rankModalSubtitle: document.getElementById("rankModalSubtitle"),
    rankTableBody: document.getElementById("rankTableBody"),
    btnCloseRank: document.getElementById("btnCloseRank")
  };

  function fmtMoney(n) {
    return "NT$" + Math.round(n).toLocaleString("zh-Hant-TW");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function readQueryParams() {
    const params = new URLSearchParams(window.location.search);
    const origin = params.get("origin");
    const dest = params.get("destination");
    const region = params.get("region");
    const carrier = params.get("carrier");

    if (origin && window.ORIGINS.some((o) => o.code === origin.toUpperCase())) {
      state.origin = origin.toUpperCase();
    }
    if (carrier === "lcc" || carrier === "fsc") {
      state.carrier = carrier;
    }
    if (dest && window.DESTINATIONS.some((d) => d.code === dest.toUpperCase())) {
      const dObj = window.getDestination(dest.toUpperCase());
      state.destination = dObj.code;
      state.region = dObj.region;
      state.mode = "city";
    } else if (region && window.REGION_GROUPS.some((r) => r.id === region)) {
      state.region = region;
      state.mode = "region";
      const firstInRegion = window.DESTINATIONS.find((d) => d.code !== state.origin && (region === "all" || d.region === region));
      if (firstInRegion) state.destination = firstInRegion.code;
    } else {
      // 預設進入「高雄出發・日本優先」
      state.region = "japan";
      state.mode = "region";
      state.destination = "NRT";
    }
  }

  function syncUrl() {
    const params = new URLSearchParams();
    params.set("origin", state.origin);
    if (state.mode === "city") {
      params.set("destination", state.destination);
    } else if (state.region !== "all") {
      params.set("region", state.region);
    }
    if (state.carrier !== "lcc") params.set("carrier", state.carrier);
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, "", nextUrl);
  }

  function buildSelects() {
    // 出發地
    els.originSelect.innerHTML = window.ORIGINS.map(
      (o) => `<option value="${o.code}">${o.flag} ${escapeHtml(o.name)}（${o.code}）</option>`
    ).join("");
    els.originSelect.value = state.origin;

    // 目的地依 7 大分組
    const grouped = window.REGION_GROUPS.filter((g) => g.id !== "all").map((g) => {
      const opts = window.DESTINATIONS
        .filter((d) => d.region === g.id)
        .map((d) => `<option value="${d.code}">${d.flag} ${escapeHtml(d.name)}（${d.code}）</option>`)
        .join("");
      return `<optgroup label="${g.icon} ${escapeHtml(g.label)}">${opts}</optgroup>`;
    }).join("");

    els.destSelect.innerHTML = `<option value="__REGION__">🌐 顯示目前所選「整個區域」航線</option>${grouped}`;
    els.destSelect.value = state.mode === "city" ? state.destination : "__REGION__";
  }

  function buildRegionTabs() {
    els.regionTabs.innerHTML = window.REGION_GROUPS.map((g) => {
      const count = g.id === "all"
        ? window.DESTINATIONS.filter((d) => d.code !== state.origin).length
        : window.DESTINATIONS.filter((d) => d.region === g.id && d.code !== state.origin).length;
      const active = state.region === g.id ? "active" : "";
      return `<button type="button" class="chip ${active}" data-region="${g.id}">${g.icon} ${escapeHtml(g.label)} (${count})</button>`;
    }).join("");
  }

  function buildQuickCities() {
    // 保留排行榜按鈕
    const existing = Array.from(els.quickCityRow.querySelectorAll(".city-chip"));
    existing.forEach((n) => n.remove());

    const priorityOrder = ["NRT", "KIX", "OKA", "FUK", "ICN", "PUS", "BKK", "CNX", "HAN", "SGN", "DAD", "HKG"];
    const popular = window.DESTINATIONS
      .filter((d) => d.popular && d.code !== state.origin)
      .sort((a, b) => {
        const ia = priorityOrder.indexOf(a.code);
        const ib = priorityOrder.indexOf(b.code);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      });
    for (const d of popular) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip city-chip" + (state.mode === "city" && state.destination === d.code ? " active" : "");
      btn.dataset.city = d.code;
      btn.textContent = `${d.flag} ${d.name}`;
      els.quickCityRow.appendChild(btn);
    }
  }

  function buildMonthFilters() {
    const now = new Date();
    const months = [{ id: "all", label: "全部月份" }];
    for (let i = 0; i < 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const m = d.getMonth() + 1;
      months.push({ id: String(m), label: `${m}月` });
    }
    els.monthFilters.innerHTML = months
      .map((m) => `<button type="button" class="chip ${state.month === m.id ? "active" : ""}" data-month="${m.id}">${m.label}</button>`)
      .join("");
  }

  function markDirty() {
    state.dirty = true;
    updateControlsVisual();
  }

  function showInitialPrompt() {
    els.resultsTitle.textContent = "準備好開始找便宜機票了嗎？";
    els.resultsCount.textContent = "";
    els.regionSummaryCount.textContent = "設定好條件後按「🔍 搜尋機票」";
    if (els.bugFareBanner) els.bugFareBanner.hidden = true;
    els.heroDealContainer.innerHTML = "";
    els.featuredSection.hidden = true;
    els.allDealsSection.hidden = true;
    els.emptyStateContainer.hidden = false;
    els.emptyStateContainer.innerHTML = `
      <div class="empty-state">
        <h3>請設定上方查詢條件，再按下「🔍 搜尋機票」</h3>
        <p>你可以先選好出發地、目的地或區域（如東南亞＆港澳、中國大陸）、航空類型、請假天數與出發月份，一次按搜尋就能查看符合的最低價機票組合。</p>
        <button type="button" class="btn btn-accent" id="btnSearchInline">🔍 立即搜尋機票</button>
      </div>`;
    const inlineBtn = document.getElementById("btnSearchInline");
    if (inlineBtn) inlineBtn.onclick = () => executeSearch(true);
  }

  function executeSearch(shouldScroll) {
    state.hasSearched = true;
    state.dirty = false;
    refresh();
    if (shouldScroll) {
      document.getElementById("deals").scrollIntoView({ behavior: "smooth" });
    }
  }

  function updateControlsVisual() {
    els.originSelect.value = state.origin;
    els.destSelect.value = state.mode === "city" ? state.destination : "__REGION__";
    els.btnLcc.classList.toggle("active", state.carrier === "lcc");
    els.btnFsc.classList.toggle("active", state.carrier === "fsc");
    els.btnSortToggle.textContent = state.sortBy === "price" ? "排序：價格低到高" : "排序：日期近到遠";
    if (els.btnBelowAvgToggle) {
      els.btnBelowAvgToggle.classList.toggle("active", state.onlyBelowAvg);
      els.btnBelowAvgToggle.setAttribute("aria-pressed", String(state.onlyBelowAvg));
      els.btnBelowAvgToggle.textContent = state.onlyBelowAvg ? "🔥 已開啟：只看低於均價" : "🔥 只看低於均價";
    }
    if (els.pendingHint) {
      els.pendingHint.hidden = !(state.hasSearched && state.dirty);
    }
    if (els.btnSearch) {
      els.btnSearch.classList.toggle("btn-dirty", state.dirty);
    }

    buildRegionTabs();
    buildQuickCities();

    els.leaveFilters.querySelectorAll("[data-leave]").forEach((b) => {
      b.classList.toggle("active", b.dataset.leave === state.leave);
    });
    els.monthFilters.querySelectorAll("[data-month]").forEach((b) => {
      b.classList.toggle("active", b.dataset.month === state.month);
    });
  }

  function filterAndSortDeals(deals) {
    let out = deals.slice();
    if (state.onlyBelowAvg) {
      out = out.filter((d) => (d.discountPct || 0) > 0 && d.price < (d.avgPrice || Infinity));
    }
    if (state.leave === "weekend") {
      out = out.filter((d) => d.weekend);
    } else if (state.leave !== "all") {
      const target = Number(state.leave);
      out = out.filter((d) => d.leaveDays <= target);
    }

    if (state.month !== "all") {
      const m = Number(state.month);
      out = out.filter((d) => d.month === m);
    }

    if (state.sortBy === "date") {
      out.sort((a, b) => a.departISO.localeCompare(b.departISO) || a.price - b.price);
    } else {
      out.sort((a, b) => a.price - b.price || a.departISO.localeCompare(b.departISO));
    }
    return out;
  }

  function buildGoogleFlightsDeepLink(originCode, destCode, monthVal) {
    const monthNamesEn = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const now = new Date();
    let datePhrase = "";
    if (monthVal && monthVal !== "all") {
      const m = Number(monthVal);
      const y = m < (now.getMonth() + 1) ? now.getFullYear() + 1 : now.getFullYear();
      datePhrase = ` in ${monthNamesEn[m] || ""} ${y}`;
    }
    const target = destCode ? ` to ${destCode}` : " to Asia";
    const q = `Flights from ${originCode}${target}${datePhrase}`;
    return `https://www.google.com/travel/flights?q=${encodeURIComponent(q)}&curr=TWD&hl=zh-TW`;
  }

  function toSkyscannerDate(iso) {
    // 2027-03-19 -> 270319
    if (!iso || iso.length < 10) return "";
    return iso.slice(2, 4) + iso.slice(5, 7) + iso.slice(8, 10);
  }

  function buildSkyscannerUrl(originCode, destCode, departISO, returnISO, monthVal) {
    const orig = String(originCode || "KHH").toLowerCase();
    const dest = String(destCode || "").toLowerCase();
    const common = "adultsv2=1&cabinclass=economy&rtn=1&currency=TWD&locale=zh-TW&market=TW";
    if (dest && departISO && returnISO) {
      const d1 = toSkyscannerDate(departISO);
      const d2 = toSkyscannerDate(returnISO);
      if (d1 && d2) {
        return `https://www.skyscanner.com.tw/transport/flights/${orig}/${dest}/${d1}/${d2}/?${common}`;
      }
    }
    if (dest) {
      if (monthVal && monthVal !== "all") {
        const now = new Date();
        const m = Number(monthVal);
        const y = m < (now.getMonth() + 1) ? now.getFullYear() + 1 : now.getFullYear();
        const yymm = String(y).slice(2, 4) + String(m).padStart(2, "0");
        return `https://www.skyscanner.com.tw/transport/flights/${orig}/${dest}/?oym=${yymm}&iym=${yymm}&${common}`;
      }
      return `https://www.skyscanner.com.tw/transport/flights/${orig}/${dest}/?${common}`;
    }
    return `https://www.skyscanner.com.tw/transport/flights-from/${orig}/?${common}`;
  }

  async function ensureGoogleFlightsData() {
    if (state.gfLoaded) return state.gfDeals;
    state.gfLoaded = true;
    try {
      const res = await fetch(`./data/google-flights-deals.json?t=${Math.floor(Date.now() / 600000)}`);
      if (!res.ok) return [];
      const json = await res.json();
      if (json && Array.isArray(json.deals)) {
        state.gfDeals = json.deals;
        state.gfUpdated = json.updated || "";
      }
    } catch (_) {
      state.gfDeals = [];
    }
    return state.gfDeals;
  }

  async function fetchDeals(reqId) {
    // 優先使用 GitHub Actions + fast-flights 每日自動掃描的 Google Flights 真實票價 JSON
    const gfAll = await ensureGoogleFlightsData();
    if (reqId !== state.requestId) return null;

    if (gfAll.length > 0) {
      let gfMatches = gfAll.filter((d) => d.origin === state.origin && d.carrierType === state.carrier);
      if (state.mode === "city") {
        gfMatches = gfMatches.filter((d) => d.destination === state.destination);
      } else if (state.region !== "all") {
        const codes = new Set(window.DESTINATIONS.filter((x) => x.region === state.region && x.code !== state.origin).map((x) => x.code));
        gfMatches = gfMatches.filter((d) => codes.has(d.destination));
      }
      if (state.month !== "all") {
        const m = Number(state.month);
        gfMatches = gfMatches.filter((d) => Number(d.month) === m);
      }
      if (gfMatches.length > 0) {
        state.lastApiSource = "google-flights";
        state.lastApiUpdated = state.gfUpdated;
        const noteEl = document.getElementById("dataSourceNote");
        if (noteEl && state.gfUpdated) {
          const t = new Date(state.gfUpdated);
          const timeStr = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")} ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
          noteEl.innerHTML = `<span>🟢</span><span><strong>真實機票資料（Google Flights 每日自動掃描）</strong>｜更新：${timeStr}｜點擊「查即時票價」可直接開啟 Google Flights 訂位畫面。</span>`;
        }
        return gfMatches.map((d) => {
          const info = window.resolveAirport(d.destination);
          return { ...d, destinationName: info.name, country: info.country, region: info.region, flag: info.flag };
        });
      }
    }

    // 備援：呼叫自有 Cloudflare Worker API（Travelpayouts / Aviasales Data API）
    if (window.FARE_CONFIG.apiEndpoint) {
      if (state.dealsAbort) state.dealsAbort.abort();
      const controller = new AbortController();
      state.dealsAbort = controller;

      const url = new URL(window.FARE_CONFIG.apiEndpoint);
      url.searchParams.set("origin", state.origin);
      url.searchParams.set("carrier", state.carrier);
      url.searchParams.set("currency", "twd");
      if (state.month !== "all") {
        const now = new Date();
        const targetM = Number(state.month);
        const year = targetM < (now.getMonth() + 1) ? now.getFullYear() + 1 : now.getFullYear();
        url.searchParams.set("departure_at", `${year}-${String(targetM).padStart(2, "0")}`);
      }
      if (state.mode === "city") {
        url.searchParams.set("destination", state.destination);
      } else if (state.region !== "all") {
        const codes = window.DESTINATIONS
          .filter((d) => d.region === state.region && d.code !== state.origin)
          .map((d) => d.code);
        url.searchParams.set("destinations", codes.join(","));
      }

      try {
        const res = await fetch(url.toString(), { signal: controller.signal });
        if (!res.ok) throw new Error("API 回應失敗 HTTP " + res.status);
        const json = await res.json();
        if (reqId !== state.requestId) return null;

        state.lastApiSource = json.source || "travelpayouts";
        state.lastApiUpdated = json.updated || "";
        state.lastIsNicheRoute = Boolean(json.nicheRoute);
        const noteEl = document.getElementById("dataSourceNote");
        if (noteEl && state.lastApiUpdated) {
          const t = new Date(state.lastApiUpdated);
          const timeStr = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")} ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
          if (state.lastApiSource === "serpapi-google-flights") {
            noteEl.innerHTML = `<span>🟢</span><span><strong>真實即時機票資料（Google Flights via SerpApi）</strong>｜24 小時快取狀態：${escapeHtml(json.cache || "OK")}｜更新：${timeStr}｜點擊「查即時票價」可直接開啟 Google Flights 訂位畫面。</span>`;
          } else {
            noteEl.innerHTML = `<span>⚡</span><span><strong>真實機票資料（Travelpayouts / Aviasales Data API）</strong>｜快取狀態：${escapeHtml(json.cache || "OK")}｜更新：${timeStr}｜點擊「查即時票價」可直接確認最新可訂位價格。</span>`;
          }
        }

        const rawDeals = Array.isArray(json.deals) ? json.deals : [];
        return rawDeals.map((d) => {
          const info = window.resolveAirport(d.destination);
          return {
            ...d,
            destinationName: info.name,
            country: info.country,
            region: info.region,
            flag: info.flag
          };
        });
      } catch (err) {
        if (err && err.name === "AbortError") return null;
        const noteEl = document.getElementById("dataSourceNote");
        if (noteEl) {
          noteEl.innerHTML = `<span>⚠️</span><span>目前無法連線至 Travelpayouts API，已暫時顯示參考資料，請稍後點擊「重新整理」。</span>`;
        }
        if (state.mode === "city") {
          return window.generateDealsForRoute(state.origin, state.destination, state.carrier);
        }
        return window.generateDealsForRegion(state.origin, state.region, state.carrier);
      }
    }

    // 未設定 API 時使用內建示範資料
    await new Promise((resolve) => setTimeout(resolve, 60));
    if (reqId !== state.requestId) return null;

    if (state.mode === "city") {
      return window.generateDealsForRoute(state.origin, state.destination, state.carrier);
    }
    return window.generateDealsForRegion(state.origin, state.region, state.carrier);
  }

  function renderDeals(deals) {
    const originObj = window.getOrigin(state.origin);
    const regionObj = window.REGION_GROUPS.find((r) => r.id === state.region) || window.REGION_GROUPS[0];
    const carrierLabel = state.carrier === "lcc" ? "廉價航空" : "傳統航空";

    if (state.mode === "city") {
      const destObj = window.getDestination(state.destination);
      els.resultsTitle.textContent = `${originObj.city} → ${destObj.flag} ${destObj.name}（${carrierLabel}）`;
    } else {
      els.resultsTitle.textContent = `${originObj.city} 出發｜${regionObj.icon} ${regionObj.label}（${carrierLabel}）`;
    }

    const filtered = filterAndSortDeals(deals);
    state.lastDeals = filtered;

    // 破盤價橫幅（自動從目前回傳的真實資料挑選低於均價 ≥ 20% 的最殺一筆）
    if (els.bugFareBanner) {
      const bug = deals
        .filter((d) => (d.discountPct || 0) >= 20)
        .sort((a, b) => b.discountPct - a.discountPct || a.price - b.price)[0];
      if (bug) {
        els.bugFareBanner.hidden = false;
        els.bugFareBanner.innerHTML = `
          <div>
            <strong>🚨 破盤價提醒：</strong>
            ${bug.origin} → ${bug.flag} <strong>${escapeHtml(bug.destinationName)}</strong>
            ${escapeHtml(bug.airline)}（${bug.departLabel}–${bug.returnLabel}）只要
            <strong>${fmtMoney(bug.price)}</strong>，比均價省 <strong>${bug.discountPct}%</strong>！
          </div>
          <a class="btn btn-accent btn-sm" href="${window.buildSearchUrl(bug)}" target="_blank" rel="noopener noreferrer">馬上查看 →</a>`;
      } else {
        els.bugFareBanner.hidden = true;
      }
    }

    els.resultsCount.textContent = `共 ${filtered.length} 組符合條件`;
    els.regionSummaryCount.textContent = state.mode === "region"
      ? `目前顯示：${regionObj.label}（${filtered.length} 組）`
      : `目前鎖定單一城市：${window.getDestination(state.destination).name}`;

    if (filtered.length === 0) {
      state.currentLowestPrice = 0;
      els.heroDealContainer.innerHTML = "";
      els.featuredSection.hidden = true;
      els.allDealsSection.hidden = true;
      els.emptyStateContainer.hidden = false;
      const otherCarrier = state.carrier === "lcc" ? "fsc" : "lcc";
      const otherLabel = otherCarrier === "lcc" ? "廉價航空" : "傳統航空";
      const destCode = state.mode === "city" ? state.destination : "";
      const gfUrl = buildGoogleFlightsDeepLink(state.origin, destCode, state.month);
      const skyUrl = buildSkyscannerUrl(state.origin, destCode, "", "", state.month);
      const monthLabel = state.month !== "all" ? `${state.month} 月份` : "";
      const routeLabel = state.mode === "city"
        ? `${window.getOrigin(state.origin).city} → ${window.getDestination(state.destination).name}`
        : `${window.getOrigin(state.origin).city}出發`;
      const reasonText = state.lastIsNicheRoute
        ? `「${routeLabel}」屬於冷門／非定期掃描航線，為提供最準確的班表與價格，建議直接前往 Google Flights 或 Skyscanner 查詢即時真實票價。`
        : (state.month !== "all"
          ? `目前的掃描庫與快取中尚未收錄「${routeLabel}・${monthLabel}」符合條件的來回票價。這不代表沒有航班，建議直接點擊下方按鈕前往 Google Flights 或 Skyscanner 查詢即時真實票價。`
          : `「${routeLabel}」目前尚無符合條件的來回票價。建議直接前往 Google Flights 或 Skyscanner 查詢真實航班與最新票價，或切換條件試試看。`);
      els.emptyStateContainer.innerHTML = `
        <div class="empty-state">
          <h3>目前沒有快取到符合條件的組合</h3>
          <p>${escapeHtml(reasonText)}</p>
          <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
            <a class="btn btn-accent btn-sm" href="${gfUrl}" target="_blank" rel="noopener noreferrer">前往 Google Flights 查${monthLabel || "即時"}真實票價 →</a>
            <a class="btn btn-primary btn-sm" href="${skyUrl}" target="_blank" rel="noopener noreferrer">前往 Skyscanner 查${monthLabel || "整月"}票價 →</a>
            ${state.month !== "all" ? `<button type="button" class="btn btn-outline btn-sm" id="btnAllMonthsInline">查看全部月份</button>` : ""}
            <button type="button" class="btn btn-outline btn-sm" id="btnResetFiltersInline">清除進階篩選</button>
            <button type="button" class="btn btn-outline btn-sm" id="btnSwitchCarrierInline">切換看${otherLabel}</button>
          </div>
        </div>`;
      const btnAllMonths = document.getElementById("btnAllMonthsInline");
      const btnReset = document.getElementById("btnResetFiltersInline");
      const btnSwitch = document.getElementById("btnSwitchCarrierInline");
      if (btnAllMonths) btnAllMonths.onclick = () => { state.month = "all"; state.dirty = false; refresh(); };
      if (btnReset) btnReset.onclick = () => { state.leave = "all"; state.month = "all"; state.onlyBelowAvg = false; state.dirty = false; refresh(); };
      if (btnSwitch) btnSwitch.onclick = () => { state.carrier = otherCarrier; state.dirty = false; refresh(); };
      updateBudget();
      return;
    }

    els.emptyStateContainer.hidden = true;
    const best = filtered[0];
    state.currentLowestPrice = best.price;

    // 主推薦大卡
    els.heroDealContainer.innerHTML = `
      <article class="hero-deal">
        <div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <span class="pill pill-green">最低價首選</span>
            <span class="pill pill-orange">低於均價 ${best.discountPct}%</span>
            <span class="pill pill-gray">${escapeHtml(best.stopLabel)}</span>
            <span class="pill pill-blue">${best.leaveDays === 0 ? "免請假" : `請假 ${best.leaveDays} 天`}</span>
          </div>
          <div class="deal-route">${best.origin} → ${best.flag} ${escapeHtml(best.destinationName)}（${best.destination}）</div>
          <div class="deal-sub">
            <span>✈️ ${escapeHtml(best.airline)}</span>
            <span>📅 ${best.departLabel} – ${best.returnLabel}（${best.tripDays} 天）</span>
            <span>🌏 ${escapeHtml(best.country)}</span>
          </div>
        </div>
        <div class="deal-price-box">
          <div class="deal-price">${fmtMoney(best.price)}</div>
          <div class="deal-avg">平時均價約 ${fmtMoney(best.avgPrice)}</div>
          <div style="display:flex; gap:8px; justify-content:flex-end; flex-wrap:wrap;">
            ${state.mode === "region" ? `<button type="button" class="btn btn-outline btn-sm" data-focus-city="${best.destination}">查看此城市</button>` : ""}
            <a class="btn btn-outline btn-sm" href="${buildSkyscannerUrl(best.origin, best.destination, best.departISO, best.returnISO)}" target="_blank" rel="noopener noreferrer">Skyscanner 比價</a>
            <a class="btn btn-accent btn-sm" href="${window.buildSearchUrl(best)}" target="_blank" rel="noopener noreferrer">查即時票價 →</a>
          </div>
        </div>
      </article>`;

    // 精選推薦小卡（第 2～4 筆，優先挑選不同城市）
    const featured = [];
    const usedCities = new Set([best.destination]);
    for (const d of filtered.slice(1)) {
      if (state.mode === "region" && usedCities.has(d.destination)) continue;
      featured.push(d);
      usedCities.add(d.destination);
      if (featured.length >= 3) break;
    }

    if (featured.length > 0) {
      els.featuredSection.hidden = false;
      els.featuredGrid.innerHTML = featured.map((d) => `
        <article class="deal-card">
          <div>
            <div class="deal-card-top">
              <div>
                <div style="font-weight:800; font-size:1.05rem;">${d.origin} → ${d.flag} ${escapeHtml(d.destinationName)}</div>
                <div style="font-size:0.84rem; color:var(--text-soft);">${escapeHtml(d.airline)}・${escapeHtml(d.stopLabel)}</div>
              </div>
              <div class="deal-card-price">${fmtMoney(d.price)}</div>
            </div>
            <div style="margin-top:8px; font-size:0.85rem; color:var(--text-muted);">
              📅 ${d.departLabel} – ${d.returnLabel}（${d.tripDays} 天）
            </div>
            <div style="margin-top:8px; display:flex; gap:6px; flex-wrap:wrap;">
              <span class="pill pill-orange">省 ${d.discountPct}%</span>
              <span class="pill pill-blue">${d.leaveDays === 0 ? "免請假" : `請假 ${d.leaveDays} 天`}</span>
            </div>
          </div>
          <div style="display:flex; gap:6px; justify-content:space-between; align-items:center; flex-wrap:wrap;">
            ${state.mode === "region" ? `<button type="button" class="btn btn-outline btn-sm" data-focus-city="${d.destination}">鎖定城市</button>` : `<span style="font-size:0.8rem; color:var(--text-soft);">均價 ${fmtMoney(d.avgPrice)}</span>`}
            <div style="display:flex; gap:6px; align-items:center;">
              <a class="btn btn-outline btn-sm" href="${buildSkyscannerUrl(d.origin, d.destination, d.departISO, d.returnISO)}" target="_blank" rel="noopener noreferrer">Skyscanner</a>
              <a class="btn btn-primary btn-sm" href="${window.buildSearchUrl(d)}" target="_blank" rel="noopener noreferrer">查票 →</a>
            </div>
          </div>
        </article>`).join("");
    } else {
      els.featuredSection.hidden = true;
    }

    // 全部明細清單
    els.allDealsSection.hidden = false;
    els.allDealsSubtitle.textContent = state.mode === "region"
      ? `排序方式：${state.sortBy === "price" ? "價格由低到高" : "日期由近到遠"}（點擊城市可切換右側與下方工具資訊）`
      : `顯示 ${filtered.length} 組來回日期組合`;
    els.allDealsList.innerHTML = filtered.slice(0, 30).map((d) => `
      <article class="deal-row">
        <div>
          <div style="font-weight:800;">${d.origin} → ${d.flag} ${escapeHtml(d.destinationName)}（${d.destination}）</div>
          <div style="font-size:0.84rem; color:var(--text-soft);">${escapeHtml(d.airline)}・${escapeHtml(d.stopLabel)}</div>
        </div>
        <div style="font-size:0.9rem; color:var(--text-muted);">
          📅 ${d.departLabel} – ${d.returnLabel}<br/>
          <span style="font-size:0.82rem; color:var(--text-soft);">${d.tripDays} 天・${d.leaveDays === 0 ? "免請假" : `請假 ${d.leaveDays} 天`}</span>
        </div>
        <div>
          <span class="pill pill-orange">低於均價 ${d.discountPct}%</span>
        </div>
        <div style="display:flex; align-items:center; gap:8px; justify-content:flex-end; flex-wrap:wrap;">
          <strong style="font-size:1.18rem; color:var(--accent-text);">${fmtMoney(d.price)}</strong>
          ${state.mode === "region" ? `<button type="button" class="btn btn-outline btn-sm" data-focus-city="${d.destination}">詳情</button>` : ""}
          <a class="btn btn-outline btn-sm" href="${buildSkyscannerUrl(d.origin, d.destination, d.departISO, d.returnISO)}" target="_blank" rel="noopener noreferrer">Skyscanner</a>
          <a class="btn btn-primary btn-sm" href="${window.buildSearchUrl(d)}" target="_blank" rel="noopener noreferrer">查票</a>
        </div>
      </article>`).join("");

    // 綁定卡片上的「查看此城市」
    document.querySelectorAll("[data-focus-city]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.focusCity;
        const dObj = window.getDestination(code);
        state.mode = "city";
        state.destination = code;
        state.region = dObj.region;
        refresh();
        document.getElementById("deals").scrollIntoView({ behavior: "smooth" });
      });
    });

    // 若處於區域模式，城市工具區跟隨最低價城市或目前所選城市
    updateBudget();
  }

  const FX_CACHE_KEY = "jims-fare-trip-fx-twd-v1";
  const FX_CACHE_TTL_MS = 60 * 60 * 1000; // 1 小時快取

  function getActiveRateToTwd(dest) {
    if (dest.currency === "TWD") return 1;
    // open.er-api.com 回傳 1 TWD = X 當地貨幣，因此 1 當地貨幣 = (1 / X) TWD
    if (state.liveRates && state.liveRates[dest.currency] > 0) {
      return 1 / state.liveRates[dest.currency];
    }
    return dest.rateToTwd;
  }

  async function loadLiveRates() {
    // 先嘗試讀取 1 小時內的瀏覽器快取
    try {
      const raw = localStorage.getItem(FX_CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw);
        if (cached && cached.rates && Date.now() - cached.ts < FX_CACHE_TTL_MS) {
          state.liveRates = cached.rates;
          state.liveRatesUpdated = cached.updatedLabel || "即時快取";
          updateCurrency();
          return;
        }
      }
    } catch (_) {}

    try {
      const res = await fetch("https://open.er-api.com/v6/latest/TWD");
      if (!res.ok) throw new Error("FX API HTTP " + res.status);
      const data = await res.json();
      if (data && data.result === "success" && data.rates) {
        state.liveRates = data.rates;
        const d = data.time_last_update_utc ? new Date(data.time_last_update_utc) : new Date();
        state.liveRatesUpdated = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}（即時匯率）`;
        try {
          localStorage.setItem(FX_CACHE_KEY, JSON.stringify({
            ts: Date.now(),
            rates: data.rates,
            updatedLabel: state.liveRatesUpdated
          }));
        } catch (_) {}
        updateCurrency();
        if (window.JimExtras) {
          window.JimExtras.syncCity(window.getDestination(state.destination), getActiveRateToTwd);
        }
      }
    } catch (_) {
      // 保留 data.js 參考匯率作為 fallback
    }
  }

  function updateCurrency() {
    const dest = window.getDestination(state.destination);
    const rate = getActiveRateToTwd(dest);
    const isLive = Boolean(state.liveRates && state.liveRates[dest.currency] > 0);
    els.fxTitle.textContent = `💱 匯率換算（台幣 ⇄ ${dest.country}${dest.currencyName}）`;
    els.fxLocalLabel.textContent = `${dest.currencyName}（${dest.currency}）`;
    const twd = Number(els.fxTwd.value) || 0;
    const localVal = rate > 0 ? twd / rate : twd;
    els.fxLocal.value = localVal >= 100 ? Math.round(localVal) : Number(localVal.toFixed(2));
    const displayRate = rate >= 1 ? rate.toFixed(2) : rate.toFixed(5);
    const label = isLive
      ? `即時匯率（Open Exchange Rates）：${state.liveRatesUpdated}`
      : `參考匯率：${window.FARE_CONFIG.currencyUpdated}`;
    els.fxRateNote.textContent = `1 ${dest.currency} ≈ NT$${displayRate} ｜ ${label}`;
  }

  function updateBudget() {
    const dest = window.getDestination(state.destination);
    const days = Math.max(2, Math.min(30, Number(els.budgetDays.value) || 5));
    const mult = Number(els.budgetStyle.value) || 1;
    const flightRef = state.currentLowestPrice || (window.generateDealsForRoute(state.origin, dest.code, state.carrier)[0]?.price ?? 7000);
    const stayPerNight = Math.round(dest.budgetDaily * 0.52 * mult);
    const foodPerDay = Math.round(dest.budgetDaily * 0.32 * mult);
    const transportPerDay = Math.round(dest.budgetDaily * 0.16 * mult);

    const stayTotal = stayPerNight * (days - 1);
    const foodTotal = foodPerDay * days;
    const transportTotal = transportPerDay * days;
    const total = flightRef + stayTotal + foodTotal + transportTotal;

    els.budgetTitle.textContent = `🧮 在${dest.name}（${dest.country}）旅遊預算試算`;
    els.budgetCityPill.textContent = `${dest.flag} ${dest.name}・${days} 天 ${days - 1} 夜`;
    els.budgetTotal.textContent = fmtMoney(total);
    els.budgetBreakdown.innerHTML = `
      <div>✈️ 參考來回機票：<strong>${fmtMoney(flightRef)}</strong></div>
      <div>🏨 住宿（${days - 1} 晚）：<strong>${fmtMoney(stayTotal)}</strong></div>
      <div>🍜 餐飲與咖啡：<strong>${fmtMoney(foodTotal)}</strong></div>
      <div>🚇 交通與票券：<strong>${fmtMoney(transportTotal)}</strong></div>
    `;
  }

  function updateHotelsAndTools() {
    const dest = window.getDestination(state.destination);
    els.hotelTitle.textContent = `🏨 30 秒找飯店｜${dest.flag} ${dest.name}推薦住宿區`;
    els.hotelSubtitle.textContent = `依據交通便利度與旅遊機能，精選${dest.name}（${dest.country}）最適合的落腳區域：`;
    els.hotelList.innerHTML = dest.hotels.map((h) => `<li>${escapeHtml(h)}</li>`).join("");
    els.hotelSearchLink.href = `https://www.google.com/travel/hotels/${encodeURIComponent(dest.name)}`;
    els.hotelSearchLink.textContent = `查看 ${dest.name} 即時飯店價格 →`;

    els.toolsTitle.textContent = `🧰 ${dest.flag} ${dest.name}（${dest.country}）實用工具與入境速查`;
    els.toolsGrid.innerHTML = `
      <div class="tool-card">
        <div class="tool-label">機場代碼</div>
        <div class="tool-val">${escapeHtml(dest.airport)}</div>
        <p>購買機票時請留意起降機場與航廈位置。</p>
      </div>
      <div class="tool-card">
        <div class="tool-label">簽證與入境提醒</div>
        <div class="tool-val">${escapeHtml(dest.visa)}</div>
        <p>出發前請再次核對護照效期需大於 6 個月。</p>
      </div>
      <div class="tool-card">
        <div class="tool-label">時差與電壓插座</div>
        <div class="tool-val">${escapeHtml(dest.tz)}</div>
        <p>電壓：${escapeHtml(dest.voltage)}</p>
      </div>
      ${dest.tips.map((tip, i) => `
        <div class="tool-card">
          <div class="tool-label">${dest.name}在地小提醒 #${i + 1}</div>
          <p style="margin-top:6px; font-size:0.92rem; color:var(--text);">${escapeHtml(tip)}</p>
        </div>`).join("")}
    `;
  }

  function getChecklistKey(code) {
    return `jims-fare-trip-checklist-${code}`;
  }

  function renderChecklist() {
    const dest = window.getDestination(state.destination);
    const items = [
      `確認護照效期（出發前至少 6 個月）與 ${dest.country} 入境規定`,
      `預訂 ${dest.name} 機票並截圖電子機票行程單`,
      `預訂 ${dest.name} 住宿並記下地址與交通方式`,
      `準備 ${dest.currencyName}（${dest.currency}）現鈔與海外回饋信用卡`,
      `開通漫遊 / 購買 ${dest.country} 網卡或 eSIM`,
      `確認轉接頭與充電器（當地電壓：${dest.voltage}）`,
      `投保旅平險與不便險`
    ];

    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(getChecklistKey(dest.code)) || "{}");
    } catch (_) {
      saved = {};
    }

    const doneCount = items.filter((_, idx) => Boolean(saved[idx])).length;
    const pct = Math.round((doneCount / items.length) * 100);
    els.checklistTitle.textContent = `🧭 我的${dest.name}旅行準備進度 ${pct}%`;
    els.checklistProgress.style.width = `${pct}%`;

    els.checklistItems.innerHTML = items.map((text, idx) => `
      <li>
        <label>
          <input type="checkbox" data-check-idx="${idx}" ${saved[idx] ? "checked" : ""} />
          <span>${escapeHtml(text)}</span>
        </label>
      </li>`).join("");

    els.checklistItems.querySelectorAll("input[data-check-idx]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const idx = cb.dataset.checkIdx;
        saved[idx] = cb.checked;
        try {
          localStorage.setItem(getChecklistKey(dest.code), JSON.stringify(saved));
        } catch (_) {}
        renderChecklist();
      });
    });
  }

  function weatherCodeToLabel(code) {
    if (code === 0) return ["☀️", "晴朗"];
    if (code <= 2) return ["🌤️", "多雲時晴"];
    if (code === 3) return ["☁️", "陰天"];
    if (code >= 45 && code <= 48) return ["🌫️", "有霧"];
    if (code >= 51 && code <= 67) return ["🌧️", "降雨"];
    if (code >= 71 && code <= 77) return ["❄️", "降雪"];
    if (code >= 80 && code <= 82) return ["🌦️", "短暫陣雨"];
    if (code >= 95) return ["⛈️", "雷雨"];
    return ["🌤️", "晴時多雲"];
  }

  async function updateWeather(reqId) {
    const dest = window.getDestination(state.destination);
    els.weatherTitle.textContent = `🌡️ ${dest.flag} ${dest.name}即時天氣`;

    if (state.weatherAbort) state.weatherAbort.abort();
    const controller = new AbortController();
    state.weatherAbort = controller;

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${dest.lat}&longitude=${dest.lon}&current=temperature_2m,relative_humidity_2m,weather_code&timezone=auto`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error("Weather fetch failed");
      const data = await res.json();
      if (reqId !== state.requestId) return;
      const cur = data.current;
      const [emoji, desc] = weatherCodeToLabel(cur.weather_code);
      els.weatherEmoji.textContent = emoji;
      els.weatherTemp.textContent = `${Math.round(cur.temperature_2m)}°C`;
      els.weatherDesc.textContent = `${dest.name} 目前天氣：${desc}`;
      els.weatherMeta.textContent = `相對濕度 ${cur.relative_humidity_2m}% ｜ 資料來源：Open-Meteo`;
    } catch (err) {
      if (err && err.name === "AbortError") return;
      if (reqId !== state.requestId) return;
      els.weatherEmoji.textContent = "🌤️";
      els.weatherTemp.textContent = `${dest.tempFallback}°C`;
      els.weatherDesc.textContent = `${dest.name} 參考氣溫（離線／預設值）`;
      els.weatherMeta.textContent = "目前無法連線至 Open-Meteo，已顯示該季節參考溫度。";
    }
  }

  function openRankModal() {
    const originObj = window.getOrigin(state.origin);
    const regionObj = window.REGION_GROUPS.find((r) => r.id === state.region) || window.REGION_GROUPS[0];
    const deals = window.generateDealsForRegion(state.origin, state.region, state.carrier);

    // 每個目的地取最低一筆，列出 Top 10
    const seen = new Set();
    const top10 = [];
    for (const d of deals) {
      if (seen.has(d.destination)) continue;
      seen.add(d.destination);
      top10.push(d);
      if (top10.length >= 10) break;
    }

    els.rankModalTitle.textContent = `🏆 本月最便宜排行 Top ${top10.length}`;
    els.rankModalSubtitle.textContent = `${originObj.name}出發 ｜ 區域：${regionObj.label} ｜ ${state.carrier === "lcc" ? "廉價航空" : "傳統航空"}`;
    els.rankTableBody.innerHTML = top10.map((d, i) => `
      <tr>
        <td><strong>${i + 1}</strong></td>
        <td>${d.flag} ${escapeHtml(d.destinationName)}（${d.destination}）</td>
        <td>${escapeHtml(d.airline)}・${escapeHtml(d.stopLabel)}</td>
        <td>${d.departLabel} – ${d.returnLabel}</td>
        <td class="price-cell">${fmtMoney(d.price)}</td>
        <td><button type="button" class="btn btn-outline btn-sm" data-rank-city="${d.destination}">查看</button></td>
      </tr>`).join("");

    els.rankTableBody.querySelectorAll("[data-rank-city]").forEach((b) => {
      b.addEventListener("click", () => {
        const code = b.dataset.rankCity;
        const dObj = window.getDestination(code);
        state.mode = "city";
        state.destination = code;
        state.region = dObj.region;
        els.rankModal.hidden = true;
        refresh();
      });
    });

    els.rankModal.hidden = false;
  }

  async function refresh() {
    const reqId = ++state.requestId;
    syncUrl();
    updateControlsVisual();

    // 切換時立即重設舊價格並同步所有城市專屬區塊（不依賴機票 API 結果，確保絕無舊城市文案殘留）
    state.currentLowestPrice = 0;
    updateCurrency();
    updateBudget();
    updateHotelsAndTools();
    renderChecklist();
    if (window.JimExtras) {
      window.JimExtras.syncCity(window.getDestination(state.destination), getActiveRateToTwd);
    }
    updateWeather(reqId);

    els.loadingIndicator.hidden = false;
    try {
      const deals = await fetchDeals(reqId);
      if (deals === null || reqId !== state.requestId) return;
      renderDeals(deals);
    } finally {
      if (reqId === state.requestId) {
        els.loadingIndicator.hidden = true;
      }
    }
  }

  function bindEvents() {
    els.originSelect.addEventListener("change", () => {
      state.origin = els.originSelect.value;
      if (state.mode === "city" && state.destination === state.origin) {
        state.mode = "region";
      }
      markDirty();
    });

    els.destSelect.addEventListener("change", () => {
      const val = els.destSelect.value;
      if (val === "__REGION__") {
        state.mode = "region";
      } else {
        const dObj = window.getDestination(val);
        state.mode = "city";
        state.destination = dObj.code;
        state.region = dObj.region;
      }
      markDirty();
    });

    [els.btnLcc, els.btnFsc].forEach((btn) => {
      btn.addEventListener("click", () => {
        state.carrier = btn.dataset.carrier;
        markDirty();
      });
    });

    els.regionTabs.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-region]");
      if (!btn) return;
      state.region = btn.dataset.region;
      state.mode = "region";
      const first = window.DESTINATIONS.find((d) => d.code !== state.origin && (state.region === "all" || d.region === state.region));
      if (first) state.destination = first.code;
      markDirty();
    });

    els.quickCityRow.addEventListener("click", (e) => {
      const cityBtn = e.target.closest("[data-city]");
      if (!cityBtn) return;
      const dObj = window.getDestination(cityBtn.dataset.city);
      state.mode = "city";
      state.destination = dObj.code;
      state.region = dObj.region;
      markDirty();
    });

    if (els.btnSearch) {
      els.btnSearch.addEventListener("click", () => executeSearch(true));
    }

    els.btnRandomTrip.addEventListener("click", () => {
      const pool = window.DESTINATIONS.filter((d) => d.code !== state.origin && (state.region === "all" || d.region === state.region));
      if (pool.length === 0) return;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      state.mode = "city";
      state.destination = pick.code;
      state.region = pick.region;
      executeSearch(true);
    });

    els.btnToggleAdvanced.addEventListener("click", () => {
      const isHidden = els.advancedPanel.hidden;
      els.advancedPanel.hidden = !isHidden;
      els.btnToggleAdvanced.setAttribute("aria-expanded", String(isHidden));
      els.btnToggleAdvanced.textContent = isHidden
        ? "進階篩選：月份・請假天數・排序 ▴"
        : "進階篩選：月份・請假天數・排序 ▾";
    });

    els.btnSortToggle.addEventListener("click", () => {
      state.sortBy = state.sortBy === "price" ? "date" : "price";
      updateControlsVisual();
      if (state.hasSearched) {
        renderDeals(state.lastDeals);
      }
    });

    if (els.btnBelowAvgToggle) {
      els.btnBelowAvgToggle.addEventListener("click", () => {
        state.onlyBelowAvg = !state.onlyBelowAvg;
        markDirty();
      });
    }

    els.btnRefresh.addEventListener("click", () => executeSearch(false));

    els.leaveFilters.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-leave]");
      if (!btn) return;
      state.leave = btn.dataset.leave;
      markDirty();
    });

    els.monthFilters.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-month]");
      if (!btn) return;
      state.month = btn.dataset.month;
      markDirty();
    });

    // 匯率雙向換算（使用即時匯率，無連線時 fallback 參考值）
    els.fxTwd.addEventListener("input", () => {
      const dest = window.getDestination(state.destination);
      const rate = getActiveRateToTwd(dest);
      const twd = Number(els.fxTwd.value) || 0;
      const localVal = rate > 0 ? twd / rate : twd;
      els.fxLocal.value = localVal >= 100 ? Math.round(localVal) : Number(localVal.toFixed(2));
    });
    els.fxLocal.addEventListener("input", () => {
      const dest = window.getDestination(state.destination);
      const rate = getActiveRateToTwd(dest);
      const localVal = Number(els.fxLocal.value) || 0;
      els.fxTwd.value = Math.round(localVal * rate);
    });

    // 預算試算
    els.budgetDays.addEventListener("input", updateBudget);
    els.budgetStyle.addEventListener("change", updateBudget);

    // 清單重設
    els.btnResetChecklist.addEventListener("click", () => {
      try {
        localStorage.removeItem(getChecklistKey(state.destination));
      } catch (_) {}
      renderChecklist();
    });

    // 排行榜彈窗
    els.btnOpenRank.addEventListener("click", openRankModal);
    els.btnCloseRank.addEventListener("click", () => { els.rankModal.hidden = true; });
    els.rankModal.addEventListener("click", (e) => {
      if (e.target === els.rankModal) els.rankModal.hidden = true;
    });
  }

  // 初始化
  readQueryParams();
  buildSelects();
  buildMonthFilters();
  bindEvents();
  updateControlsVisual();
  // 若為深連結（網址有指定 destination 或 region）則直接查詢；一般造訪則等使用者按下「搜尋機票」
  const initParams = new URLSearchParams(window.location.search);
  if (initParams.get("destination") || initParams.get("region")) {
    executeSearch(false);
  } else {
    updateCurrency();
    updateBudget();
    updateHotelsAndTools();
    renderChecklist();
    if (window.JimExtras) {
      window.JimExtras.syncCity(window.getDestination(state.destination), getActiveRateToTwd);
    }
    updateWeather(++state.requestId);
    showInitialPrompt();
  }
  loadLiveRates();
})();
