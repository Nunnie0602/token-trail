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

`game/dist` 使用相對路徑，可以放在網站的任何資料夾下，例如 `/game/`。

舊版（FastAPI、Redis、Ollama）保留在 [`v0-portfolio`](https://github.com/Nunnie0602/token-trail/tree/v0-portfolio)。

## 授權

MIT License
