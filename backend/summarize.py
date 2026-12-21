"""
収集した記事群を Gemini API に渡し、アルゴリズムを排除した厳選・要約・豆知識生成を行うモジュール。
Structured Outputs（Pydanticスキーマ）を用いて安定したJSON出力を得る。
"""

from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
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


class DailyTriviaSchema(BaseModel):
    title: str = Field(description="豆知識のキャッチーな小見出し（15〜28文字）")
    category_tag: str = Field(description="雑学のジャンル（例: 科学トリビア、言葉の語源、歴史の裏話、身近な不思議）")
    body: str = Field(
        description="今日だれかに話したくなる面白い豆知識・小話（120〜180文字）。確実な事実や今日の記事に紐づく確かな背景のみ記述すること。"
    )


class DailyBriefSchema(BaseModel):
    editor_note: str = Field(description="今朝の朝刊のひとこと導入（全体の傾向を1〜2文、60〜100文字）")
    articles: list[CuratedArticleSchema] = Field(
        description="厳選された8〜10件（基本9件）のニュース一覧。TOP3を先頭に配置すること。",
        min_length=8,
        max_length=10,
    )
    daily_trivia: DailyTriviaSchema = Field(description="その日使える面白い豆知識（1本）")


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
   - スポーツは幅広い競技を好むが、**野球の浅い情報（通常の試合結果・移籍の噂など）は除外する**こと（歴史的快挙や深い分析のみ例外）。
3. 未知の扉（discovery枠）:
   - 普段自分から検索しない新ジャンル（歴史・考古学・心理学・民俗・自然・建築・哲学など）から、世界が広がる記事を必ず1件選ぶ。
4. 柔軟な件数配分（合計8〜10件、基本9件）:
   - 基本目安：japan(1〜2), world(1〜2), economy(1), ai_gadget(1〜2), science(1), culture(1), sports(1), discovery(1)。
   - ただし、重大事件・災害・大きな技術発表などがある日は、その日のニュースの厚みに合わせて柔軟に配分を調整してよい。
5. TOP3の選定:
   - 選んだ8〜10件の中から、今日もっとも知っておくべき3件に `is_top3: true` を付け、配列の先頭3件に配置する（残りは `is_top3: false`）。
6. 今日の豆知識（daily_trivia）:
   - 今日だれかに話したくなる面白い豆知識・小話を1本作成する。
   - 絶対に嘘や曖昧な都市伝説を捏造しないこと。確実な科学的事実・歴史的事実・語源・または今日のニュース記事に紐づく確かな背景知識から書くこと。
7. 厳守事項:
   - `source_ids` には必ず入力リストに実在する記事ID（A001等）のみを指定すること。
   - 入力記事に書かれていない憶測を事実のように書かないこと。
   - 見出し・要約ともに不自然な英単語を残さず自然な日本語に訳すこと（固有名詞・製品名・略称は除く）。誤字脱字がない丁寧な日本語にすること。
"""


def build_user_prompt(articles: list[RawArticle], date_str: str) -> str:
    """収集記事一覧をGeminiへ渡すプロンプト文字列に整形する。"""
    category_guide = "\n".join(f"- {c.id} ({c.emoji} {c.label}): {c.description}" for c in CATEGORIES)

    lines = [
        f"本日は {date_str}（日本時間）です。",
        "以下のRSS収集記事リストから、編集方針に従って今日の厳選ニュース（8〜10件・基本9件）と今日の豆知識（1本）を作成してください。",
        "",
        "【カテゴリID一覧】",
        category_guide,
        "",
        f"【収集記事リスト（全{len(articles)}件）】",
    ]

    for art in articles:
        summary_part = f" | 概要: {art.summary}" if art.summary else ""
        lines.append(
            f"[{art.id}] ({art.category}/{art.lang}) {art.source_name}: {art.title}{summary_part}"
        )

    return "\n".join(lines)


def generate_daily_brief(articles: list[RawArticle], model_name: str | None = None) -> dict:
    """Gemini APIを呼び出し、アプリ配信用の最終JSON辞書を生成して返す。"""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY が設定されていません。.env ファイルまたは環境変数に設定してください。"
        )

    target_model = model_name or os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
    now_jst = datetime.now(JST)
    date_str = now_jst.strftime("%Y-%m-%d")

    client = genai.Client(api_key=api_key)
    prompt = build_user_prompt(articles, date_str)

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

    # source_ids を元の正確な記事データへマッピング（URLハルシネーション防止）
    article_lookup = {a.id: a for a in articles}
    final_articles: list[dict] = []

    for idx, item in enumerate(brief.articles, start=1):
        resolved_sources: list[dict] = []
        seen_urls: set[str] = set()
        for sid in item.source_ids:
            raw = article_lookup.get(sid)
            if raw and raw.url not in seen_urls:
                seen_urls.add(raw.url)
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
    }


def format_line_preview(brief_data: dict, app_url: str = "") -> str:
    """LINE配信用のテキストメッセージを生成する（プレビュー兼配信フォーマッタ）。"""
    date_str = brief_data["date"]
    articles = brief_data["articles"]
    top3 = [a for a in articles if a.get("is_top3")][:3]
    others = [a for a in articles if a not in top3]
    trivia = brief_data.get("daily_trivia", {})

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
        for pt in art["summary_points"][:2]:  # LINEでは見やすさ重視で最初の2行＋なぜ重要か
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
        lines.append(trivia.get("body", ""))
        lines.append("")

    if app_url:
        lines.append("📱 詳しい解説・元記事リンクはこちら")
        lines.append(app_url)
    else:
        lines.append("📱 Webアプリ公開後、ここにアプリURLが入ります")

    return "\n".join(lines)
