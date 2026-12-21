# Daily Brief — 個人向けニュースまとめ＆トレンド把握Webアプリ

アルゴリズムに流されず、国内外の主要時事・経済・AI・ガジェット・科学技術・アート・幅広いスポーツ・未知のジャンルを毎朝厳選して届ける個人用朝刊アプリです。

詳細な仕様は [docs/requirements.md](docs/requirements.md) を参照してください。

## ローカル実行手順（Step 1: バックエンド）

1. Python 仮想環境の作成と依存パッケージのインストール
   ```powershell
   cd daily-brief
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r backend\requirements.txt
   ```
2. `.env.example` を `.env` にコピーし、`GEMINI_API_KEY` を設定する
3. RSS収集のみの疎通テスト（APIキー不要）
   ```powershell
   python backend\main.py --dry-run
   ```
4. Gemini APIを使ったニュース厳選・要約の実行
   ```powershell
   python backend\main.py
   ```
   成功すると `data/latest.json` と `data/YYYY-MM-DD.json` が生成されます。
