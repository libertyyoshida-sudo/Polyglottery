# API 契約（フェーズ2の草案）

フロント（このリポジトリ）と `polyglottery-api`（private）の約束。実装前に OpenAPI（`contracts/openapi.yaml`）へ移す。
すべてフロントと同じオリジン（Worker）、JSON、認証は Neon Auth の JWT を `Authorization: Bearer` で送る（ADR-013）。エラーは `{ "error": { "code": string, "message": string } }`。

| メソッド | パス | 認証 | 用途 |
|---|---|---|---|
| GET/POST | `/neondb/auth/*` | — | Neon Auth の中継（Googleログイン・セッション・ログアウト）。API ではない |
| GET | `/v1/health` | 不要 | 設定の診断（秘密は出さない） |
| GET | `/v1/me` | 要 | `{ id, displayName, locale, roles[] }` |
| POST | `/v1/me/delete` | 要 | `{ confirm: true }` でアカウントと全データの削除 |
| GET | `/v1/me/export` | 要 | 学習データの書き出し（JSON） |
| GET | `/v1/sync?since=<ISO8601>` | 要 | 端末へ差分（card_states, study_days） |
| POST | `/v1/sync` | 要 | 端末から差分。`updated_at` の新しい方を採用 |
| POST | `/v1/tests/weekly` | 要 | 週次テスト結果の保存 → CEFR推定を返す |
| POST | `/v1/ai/feedback` | 要・Turnstile | アウトプット添削。入力上限 1,000 文字、ユーザー別日次上限あり |
| GET | `/v1/ai/quota` | 要 | `{ plan, left, limit, resetsAt, freePoolOpen }`。今日のAI会話の残り回数 |
| POST | `/v1/ai/chat` | 要・Turnstile（会話開始時） | AI会話1往復。`{ lang, scenario?, history[≤6], text(≤200字) }` → `{ reply, recast?, left }`。上限超過は 429 `limit`、無料枠の予算切れは 503 `budget` |
| POST | `/v1/ai/transcribe` | 要 | 話した音声（15秒まで、webm/opus）→ 文字。`/v1/ai/chat` と同じ回数に数える |
| GET | `/v1/plans` | 不要 | プランと価格の一覧（`site/js/plans.js` と同じ形） |

素材（例文・音声）は API を通さず `https://cdn.<domain>/content/<lang>/<version>/…` から静的に取得する。

共通ルール:

- ユーザーIDはリクエストから受け取らず、必ずセッションから決める。
- 他のオリジンからの呼び出しは 403（同じオリジンの `Origin` は Worker が外す）。CORS は開けない。
- レート制限超過は 429 と `Retry-After`。
