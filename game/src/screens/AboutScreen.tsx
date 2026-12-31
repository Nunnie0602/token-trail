import { useEffect, useRef } from "react";
import { MemoryDemo } from "../about/MemoryDemo";
import { TemperatureDemo } from "../about/TemperatureDemo";
import { MEMORY_LIMIT } from "../config";

export function AboutScreen({ onBack }: { onBack: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <main className="about">
      <h1 ref={headingRef} tabIndex={-1}>
        從無到有的故事生成
      </h1>
      <p>
        語言模型是看著前文，猜接下來的可能後，生成文本，再一段一段接下去。在這個遊戲中，由你控制怎麼接，而模型負責猜。
      </p>

      <h2>機率與溫度</h2>
      <p>故事進行到這段時，模型判斷接下來可能的五個段落。試著拉動溫度，觀察看看機率怎麼變化吧。</p>
      <TemperatureDemo />
      <p>
        在一般情況下，模型會照機率抽一段。而溫度越低，它就越會接最順、機率最高的那個選項；當溫度越高，冷門選項被選擇的機率也隨之增加。本遊戲的溫度預設為 5.0，抽的這個環節交由你來做：當你選擇的發展越冷門，分數越高、故事越怪，蛇的移動速度也會更快。
      </p>

      <h2>記憶有上限</h2>
      <p>
        模型一次能看到的前文有限。這條蛇只記得最近 {MEMORY_LIMIT} 段，再吃一段，最早的那段就會被忘掉。
      </p>
      <MemoryDemo />
      <p>
        所以故事走到後面，常常接不回開頭。真正的模型記得比這長很多，這裡故意縮短，才看得出來。
      </p>

      <h2>和真正的模型有什麼不同？</h2>
      <ul className="differences">
        <li>
          百分比是這一批選項互相比較之後的結果，加起來是 100%（四捨五入後誤差在 ±2% 內），並不是這個段落在模型所有可能的接法裡實際占的機率。為了讓冷門的選項也看得到，最低會顯示 2%。
        </li>
        <li>
          不同的走法有機會走到同一段劇情，其中的機率是照最可能的那條走法計算，因此不一定和你實際走過的路線相同。
        </li>
        <li>模型實際運作時，一次只會接一小塊文字，遊戲為了呈現效果，調整為一次接一段。</li>
        <li>句子和機率是由本機的模型事先生成的，遊戲進行中並沒有模型實際執行。</li>
      </ul>

      <h2>出處</h2>
      <p>
        本遊戲的內容是透過台灣的開源模型{" "}
        <a
          href="https://huggingface.co/MediaTek-Research/Llama-Breeze2-3B-Instruct"
          target="_blank"
          rel="noreferrer"
        >
          Breeze 2 3B
        </a>{" "}
        生成。本模型由聯發創新基地（MediaTek Research）以 Meta 的 Llama 3.2 為基礎開發，加強了繁體中文的能力，因此本遊戲選擇此模型，以更好地呈現台灣的怪誕故事。
      </p>
      {/* The Llama 3.2 license asks for these two lines. */}
      <p className="built-with" lang="en">
        Built with Llama
      </p>
      <p className="license" lang="en">
        Llama 3.2 is licensed under the{" "}
        <a href="https://www.llama.com/llama3_2/license/" target="_blank" rel="noreferrer">
          Llama 3.2 Community License
        </a>
        , Copyright © Meta Platforms, Inc. All Rights Reserved.
      </p>
      <button type="button" className="primary" onClick={onBack}>
        回到遊戲
      </button>
    </main>
  );
}
