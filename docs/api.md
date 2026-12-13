# API 契約（フェーズ2の草案）

フロント（このリポジトリ）と `polyglottery-api`（private）の約束。実装前に OpenAPI（`contracts/openapi.yaml`）へ移す。
すべて `https://api.<domain>`、JSON、認証は `__Host-sid` Cookie。エラーは `{ "error": { "code": string, "message": string } }`。

| メソッド | パス | 認証 | 用途 |
|---|---|---|---|
| GET | `/auth/google/start` | 不要 | Googleログイン開始（302） |
| GET | `/auth/google/callback` | 不要 | コールバック。Cookie発行して `app.` へ302 |
| POST | `/auth/logout` | 要 | セッション失効 |
| GET | `/me` | 要 | `{ id, displayName, langs[] }` |
| DELETE | `/me` | 要 | アカウントと全データの削除 |
| GET | `/me/export` | 要 | 学習データの書き出し（JSON） |
| GET | `/sync?since=<ISO8601>` | 要 | 端末へ差分（card_states, study_days） |
| POST | `/sync` | 要 | 端末から差分。`updated_at` の新しい方を採用 |
| POST | `/tests/weekly` | 要 | 週次テスト結果の保存 → CEFR推定を返す |
| POST | `/ai/feedback` | 要・Turnstile | アウトプット添削。入力上限 1,000 文字、ユーザー別日次上限あり |
| GET | `/ai/quota` | 要 | `{ plan, left, limit, resetsAt, freePoolOpen }`。今日のAI会話の残り回数 |
| POST | `/ai/chat` | 要・Turnstile（会話開始時） | AI会話1往復。`{ lang, scenario?, history[≤6], text(≤200字) }` → `{ reply, recast?, left }`。上限超過は 429、無料枠の予算切れは 503 `free_pool_closed` |
| POST | `/ai/transcribe` | 要 | 話した音声（15秒まで、webm/opus）→ 文字。`/ai/chat` と同じ回数に数える |
| GET | `/plans` | 不要 | プランと価格の一覧（`site/js/plans.js` と同じ形） |

素材（例文・音声）は API を通さず `https://cdn.<domain>/content/<lang>/<version>/…` から静的に取得する。

共通ルール:

- ユーザーIDはリクエストから受け取らず、必ずセッションから決める。
- 状態変更（POST/PUT/DELETE）は `Origin: https://app.<domain>` 以外を 403。
- レート制限超過は 429 と `Retry-After`。
