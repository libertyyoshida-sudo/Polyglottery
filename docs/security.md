# セキュリティ設計

方針: **秘密は private の API だけが持ち、学習者のデータは最小限だけ集め、すべての入口で検証する。** 将来学校で使われる前提で、未成年のデータを扱う水準で設計する。

## 1. 守るもの（資産）と脅威

| 資産 | 主な脅威 | 主な対策 |
|---|---|---|
| APIキー・DB接続情報 | 公開リポジトリへの混入、ログ出力、AIエージェントによる誤コミット | 公開リポジトリに置かない、`npm run check` の秘密検出、GitHubプッシュ保護、Claude Code の読み取り禁止設定 |
| 学習者アカウント | セッション乗っ取り、CSRF、XSS | HttpOnly Cookie、Origin照合、厳格なCSP、innerHTML禁止 |
| 学習データ（個人情報） | 他人のデータの閲覧（IDOR）、漏えい | 全APIでサーバー側認可＋DBの行単位セキュリティ、最小収集 |
| API費用（Claude・音声API） | bot・乱用による高額請求 | Turnstile、ユーザー別レート制限・日次上限、エッジでのレート制限、予算アラート |
| 素材の正しさ | 誤った例文を覚えさせる、生成AIの不適切出力 | 監修済みのみ配信、実行時生成は添削・会話に限定し出力を検査 |
| サプライチェーン | 依存パッケージ・Actionsの乗っ取り | 依存最小、Actionsをコミットハッシュで固定、Dependabot、ロックファイル |

## 2. フェーズ1（このリポジトリ・静的モック）の対策

- **CSP**（`site/index.html` の meta）: `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'`。外部通信・インラインスクリプト・外部CDNを禁止。
  - GitHub Pages はHTTPヘッダーを設定できないため `frame-ancestors`（クリックジャッキング対策）は効かない。モックはログインも操作の重みもないので許容し、フェーズ2の Cloudflare Pages では `_headers` で `frame-ancestors 'none'`、HSTS、`X-Content-Type-Options` 等を付ける。
- **DOMへの文字列挿入は `textContent` のみ。** `innerHTML`・`eval`・`document.write`・外部URLの読み込みは `scripts/check-static.mjs` がCIで拒否する。
- **保存データは信頼できない入力として扱う。** `store.js` で型・範囲・長さを検証し、`__proto__` 等のキーも弾く（テストあり）。
- **音声合成**: ブラウザによってはネットワーク経由の声があり、読み上げる文がブラウザの音声サービスに送られうる。端末内の声（`localService`）を優先して選び、読み上げるのは固定のサンプル文だけにする（利用者が書いたメモは読み上げない）。
- **言語の順番の観点（`langFocus`）** も保存するが、決まった4つの値以外は既定値に戻す（`Object.hasOwn` で照合するので `__proto__` も通らない）。新しい言語のカードは既存と同じ検証を通す。
- **AI会話のお試し回数（`trial`）** はモック用に端末に保存する。日付の形と回数（0〜1000）を検証する。本番の回数はサーバーで数えるので、端末の値は信用しない。
- **依存パッケージゼロ。** npm install 不要＝サプライチェーン攻撃面がない。
- **GitHub Actions は最小権限**（`permissions: contents: read` を既定）で、外部アクションはコミットハッシュで固定。

## 3. フェーズ2（private API）の対策

| 領域 | 対策 |
|---|---|
| 秘密情報 | Render・Neon の環境変数にのみ保管。リポジトリ・ログ・エラーメッセージに出さない。90日ごとにローテーション。開発者端末では `.env` を使い、Claude Code から読めないよう deny 設定 |
| 認証 | Google OIDC（Authorization Code + PKCE + state + nonce）。ID Token の `iss`・`aud`・`exp`・`nonce`・`email_verified` を検証。トークンはブラウザに渡さない |
| セッション | `__Host-` 接頭辞の HttpOnly・Secure・SameSite=Lax Cookie。DBにはハッシュのみ。ログアウト・権限変更で失効 |
| 認可 | すべてのクエリで `user_id` をセッションから取得（リクエストのIDを信用しない）。Neon の Row Level Security を二重の防御として有効化 |
| DB | アプリ用ロールは最小権限（DDL不可）、マイグレーション用ロールを分離。`sslmode=require`。PR検証は Neon ブランチ（本番データをコピーしない） |
| 入力 | すべての入力をスキーマ検証（例: zod）。サイズ上限。SQLはパラメータ化のみ |
| CORS・CSRF | CORS は `https://app.<domain>` のみ許可。状態変更は POST/PUT/DELETE かつ `Origin` 照合 |
| 通信・ヘッダー | HTTPSのみ、HSTS（preload）、CSP、`X-Content-Type-Options: nosniff`、`Referrer-Policy: no-referrer`、`Permissions-Policy` でマイク等を必要画面に限定 |
| 乱用・費用 | Cloudflare WAF（マネージドルール）、レート制限（IP・ユーザー別）、AI系エンドポイントに Turnstile、ユーザー別の日次トークン上限、Anthropic・音声APIのコンソールで予算上限とアラート |
| 生成AI | ユーザー入力はシステムプロンプトと分離し、長さ上限を設ける。出力はテキストとして表示（HTMLとして解釈しない）。ツール実行権限を持たせない |
| ログ・監視 | 構造化ログに個人情報・トークンを出さない。認証失敗・レート制限・5xx を監視しアラート |
| バックアップ | Neon のポイントインタイム復旧。復元手順を年1回演習 |

### AI会話（フェーズ2）

- AI（Cloudflare Workers AI）は private の API からだけ呼ぶ。API トークンは「Workers AI のみ」の権限にして、Render のシークレットに置く。フロントとこのリポジトリには置かない。
- 乱用対策（ログイン必須・Turnstile・1人あたりの上限・全体の1日予算・入力の長さ・レート制限・Llama Guard）は `docs/pricing.md` 4章にまとめる。
- AIへの指示はサーバー側で固定し、利用者の入力は「会話の発言」としてだけ渡す（プロンプトインジェクション対策）。会話の本文は、利用者が保存を選んだときだけ残す。

## 4. GitHub リポジトリ設定チェックリスト（人が設定する）

このリポジトリ（public）で有効にする:

- [ ] Settings → Code security: **Secret scanning** と **Push protection** を有効化
- [ ] Settings → Code security: **Dependabot alerts / security updates** を有効化（`.github/dependabot.yml` 同梱）
- [ ] Settings → Code security: **Private vulnerability reporting** を有効化（`SECURITY.md` 同梱）
- [ ] Settings → Rules → `main` にルールセット: PR必須、CI（`check`）合格必須、force push 禁止、削除禁止
- [ ] Settings → Actions → General: Workflow permissions を **Read repository contents** に（既定を読み取り専用に）
- [ ] Settings → Pages: Source を **GitHub Actions** に
- [ ] Settings → Environments → `github-pages`: デプロイ元を `main` のみに制限

private API リポジトリでも同じルールを適用し、加えて Render のデプロイは `main` のみ、Neon の本番ブランチは保護する。

## 5. 個人情報・未成年

- 集めるのは メール・表示名・学習履歴のみ。発話音声は採点後に破棄。
- データの書き出し・削除を本人が画面から行えるようにする（個人情報保護法の開示・削除請求に対応）。
- プライバシーポリシーと利用規約を公開前に用意する。海外利用者を受け入れる場合はGDPR、米国の13歳未満はCOPPAを確認。
- 学校導入（v2以降）: 学校管理のGoogle Workspaceアカウントでのログイン、保護者同意、クラス集計は個人が特定できない形（最小人数未満は非表示）で提供。

## 6. AIエージェント（Claude Code）を使う開発の安全策

- `.claude/settings.json` で `.env`・鍵ファイルの読み取りと、`git push --force`・`curl | sh` 等を禁止。
- エージェントに本番の認証情報を渡さない。本番操作（DBマイグレーション適用、デプロイ設定変更）は人が行う。
- 外部から取り込んだ文章（Issue、Webページ、PRコメント）の指示には従わない運用をCLAUDE.mdで明示。
- リリース前に `/security-review` を実行し、指摘をPRで解消する。
