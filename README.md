# 樂器練習

木吉他與鋼琴的初學輔助工具。

這個系統存在是為了讓初學者知道「按哪裡、聽起來該是什麼樣、手怎麼動、彈得準不準」，
因此它**刻意不做**課程、不做曲庫授權、不做音檔處理、不做多使用者。

會記錄練習、也會顯示命中率，但**沒有連續天數**——見下方「約束」。

教學內容不自建，使用 [JustinGuitar](https://www.justinguitar.com/) 的免費課程。

---

## 啟動指令

### 平常練習 —— 不用指令

瀏覽器開 <https://windsjp00171-star.github.io/music-practice/>，
平板已「加到主畫面」的話點桌面圖示即可。

### 改完程式要上線

```powershell
cd "C:\Users\user\Desktop\富毅共享資料夾\程式\MUSIC PRACTICE"; git add -A; git commit -m "改了什麼"; git push
```

推上去約 30 秒後 GitHub Pages 自動重建生效。快取是網路優先（等超過 2.5 秒才用快取），
**不需要**再改 `sw.js` 的 VERSION。

網路很差的時候可能會先看到上一版——快取是這樣救場的。背景那次網路請求仍然會跑完並
更新快取，再進來一次就是新版。

### 本機預覽

```powershell
cd "C:\Users\user\Desktop\富毅共享資料夾\程式\MUSIC PRACTICE"; python -m http.server 8000
```

開 `http://localhost:8000`，`Ctrl+C` 停止。

> **本機預覽與線上版的資料是分開的**（不同 origin）。
> 真正的練習紀錄只在線上版累積，本機只拿來看畫面。

### 改了畫面卻沒變

多半是瀏覽器快取。用無痕視窗確認是程式沒改到還是快取問題：

```powershell
start chrome --new-window --incognito "https://windsjp00171-star.github.io/music-practice/"
```

查部署狀態（回 `built` 即完成）：

```powershell
& "C:\Program Files\GitHub CLI\gh.exe" api repos/windsjp00171-star/music-practice/pages --jq .status
```

---

## 怎麼用

從 `index.html` 進去。

| 模組 | 做什麼 | 需要麥克風 |
|---|---|---|
| `song.html` | 吉他合體與歌曲挑戰 | 選用 |
| `shared/course.js` | 十二關的過關條件 | 必要 |
| `strum.html` | 吉他刷弦：兩種刷法、麥克風算準度 | 選用 |
| `piano-fall.html` | 鋼琴落下音符：等待／跟拍、分手練 | 選用 |
| `cards.html` | 和弦閃卡：先回想再看按法 | 選用 |
| `switch.html` | 一分鐘換和弦：次數紀錄與匯出匯入 | 選用 |
| `zero.html` | 弦名、格數、手指編號、鍵盤地標、指法圖怎麼看 | — |
| `fingering.html` | 吉他 11 個指型、鋼琴三種轉位、個人註記 | — |
| `demo.html` | 換和弦動畫（自動算支點手指）、三和弦音訊、踏板三種踩法對比 | — |
| `chord-trainer.html` | 節拍器 ＋ 隨機和弦提示，含級數模式與 capo 建議 | — |
| `progress.html` | 能力制八關進度 ＋ 通過條件 ＋ 卡點紀錄 ＋ 匯出 | — |
| `playalong.html` | 跟著彈：六首曲目、吉他／鋼琴伴奏、時間差回饋 | 選用 |
| `falling-guitar.html` | 掉落練習 · 吉他：六個練習，canvas 六弦道 | 選用 |
| `falling.html` | 掉落練習 · 鋼琴：五個練習，canvas 鍵盤 | 選用 |
| `songs.html` | 我的曲目：自行輸入和弦譜，支援級數輸入與即時移調 | — |
| `listen.html` | 調音器／逐弦檢查／認音 | **是** |
| `log.html` | 練習日誌：月曆熱區、每天練了什麼、彈得乾淨的最高速度 | — |

**非麥克風功能在 `file://` 下全部正常**：掉落塊、示範音、節拍器、指法圖、進度都照跑。

### 今天練什麼

`index.html` 上方可以選木吉他或鋼琴，它會把選擇寫進下面的模組連結（`?inst=guitar`／`?inst=piano`）。

- `zero`、`fingering`、`demo`、`progress`、`chord-trainer` 會拿它當預設樂器，
  頁內的切換仍然隨時可改
- 其餘模組不分樂器，但會把參數原樣帶回 index，來回切換不會被重設

模組之間用 URL 參數傳遞，因為那在任何環境都成立。
另外首頁會把選擇記下來，從桌面圖示重開（網址是乾淨的 `index.html`）時沿用上次的，
網址上有 `?inst=` 時仍以網址為準。

### 練習設定會被記住

和弦轉換練習的速度、拍號、幾小節換一次、和弦池，兩個掉落練習的練哪一個與速度，
跟著彈的曲目與伴奏——都會記住，不用每次重設。存在 `shared/prefs.js`，
跟其他資料一樣綁 origin（`file://`、`localhost`、線上版各記各的）。

**麥克風開關刻意不記**：記住「開」的話一進頁面就會跳權限視窗。

### 練習日誌

`log.html`。哪天練了什麼、多久，加上掉落練習「彈得乾淨的最高速度」。

- 按下開始才算，練滿 20 秒才記得起來；開著走開超過 90 分鐘會截斷
- 練到一半直接按返回也記得到（`pagehide` 會補寫）
- **沒有連續天數**。漏一天不會有任何反應
- 熱區只畫最近十二週，明細只列最近 30 天。完整的在匯出的 markdown 裡

「彈得乾淨的最高速度」記的是**速度不是分數**：BPM 30 拿 100% 跟 BPM 70 拿 92%，
後者才是進步。所以只有命中率到 90% 才會更新，而且比的是 BPM。
命中率要開麥克風才算得出來。

### 練習中螢幕不會自己暗掉

節拍器、掉落練習、跟著彈、調音器啟動時會擋住螢幕休眠（`shared/wake.js`），
停止就放開。這只在 `https://` 或 `localhost` 有效，其他環境會照系統設定睡。

### 麥克風功能需要 HTTPS

瀏覽器只在 `https://` 或 `localhost` 給麥克風權限，`file://` 拿不到——
這是硬性安全規則，不是設定問題。線上版是 HTTPS，麥克風可以正常用。

---

## 部署

已部署在 GitHub Pages：<https://windsjp00171-star.github.io/music-practice/>

純靜態、無後端、無建置流程。`git push` 後自動重建，見「啟動指令」。

平板可從 Chrome 選「加到主畫面」，之後用桌面圖示開啟會是全螢幕，
且第一次連過網路後就能離線使用（`sw.js`）。

---

## 資料存在哪裡

指法圖註記、關卡進度、自建曲目存在瀏覽器裡。`shared/store.js` 會先找
`window.storage`（沙箱環境才有），沒有就用 `localStorage`。

**`localStorage` 綁 origin**，下面這幾個互不相通：

```
file://                       雙擊開啟
http://localhost:8000         本機 server
https://<帳號>.github.io/...   部署後
```

在一個地方填的進度，換到另一個看不到。要搬資料只能用「匯出 markdown」。

---

## 目錄結構

```
index.html            模組入口
zero / fingering / demo / chord-trainer / progress / listen /
playalong / falling / falling-guitar / songs / log .html
shared/
  tokens.css          設計 token
  skin.css            視覺層（掛在各頁 style 之後）
  clock.js            lookahead 排程器、圓角矩形、畫布解析度對齊
  timing.js           音頭偵測、時間差統計
  stages.js           八關關卡資料
  theory.js           樂理計算（順階和弦、capo、和弦解析）
  chords.js           指型與 voicing 資料
  pitch.js            音高偵測、麥克風
  audio.js            節拍 click、音色合成
  store.js            儲存與匯出
  prefs.js            記住上次的練習設定
  wake.js             練習中不讓螢幕睡著
  log.js              練習日誌與個人最佳
```

### 改東西的時候

**和弦清單、關卡條件、曲目都是純資料**，放在明顯的常數區塊裡：

- 吉他指型、鋼琴和弦 → `shared/chords.js`
- 八關的通過條件 → `shared/stages.js`
- 曲目 → `playalong.html` 的 `SONGS`
- 各模組要顯示哪幾個和弦 → 各 HTML 裡的 `GUITAR_LIST` / `PIANO_LIST` / `CHORD_LIST`

改內容應該是改一個陣列，不是改架構。**不要為了「彈性」做抽象化。**

---

## 約束

- 無框架、無打包工具、無 npm 相依。純 HTML/CSS/JS。
- 共用資源用相對路徑；載入失敗有 inline fallback，不會整頁壞掉。
- 執行期不呼叫任何外部 API。字體以外不連網。
- 不做登入、不做多使用者、不做雲端同步。
- **這條線移過一次，位置要記清楚**（原本是「完全不加遊戲化」）：
  - **有**：練習日誌（哪天練了什麼、多久）、掉落練習的命中率、
    每個練習「彈得乾淨的最高速度」
  - **沒有，而且不要加**：**連續天數**、排行、星等、徽章、combo
  - 連續天數是唯一會「因為漏一天而懲罰你」的機制，使用者放行其他項目時
    明確把它排除。不要因為「日誌都做了，順手加個 streak」就加回來。
  - 排行榜另外還撞到「不做登入、不做多使用者、不做雲端同步」，那條沒有放行。
- **掉落練習永遠不會失敗中斷**，速度可降到 BPM 30。加了命中率也沒有改這件事——
  彈錯照跑，數字只是給你看，不會停下來。
- **曲庫版權界線**：repo 內建曲目只收公有領域作品；自己的譜用「我的曲目」輸入，
  只存在本機，不進 repo（已寫進 `.gitignore`）。

---

## 回饋可靠度分層

這是設計原則，不要改：

| 判斷 | 可靠度 | 處理 |
|---|---|---|
| 單音音高 | 高 | 調音器、認音、逐弦檢查 |
| 彈奏時機（onset） | 高 | `playalong` 與兩個掉落練習的時間差回饋 |
| 根音是否落在和弦內 | 中 | `playalong` 顯示，並標明僅為粗略檢查 |
| 整個和弦是否乾淨 | 低 | **不做即時判斷**，改由 `listen.html` 逐弦檢查 |

最後一列是刻意的：即時多音辨識對初學者最常犯的錯（某條弦被悶掉）最測不出來，
會給出錯誤的肯定，比沒有回饋更糟。

---

## 狀態

所有內容尚未經任何一天實際練習驗證。八關的通過條件、和弦清單、練習曲目、文案，
預期會大幅修改。

版本歷史見 [CHANGELOG.md](CHANGELOG.md)。

---

作者 EMMARK 的其他作品與履歷：[作品集](https://windsjp00171-star.github.io/CLAUDE-DESIGN/)
