import { useEffect, useRef, type PointerEvent } from "react";
import type { Direction } from "./board";

const KEYS: Record<string, Direction> = {
  arrowup: "up",
  arrowdown: "down",
  arrowleft: "left",
  arrowright: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};

/** Far enough to be a swipe, short enough to turn several times in one stroke. */
const SWIPE_PX = 22;

type Controls = {
  onTurn: (direction: Direction) => void;
  onTogglePause: () => void;
};

/** Arrow keys, WASD and the space bar anywhere on the page; swipes on the element given the handlers. */
export function useControls({ onTurn, onTogglePause }: Controls) {
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const direction = KEYS[event.key.toLowerCase()];
      if (direction) {
        event.preventDefault();
        onTurn(direction);
      } else if (event.key === " " && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        onTogglePause();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onTurn, onTogglePause]);

  return {
    onPointerDown: (event: PointerEvent) => {
      swipeStart.current = { x: event.clientX, y: event.clientY };
    },
    onPointerMove: (event: PointerEvent) => {
      if (!swipeStart.current) {
        return;
      }
      const dx = event.clientX - swipeStart.current.x;
      const dy = event.clientY - swipeStart.current.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) {
        return;
      }
      swipeStart.current = { x: event.clientX, y: event.clientY };
      if (Math.abs(dx) > Math.abs(dy)) {
        onTurn(dx > 0 ? "right" : "left");
      } else {
        onTurn(dy > 0 ? "down" : "up");
      }
    },
    onPointerUp: () => {
      swipeStart.current = null;
    },
    onPointerCancel: () => {
      swipeStart.current = null;
    },
  };
}
