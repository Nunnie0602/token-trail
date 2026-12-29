import type { StoryGraph } from "@token-trail/shared/story-graph";

type HomeScreenProps = {
  openings: StoryGraph["openings"];
  onStart: (openingId: string) => void;
};

/** The title is a snake: read from tail to head, the newest letter sits next to the head. */
function SnakeTitle() {
  return (
    <h1 className="snake-title" aria-label="Token Trail">
      {[..."TOKEN TRAIL"].map((letter, index) => (
        <span key={index} className={letter === " " ? "gap" : undefined}>
          {letter}
        </span>
      ))}
      <span className="head" />
    </h1>
  );
}

export function HomeScreen({ openings, onStart }: HomeScreenProps) {
  return (
    <main className="home">
      <SnakeTitle />
      <p className="tagline">吃字詞，接出一篇怪故事。</p>
      <h2>選一個開頭</h2>
      <div className="openings">
        {openings.map((opening) => (
          <button key={opening.id} type="button" onClick={() => onStart(opening.id)}>
            {opening.text}
          </button>
        ))}
      </div>
      <ul className="rules">
        <li>冷門的詞分數高，但蛇會變快。</li>
        <li>蛇身就是記憶，太長就會忘掉開頭。</li>
        <li>吃到結尾的詞，故事就結束。</li>
      </ul>
    </main>
  );
}
