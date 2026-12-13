# アカウント側の設定手順（アプリごとに1回）

秘密の値は**このファイルにもチャットにも書かない**。コンソールからコピーして、各サービスの「シークレット」欄に直接貼る。

## 1. Neon（DB とログイン）

1. Neon コンソールで **New Project**。名前はアプリ名、リージョンは利用者に近い所（日本向けなら Singapore `ap-southeast-1` か Tokyo があれば Tokyo）。
2. ブランチを2つにする: `main`（本番）と `dev`（開発・Claude Code 用）。`main` は **Protected** にする。
3. **Auth** を有効にする（Neon Auth）。`Configuration` の **Auth URL** を `wrangler.toml` の `AUTH_URL` に貼る（公開値）。
4. **Trusted domains** にアプリのURL（例 `https://myapp-api.<account>.workers.dev`、独自ドメインを使うならそれも）を追加する。
5. **Roles** で `app_api` のパスワードを設定する（ロール自体は初回デプロイで `sql/roles.sql` が作る。先にデプロイしてから設定してもよい）。
6. 接続文字列を2つ控える（どちらも秘密）:
   - 所有者（`neondb_owner`）→ GitHub の `NEON_OWNER_DATABASE_URL`（マイグレーション専用）
   - `app_api` → Worker の `DATABASE_URL`

## 2. Google ログイン

開発中は Neon Auth の共有キーで Google ログインがそのまま動く（同意画面に Neon の名前が出る）。本番前に自分のキーに替える:

1. Google Cloud Console → APIs & Services → **OAuth 同意画面**: アプリ名・サポートメール・承認済みドメインを設定。スコープは `openid` `email` `profile` だけ。
2. **認証情報** → OAuth クライアントID（種類: ウェブアプリケーション）。
   - 承認済みのリダイレクトURI: `<AUTH_URL>/callback/google`（Neon Auth 側のURL。アプリのURLではない）
3. クライアントID・シークレットを Neon コンソールの Auth → Providers → Google に入力（コンソールでは一度 Google を外して追加し直す必要がある。数秒ログインが止まるので利用者が少ない時間に）。
4. 同意画面を「本番」に公開する（テスト中は登録したテストユーザーしかログインできない）。

## 3. Cloudflare

1. Workers & Pages を有効にし、アカウントID を控える（公開してよいが GitHub シークレットに入れておく）。
2. **API トークン**を「Edit Cloudflare Workers」テンプレートで作る。対象アカウントだけ、期限つき（90日）にする。
3. Workers AI は追加設定不要（`[ai]` バインディングが資格情報になる）。無料枠は 1日 10,000 neurons で、超えると止まる（課金されない）。有料プランにしたら、Cloudflare の請求アラートを設定する。
4. 独自ドメインを使う場合は、Worker の **Custom Domains** に `app.<domain>` を追加し、Neon の Trusted domains にも足す。

## 4. GitHub（private リポジトリ）

1. Settings → Secrets and variables → Actions:
   - Secrets: `NEON_OWNER_DATABASE_URL`、`CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`
   - Variables: `HEALTH_URL` = `https://<name>.<account>.workers.dev/v1/health`
2. Settings → Environments → `production` を作り、デプロイ元を `main` に限定（必要なら承認者を自分に）。
3. Settings → Rules → `main`: PR 必須、CI（`test`）合格必須、force push と削除を禁止。
4. Settings → Code security: Secret scanning・Push protection・Dependabot を有効化。
5. Actions → General → Workflow permissions を「Read repository contents」に。

## 5. Worker のシークレット（1つだけ）

```
npx wrangler@4 login
npx wrangler@4 secret put DATABASE_URL      # app_api の接続文字列を貼る（画面に残らない）
```

## 6. 動作確認

1. `main` に push → Actions が緑になる。
2. `HEALTH_URL` を開いて `"db":"ok"` を確認。`config_invalid` などのときは `hint` に直す場所が出る（パスワードは出ない）。
3. `wrangler.toml` の `AUTH_ENABLED`・`API_ENABLED` を `"true"` にして push。AI を出すときは `AI_ENABLED` も。
4. 最初の管理者は Neon の SQL Editor（所有者）で: `INSERT INTO identity.roles VALUES ('<users.id>','admin');`

## 定期作業

- 90日ごと: `app_api` のパスワードと Cloudflare API トークンを作り直し、シークレットを更新。
- 月1回: Neon の使用量、Workers AI の使用量（ダッシュボード）、Actions の失敗を確認。
- 年1回: Neon のポイントインタイム復旧で `dev` ブランチに復元する練習。
