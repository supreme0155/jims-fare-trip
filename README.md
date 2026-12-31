# Jim's fare trip

全新獨立開發的低價機票雷達與出國規劃工具網站（純靜態 HTML/CSS/Vanilla JS，零依賴、秒開，可直接部署到 Cloudflare Workers Static Assets 或 Cloudflare Pages）。

## 主要功能與改良重點

1. **區域級篩選按鈕（解決原本缺少區域分頁的問題）**
   - 首頁與 `/flights/` 總覽頁皆支援 `全部區域`、`泰國`、`日本`、`韓國`、`東南亞＆港澳`、`中國大陸`、`台灣`、`歐美紐澳＆中東` 篩選。
   - **東南亞＆港澳（11 航點）**與**中國大陸（8 航點）**皆有完整可查詢與可篩選資料。
2. **無非同步競態錯位**
   - 使用 `requestId` 請求序號與 `AbortController`，快速切換目的地／航空類型時標題、天氣與機票清單 100% 同步。
3. **動態城市文案（無泰國文案殘留）**
   - 匯率換算、當地即時天氣（Open-Meteo）、旅遊預算試算、住宿推薦、實用工具、簽證／電壓與行前準備清單（`localStorage` 依城市各自保存）皆隨所選城市即時切換。
4. **熱門航線總覽（`/flights/`）**
   - 支援出發地篩選、關鍵字搜尋、價格排序與深連結回首頁。
5. **進階篩選與排行榜**
   - 請假天數、出發月份、排序切換、本月最便宜排行 Top 10 彈窗與隨機旅行抽籤。

## 檔案結構

- `index.html`：主查詢首頁
- `flights/index.html`：熱門航線總覽頁
- `assets/styles.css`：RWD 設計系統
- `assets/data.js`：航點資料、示範票價生成器與 API 設定（`FARE_CONFIG.apiEndpoint`）
- `assets/app.js`：首頁互動與狀態管理
- `assets/flights.js`：航線目錄頁篩選與排序
- `wrangler.jsonc`：Cloudflare Workers Static Assets 部署設定

## 串接真實機票 API

未來建立自己的 Cloudflare Worker API 後，只要修改 `assets/data.js` 中的 `FARE_CONFIG.apiEndpoint` 即可自動切換為即時資料抓取（回傳 JSON 格式 `{ "deals": [...] }`）。

## 部署到 Cloudflare

### 方式一：Cloudflare Pages 直接拖曳上傳（最快）
1. 登入 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Upload assets**
2. 專案名稱輸入 `jims-fare-trip`
3. 上傳整個 `jims-fare-trip` 資料夾（包含 `index.html`、`flights/`、`assets/`）
4. 點選 **Deploy site** 即可獲得公開網址 `https://jims-fare-trip.pages.dev`

### 方式二：使用 Wrangler CLI 部署
```powershell
npx wrangler login
cd C:\Users\Jim.Yeh\.gemini\antigravity\scratch\jims-fare-trip
npx wrangler deploy
```
