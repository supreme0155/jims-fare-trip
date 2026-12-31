# Google Flights 每日自動掃描（全免費方案）啟用指南

這套方案使用 **GitHub Actions（免費）＋ `fast-flights`（開源免 API Key）**，每天台灣時間早上 **06:00** 自動掃描台灣熱門航線未來 6 個月的真實 Google Flights 來回票價，寫入 `dist-public/jimsfaretrip/data/google-flights-deals.json`，完全不需要付費 API。

## 步驟 1：建立 GitHub 倉庫並上傳專案

1. 前往 [GitHub](https://github.com/new) 建立一個新的倉庫（建議命名 `jims-fare-trip`，Public 倉庫擁有無限免費 GitHub Actions 分鐘數）。
2. 將本專案資料夾（`C:\Users\Jim.Yeh\.gemini\antigravity\scratch\jims-fare-trip`）推送到該倉庫的 `main` 分支：
   ```bash
   git init
   git add .
   git commit -m "init: jims-fare-trip with Google Flights daily scanner"
   git branch -M main
   git remote add origin https://github.com/<你的帳號>/jims-fare-trip.git
   git push -u origin main
   ```

## 步驟 2：設定自動部署到 Cloudflare（選填但建議）

1. 到 Cloudflare Dashboard → **My Profile** → **API Tokens** → 建立 Token（使用 **Edit Cloudflare Workers** 範本）。
2. 在 GitHub 倉庫 → **Settings** → **Secrets and variables** → **Actions** → 新增兩個 Repository secrets：
   - `CLOUDFLARE_API_TOKEN`：剛剛建立的 Token
   - `CLOUDFLARE_ACCOUNT_ID`：`0bd825909d3f2c3746426731879d1662`
3. 設定完成後，每次掃描完最新票價 JSON 都會自動更新到 `https://supreme0155.cc.cd/jimsfaretrip/`。

## 步驟 3：立即手動跑一次測試

1. 在 GitHub 倉庫點選 **Actions** 分頁。
2. 左側選擇 **Daily Google Flights Scan**。
3. 點擊右側 **Run workflow** → **Run workflow**。
4. 等待約 3～8 分鐘完成後，重新整理網站即可看到來源顯示：
   **「真實機票資料（Google Flights 每日自動掃描）」**。

## 預設掃描範圍與冷門航線處理

- **出發地**：`TPE`（台北）、`KHH`（高雄）、`RMQ`（台中）
- **目的地**：`BKK`、`CNX`、`NRT`、`KIX`、`OKA`、`FUK`、`ICN`、`PUS`、`SGN`、`HAN`、`DAD`、`HKG`、`MFM`、`SIN`、`KUL`、`PVG`（共 16 個熱門城市，可在 `scripts/scan_google_flights.py` 增減）
- **月份**：未來 6 個月，每月各抽樣 1 組平日＋1 組週末 5 天 4 夜來回票價
- **冷門航線／無掃描資料的日期**：網站會自動退回 Travelpayouts 備援資料，若仍無符合條件，則顯示**一鍵前往 Google Flights 查詢真實票價**的引導按鈕（自動帶入出發地、目的地與所選月份）。
