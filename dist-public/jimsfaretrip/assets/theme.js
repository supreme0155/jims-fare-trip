// Jim's fare trip — Light / Dark 主題切換（於 head 載入避免閃白，並跨頁記憶）
(function () {
  "use strict";
  const KEY = "jims-fare-trip-theme";

  function getInitialTheme() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "dark" || saved === "light") return saved;
    } catch (_) {}
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const btn = document.getElementById("themeToggle");
    if (btn) {
      if (theme === "dark") {
        btn.textContent = "☀️ 淺色";
        btn.setAttribute("aria-pressed", "true");
        btn.title = "切換為淺色模式";
      } else {
        btn.textContent = "🌙 深色";
        btn.setAttribute("aria-pressed", "false");
        btn.title = "切換為深色模式";
      }
    }
  }

  const initial = getInitialTheme();
  applyTheme(initial);

  document.addEventListener("DOMContentLoaded", function () {
    applyTheme(document.documentElement.getAttribute("data-theme") || initial);
    const btn = document.getElementById("themeToggle");
    if (btn) {
      btn.addEventListener("click", function () {
        const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
        const next = cur === "dark" ? "light" : "dark";
        try {
          localStorage.setItem(KEY, next);
        } catch (_) {}
        applyTheme(next);
      });
    }
  });
})();
