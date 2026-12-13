# Workers + Neon API テンプレート

静的フロント＋Googleログイン＋DB＋AI を、**Cloudflare Workers 1つ**で同じURLから出すためのひな形です。
conditioning-backend・swfuji-backend で動いている仕組みを1つにまとめ、どのアプリでもそのまま使える形にしました（流用元の整理は polyglottery の `docs/backend-foundation.md`）。

```
ブラウザ ──https://<app>.workers.dev（または独自ドメイン）──▶ Cloudflare Worker（このリポジトリ）
   ├─ /                 フロント（公開リポジトリをデプロイ時に ./public へコピー）
   ├─ /neondb/auth/*    Neon Auth へ中継（Googleログイン。同じURLなのでCookieがファーストパーティ）
   ├─ /v1/health        設定の診断（ログイン不要、秘密は出さない）
   └─ /v1/*             API → Neon Postgres（app_api ロール：api.* 関数を呼ぶだけ）
                          └─ Workers AI（[ai] バインディング。APIトークン不要。1日の上限つき）
```

## 守っていること（変えないこと）

| 層 | 仕組み |
|---|---|
| ログイン | Neon Auth（Better Auth のマネージド版）。Worker は JWT を JWKS で暗号学的に検証（iss・aud・exp・アルゴリズム）し、`emailVerified` が true のときだけ通す。トークンの role は無視 |
| 権限 | Worker は入力の**形**だけ検査。誰が何をできるかは DB の `api.*` 関数（SECURITY DEFINER）が毎回判定。ユーザーIDは必ずトークンから決める |
| DB | 実行時は `app_api` ロール（関数の実行だけ。表は読めない）。所有者ロールは CI のマイグレーションでしか使わない |
| 通信 | API は同じオリジンからだけ（他サイトの `Origin` は 403）。CORS を開けない |
| 乱用 | ログイン系 POST は IP ごと、API はユーザーごとにレート制限。AI はユーザー別・全体の1日上限を DB で正確に数える |
| 止める | `AUTH_ENABLED` / `API_ENABLED` / `AI_ENABLED` を `"false"` にしてデプロイすれば即停止 |
| 秘密 | Worker のシークレットは `DATABASE_URL` だけ。GitHub には `NEON_OWNER_DATABASE_URL`・`CLOUDFLARE_API_TOKEN`・`CLOUDFLARE_ACCOUNT_ID` だけ。リポジトリには一切置かない |

## 新しいアプリを作る（10分）

1. このフォルダを新しい **private** リポジトリにコピーする（例: `myapp-api`）。
2. `wrangler.toml` の `CHANGE ME`（`name`、`AUTH_URL`、`namespace_id` 2つ）を書き換える。
3. `frontend.json` にフロントの公開リポジトリと、公開するフォルダを書く。
4. `src/routes.mjs` にアプリのAPIを足し、`migrations/002_<名前>.sql` と `sql/api.sql` に表と関数を足す。
5. `npm install && npm test`、ローカルの Postgres があれば `DATABASE_URL=... npm run test:sql`。
6. アカウント側の設定（Neon・Google・Cloudflare・GitHub）は [docs/SETUP.md](docs/SETUP.md) の順に1回だけ。
7. `main` に push → Actions がテスト → マイグレーション → デプロイ → `/v1/health` 確認まで自動で行う。
8. `/v1/health` が `"db":"ok"` になったら、`AUTH_ENABLED`・`API_ENABLED` を `"true"` にして push。

## ファイル

| パス | 役割 | アプリごとに変える？ |
|---|---|---|
| `src/routes.mjs` | APIの一覧（ここだけ書けばよい） | **はい** |
| `migrations/*.sql`, `sql/api.sql` | 表と `api.*` 関数 | **はい**（001 と共通関数は残す） |
| `wrangler.toml`, `frontend.json` | 公開設定 | **はい**（CHANGE ME の行） |
| `src/worker.mjs` | 入口と振り分け | いいえ |
| `src/auth.mjs`, `src/auth-proxy.mjs` | ログイン検証と Neon Auth 中継 | いいえ |
| `src/db.mjs`, `src/api.mjs`, `src/validate.mjs`, `src/http.mjs` | DB接続・共通処理 | いいえ |
| `src/ai.mjs` | Workers AI と上限 | 任意（モデルや上限は vars で） |
| `sql/roles.sql`, `scripts/migrate.sh` | 権限とマイグレーション | いいえ |
| `.github/workflows/deploy.yml` | CI/CD | いいえ |
| `CLAUDE.md`, `.claude/` | Claude Code のルール・禁止操作・終了前テスト | 説明だけ足す |

## コマンド

- `npm test` — Worker の単体テスト（ネットワークなし、1秒未満）
- `DATABASE_URL=<使い捨てPostgres> npm run test:sql` — マイグレーション＋DBの権限・上限テスト
- `npm run dev` — ローカル実行（`.dev.vars` に Neon の**開発ブランチ**の `app_api` 接続文字列）
- デプロイは CI が行う。手元から `npm run deploy` するのは非常時だけ（Claude Code からは禁止設定済み）

## Render を使うとき

このテンプレートは Render を使いません。長時間の処理（音声の変換、Python のライブラリ、数分かかるバッチ）が必要になったら、Render の Background Worker / Web Service を**別サービス**として足し、Worker からだけ呼べるようにします（共有シークレットのヘッダー＋IP許可）。利用者のブラウザから Render を直接呼ばせません。tax の Express + Render 構成で使った `trust proxy` の段数固定・ログイン専用レート制限・リフレッシュトークンのハッシュ保存は、そのとき流用します。
