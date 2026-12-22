"""
Daily Brief の設定・カテゴリ定義・RSSフィード一覧。
アルゴリズムによるパーソナライズを排除し、編集部が選定した主要フィードのみを使用する。
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class CategoryDef:
    id: str
    label: str
    emoji: str
    description: str


@dataclass(frozen=True)
class FeedSource:
    name: str
    url: str
    category: str
    lang: str  # "ja" or "en"
    max_items: int = 8


# カテゴリ定義（表示順）
CATEGORIES: list[CategoryDef] = [
    CategoryDef("japan", "日本時事", "🇯🇵", "日本の政治・社会・政策など新聞の一面級ニュース"),
    CategoryDef("world", "世界時事", "🌍", "国際情勢・外交・世界の主要トピック"),
    CategoryDef("economy", "経済・ビジネス", "💹", "金融・市場・産業動向・企業ニュース"),
    CategoryDef("ai_gadget", "AI・ガジェット", "🤖", "AIの最新動向・実践的活用・注目ガジェット"),
    CategoryDef("science", "科学・技術", "🔬", "宇宙・物理・バイオ・新素材・注目の研究"),
    CategoryDef("culture", "アート・カルチャー", "🎨", "美術・建築・デザイン・深いコラム・時々ファッション"),
    CategoryDef("entertainment", "エンタメ", "🎬", "芸能界・アニメ・漫画・映画・ドラマの注目ニュースや話題作"),
    CategoryDef("sports", "スポーツ", "🏅", "幅広いスポーツ（野球の浅い話題は除外）"),
    CategoryDef("discovery", "未知の扉", "🧭", "歴史・考古学・心理・民俗・自然など新しいジャンルを知る枠"),
]

CATEGORY_MAP: dict[str, CategoryDef] = {c.id: c for c in CATEGORIES}

# 国内外の主要RSSフィード一覧
# 1つのフィードが取得失敗しても全体を止めずにスキップする設計
RSS_FEEDS: list[FeedSource] = [
    # --- 🇯🇵 日本時事 ---
    FeedSource("Yahoo!ニュース（主要）", "https://news.yahoo.co.jp/rss/topics/top-picks.xml", "japan", "ja", 10),
    FeedSource("Yahoo!ニュース（国内）", "https://news.yahoo.co.jp/rss/topics/domestic.xml", "japan", "ja", 10),
    FeedSource("朝日新聞デジタル（速報）", "https://www.asahi.com/rss/asahi/newsheadlines.rdf", "japan", "ja", 10),
    FeedSource("毎日新聞（速報）", "https://mainichi.jp/rss/etc/mainichi-flash.rss", "japan", "ja", 10),

    # --- 🌍 世界時事 ---
    FeedSource("BBC News (World)", "https://feeds.bbci.co.uk/news/world/rss.xml", "world", "en", 10),
    FeedSource("The Guardian (World)", "https://www.theguardian.com/world/rss", "world", "en", 8),
    FeedSource("NPR News (World)", "https://feeds.npr.org/1004/rss.xml", "world", "en", 6),
    FeedSource("Yahoo!ニュース（国際）", "https://news.yahoo.co.jp/rss/topics/world.xml", "world", "ja", 6),

    # --- 💹 経済・ビジネス ---
    FeedSource("Yahoo!ニュース（経済）", "https://news.yahoo.co.jp/rss/topics/business.xml", "economy", "ja", 8),
    FeedSource("東洋経済オンライン", "https://toyokeizai.net/list/feed/rss", "economy", "ja", 6),
    FeedSource("CNBC Top News", "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114", "economy", "en", 6),

    # --- 🤖 AI・ガジェット ---
    FeedSource("The Verge", "https://www.theverge.com/rss/index.xml", "ai_gadget", "en", 8),
    FeedSource("Ars Technica", "https://feeds.arstechnica.com/arstechnica/index", "ai_gadget", "en", 6),
    FeedSource("ITmedia AI+", "https://rss.itmedia.co.jp/rss/2.0/aiplus.xml", "ai_gadget", "ja", 6),
    FeedSource("Gizmodo Japan", "https://www.gizmodo.jp/index.xml", "ai_gadget", "ja", 6),
    FeedSource("GIGAZINE", "https://gigazine.net/news/rss_2.0/", "ai_gadget", "ja", 6),

    # --- 🔬 科学・技術 ---
    FeedSource("ScienceDaily", "https://www.sciencedaily.com/rss/top.xml", "science", "en", 8),
    FeedSource("Phys.org", "https://phys.org/rss-feed/", "science", "en", 8),
    FeedSource("MIT Technology Review", "https://www.technologyreview.com/feed/", "science", "en", 6),
    FeedSource("WIRED.jp", "https://wired.jp/feed/rss", "science", "ja", 6),

    # --- 🎨 アート・カルチャー・ファッション ---
    FeedSource("Colossal (Art & Design)", "https://www.thisiscolossal.com/feed/", "culture", "en", 6),
    FeedSource("Dezeen (Architecture & Design)", "https://www.dezeen.com/feed/", "culture", "en", 6),
    FeedSource("AXIS Web", "https://www.axismag.jp/feed", "culture", "ja", 6),
    FeedSource("FASHIONSNAP", "https://www.fashionsnap.com/rss.xml", "culture", "ja", 5),

    # --- 🎬 エンタメ（芸能・アニメ・漫画・映画・ドラマ） ---
    FeedSource("Yahoo!ニュース（エンタメ）", "https://news.yahoo.co.jp/rss/topics/entertainment.xml", "entertainment", "ja", 8),
    FeedSource("コミックナタリー", "https://natalie.mu/comic/feed/news", "entertainment", "ja", 8),
    FeedSource("映画ナタリー", "https://natalie.mu/eiga/feed/news", "entertainment", "ja", 8),
    FeedSource("アニメ！アニメ！", "https://animeanime.jp/rss/index.rdf", "entertainment", "ja", 6),

    # --- 🏅 スポーツ ---
    FeedSource("BBC Sport", "https://feeds.bbci.co.uk/sport/rss.xml", "sports", "en", 8),
    FeedSource("Yahoo!ニュース（スポーツ）", "https://news.yahoo.co.jp/rss/topics/sports.xml", "sports", "ja", 8),

    # --- 🧭 未知の扉（セレンディピティ枠） ---
    FeedSource("The Conversation", "https://theconversation.com/global/articles.atom", "discovery", "en", 8),
    FeedSource("Atlas Obscura", "https://www.atlasobscura.com/feeds/latest", "discovery", "en", 6),
    FeedSource("Quanta Magazine", "https://api.quantamagazine.org/feed/", "discovery", "en", 5),
    FeedSource("ナゾロジー", "https://nazology.kusuguru.co.jp/feed", "discovery", "ja", 6),
]

# RSS取得時の共通設定
REQUEST_TIMEOUT_SEC = 12
MAX_ARTICLE_AGE_HOURS = 72  # 週末や週刊系コラムも拾えるよう72時間まで許容
SUMMARY_MAX_CHARS = 240
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36 DailyBriefBot/1.0"
)
