/** A real step from the story graph: what was written so far, and the five phrases Breeze 2 weighed. */
export const STEP = {
  before: ["加班回家途中", "公車突然停下來", "司機叫我們下車", "後車門開著", "燈光很亮"],
  last: "走進去了",
  choices: [
    { text: "發現不對勁", prob: 0.6799 },
    { text: "沒有門把手", prob: 0.1143 },
    { text: "無家可歸的我", prob: 0.0974 },
    { text: "站在收銀機前", prob: 0.0884 },
    { text: "車上只有燈光開著", prob: 0.02 },
  ],
};

/** A whole story from the graph, long enough for the snake to forget its beginning. */
export const STORY = [
  "加班回家途中",
  "公車突然停下來",
  "司機叫我們下車",
  "方向燈開著",
  "路燈忽明忽滅",
  "隧道的盡頭",
  "站著一個人影",
  "牠在招手",
  "牠穿著我的圍裙",
  "問我工作順不順利",
  "霧散了",
  "牠把圍裙摺好",
  "牠說末班車要開了",
  "牠把我載到目的地",
  "前方路況不佳",
  "會有許多危險",
  "好好駕駛",
  "離家越遠",
  "牠親口告訴我",
];
