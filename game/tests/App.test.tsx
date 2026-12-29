import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { straightGraph } from "./testGraph";

vi.mock("../src/loadStoryGraph", () => ({
  loadStoryGraph: () => Promise.resolve(straightGraph(5)),
}));

// Always the first free spot, so no card lies between the snake and the wall above it.
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

async function openHome() {
  render(<App />);
  await act(() => vi.advanceTimersByTimeAsync(0));
}

async function crash() {
  fireEvent.keyDown(window, { key: "ArrowUp" });
  // One step per advance: the next timer only starts after React has rendered.
  for (let count = 0; count < 20; count += 1) {
    await act(() => vi.advanceTimersByTimeAsync(800));
  }
}

function expectFreshRound(opening: string) {
  expect(screen.getByText(`按方向鍵或滑動開始：${opening}⋯⋯`)).toBeInTheDocument();
  expect(screen.getByText("分數 0")).toBeInTheDocument();
  expect(screen.getByText("記憶 1/12")).toBeInTheDocument();
}

describe("starting a round", () => {
  it("lets the player pick one of three openings", async () => {
    await openHome();
    click("開頭二");
    expectFreshRound("開頭二");
  });

  it("starts a new round with the same opening from 再玩一局 (#10)", async () => {
    await openHome();
    click("開頭一");
    await crash();
    expect(screen.getByRole("heading", { name: "撞到了，故事停在這裡" })).toBeInTheDocument();
    click("再玩一局");
    expectFreshRound("開頭一");
  });

  it("starts a new round after going home from the result (#10)", async () => {
    await openHome();
    click("開頭一");
    await crash();
    click("換個開頭");
    click("開頭三");
    expectFreshRound("開頭三");
  });
});

describe("during a round", () => {
  it("pauses with the space bar and shows no server status (#11)", async () => {
    await openHome();
    click("開頭一");
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: " " });
    expect(screen.getByRole("button", { name: "繼續" })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Latency|App Status|FPS/);
  });

  it("starts on a swipe", async () => {
    await openHome();
    click("開頭一");
    const map = screen.getByRole("img", { name: "遊戲地圖" });
    fireEvent.pointerDown(map, { clientX: 100, clientY: 100 });
    fireEvent.pointerMove(map, { clientX: 100, clientY: 60 });
    expect(screen.queryByText(/開始：/)).not.toBeInTheDocument();
  });

  it("keeps the odds switch between rounds", async () => {
    await openHome();
    click("開頭一");
    click("機率：開");
    click("返回首頁");
    click("開頭一");
    expect(screen.getByRole("button", { name: "機率：關" })).toBeInTheDocument();
  });
});
