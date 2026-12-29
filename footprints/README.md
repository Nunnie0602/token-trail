# 足跡 API

排行榜的後端，用 Cloudflare Worker 和 D1。只收完成的故事：前端送出開頭、每一步選了第幾個候選、暱稱和分數，這裡用同一份故事圖和 `shared/` 的計分重算一次，對不上就不收。

| 端點 | 用途 | 回應 |
|---|---|---|
| `GET /footprints` | 本月前 10 名（臺灣時間） | `200 { top }` |
| `POST /footprints` | 留下足跡 | `201 { id, rank, top }` |
| `DELETE /footprints/:id` | 下架，需要 `Authorization: Bearer <ADMIN_TOKEN>` | `204` |

| 錯誤 | 狀態碼 | 原因 |
|---|---|---|
| `invalid_footprint` | 400 | 路徑走不到結尾、暱稱不是抽出來的，或格式不對 |
| `forbidden` | 403 | 下架時沒有帶對權杖 |
| `not_found` | 404 | 沒有這個端點或這筆足跡 |
| `score_mismatch` | 409 | 分數和重算的不同，可能是玩家開著舊版故事圖 |
| `too_many_footprints` | 429 | 同一來源每分鐘 1 則、每天 10 則 |

資料庫只存暱稱、分數、路徑、時間，以及加鹽雜湊過的來源位址。

## 本機執行

```bash
cp .dev.vars.example .dev.vars
npm run dev
```

## 測試

```bash
npm test
```
