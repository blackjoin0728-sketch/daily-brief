# Daily Brief — 個人向けニュースまとめ＆トレンド把握Webアプリ

アルゴリズムに流されず、国内外30メディアから主要時事・経済・AI・ガジェット・科学技術・アート・幅広いスポーツ・未知のジャンルを毎朝厳選し、濃い豆知識ミニコラム＆おすすめ本2冊とあわせて届ける個人用朝刊アプリです。

* 要件定義・技術設計書: [docs/requirements.md](docs/requirements.md)
* GitHub公開・毎朝自動実行・LINE連携手順書: [docs/step3-setup-guide.md](docs/step3-setup-guide.md)

## ローカル実行手順

1. Python 仮想環境の作成と依存パッケージのインストール
   ```powershell
   cd daily-brief
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r backend\requirements.txt
   ```
2. `.env.example` を `.env` にコピーし、`GEMINI_API_KEY` を設定する
3. コマンド一覧
   ```powershell
   # RSS収集の疎通テスト（APIキー不要）
   python backend\main.py --dry-run

   # ニュース生成（JSON保存＋フロントエンドへ自動同期）
   python backend\main.py

   # 生成済みJSONを使ってLINE配信のみ単体テスト
   python backend\main.py --notify-only
   ```
4. フロントエンドのローカルプレビュー
   ```powershell
   npm --prefix frontend install
   npm --prefix frontend run dev
   ```
