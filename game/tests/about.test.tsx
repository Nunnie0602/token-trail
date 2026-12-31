import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Story } from "../src/engine/story";
import { ResultScreen } from "../src/screens/ResultScreen";

const story: Story = {
  openingId: "bus",
  nodeId: "end",
  words: ["開頭", "往前走", "（完）"],
  forgotten: 0,
  picks: [1, 0],
  score: 80,
  speedLevel: 0,
  ended: true,
};

const TITLE = { name: "從無到有的故事生成" };
const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
  render(<ResultScreen story={story} onReplay={() => {}} onHome={() => {}} />);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the about page", () => {
  it("opens from the result and returns to the same drawn nickname", async () => {
    fireEvent.click(button("留下足跡"));
    const nickname = document.querySelector(".nickname")!.textContent;
    fireEvent.click(button("點這邊"));
    expect(screen.getByRole("heading", TITLE)).toHaveFocus();
    expect(screen.queryByRole("heading", { name: "故事完成" })).not.toBeInTheDocument();

    fireEvent.click(button("回到遊戲"));
    expect(await screen.findByRole("heading", { name: "故事完成" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", TITLE)).not.toBeInTheDocument();
    expect(document.querySelector(".nickname")).toHaveTextContent(nickname!);
    expect(button("點這邊")).toHaveFocus();
  });

  it("shows the game's odds at 5.0 and sharper ones at a lower temperature", () => {
    fireEvent.click(button("點這邊"));
    const odds = () => screen.getAllByText(/^(\d+%|不到 1%)$/).map((share) => share.textContent);
    expect(odds()).toEqual(["68%", "11%", "10%", "9%", "2%"]);
    fireEvent.change(screen.getByRole("slider", { name: "溫度" }), { target: { value: "1" } });
    expect(odds()).toEqual(["100%", "不到 1%", "不到 1%", "不到 1%", "不到 1%"]);
  });

  it("forgets the first phrase once the snake is full", () => {
    fireEvent.click(button("點這邊"));
    expect(screen.getByText("忘了 0 段")).toBeInTheDocument();
    fireEvent.click(button("再吃一段"));
    fireEvent.click(button("再吃一段"));
    expect(screen.getByText("忘了 1 段")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "蛇身有 12 節，上限 12 節" })).toBeInTheDocument();
    for (let left = 6; left > 0; left -= 1) {
      fireEvent.click(button("再吃一段"));
    }
    expect(button("再吃一段")).toBeDisabled();
    expect(button("從頭開始")).toHaveFocus();
  });
});
