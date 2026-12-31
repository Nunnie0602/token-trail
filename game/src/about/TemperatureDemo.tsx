import { useState } from "react";
import { STEP } from "./example";

/** The temperature the story graph was made with, see pipeline/grow.py. */
const GAME_TEMPERATURE = 5;

/** The shares in the graph belong to the game's temperature. Any other one is a power of them. */
function sharesAt(temperature: number): number[] {
  const weights = STEP.choices.map(({ prob }) => prob ** (GAME_TEMPERATURE / temperature));
  const total = weights.reduce((sum, weight) => sum + weight);
  return weights.map((weight) => weight / total);
}

function describe(temperature: number): string {
  if (temperature === GAME_TEMPERATURE) {
    return "遊戲裡用的就是 5.0。";
  }
  return temperature < GAME_TEMPERATURE
    ? "比遊戲低：機率集中在最順的那幾段。"
    : "比遊戲高：每一段的機會越來越接近。";
}

export function TemperatureDemo() {
  const [temperature, setTemperature] = useState(GAME_TEMPERATURE);
  const shares = sharesAt(temperature);

  return (
    <div className="demo">
      <p className="so-far">
        <span>{STEP.before.join("，")}，</span>
        {STEP.last}⋯⋯
      </p>
      <ul className="odds">
        {STEP.choices.map(({ text }, index) => (
          <li key={text}>
            <i style={{ width: `${shares[index] * 100}%` }} />
            <span>{text}</span>
            <b>{shares[index] < 0.005 ? "不到 1%" : `${Math.round(shares[index] * 100)}%`}</b>
          </li>
        ))}
      </ul>
      <div className="temperature">
        <label htmlFor="temperature">溫度</label>
        <input
          type="range"
          id="temperature"
          min="1"
          max="20"
          step="0.5"
          value={temperature}
          onChange={(event) => setTemperature(Number(event.target.value))}
        />
        <output htmlFor="temperature">{temperature.toFixed(1)}</output>
        <p role="status">{describe(temperature)}</p>
      </div>
    </div>
  );
}
