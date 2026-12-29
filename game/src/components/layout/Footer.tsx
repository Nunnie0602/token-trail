import type { FpsStats } from "../../utils/fpsStats";

type FooterProps = {
  fpsStats: FpsStats;
};

export function Footer({ fpsStats }: FooterProps) {
  const fpsLabel =
    fpsStats.samples > 0
      ? `${fpsStats.current} (avg ${fpsStats.avg}, min ${fpsStats.min})`
      : `${fpsStats.current}`;

  return (
    <footer className="app-footer">
      <span>FPS: {fpsLabel}</span>
    </footer>
  );
}
