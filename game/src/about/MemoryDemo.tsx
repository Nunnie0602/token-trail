import { useRef, useState } from "react";
import { segmentColor } from "../board/drawBoard";
import { MEMORY_LIMIT } from "../config";
import { STORY } from "./example";

/** One phrase short of full, so the second bite already makes the snake forget. */
const START = MEMORY_LIMIT - 1;

export function MemoryDemo() {
  const [eaten, setEaten] = useState(START);
  const resetRef = useRef<HTMLButtonElement>(null);
  const forgotten = STORY.slice(0, Math.max(0, eaten - MEMORY_LIMIT));
  const remembered = STORY.slice(forgotten.length, eaten);

  function eat() {
    setEaten(eaten + 1);
    if (eaten + 1 === STORY.length) {
      // The button is about to be disabled and would lose the focus.
      resetRef.current?.focus();
    }
  }

  return (
    <div className="demo">
      <div
        className="memory-snake"
        role="img"
        aria-label={`蛇身有 ${remembered.length} 節，上限 ${MEMORY_LIMIT} 節`}
      >
        {Array.from({ length: MEMORY_LIMIT }, (_, index) => {
          const age = MEMORY_LIMIT - 1 - index;
          const isBody = age < remembered.length;
          return (
            <i
              key={index}
              className={isBody ? undefined : "free"}
              style={isBody ? { background: segmentColor(age, MEMORY_LIMIT) } : undefined}
            />
          );
        })}
        <i className="head" />
      </div>
      <div className="memory-text">
        <p>
          <span>忘了 {forgotten.length} 段</span>
          <s>{forgotten.join("，")}</s>
        </p>
        <p>
          <span>記得</span>
          <span>{remembered.join("，")}</span>
        </p>
      </div>
      <div className="actions">
        <button type="button" className="primary" disabled={eaten === STORY.length} onClick={eat}>
          再吃一段
        </button>
        <button type="button" ref={resetRef} onClick={() => setEaten(START)}>
          從頭開始
        </button>
      </div>
    </div>
  );
}
