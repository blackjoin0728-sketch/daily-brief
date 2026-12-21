"""
RSSフィードを並列取得し、AIへ渡すための正規化済み記事リストを作成するモジュール。
"""

from __future__ import annotations

import calendar
import html
import re
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import asdict, dataclass
from datetime import datetime, timedelta, timezone

import feedparser
import requests

from config import (
    MAX_ARTICLE_AGE_HOURS,
    REQUEST_TIMEOUT_SEC,
    RSS_FEEDS,
    SUMMARY_MAX_CHARS,
    USER_AGENT,
    FeedSource,
)

JST = timezone(timedelta(hours=9))
HTML_TAG_RE = re.compile(r"<[^>]+>")
IMG_SRC_RE = re.compile(r'<img[^>]+src=["\'](https?://[^"\']+)["\']', re.IGNORECASE)
WHITESPACE_RE = re.compile(r"\s+")


@dataclass
class RawArticle:
    id: str
    title: str
    summary: str
    url: str
    source_name: str
    category: str
    lang: str
    published_at: str  # ISO 8601 (JST) または空文字
    image_url: str = ""  # RSSから取得したアイキャッチ画像URL（任意）

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class FeedFetchResult:
    source: FeedSource
    articles: list[RawArticle]
    error: str | None = None


def clean_text(text: str, max_chars: int | None = None) -> str:
    """HTMLタグや余分な空白を除去し、必要に応じて文字数を制限する。"""
    if not text:
        return ""
    unescaped = html.unescape(text)
    stripped = HTML_TAG_RE.sub(" ", unescaped)
    normalized = WHITESPACE_RE.sub(" ", stripped).strip()
    if max_chars and len(normalized) > max_chars:
        return normalized[: max_chars - 1] + "…"
    return normalized


def extract_image_url(entry: dict) -> str:
    """RSSエントリーからアイキャッチ画像URL（http/https）を抽出する。"""
    # 1. media:content / media:thumbnail（複数サイズがある場合は最大幅を優先）
    for key in ("media_content", "media_thumbnail"):
        items = entry.get(key) or []
        best_url = ""
        best_width = -1
        for item in items:
            url = (item.get("url") or "").strip()
            if not url.startswith(("http://", "https://")) or url.endswith(".svg"):
                continue
            try:
                w = int(item.get("width") or 0)
            except (TypeError, ValueError):
                w = 0
            if w > best_width:
                best_width = w
                best_url = url
        if best_url:
            return best_url

    # 2. enclosures / links (image/*)
    for link in entry.get("links") or []:
        ltype = (link.get("type") or "").lower()
        href = (link.get("href") or "").strip()
        if ltype.startswith("image/") and href.startswith(("http://", "https://")):
            return href

    # 3. summary / content HTML内の <img> タグ
    html_candidates = [entry.get("summary") or "", entry.get("description") or ""]
    for content_item in entry.get("content") or []:
        html_candidates.append(content_item.get("value") or "")
    for chunk in html_candidates:
        match = IMG_SRC_RE.search(chunk)
        if match:
            candidate = html.unescape(match.group(1)).strip()
            # トラッキングピクセル等の極小・アイコン画像を簡易除外
            lowered = candidate.lower()
            if not any(ng in lowered for ng in ("pixel", "1x1", "spacer", "icon", "logo", "avatar")):
                return candidate

    return ""


def parse_entry_datetime(entry: dict) -> datetime | None:
    """feedparserのエントリーから公開日時（UTC）を抽出する。"""
    parsed = entry.get("published_parsed") or entry.get("updated_parsed")
    if not parsed:
        return None
    try:
        timestamp = calendar.timegm(parsed)
        return datetime.fromtimestamp(timestamp, tz=timezone.utc)
    except (OverflowError, OSError, ValueError):
        return None


def fetch_single_feed(source: FeedSource, cutoff_utc: datetime) -> FeedFetchResult:
    """単一のRSSフィードを取得・解析する。エラー時は例外を投げず結果に記録する。"""
    try:
        resp = requests.get(
            source.url,
            headers={"User-Agent": USER_AGENT, "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"},
            timeout=REQUEST_TIMEOUT_SEC,
        )
        resp.raise_for_status()
        parsed = feedparser.parse(resp.content)

        if parsed.bozo and not parsed.entries:
            return FeedFetchResult(source=source, articles=[], error=f"XML解析エラー: {parsed.bozo_exception}")

        collected: list[RawArticle] = []
        fallback_items: list[RawArticle] = []

        for entry in parsed.entries:
            title = clean_text(entry.get("title", ""), max_chars=160)
            url = (entry.get("link") or "").strip()
            if not title or not url:
                continue

            raw_summary = entry.get("summary") or entry.get("description") or ""
            summary = clean_text(raw_summary, max_chars=SUMMARY_MAX_CHARS)
            image_url = extract_image_url(entry)

            dt_utc = parse_entry_datetime(entry)
            published_jst = dt_utc.astimezone(JST).isoformat() if dt_utc else ""

            article = RawArticle(
                id="",  # 後で全体に対して連番を振る
                title=title,
                summary=summary,
                url=url,
                source_name=source.name,
                category=source.category,
                lang=source.lang,
                published_at=published_jst,
                image_url=image_url,
            )

            # 新しい記事を優先しつつ、更新頻度が低いメディア向けにフォールバックも保持
            if dt_utc is None or dt_utc >= cutoff_utc:
                collected.append(article)
            elif len(fallback_items) < 2:
                fallback_items.append(article)

            if len(collected) >= source.max_items:
                break

        # 対象期間内の記事が0件だった場合、コラム系カテゴリのみ最新2件をフォールバック採用（時事・スポーツ系は鮮度優先）
        fresh_only_categories = {"japan", "world", "economy", "sports"}
        if collected:
            result_articles = collected
        elif source.category not in fresh_only_categories:
            result_articles = fallback_items
        else:
            result_articles = []
        return FeedFetchResult(source=source, articles=result_articles)

    except Exception as exc:
        return FeedFetchResult(source=source, articles=[], error=str(exc))


def fetch_all_articles(feeds: list[FeedSource] | None = None) -> tuple[list[RawArticle], list[FeedFetchResult]]:
    """全RSSフィードを並列取得し、URL重複を排除したうえで連番IDを付与して返す。"""
    target_feeds = feeds or RSS_FEEDS
    cutoff_utc = datetime.now(timezone.utc) - timedelta(hours=MAX_ARTICLE_AGE_HOURS)

    results: list[FeedFetchResult] = []
    with ThreadPoolExecutor(max_workers=10) as executor:
        future_map = {executor.submit(fetch_single_feed, feed, cutoff_utc): feed for feed in target_feeds}
        for future in as_completed(future_map):
            results.append(future.result())

    # config.py の定義順に並び替え
    order = {f.url: idx for idx, f in enumerate(target_feeds)}
    results.sort(key=lambda r: order.get(r.source.url, 999))

    seen_urls: set[str] = set()
    all_articles: list[RawArticle] = []
    seq = 1

    for res in results:
        for art in res.articles:
            if art.url in seen_urls:
                continue
            seen_urls.add(art.url)
            art.id = f"A{seq:03d}"
            seq += 1
            all_articles.append(art)

    return all_articles, results
