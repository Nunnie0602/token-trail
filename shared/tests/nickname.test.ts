import { describe, expect, it } from "vitest";
import { ANIMALS, DISTRICTS } from "../src/nickname-data.ts";
import { drawNickname, isNickname } from "../src/nickname.ts";

const COUNTS: Record<string, number> = {
  台北市: 12, 新北市: 29, 桃園市: 13, 台中市: 29, 台南市: 37, 高雄市: 38, 基隆市: 7,
  新竹市: 3, 新竹縣: 13, 苗栗縣: 18, 彰化縣: 26, 南投縣: 13, 雲林縣: 20, 嘉義市: 2,
  嘉義縣: 18, 屏東縣: 33, 宜蘭縣: 12, 花蓮縣: 13, 台東縣: 16, 澎湖縣: 6, 金門縣: 6, 連江縣: 4,
};

describe("nickname data", () => {
  it("has every district of every county once", () => {
    const counts = Object.fromEntries(
      Object.entries(DISTRICTS).map(([county, names]) => [county, new Set(names.split(" ")).size]),
    );
    expect(counts).toEqual(COUNTS);
    expect(Object.values(counts).reduce((sum, count) => sum + count)).toBe(368);
  });

  it("has well-formed names, and no habitat that only appears by a typo", () => {
    for (const name of Object.values(DISTRICTS).flatMap((names) => names.split(" "))) {
      expect(name).toMatch(/^\p{Script=Han}{1,3}[區鄉鎮市]$/u);
    }
    const habitats = new Set(Object.values(ANIMALS).flatMap((places) => places.split(" ")));
    expect(habitats.size).toBe(22);
    expect(Object.keys(ANIMALS).length).toBeGreaterThanOrEqual(40);
  });
});

describe("nicknames", () => {
  it("accepts everything it draws", () => {
    for (let count = 0; count < 5000; count += 1) {
      const name = drawNickname();
      expect(isNickname(name), name).toBe(true);
    }
  });

  it("leaves out 區, 鄉, 鎮 and 市, except where only one character would remain", () => {
    expect(isNickname("瑞芳森林的台灣藍鵲")).toBe(true);
    expect(isNickname("東區公園的五色鳥")).toBe(true);
    expect(isNickname("東公園的五色鳥")).toBe(false);
  });

  it("rejects names typed by hand and animals in the wrong place", () => {
    expect(isNickname("三義淺山的石虎")).toBe(true);
    for (const name of ["", "王小明", "三義海岸的石虎", "三義鄉淺山的石虎", "火星淺山的石虎"]) {
      expect(isNickname(name), name).toBe(false);
    }
  });
});
