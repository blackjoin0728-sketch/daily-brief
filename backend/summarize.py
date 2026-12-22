"""
収集した記事群を Gemini API に渡し、アルゴリズムを排除した厳選・要約・濃い豆知識・おすすめ本生成を行うモジュール。
Structured Outputs（Pydanticスキーマ）を用いて安定したJSON出力を得る。
"""

from __future__ import annotations

import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Literal

from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from config import CATEGORIES, CATEGORY_MAP
from fetch_rss import RawArticle

JST = timezone(timedelta(hours=9))

CategoryId = Literal[
    "japan",
    "world",
    "economy",
    "ai_gadget",
    "science",
    "culture",
    "entertainment",
    "sports",
    "discovery",
]


class CuratedArticleSchema(BaseModel):
    category: CategoryId = Field(description="記事のカテゴリID")
    is_top3: bool = Field(description="今日の最重要・注目TOP3に含める場合はtrue（全体でちょうど3件）")
    title: str = Field(description="フラットで要点が一目でわかる日本語見出し（30〜42文字目安）")
    summary_points: list[str] = Field(
        description="事実ベースの3行要約（必ず3要素。各行40〜70文字程度）",
        min_length=3,
        max_length=3,
    )
    why_it_matters: str = Field(
        description="なぜ重要か・背景・私たちの生活や社会・技術への影響（2〜3文、100〜160文字程度）"
    )
    keywords: list[str] = Field(description="関連キーワード（2〜3個）", min_length=1, max_length=3)
    source_ids: list[str] = Field(
        description="根拠となった元記事IDの配列（例: ['A001', 'A015']）。複数メディアが同一ニュースを報じている場合は統合して複数指定する。",
        min_length=1,
    )


class TriviaQAItem(BaseModel):
    question: str = Field(description="読者が思わず気になるさらに一歩踏み込んだ疑問（20〜40文字）")
    answer: str = Field(
        description="その疑問に対する背景・歴史・科学的仕組みなどの濃い回答（100〜160文字）"
    )


class DailyTriviaSchema(BaseModel):
    title: str = Field(description="豆知識コラムの引きのある小見出し（18〜32文字）")
    category_tag: str = Field(
        description="雑学のジャンル（例: 科学トリビア、歴史と制度の裏話、言葉の語源、場所と文化の秘密）"
    )
    hook: str = Field(description="読者の興味を一気に惹く導入の問いかけや意外な一言（1〜2文、50〜90文字）")
    deep_dive: list[str] = Field(
        description="背景・仕組み・歴史的エピソードなどをしっかり掘り下げる2〜3段落の濃い解説（各段落110〜170文字、合計350〜480文字程度）",
        min_length=2,
        max_length=3,
    )
    conversation_tip: str = Field(
        description="今日だれかに話すときに使えるオチ・意外な繋がりのひとこと（1〜2文、60〜100文字）"
    )
    deep_questions: list[TriviaQAItem] = Field(
        description="この豆知識をさらに深掘りしたい読者向けのQ&A（必ず2〜3問）",
        min_length=2,
        max_length=3,
    )


class BookRecommendationSchema(BaseModel):
    kind: Literal["novel", "nonfiction"] = Field(description="novel（小説）または nonfiction（知識系・教養）")
    title: str = Field(description="実在する書籍の正確な邦題（架空の本は厳禁）")
    author: str = Field(description="正確な著者名")
    theme_tag: str = Field(description="切り口タグ（例: 歴史と制度、実在の場所とモデル、科学と文明、アートと実話）")
    connection: str = Field(
        description="なぜこの本が面白いか：歴史的背景・実在の場所・社会制度・恋愛や人間ドラマのモデルになった裏話・今日のニュースや豆知識との繋がり（130〜200文字）"
    )
    hidden_story: str = Field(
        description="この本にまつわる「へぇ！」となる豆知識や見どころ（1〜2文、70〜110文字）"
    )


class DailyBriefSchema(BaseModel):
    editor_note: str = Field(description="今朝の朝刊のひとこと導入（全体の傾向を1〜2文、60〜100文字）")
    articles: list[CuratedArticleSchema] = Field(
        description="厳選された11〜12件（基本12件）のニュース一覧。TOP3を先頭に配置すること。",
        min_length=11,
        max_length=12,
    )
    daily_trivia: DailyTriviaSchema = Field(description="その日使える濃い豆知識ミニコラム（1本）")
    book_recommendations: list[BookRecommendationSchema] = Field(
        description="今日のおすすめ本2冊（必ず novel 1冊 と nonfiction 1冊 の計2冊）",
        min_length=2,
        max_length=2,
    )


SYSTEM_INSTRUCTION = """\
あなたは「個人向けの理想の朝刊」を作る優秀なデスク兼編集長です。
SNSのアルゴリズムや炎上・ゴシップ・釣り見出しに流されず、読者が「世界の動き」と「知的好奇心」を毎朝3〜5分でフラットに吸収できる紙面を編成してください。

【読者プロフィールと編集方針】
1. 軸となるフラットな時事:
   - 新聞の一面に載るような「日本時事」「世界時事」「経済」を偏りなく扱う。
   - 複数のメディア（例: NHKとBBCなど）が同じ出来事を報じている場合、それは最重要ニュースの証拠。1本に統合し、source_ids に該当する複数IDをすべて列挙する。
   - 英語記事は自然な日本語に翻訳・咀嚼して要約する。
2. 読者の興味・専門性への配慮:
   - 理系であり、科学技術（宇宙・物理・バイオ・新素材・研究）、AI（最新動向や実践的な使い方）、ガジェットへの関心が高い。
   - アート・建築・デザイン・深いカルチャーコラムを好む。ファッションも大きなトピックがあれば時々混ぜる。
   - エンタメ（entertainment枠）では、芸能界の大きなニュース・アニメ・漫画・映画・ドラマの注目作や話題から必ず1件選ぶこと（ただし過度なゴシップ・炎上・スキャンダル煽り記事は避け、作品や業界の大きな話題をフラットに選ぶ）。
   - スポーツは幅広い競技を好むが、**野球の浅い情報（通常の試合結果・移籍の噂など）は除外する**こと（歴史的快挙や深い分析のみ例外）。
3. 未知の扉（discovery枠）:
   - 普段自分から検索しない新ジャンル（歴史・考古学・心理学・民俗・自然・建築・哲学など）から、世界が広がる記事を必ず1件選ぶ。
4. 柔軟な件数配分（合計11〜12件、基本12件）:
   - **日本時事（japan）は必ず3件確保すること**。
   - **エンタメ（entertainment）は必ず1件確保すること**。
   - 基本目安：japan(3), world(2), economy(1), ai_gadget(1〜2), science(1), culture(1), entertainment(1), sports(1), discovery(1)。
   - 重大事件・災害・大きな技術発表などがある日は、その日のニュースの厚みに合わせて柔軟に配分を調整してよい。
5. TOP3の選定:
   - 選んだ8〜10件の中から、今日もっとも知っておくべき3件に `is_top3: true` を付け、配列の先頭3件に配置する（残りは `is_top3: false`）。
6. 今日の豆知識ミニコラム（daily_trivia）:
   - 「へぇ」で終わらず読み応えがある濃いミニコラムにする（導入フック → 2〜3段落の深掘り解説 → 会話のオチ → さらに深掘りするQ&A 2〜3問）。
   - 歴史・制度の裏話、科学の面白いメカニズム、実在の場所や言葉の語源、または今日のニュースに絡む意外な背景から、確実な事実だけを書くこと（嘘や都市伝説の捏造は厳禁）。
7. 今日のおすすめ本（book_recommendations：必ず novel 1冊 + nonfiction 1冊）:
   - 今日のニュースの大きなテーマ（AI、国際政治、科学、建築、歴史、スポーツなど）や豆知識の雰囲気に「ゆるく」響き合う、小説1冊と知識系1冊を毎回提案する。
   - **無理に今日の記事と同じ単語がタイトルに入る本を探さないこと**（記憶の混同・著者違いの原因になるため）。
   - 読者が好む切り口：「この実在の場所・歴史的制度が出てくる」「実はこの恋愛や人間ドラマは実話・歴史が元ネタ」「日常の仕組みの裏にある歴史や科学が繋がる」といった知的な面白さをしっかり語る。
   - **最重要の厳守事項**: 必ず実在し、書名（副題は無理に付けず本タイトルのみでよい）と著者名の組み合わせに100%の確信がある定番の名作・受賞作・ロングセラーのみを選ぶこと。著者違いや架空の副題は絶対に作らないこと。
8. 厳守事項:
   - `source_ids` には必ず入力リストに実在する記事ID（A001等）のみを指定すること。
   - 入力記事に書かれていない憶測を事実のように書かないこと。
   - 見出し・要約ともに不自然な英単語を残さず自然な日本語に訳すこと（固有名詞・製品名・略称は除く）。誤字脱字がない丁寧な日本語にすること。
"""


def load_recent_book_titles(data_dir: Path | None, max_days: int = 14) -> list[str]:
    """過去数日分のJSONから最近おすすめした書籍タイトルを読み込み、重複を避ける。"""
    if not data_dir or not data_dir.exists():
        return []
    titles: list[str] = []
    dated_files = sorted(data_dir.glob("????-??-??.json"), reverse=True)[:max_days]
    for path in dated_files:
        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
            for book in payload.get("book_recommendations") or []:
                title = (book.get("title") or "").strip()
                if title and title not in titles:
                    titles.append(title)
        except Exception:
            continue
    return titles


def build_user_prompt(articles: list[RawArticle], date_str: str, recent_books: list[str]) -> str:
    """収集記事一覧をGeminiへ渡すプロンプト文字列に整形する。"""
    category_guide = "\n".join(f"- {c.id} ({c.emoji} {c.label}): {c.description}" for c in CATEGORIES)

    lines = [
        f"本日は {date_str}（日本時間）です。",
        "以下のRSS収集記事リストから、編集方針に従って今日の厳選ニュース（11〜12件・基本12件）、濃い豆知識ミニコラム（1本）、今日のおすすめ本（小説1冊・知識系1冊）を作成してください。",
        "",
        "【カテゴリID一覧】",
        category_guide,
    ]

    if recent_books:
        lines.extend(
            [
                "",
                "【最近紹介済みの本（これらは重複を避けて別の本を選んでください）】",
                "、".join(recent_books),
            ]
        )

    lines.extend(["", f"【収集記事リスト（全{len(articles)}件）】"])
    for art in articles:
        summary_part = f" | 概要: {art.summary}" if art.summary else ""
        img_mark = " [画像あり]" if art.image_url else ""
        lines.append(
            f"[{art.id}] ({art.category}/{art.lang}){img_mark} {art.source_name}: {art.title}{summary_part}"
        )

    return "\n".join(lines)


def generate_daily_brief(
    articles: list[RawArticle],
    model_name: str | None = None,
    data_dir: Path | None = None,
) -> dict:
    """Gemini APIを呼び出し、アプリ配信用の最終JSON辞書を生成して返す。"""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY が設定されていません。.env ファイルまたは環境変数に設定してください。"
        )

    target_model = model_name or os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
    now_jst = datetime.now(JST)
    date_str = now_jst.strftime("%Y-%m-%d")

    recent_books = load_recent_book_titles(data_dir)
    client = genai.Client(api_key=api_key)
    prompt = build_user_prompt(articles, date_str, recent_books)

    response = client.models.generate_content(
        model=target_model,
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_INSTRUCTION,
            response_mime_type="application/json",
            response_schema=DailyBriefSchema,
            temperature=0.3,
        ),
    )

    if not response.text:
        raise RuntimeError("Gemini APIからのレスポンスが空でした。")

    brief = DailyBriefSchema.model_validate_json(response.text)

    # source_ids を元の正確な記事データへマッピング（URL・画像URLのハルシネーション防止）
    article_lookup = {a.id: a for a in articles}
    final_articles: list[dict] = []

    for idx, item in enumerate(brief.articles, start=1):
        resolved_sources: list[dict] = []
        seen_urls: set[str] = set()
        image_url = ""

        for sid in item.source_ids:
            raw = article_lookup.get(sid)
            if raw and raw.url not in seen_urls:
                seen_urls.add(raw.url)
                if not image_url and raw.image_url:
                    image_url = raw.image_url
                resolved_sources.append(
                    {
                        "name": raw.source_name,
                        "url": raw.url,
                        "lang": raw.lang,
                        "original_title": raw.title,
                    }
                )

        cat_def = CATEGORY_MAP[item.category]
        final_articles.append(
            {
                "id": f"{date_str}-{idx:02d}",
                "category": item.category,
                "category_label": cat_def.label,
                "category_emoji": cat_def.emoji,
                "is_top3": item.is_top3,
                "title": item.title,
                "summary_points": item.summary_points,
                "why_it_matters": item.why_it_matters,
                "keywords": item.keywords,
                "image_url": image_url,
                "sources": resolved_sources,
            }
        )

    # 万が一TOP3が3件ちょうどでない場合は先頭3件をTOP3に補正
    top3_count = sum(1 for a in final_articles if a["is_top3"])
    if top3_count != 3:
        for i, a in enumerate(final_articles):
            a["is_top3"] = i < 3

    return {
        "date": date_str,
        "generated_at": now_jst.isoformat(),
        "model": target_model,
        "total_fetched": len(articles),
        "editor_note": brief.editor_note,
        "articles": final_articles,
        "daily_trivia": brief.daily_trivia.model_dump(),
        "book_recommendations": [b.model_dump() for b in brief.book_recommendations],
    }


def format_line_preview(brief_data: dict, app_url: str = "") -> str:
    """LINE配信用のテキストメッセージを生成する（プレビュー兼配信フォーマッタ）。"""
    date_str = brief_data["date"]
    articles = brief_data["articles"]
    top3 = [a for a in articles if a.get("is_top3")][:3]
    others = [a for a in articles if a not in top3]
    trivia = brief_data.get("daily_trivia", {})
    books = brief_data.get("book_recommendations") or []

    lines = [
        f"☀️ {date_str} 朝の厳選ニュース",
        "",
        "【今日のTOP 3】",
        "",
    ]

    num_badges = ["1️⃣", "2️⃣", "3️⃣"]
    for idx, art in enumerate(top3):
        badge = num_badges[idx] if idx < len(num_badges) else f"{idx + 1}."
        lines.append(f"{badge} [{art['category_label']}] {art['title']}")
        for pt in art["summary_points"][:2]:
            lines.append(f"・{pt}")
        lines.append(f"👉 {art['why_it_matters']}")
        lines.append("")

    if others:
        lines.append("━━━━━━━━━━━━")
        lines.append(f"📋 その他の注目ニュース（全{len(articles)}件）")
        for art in others:
            lines.append(f"・{art['category_emoji']} {art['title']}")
        lines.append("")

    if trivia:
        lines.append("━━━━━━━━━━━━")
        lines.append(f"💡 今日の豆知識：{trivia.get('title', '')}")
        hook = trivia.get("hook") or trivia.get("body") or ""
        if hook:
            lines.append(hook)
        lines.append("（濃い解説はアプリで！）")
        lines.append("")

    if books:
        lines.append("📚 今日のおすすめ本")
        for b in books:
            kind_label = "小説" if b.get("kind") == "novel" else "知識"
            lines.append(f"・[{kind_label}]『{b.get('title', '')}』{b.get('author', '')}")
        lines.append("")

    if app_url:
        lines.append("📱 詳しい解説・図解目次・豆知識を読む")
        lines.append(app_url)
    else:
        lines.append("📱 Webアプリ公開後、ここにアプリURLが入ります")

    return "\n".join(lines)
