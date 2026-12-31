# 內容管線

用聯發科的 [Llama-Breeze2-3B-Instruct](https://huggingface.co/MediaTek-Research/Llama-Breeze2-3B-Instruct) 離線產生 `content/story-graph.json`，再由人逐一審過。遊戲執行時不需要模型。

需要 NVIDIA 顯示卡（8 GB 以上）、[uv](https://docs.astral.sh/uv/) 和約 10 GB 磁碟空間。以下指令都在 `pipeline/` 執行。

## 重新生成

```bash
uv sync
uv run hf download MediaTek-Research/Llama-Breeze2-3B-Instruct --revision 4676939e7acd0ba1546413ed590d259b730238ff --include "*.safetensors" "*.json" --local-dir .cache/breeze2-3b
uv run python generate.py
```

在 GTX 1070 Ti 上約一小時。開頭、範例文、記憶長度和禁用詞在 `story.py`，圖的大小和機率溫度在 `grow.py`。已經審過的圖不會被蓋掉，除非加上 `--discard-review`。

## 審查

```bash
uv run python review.py
```

打開 http://127.0.0.1:8765 ，每個短句只會出現一次。點一下不合適的短句就會刪除，再點一下恢復。整頁看完按「下一頁」。每個決定都會存在 `phrase-review.json`，可以隨時停下來，看完之後也能再改。

審查只看短句本身合不合適，不看前後怎麼接。全部看完後套用到故事圖：

```bash
uv run python generate.py --apply-review
```

刪掉的短句會從整張圖消失，少了選項的節點改接同一層其他看過的短句，機率重新計算。所有短句都看過，故事圖才能合併。

## 怎麼產生的

1. 每個開頭各長一張圖，一層是故事的一段，共 33 層，每層最多 16 段。
2. 模型讀過走到某一段的故事（最多記得 12 段，和遊戲裡的蛇一樣），接著寫 12 種下一段。
3. 過濾掉太長、重複、簡體字和禁用詞，每層留下 16 段，由同一層的節點共用。
4. 每個節點挑接得最順的幾段當選項。同一段不會給太多節點用，玩起來才不會一直重複。
5. 模型算出每段接在後面的機率，溫度 5.0，再換算成幾個選項之間的百分比。
6. 第 20 段起，模型覺得可以結束時加上「（完）」，第 28 段起一定可以結束。

模型的權重直接載入標準的 Llama 類別，不執行下載回來的程式碼。

## 檢查

```bash
uv run ruff check .
uv run pytest
```
