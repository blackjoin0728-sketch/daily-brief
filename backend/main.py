"""
Daily Brief バックエンド実行エントリーポイント。

使い方:
  python backend/main.py --dry-run   # RSS収集のみテスト（Gemini APIキー不要）
  python backend/main.py             # RSS収集 → Gemini厳選・要約 → JSON保存
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from collections import Counter
from pathlib import Path

from dotenv import load_dotenv

# backendディレクトリ内のモジュールを解決できるようにする
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
DATA_DIR = PROJECT_ROOT / "data"
sys.path.insert(0, str(BACKEND_DIR))

from config import CATEGORY_MAP  # noqa: E402
from fetch_rss import fetch_all_articles  # noqa: E402
from notify_line import send_line_message  # noqa: E402
from summarize import format_line_preview, generate_daily_brief  # noqa: E402


def update_archive_index(data_dir: Path, latest_date: str) -> None:
    """過去日付のJSON一覧（data/index.json）を更新する。"""
    dates = sorted(
        [
            p.stem
            for p in data_dir.glob("????-??-??.json")
            if p.is_file()
        ],
        reverse=True,
    )
    index_data = {
        "latest": latest_date,
        "dates": dates,
    }
    (data_dir / "index.json").write_text(
        json.dumps(index_data, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def sync_data_to_frontend(data_dir: Path, project_root: Path) -> None:
    """生成したJSONをフロントエンドの public/data へ同期する（ローカル開発・ビルド用）。"""
    frontend_data_dir = project_root / "frontend" / "public" / "data"
    if not (project_root / "frontend").exists():
        return
    frontend_data_dir.mkdir(parents=True, exist_ok=True)
    for json_file in data_dir.glob("*.json"):
        if json_file.name == "raw_articles.json":
            continue
        (frontend_data_dir / json_file.name).write_text(
            json_file.read_text(encoding="utf-8"),
            encoding="utf-8",
        )


def main() -> int:
    # Windowsコンソールでの絵文字・日本語出力の文字化けを防止
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    load_dotenv(PROJECT_ROOT / ".env")

    parser = argparse.ArgumentParser(description="Daily Brief ニュース収集・要約バッチ")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="RSS収集の疎通テストのみ実行する（Gemini APIを呼ばない）",
    )
    parser.add_argument(
        "--save-raw",
        action="store_true",
        help="収集した生記事リストを data/raw_articles.json に保存する",
    )
    parser.add_argument(
        "--model",
        type=str,
        default=None,
        help="使用するGeminiモデルを上書き指定する",
    )
    parser.add_argument(
        "--notify-line",
        action="store_true",
        help="ニュース生成後に LINE Messaging API で配信する",
    )
    parser.add_argument(
        "--notify-only",
        action="store_true",
        help="生成済みの data/latest.json を使って LINE 配信のみ実行する（単体テスト・デプロイ後通知・緊急再送用）",
    )
    parser.add_argument(
        "--prefix",
        type=str,
        default=None,
        help="LINEメッセージの先頭に添えるひとこと（緊急メッセージ用）",
    )
    args = parser.parse_args()

    # 生成済みJSONを使ってLINE配信のみ行うモード
    if args.notify_only:
        latest_path = DATA_DIR / "latest.json"
        if not latest_path.exists():
            print(f"❌ {latest_path} が見つかりません。先にニュースを生成してください。")
            return 1
        brief_data = json.loads(latest_path.read_text(encoding="utf-8"))
        message = format_line_preview(brief_data, app_url=os.getenv("APP_URL", ""))
        prefix = (args.prefix if args.prefix is not None else os.getenv("LINE_CUSTOM_PREFIX", "")).strip()
        if prefix:
            message = f"{prefix}\n\n{message}"
        print(f"📤 LINE配信メッセージ（{len(message)}文字）を送信します...")
        send_line_message(message)
        return 0

    print("📡 国内外のRSSフィードから記事を収集しています...")
    articles, feed_results = fetch_all_articles()

    ok_feeds = [r for r in feed_results if r.error is None and len(r.articles) > 0]
    empty_feeds = [r for r in feed_results if r.error is None and len(r.articles) == 0]
    err_feeds = [r for r in feed_results if r.error is not None]

    print(f"\n✅ 収集完了: 合計 {len(articles)} 件（成功 {len(ok_feeds)} / 空 {len(empty_feeds)} / エラー {len(err_feeds)}）")

    # カテゴリ別内訳
    cat_counts = Counter(a.category for a in articles)
    print("\n【カテゴリ別 取得件数】")
    for cat_id, cat_def in CATEGORY_MAP.items():
        print(f"  {cat_def.emoji} {cat_def.label:<12}: {cat_counts.get(cat_id, 0):>3} 件")

    if empty_feeds:
        print("\n⚠️ 記事が0件だったフィード:")
        for r in empty_feeds:
            print(f"  - {r.source.name} ({r.source.url})")

    if err_feeds:
        print("\n❌ 取得エラーになったフィード（処理は継続します）:")
        for r in err_feeds:
            print(f"  - {r.source.name}: {r.error}")

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if args.save_raw:
        raw_path = DATA_DIR / "raw_articles.json"
        raw_path.write_text(
            json.dumps([a.to_dict() for a in articles], ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        print(f"\n💾 生記事リストを保存しました: {raw_path}")

    if args.dry_run:
        print("\n【取得記事サンプル（各カテゴリ先頭1件）】")
        shown_cats: set[str] = set()
        for a in articles:
            if a.category not in shown_cats:
                shown_cats.add(a.category)
                cat_def = CATEGORY_MAP[a.category]
                print(f"  [{a.id}] {cat_def.emoji} {a.source_name}: {a.title}")
        print("\n🎉 --dry-run テストが完了しました！")
        return 0

    if not articles:
        print("❌ 記事を1件も取得できなかったため中断します。")
        return 1

    print("\n🤖 Gemini API で記事の厳選・翻訳・要約・豆知識・おすすめ本生成を実行しています...")
    brief_data = generate_daily_brief(articles, model_name=args.model, data_dir=DATA_DIR)

    date_str = brief_data["date"]
    dated_path = DATA_DIR / f"{date_str}.json"
    latest_path = DATA_DIR / "latest.json"

    json_text = json.dumps(brief_data, ensure_ascii=False, indent=2)
    dated_path.write_text(json_text, encoding="utf-8")
    latest_path.write_text(json_text, encoding="utf-8")
    update_archive_index(DATA_DIR, date_str)
    sync_data_to_frontend(DATA_DIR, PROJECT_ROOT)

    print(f"\n💾 保存完了:\n  - {latest_path}\n  - {dated_path}")
    print("\n" + "=" * 50)
    print("📱 LINE配信プレビュー")
    print("=" * 50)
    preview = format_line_preview(brief_data, app_url=os.getenv("APP_URL", ""))
    print(preview)
    print("=" * 50)
    print(f"文字数: {len(preview)} / 5000文字")

    if args.notify_line:
        send_line_message(preview)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
