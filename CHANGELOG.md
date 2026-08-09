# CHANGELOG

本專案的版本歷史。格式參考 Keep a Changelog，版本號採 Semantic Versioning。

---

## [0.4.0] — 2026-08-09

一次體檢後的使用體驗調整。沒有新功能，全部是「每天練習時會碰到的摩擦」。

### Added

- `shared/prefs.js` — **記住上次的練習設定**。
  和弦轉換練習（速度、拍號、幾小節換一次、模式、key、按法顯示、和弦池）、
  兩個掉落練習（練哪一個、速度、看前面幾拍、示範音）、跟著彈（曲目、速度、伴奏）
  現在都會記住。原本每次進頁面都要重設一次，一天練一次就重設一次。
  刻意**不記麥克風開關**：記住「開」的話一進頁面就跳權限視窗。
  只用同步的 `localStorage`（設定必須在第一次繪製前就讀到，否則會閃一下預設值），
  拿不到就整個停用，沒有任何功能會壞掉。
  存下來的值一律驗證過才用，改壞或來自舊版都退回預設。
- `shared/wake.js` — **練習中不讓螢幕睡著**（Screen Wake Lock API）。
  平板架在譜架上、手在琴上沒碰螢幕，幾十秒後就會變暗鎖住，等於每輪練習都要中斷。
  節拍器、兩個掉落練習、跟著彈、調音器啟動時取得，停止時釋放。
  只在 `https://`／`localhost` 有；拿不到就靜靜跳過。
- `shared/clock.js` 加入 `fitCanvas()` — 把畫布緩衝放大到實際裝置像素。

### Changed

- **兩個掉落練習的畫面不再模糊**。畫布寫死 612 寬卻用 `width:100%` 顯示，
  平板上實際是 850 CSS px、裝置像素再乘二，等於把圖拉大近三倍——
  掉落塊邊緣、音名、手指編號全是糊的。現在 1:1 對齊裝置像素（實測 850→1700），
  繪圖座標系縮回原本的 612×392，**所有繪圖算式一行都沒改**，位置完全一樣。
  轉動平板或改視窗大小會重新對齊。
- **字體不再擋住畫面**。各頁的 Google Fonts `<link>` 是阻擋渲染的外部資源，
  網路差的時候整頁空白等它——琴房、教會正是最需要離線的場合。
  實測離線開啟一頁要 13 秒，其中 12.5 秒都在等這個字體 CSS，
  而本機檔案全部在 20ms 內就緒。改成 `media="print"` + `onload` 非阻擋載入後
  變成 118ms。字體沒到就先用系統字，到了再換上。
- **`sw.js` 的網路優先加上逾時**（`NET_TIMEOUT` 2.5 秒）。
  原本只有在「完全連不上」時才會退回快取；訊號很弱但沒斷線的網路不會失敗，
  只會慢，換頁可能卡幾十秒。現在改成賽跑，逾時就先給快取，
  網路那邊仍然跑完並更新快取，所以最多看到一次舊版，下次進來就是新的。
  實測：伺服器每個回應拖 20 秒時，頁面 5 秒內可操作。
- **首頁記住「今天練什麼」**。從桌面圖示重開時網址是乾淨的 `index.html`，
  原本每天早上都會從木吉他重選一次。網址上有 `?inst=` 時仍以網址為準。
- `sw.js` 版本 `v12` → `v13`。

### Fixed

- **在模組頁切成木吉他、返回首頁卻跳回鋼琴**。
  `demo`／`fingering`／`progress`／`zero` 的返回連結對木吉他送出空字串而非
  `?inst=guitar`，首頁分不出「沒指定」與「指定木吉他」。四頁現在都明寫參數。
- **剛改的設定最容易掉**。設定寫入有 300ms 防抖，而最後一次改動常常就發生在
  離開頁面之前（調完速度直接按返回）。現在 `pagehide` 與切到背景時會補寫。

---

## [0.3.0] — 2026-07-31

十個模組全部接上共用模組，整併完成。

### Added

- `shared/clock.js` — lookahead 排程器。`chord-trainer`、`playalong`、`falling`、
  `falling-guitar` 四個模組原本各有一份 `setInterval` 排程迴圈，現在共用。
  另含兩個掉落模組共用的圓角矩形繪製。
  （時間→座標換算刻意沒抽出來：那是三行算式，抽掉只會多一層轉手。）
- `shared/timing.js` — 音頭偵測、時間差統計、回饋列。`playalong` 與兩個掉落模組共用。
- `shared/stages.js` — 八關關卡資料，`progress` 與 `index` 的匯出共用。
- `index.html` 補齊十個模組導航，新增「今天練什麼」樂器選擇：
  選一次，`zero`／`fingering`／`demo`／`progress`／`chord-trainer` 五個模組
  就以該樂器為預設。透過 URL 參數 `?inst=` 傳遞，`file://` 下同樣有效。
  不分樂器的模組會把參數原樣帶回，來回切換不會被重設。
- `chord-trainer` 級數模式新增 **capo 建議**與該 key 的完整順階和弦，並多了第七級。
- `B` 和弦補進 `shared/chords.js`。`chord-trainer` 的和弦池本來就有 B，
  現在 `fingering` 也查得到它的按法（吉他從 10 個變 11 個和弦）。
- `playalong` 新增吉他伴奏（只有節拍／吉他／鋼琴）。吉他用真正的開放和弦指型
  逐弦 Karplus–Strong 合成，聽到的就是手上要按的那個和弦。
- 匯出的 markdown 增加自建曲庫。
- `.gitignore` 加入本機曲庫檔案。

### Changed

- **儲存改為兩層後端**。`window.storage` 在 Chrome／Safari／Firefox 裡並不存在，
  只靠它的話指法圖註記、關卡進度、自建曲庫在 `file://` 與網頁版**都存不住**。
  `shared/store.js` 改為先試 `window.storage`，沒有就用 `localStorage`。
  注意 `localStorage` 綁 origin，`file://` 與網頁版是不同的儲存空間，資料不互通——
  要搬資料請用匯出。
- **音色全面改為取樣緩衝生成**，不再用 `OscillatorNode` 逼近。
  吉他是真正的 Karplus–Strong 弦模擬，鋼琴是五個泛音各自獨立衰減，
  參數移植自 PitchPal。低通用兩級 biquad 串接近似四階 Butterworth。
  影響 `demo`、`playalong`、`falling`、`falling-guitar`。
- `shared/audio.js` 加入音色快取。掉落練習每個循環都要重放同樣的音，
  不快取會每輪重算三秒長的緩衝而掉幀。代價是同一個音每次完全一樣，
  少了原本每次微調音的隨機感——這裡選不掉幀。
- `chord-trainer` 刪掉硬寫的六 key 級數對照表，改用 `shared/theory.js`：
  十二個 key 都正確，F／Bb／Eb／Ab 依實務慣例用降記號。
  Key 從六個按鈕改成十二個 key 的下拉選單。
- `chord-trainer` 的按法圖改用 `shared/chords.js`，與 `fingering` 是同一份資料，
  調整任一和弦的按法兩邊會一起變。`triad()` 改用 `theory.parseChordToken()`。
- `songs` 的級數解析改用 `shared/theory.js` 的 `degreeToChord()`，
  保留原本「`6m`、`5sus4` 明寫品質」的行為。
- 十個模組的設計 token 全部改用 `shared/tokens.css`，各頁保留一份 inline fallback。

### Fixed

- **`file://` 下麥克風說明不會出現**。原本的安全環境檢查只看 `window.isSecureContext`，
  但 Chrome 把 `file://` 當成 secure context（`isSecureContext === true`），
  實際上 `getUserMedia` 仍因 opaque origin 被拒。結果使用者只會看到籠統的
  「麥克風被拒絕」而不是真正的原因與解法。現在明確排除 `file:` protocol。
  影響 `listen`、`playalong`、`falling`、`falling-guitar`。

### 抽象化界線（刻意保留的重複）

依 HANDOFF 的判準：**共用「什麼時候」，不共用「畫成什麼樣」**。

- 兩個掉落模組的 canvas renderer **未合併**。鋼琴的黑白鍵幾何與吉他的六弦道
  各自留在自己的檔案裡。共用的只有排程與圓角矩形。
- 回饋建議文案**未合併**。鋼琴慢了是「找鍵找太久」，吉他慢了是「換和弦來不及」，
  那是兩件不同的事。共用的只有統計與列的呈現。

---

## [0.2.0] — 2026-07-30

### Added

- `index.html` 樂器選擇與模組導航。
- 「跟著彈」吉他伴奏。

---

## [0.1.0] — 2026-07-30

第一版。七個原本各自獨立的單檔 HTML 整併成一包，共用程式碼抽出到 `shared/`。

### Added

- `shared/tokens.css`、`theory.js`、`chords.js`、`pitch.js`、`audio.js`、`store.js`。
- 一鍵匯出進度與註記為單一 markdown。
- GitHub Pages 部署設定：`.nojekyll`、`README.md`。

### Removed

- 七份重複的設計 token、兩份重複的音高偵測與麥克風程式碼、
  兩份重複的節拍 click、三份重複的吉他指型資料。
