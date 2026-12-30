import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { isNickname } from "@token-trail/shared/nickname";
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

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => vi.stubGlobal("fetch", fetchMock));

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const drawn = () => document.querySelector(".nickname")!.textContent!;

function show(changes: Partial<Story> = {}) {
  render(<ResultScreen story={{ ...story, ...changes }} onReplay={() => {}} onHome={() => {}} />);
}

async function send() {
  await act(async () => fireEvent.click(button("用這個名字留下足跡")));
}

describe("leaving a footprint", () => {
  it("is only offered for a finished story", () => {
    show({ ended: false });
    expect(screen.queryByRole("button", { name: "留下足跡" })).not.toBeInTheDocument();
  });

  it("draws a name that can be changed five times and never typed", () => {
    show();
    fireEvent.click(button("留下足跡"));
    expect(isNickname(drawn())).toBe(true);
    for (let left = 5; left > 0; left -= 1) {
      fireEvent.click(button(`換一個（剩 ${left} 次）`));
    }
    expect(button("不能再換了")).toBeDisabled();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("sends the path and shows the rank, also outside the top ten", async () => {
    const top = [{ id: 1, nickname: "三義淺山的石虎", score: 900, createdAt: Date.parse("2026-12-03T17:00:00Z") }];
    fetchMock.mockResolvedValue(Response.json({ id: 9, rank: 23, top }, { status: 201 }));
    show();
    fireEvent.click(button("留下足跡"));
    const nickname = drawn();
    await send();

    const [url, request] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://footprints.test/footprints");
    expect(JSON.parse(request!.body as string)).toEqual({
      nickname,
      openingId: "bus",
      picks: [1, 0],
      score: 80,
    });
    expect(screen.getByText("這一局是本月第 23 名")).toBeInTheDocument();
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    // 17:00 UTC is already the next day in Taiwan.
    expect(rows[0]).toHaveTextContent("1三義淺山的石虎900 分12/04");
    expect(rows[1]).toHaveClass("own");
    expect(rows[1]).toHaveTextContent(`23${nickname}80 分`);
  });

  it("does not list the own footprint twice", async () => {
    const own = { id: 9, nickname: "三義淺山的石虎", score: 80, createdAt: Date.now() };
    fetchMock.mockResolvedValue(Response.json({ id: 9, rank: 1, top: [own] }, { status: 201 }));
    show();
    fireEvent.click(button("留下足跡"));
    await send();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("explains a refusal and allows another try", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ error: "too_many_footprints" }, { status: 429 }));
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    show();
    fireEvent.click(button("留下足跡"));
    await send();
    expect(screen.getByRole("alert")).toHaveTextContent("送得太頻繁了");
    await send();
    expect(screen.getByRole("alert")).toHaveTextContent("請檢查網路");
    expect(button("用這個名字留下足跡")).toBeEnabled();
  });
});
