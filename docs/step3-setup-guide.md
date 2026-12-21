# Step 3：GitHub公開・毎朝5時自動実行・LINE連携セットアップ手順書

この手順を上から進めるだけで、**完全無料**で「毎朝5時ごろに最新ニュースがWebアプリへ自動反映され、LINEにも届く」仕組みが完成します（所要時間：約10分）。

---

## Part 1：GitHub へ公開して iPhone のホーム画面に追加する（約5分）

### 1. GitHub で新しい公開リポジトリを作成する
1. GitHub（ https://github.com/new ）を開く。
2. **Repository name** に `daily-brief` と入力。
3. 公開範囲は **Public** を選択。
4. 「Add a README file」などは**チェックを入れず（空のまま）**「Create repository」をクリック。

### 2. ローカルのコードを GitHub へプッシュする
PowerShell で `daily-brief` フォルダに移動し、表示された自分のリポジトリURLで以下を実行します（`<あなたのGitHubユーザー名>` を置き換えてください）。

```powershell
cd "c:\Users\black\antigravity renshu\daily-brief"
git remote add origin https://github.com/<あなたのGitHubユーザー名>/daily-brief.git
git push -u origin main
```
*(※ `.env` ファイルは `.gitignore` で保護されているため、APIキーがGitHubへアップロードされることはありません)*

### 3. GitHub Pages を有効にする
1. GitHub のリポジトリ画面で **Settings** → 左メニューの **Pages** を開く。
2. **Build and deployment** の **Source** を **`GitHub Actions`** に変更する。

### 4. GitHub Secrets に Gemini API キーを登録する
1. リポジトリ画面で **Settings** → 左メニュー **Secrets and variables** → **Actions** を開く。
2. **New repository secret** をクリックし、以下を登録する：
   - **Name**: `GEMINI_API_KEY`
   - **Secret**: `.env` に保存した `AIza...` から始まるキー

### 5. Webアプリを公開して iPhone で確認する
1. リポジトリ上部の **Actions** タブを開く。
2. 左の **「Daily Brief 朝刊自動更新 & 公開 & LINE配信」** をクリック → 右の **Run workflow** ボタンから手動実行する（LINE設定前なので `send_line` はそのままでも安全にスキップされます）。
3. 1〜2分で緑色のチェックが付いたら、`deploy-pages` ジョブの下に表示されるURL（例：`https://<ユーザー名>.github.io/daily-brief/`）を **iPhone の Safari** で開く！
4. Safari 下部の **共有ボタン（□に↑）** → **「ホーム画面に追加」** をタップすれば、アプリアイコン付きでiPhoneのホーム画面に常駐します！

---

## Part 2：LINE Messaging API を連携する（約5分・月200通まで無料）

### 1. LINE Developers でチャネルを作成する
1. LINE Developers コンソール（ https://developers.line.biz/console/ ）に自分のLINEアカウントでログインする。
2. 初回の場合はプロバイダー（任意の名前、例：`MyTools`）を作成する。
3. **「新規チャネル作成」** → **「Messaging API」** を選択。
4. 案内通りに LINE公式アカウントを作成（アカウント名例：`Daily Brief 朝刊`、業種は適当に個人・趣味系でOK）。

### 2. チャネルアクセストークン と ユーザーID を取得する
作成した Messaging API チャネルの管理画面で以下2つをコピーします。

1. **自分のユーザーID（`LINE_USER_ID`）**：
   - **「チャネル基本設定」** タブの一番下にある **「あなたのユーザーID」**（`U` から始まる33文字の英数字）をコピー。
2. **チャネルアクセストークン（`LINE_CHANNEL_ACCESS_TOKEN`）**：
   - **「Messaging API設定」** タブの一番下にある **「チャネルアクセストークン（長期）」** の **「発行」** ボタンを押してコピー。
3. **友だち追加**：
   - 同じ **「Messaging API設定」** タブに表示される **QRコード** を iPhone の LINE で読み取り、友だち追加する。
4. *(任意・おすすめ)* **自動応答をオフにする**：
   - **「Messaging API設定」** の「応答メッセージ」→「編集」から、LINE Official Account Manager を開き「応答メッセージ」をオフにすると、何か送ったときに定型文が返らなくなりスッキリします。

### 3. GitHub Secrets に LINE の2つのキーを登録する
リポジトリの **Settings → Secrets and variables → Actions** で、以下2つを追加登録します。
- **Name**: `LINE_CHANNEL_ACCESS_TOKEN` / **Secret**: 発行した長期トークン
- **Name**: `LINE_USER_ID` / **Secret**: `U...` から始まる自分のユーザーID

### 4. 動作テスト
* **GitHub Actions からテスト**: Actions タブ → `Run workflow`（`send_line: true`）を実行すると、最新ニュース更新 → Webアプリ公開 → LINEへ実配信まで一気に確認できます！
* **ローカルから1秒でLINE送信テスト（任意）**: `.env` に2つのキーと `APP_URL` を貼って以下を実行すると、Geminiを消費せずLINE送信だけテストできます：
  ```powershell
  .\.venv\Scripts\python.exe backend\main.py --notify-only
  ```

---

## 自動運用の仕組み
設定完了後は完全放置でOKです！
- 毎朝 **4:37 JST** に GitHub Actions が自動起動します。
- 国内外30メディアの最新記事を収集 → Gemini で厳選・翻訳・要約・豆知識・おすすめ本を生成 → Webアプリ公開 → **朝 5:00 前後に LINE へ配信**されます。
- LINE無料プランは月200通まで無料（1日1通＝月31通）のため、ずっと完全無料で運用できます。
