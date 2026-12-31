# Token Trail

[![CI](https://github.com/Nunnie0602/token-trail/actions/workflows/ci.yml/badge.svg)](https://github.com/Nunnie0602/token-trail/actions/workflows/ci.yml)

用貪食蛇體驗語言模型怎麼寫故事。地圖上的每張字卡都是下一個可能的詞，旁邊是模型算出來的機率。蛇吃掉哪一張，故事就往哪裡走。

## 怎麼玩

1. 選一個開頭，按方向鍵（或 WASD）開始，手機用滑動。空白鍵暫停。
2. 機率越低的詞分數越高，但蛇會變快；機率高的詞分數低，蛇會慢下來。
3. 蛇身是模型的記憶，最多 12 個詞。再長下去，最早的詞就會被忘掉。
4. 吃到結尾的詞，故事完成。撞到牆或自己，故事停在半路。

## 本機開發

需要 Node 22 以上。

```bash
npm install
npm run dev
```

打開 http://localhost:3000 。這個網址只有自己的電腦打得開，要用手機試玩時，改跑 `npm run dev -w game -- --host`，試完就關掉。

送出前跑一次 CI 會做的檢查：

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## 目錄

| 目錄 | 內容 |
|---|---|
| `game/` | 遊戲畫面與引擎（React、Canvas） |
| `shared/` | 故事圖格式與計分 |
| `content/` | 故事圖 `story-graph.json` |
| `pipeline/` | 用 Breeze 2 產生故事圖，以及[審查故事圖](pipeline/README.md)的工具（Python） |
| `footprints/` | 排行榜的 [API](footprints/README.md)（Cloudflare Worker、D1） |

## 部署

遊戲是靜態網站，放在 Cloudflare Pages。排行榜是 Worker 加 D1，照 [footprints/README.md](footprints/README.md#部署) 部署。兩者都用免費方案。

在 Cloudflare 建立 Pages 專案，連到這個 repo：

| 設定 | 值 |
|---|---|
| Production branch | `main` |
| Build command | `npm run build` |
| Build output directory | `game/dist` |
| Root directory | 留空 |
| 環境變數 `VITE_FOOTPRINTS_URL` | 排行榜 API 的網址，結尾不加斜線 |

`VITE_FOOTPRINTS_URL` 沒有設定時，遊戲可以照常玩，只是不會出現「留下足跡」，所以可以先上線遊戲，之後再加排行榜。改了環境變數要重新建置才會生效。

`game/dist` 使用相對路徑，也可以放在別的網站的任何資料夾下，例如 `/game/`。

舊版（FastAPI、Redis、Ollama）保留在 [`v0-portfolio`](https://github.com/Nunnie0602/token-trail/tree/v0-portfolio)。

## 授權

MIT License
