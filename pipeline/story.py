"""What the model is asked to write, and which of its phrases are usable."""

from difflib import SequenceMatcher

# The three openings on the home screen: id, text.
OPENINGS = [
    ("overtime", "加班回家途中"),
    ("typhoon", "颱風假前一晚"),
    ("weekend", "週末深夜"),
]

END = "（完）"

# The model continues a text that already contains finished stories. It keeps to
# their short phrases and calm tone far better than when it is given instructions.
EXAMPLES = """以下是台灣作家寫的極短篇怪故事。每篇都是日常生活裡突然出了怪事，語氣平靜。\
全篇由二到八個字的短句組成，每一句都接得上前一句。

故事：下班回到家，門口多了一雙鞋，不是我的尺寸，屋裡傳來炒菜聲，我一個人住，廚房站著一隻黑熊，\
牠穿著我的圍裙，叫我先去洗手，桌上擺了四道菜，味道像外婆煮的，牠問我工作順不順利，我說還可以，\
牠幫我盛了一碗湯，窗外開始下雨，牠說末班車要開了，牠把圍裙摺好，回頭叫我早點睡，\
隔天冰箱裝滿了菜，門口留著一把傘。（完）

故事：早餐店今天沒開，鐵門貼著一張紙，上面寫著我的名字，我敲了三下，裡面有人應聲，\
老闆娘變得很小，坐在蛋盒裡面，問我要不要加蛋，我說照舊就好，她推著鍋鏟走，蛋餅比她還大，\
隔壁阿伯走進來，好像什麼都沒看到，他多給了十塊，說辛苦她了，原來大家都知道，\
我把蛋餅吃完，明天還要上班。（完）

故事："""

# The same memory as the snake in the game: older phrases are out of the model's sight.
MEMORY = 12

MIN_CHARS = 3
MAX_CHARS = 8
TOO_SIMILAR = 0.55

# Anything a first look can rule out, so the reviewer does not have to.
BLOCKED = (
    "自殺 殺 燒炭 棺材 扭斷 黑社會 慰安 武漢 肺炎 大便 保險套 乞丐 屍 死 "
    "血 強暴 性 裸 胸 屁 尿 屎 幹 靠北 毒 槍 炸彈 總統 "
    "政黨 選舉 共產 國民黨 民進黨 中國 統一 獨立 病毒 癌 瞎 殘廢 啞 瘋子 "
    "白癡 智障 番 胖 醜 妓 奴 神經病 上帝 佛祖 阿拉 耶穌"
).split()
BAD_STARTS = tuple("的了嗎呢吧著過們地得")
BAD_ENDS = tuple("的和與在把被是從對向而但於跟或將讓給")


def prompt(words: list[str]) -> str:
    """The story so far, without the comma that would follow it."""
    return EXAMPLES + "，".join(words[-MEMORY:])


def is_usable(phrase: str) -> bool:
    if not MIN_CHARS <= len(phrase) <= MAX_CHARS:
        return False
    if not all("一" <= char <= "鿿" for char in phrase):
        return False
    try:
        phrase.encode("big5")  # Simplified characters are not in Big5.
    except UnicodeEncodeError:
        return False
    if phrase.startswith(BAD_STARTS) or phrase.endswith(BAD_ENDS):
        return False
    return not any(word in phrase for word in BLOCKED)


def is_similar(phrase: str, other: str) -> bool:
    return SequenceMatcher(None, phrase, other).ratio() >= TOO_SIMILAR
