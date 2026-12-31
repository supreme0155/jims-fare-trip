// Jim's fare trip — /flights/ 熱門航線目錄頁互動邏輯（已串接 Travelpayouts 真實票價）
(function () {
  "use strict";

  const state = {
    origin: "TPE",
    region: "all",
    query: "",
    sort: "lccAsc",
    liveRowsByOrigin: {}, // originCode -> Map(destCode -> { lcc, fsc })
    loading: false,
    apiUpdated: "",
    apiCache: "",
    reqId: 0
  };

  const els = {
    originFilter: document.getElementById("originFilter"),
    searchInput: document.getElementById("searchInput"),
    sortSelect: document.getElementById("sortSelect"),
    regionTabs: document.getElementById("flightsRegionTabs"),
    count: document.getElementById("flightsCount"),
    tbody: document.getElementById("flightsTableBody"),
    note: document.getElementById("flightsSourceNote")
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

  function buildOrigins() {
    els.originFilter.innerHTML = `<option value="ALL">全部出發地（台北／高雄／台中／香港）</option>` +
      window.ORIGINS.map((o) => `<option value="${o.code}">${o.flag} ${escapeHtml(o.name)}（${o.code}）</option>`).join("");
    els.originFilter.value = state.origin;
  }

  function buildRegionTabs() {
    els.regionTabs.innerHTML = window.REGION_GROUPS.map((g) => {
      const active = state.region === g.id ? "active" : "";
      return `<button type="button" class="chip ${active}" data-region="${g.id}">${g.icon} ${escapeHtml(g.label)}</button>`;
    }).join("");
  }

  async function fetchLiveForOrigin(originCode) {
    if (!window.FARE_CONFIG.apiEndpoint) return null;
    if (state.liveRowsByOrigin[originCode]) return state.liveRowsByOrigin[originCode];

    const url = new URL(window.FARE_CONFIG.apiEndpoint);
    url.searchParams.set("origin", originCode);
    url.searchParams.set("currency", "twd");
    const res = await fetch(url.toString());
    if (!res.ok) throw new Error("API HTTP " + res.status);
    const json = await res.json();

    state.apiUpdated = json.updated || "";
    state.apiCache = json.cache || "";

    const byDest = new Map();
    const deals = Array.isArray(json.deals) ? json.deals : [];
    for (const d of deals) {
      const code = String(d.destination || "").toUpperCase();
      if (!code) continue;
      if (!byDest.has(code)) byDest.set(code, { lcc: null, fsc: null });
      const entry = byDest.get(code);
      if (d.carrierType === "lcc") {
        if (!entry.lcc || d.price < entry.lcc.price) entry.lcc = d;
      } else {
        if (!entry.fsc || d.price < entry.fsc.price) entry.fsc = d;
      }
    }
    state.liveRowsByOrigin[originCode] = byDest;
    return byDest;
  }

  async function loadLivePrices() {
    const reqId = ++state.reqId;
    state.loading = true;
    buildRows();

    const originsToFetch = state.origin === "ALL"
      ? window.ORIGINS.map((o) => o.code)
      : [state.origin];

    try {
      await Promise.all(originsToFetch.map((code) => fetchLiveForOrigin(code)));
      if (reqId !== state.reqId) return;
      if (els.note && state.apiUpdated) {
        const t = new Date(state.apiUpdated);
        const timeStr = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")} ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
        els.note.innerHTML = `<span>⚡</span><span>已同步 <strong>Travelpayouts / Aviasales 真實機票價格</strong>（快取：${escapeHtml(state.apiCache || "OK")}｜更新：${timeStr}）。機場代碼已補齊中文對照；點擊「查看全部日期 →」可帶參數跳回首頁。</span>`;
      }
    } catch (_) {
      if (reqId !== state.reqId) return;
      if (els.note) {
        els.note.innerHTML = `<span>⚠️</span><span>暫時無法取得即時機票資料，目前顯示參考價格；請稍後重新整理。</span>`;
      }
    } finally {
      if (reqId === state.reqId) {
        state.loading = false;
        buildRows();
      }
    }
  }

  function buildRows() {
    const origins = state.origin === "ALL" ? window.ORIGINS : [window.getOrigin(state.origin)];
    const q = state.query.trim().toLowerCase();
    const regionMap = Object.fromEntries(window.REGION_GROUPS.map((g) => [g.id, g]));

    const rows = [];
    for (const o of origins) {
      const liveMap = state.liveRowsByOrigin[o.code] || null;
      const seenDest = new Set();

      // 先加入真實 API 回傳的所有目的地（含 CJU、SHA、HND、GMP、PKX 等）
      if (liveMap) {
        for (const [destCode, pair] of liveMap.entries()) {
          if (o.code === destCode) continue;
          const info = window.resolveAirport(destCode);
          if (state.region !== "all" && info.region !== state.region) continue;
          if (q) {
            const hay = `${o.name} ${o.city} ${o.code} ${info.name} ${info.country} ${destCode}`.toLowerCase();
            if (!hay.includes(q)) continue;
          }
          seenDest.add(destCode);
          rows.push({
            origin: o,
            destCode,
            destName: info.name,
            destCountry: info.country,
            destFlag: info.flag,
            regionLabel: `${regionMap[info.region]?.icon || "🌍"} ${regionMap[info.region]?.label || "其他"}`,
            lccPrice: pair.lcc ? pair.lcc.price : Infinity,
            fscPrice: pair.fsc ? pair.fsc.price : Infinity,
            lccAirline: pair.lcc ? pair.lcc.airline : "",
            fscAirline: pair.fsc ? pair.fsc.airline : "",
            isLive: true
          });
        }
      }

      // 若尚未取得即時資料（載入中或 API 失敗），才用靜態清單補位
      if (!liveMap) {
        for (const d of window.DESTINATIONS) {
          if (o.code === d.code || seenDest.has(d.code)) continue;
          if (state.region !== "all" && d.region !== state.region) continue;
          if (q) {
            const hay = `${o.name} ${o.city} ${o.code} ${d.name} ${d.country} ${d.code} ${d.airport}`.toLowerCase();
            if (!hay.includes(q)) continue;
          }
          const lcc = window.generateDealsForRoute(o.code, d.code, "lcc")[0];
          const fsc = window.generateDealsForRoute(o.code, d.code, "fsc")[0];
          rows.push({
            origin: o,
            destCode: d.code,
            destName: d.name,
            destCountry: d.country,
            destFlag: d.flag,
            regionLabel: `${regionMap[d.region]?.icon || ""} ${regionMap[d.region]?.label || d.region}`,
            lccPrice: lcc ? lcc.price : Infinity,
            fscPrice: fsc ? fsc.price : Infinity,
            lccAirline: lcc ? lcc.airline : "—",
            fscAirline: fsc ? fsc.airline : "—",
            isLive: false
          });
        }
      }
    }

    if (state.sort === "lccAsc") rows.sort((a, b) => a.lccPrice - b.lccPrice || a.fscPrice - b.fscPrice);
    else if (state.sort === "fscAsc") rows.sort((a, b) => a.fscPrice - b.fscPrice || a.lccPrice - b.lccPrice);
    else rows.sort((a, b) => a.destCode.localeCompare(b.destCode));

    els.count.textContent = state.loading ? "同步即時票價中…" : `共 ${rows.length} 條航線`;

    if (rows.length === 0) {
      els.tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:28px; color:var(--text-soft);">找不到符合條件的航線，請嘗試其他關鍵字或區域。</td></tr>`;
      return;
    }

    els.tbody.innerHTML = rows.map((r) => `
      <tr>
        <td><strong>${r.origin.flag} ${escapeHtml(r.origin.city)}</strong> <span style="color:var(--text-soft); font-size:0.82rem;">${r.origin.code}</span></td>
        <td><span class="pill pill-gray">${escapeHtml(r.regionLabel)}</span></td>
        <td><strong>${r.destFlag} ${escapeHtml(r.destName)}</strong> <span style="color:var(--text-soft); font-size:0.82rem;">${r.destCode}</span></td>
        <td class="price-cell">${Number.isFinite(r.lccPrice) ? `${fmtMoney(r.lccPrice)} <span style="font-weight:400; color:var(--text-soft); font-size:0.8rem;">${escapeHtml(r.lccAirline)}</span>` : "—"}</td>
        <td class="price-cell" style="color:var(--primary-text);">${Number.isFinite(r.fscPrice) ? `${fmtMoney(r.fscPrice)} <span style="font-weight:400; color:var(--text-soft); font-size:0.8rem;">${escapeHtml(r.fscAirline)}</span>` : "—"}</td>
        <td><a class="btn btn-outline btn-sm" href="../?origin=${r.origin.code}&amp;destination=${r.destCode}">查看全部日期 →</a></td>
      </tr>`).join("");
  }

  function bindEvents() {
    els.originFilter.addEventListener("change", () => {
      state.origin = els.originFilter.value;
      loadLivePrices();
    });
    els.searchInput.addEventListener("input", () => {
      state.query = els.searchInput.value;
      buildRows();
    });
    els.sortSelect.addEventListener("change", () => {
      state.sort = els.sortSelect.value;
      buildRows();
    });
    els.regionTabs.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-region]");
      if (!btn) return;
      state.region = btn.dataset.region;
      buildRegionTabs();
      buildRows();
    });
  }

  buildOrigins();
  buildRegionTabs();
  loadLivePrices();
  bindEvents();
})();
