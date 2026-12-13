# polyglottery-api 実装タスク（Claude Code 用）

1タスク = 1PR、差分300行以内が目安。各タスクの「完了条件」をそのままテストにする。
前提: [backend-foundation.md](backend-foundation.md)、ADR-013、[api.md](api.md)。☆ は人がする作業（アカウント・秘密情報）。

| # | タスク | どこで | 完了条件 |
|---|---|---|---|
| T0 ☆ | private リポジトリ `polyglottery-api` を作り、`templates/worker-neon-api/` の中身をコピーして push | GitHub | `npm test` が Actions で緑（シークレット未設定なのでデプロイは飛ばされる） |
| T1 ☆ | Neon プロジェクト（`main`/`dev`）、Neon Auth 有効化、Cloudflare トークン、GitHub シークレット、`DATABASE_URL` | 各コンソール | テンプレートの `docs/SETUP.md` 1〜5 を完了し、`/v1/health` が `"db":"ok"` |
| T2 | **Google ログインの実機確認（スパイク）**: 共有キーで `sign-in/social` → Google → アプリに戻る → `get-session` で JWT が取れ、`GET /v1/me` が 200 | api＋検証用HTML | 手順と実際のクレーム（`emailVerified`・`iss`・`aud`・`alg`）を `docs/auth-check.md` に記録。トークンそのものは残さない。失敗したら代案（SDK同梱／メール確認コード）を書いて人に相談 |
| T3 | `frontend.json` を Polyglottery 用に（`build: "build"`, `dir: "dist"`）。フロントの CSP を本番だけ `connect-src 'self'` に | api / このリポジトリ | `npm run build` の `dist/` が Worker で表示される。GitHub Pages 版は外部通信なしのまま（`check-static` 合格） |
| T4 | フロントのログイン部品 `site/js/auth.js`（純粋関数部分はテスト）。トークンは**メモリだけ**に置き、localStorage に保存しない | このリポジトリ | ログイン・ログアウト・期限切れ時の再取得。`fetch` は本番ビルドだけ有効（モックでは無効のまま） |
| T5 | 学習データの同期: `migrations/002_learning.sql`（`card_states`・`review_logs`・`study_days`）、`api.sync_pull(actor, since)`・`api.sync_push(actor, jsonb)`、`GET/POST /v1/sync` | api | `updated_at` が新しい方を採用、他人の行は触れない、1回 500 件まで（SQL テスト）。`export_me` に含める |
| T6 | AI会話 `/v1/ai/chat` を Polyglottery 用に: シナリオ別のシステム指示（サーバー側の固定表）、`recast` を返す、上限は pricing.md の値（フリー5回、全体は声つき換算） | api | 上限超過 429、予算切れ 503 `budget`、`history` に system を混ぜられない（テスト） |
| T7 | Turnstile を AI会話の開始時に（Worker で検証。シークレットが1つ増える） | api | 検証失敗は 403、`docs/security.md` 更新 |
| T8 | 週次テスト `POST /v1/tests/weekly` と CEFR 推定（純粋関数はこのリポジトリの `js/` と共通化） | api | 推定ロジックのテスト |
| T9 | アカウント削除の画面: `POST /v1/me/delete` のあと Neon Auth のアカウントも削除 | 両方 | 削除後に `GET /v1/me` が新規ユーザーとして作り直されないこと（ログアウト済み） |
| T10 ☆ | Google の自前 OAuth クライアントに切り替え、同意画面を本番公開。`AUTH_ENABLED`・`API_ENABLED`・`AI_ENABLED` を true に | 各コンソール | テンプレート `docs/SETUP.md` 2・6 |
| T11 | リリース前点検（`/security-review`、`release-check` スキル） | 両方 | 指摘ゼロ、プライバシーポリシー・利用規約の公開 |

## Claude Code への頼み方（例）

```
docs/backend-tasks.md の T5 をやって。CLAUDE.md のルールに従い、失敗するテスト → 実装 → npm test の順で。
DB は Neon の dev ブランチだけ。本番のマイグレーションとデプロイはしないで。
```

## 並べる順番

T0・T1（人）→ T2（ここで方式が確定）→ T3・T4 → T5 → T6・T7 → T8・T9 → T10（人）→ T11。
T2 が失敗したら T3 以降を止めて、ADR-013 を見直す。
