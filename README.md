# 逢甲資電・資工政策島（FCU COIEE × CSIE 3D Island）

以 **逢甲大學資訊電機學院（[coiee.fcu.edu.tw](https://coiee.fcu.edu.tw/)）** 與 **資訊工程學系** 為藍本打造的單一 HTML 檔 3D 黏土玩具模型城市（Three.js `0.160.0` 原生 ES Modules，免建置工具）。

## 核心特色
- **12 座六角形主題島 + ~45 項教學／實驗室／專題／競賽設施**：依真實資料呈現大一程式基礎、人工智慧、資訊安全、全台唯一校園 5G 專網、軟體工程、台積電半導體學程、畢業專題創客空間、競賽榮耀、碩博前瞻研究、歐美雙聯學位、產學實習與校園生活。
- **22 位逢甲資工教授頭頂名牌互動**：點選任一位老師（3D 角色或頭上名牌）即可飛入聚焦，聽老師以第一人稱介紹研究專長、領域標籤與聯絡方式。
- **大一～大四與碩博生島民日常**：9 條協作路線串聯全島拱橋，展示修課、開發板實驗、專題共創、競賽奪獎、資安研究、5G 實測、海外交換、企業實習與匹克球／逢甲日常節。
- **日夜循環與遠景盆地**：自動走時與清晨／白天／黃昏／夜晚一鍵切換，含夜間窗光、路燈光池、星空與漂浮雲朵。
- **手機專屬手勢**：手機端支援 **單指平移（Pan）** 與 **雙指旋轉縮放（Rotate & Zoom）**，側欄與資訊卡自動切換為可展開 Bottom Sheet。
- **Vercel × Upstash Redis 即時參訪紀錄**：點選上方「**說明**」按鈕 →「**📊 參訪紀錄**」即可檢視累積來訪人次、不重複訪客數、平均停留時間與近 14 日每日人數長條圖。
- **社群預覽圖與 Favicon**：內建 `og-preview.png`（1200×630）、`favicon.svg` 與 `favicon.png`。

## 部署到 Vercel（`nfucsie` 專案）並串接 Upstash Redis

1. 在 Vercel 匯入此 GitHub 專案（`kuoyichen63/abctest`）並部署至 **`nfucsie`** 專案（Framework Preset 選 **Other**，不需 build command）。
2. 在 Vercel 專案頁面點選 **Storage** → **Create Database** → 選擇 **Upstash Redis**（或至 [Upstash Console](https://console.upstash.com/) 建立免費 Redis 資料庫）。
3. 確認 Vercel 專案的 **Settings → Environment Variables** 已設定以下任一組環境變數（Vercel Marketplace 整合 Upstash 時會自動注入）：
   - `UPSTASH_REDIS_REST_URL` 與 `UPSTASH_REDIS_REST_TOKEN`
   - （或自動相容 `KV_REST_API_URL` 與 `KV_REST_API_TOKEN`）
4. 重新部署（Redeploy）一次，即可開始記錄即時來訪人數、不重複訪客、平均停留時間與各日參訪人數。

## 檔案說明
- `index.html`：完整 3D 互動網頁（單一 HTML，原生 ES Modules）
- `api/analytics.js`：Vercel Serverless Function，直接透過 REST API 串接 Upstash Redis（零額外 npm 依賴）
- `vercel.json`：靜態快取與 API no-store 標頭設定
- `favicon.svg` / `favicon.png`：網頁圖示
- `og-preview.png`：Open Graph 社群分享預覽圖（1200×630）
