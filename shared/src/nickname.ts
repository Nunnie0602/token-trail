import { ANIMALS, DISTRICTS } from "./nickname-data.ts";

/** How often a player may draw another nickname for the same footprint. */
export const MAX_REDRAWS = 5;

/** "瑞芳區" is called 瑞芳, but "東區" would make no sense as 東. */
function shortName(district: string): string {
  return district.length > 2 ? district.slice(0, -1) : district;
}

const districts = [
  ...new Set(Object.values(DISTRICTS).flatMap((names) => names.split(" ").map(shortName))),
];

/** Every place and animal that belong together, such as "淺山的石虎". */
const residents = Object.entries(ANIMALS).flatMap(([animal, habitats]) =>
  habitats.split(" ").map((habitat) => `${habitat}的${animal}`),
);

const knownDistricts = new Set(districts);
const knownResidents = new Set(residents);

function pick<Item>(items: Item[], random: () => number): Item {
  return items[Math.floor(random() * items.length)]!;
}

/** "{鄉鎮市區}{棲地}的{台灣原生動物}", such as "三義淺山的石虎". */
export function drawNickname(random: () => number = Math.random): string {
  // The animal first, so one with many habitats is not drawn more often.
  const [animal, habitats] = pick(Object.entries(ANIMALS), random);
  const habitat = pick(habitats.split(" "), random);
  return `${pick(districts, random)}${habitat}的${animal}`;
}

/** Whether drawNickname could have made this name. Anything typed by hand fails. */
export function isNickname(name: string): boolean {
  // The short name of a district has two or three characters.
  return [2, 3].some(
    (length) =>
      knownDistricts.has(name.slice(0, length)) && knownResidents.has(name.slice(length)),
  );
}
