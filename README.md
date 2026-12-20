# 等壓線 ISOBAR | 天氣圖工作室

繁體中文互動氣象分析及製圖工具，適合初學者、物理與地理課堂。

- 地面至 200 hPa 共 8 層、等壓線、等高線、等溫線、風場、格點讀數。
- 48 小時動畫、雙圖對照、手動鋒面標繪、垂直剖面、氣候統計。
- 相對渦度、水平輻散及溫度平流診斷。
- PNG、CSV 及 JSON 匯出。

## 使用與部署

部署至 GitHub Pages 時，使用 main 分支的根目錄 (/(root))。網站無需建置或伺服器端程式。
若在本機測試，執行 `python3 -m http.server 8000`，再開啟 http://localhost:8000/ 。

## 資料說明

內置 NOAA GFS 1° 2026-12-20 00 UTC 預報個案及 NOAA PSL NCEP/NCAR Reanalysis 1 2.5° 2024-07-01 至 03 UTC 個案。
另支援 Open-Meteo 的 GFS、ECMWF IFS、CMA GRAPES 區域查詢及 ERA5 歷史資料（免費接口限非商業用途，CC BY 4.0），內含澳門等七個城市 2016–2025 年 ERA5 氣候資料。
底圖：Natural Earth，以 world-atlas、D3 及 topojson-client 呈現。圖示採 Lucide。相關第三方授權見 lib/。

線上地圖是區域抽樣及插值結果；內置個案的日期固定。教學用途請以當地氣象部門的正式警告為準。
