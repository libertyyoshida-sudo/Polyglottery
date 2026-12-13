# バックエンド基盤（再利用できる形）

Polyglottery の API を、これまでのアプリで動いている仕組みから組み立てる。どのアプリでも使い回せるよう、ひな形を [`templates/worker-neon-api/`](../templates/worker-neon-api/) に置いた。決定は [decisions.md](decisions.md) ADR-013。

## 1. 結論

**Cloudflare Workers 1つで、フロント・Googleログイン・API を同じURLから出す。DB は Neon、ログインは Neon Auth、AI は Workers AI。**

```mermaid
flowchart LR
  U[ブラウザ] -->|同じURL| W[Cloudflare Worker<br/>polyglottery-api]
  W -->|/| P[フロント<br/>このリポジトリの dist/ をコピー]
  W -->|/neondb/auth/*| NA[Neon Auth<br/>Googleログイン]
  W -->|/v1/*| N[(Neon Postgres<br/>app_api ロール)]
  W -->|AI バインディング| AI[Workers AI<br/>1日の上限つき]
  U -.->|モック| GP[GitHub Pages<br/>今のまま]
```

- 同じURLなので、ログインのCookieがファーストパーティになる。**独自ドメインがなくても動く**（`*.workers.dev`）。独自ドメインは、決まったら Worker に付けるだけ。
- Render は使わない。長く動く処理が必要になったときだけ、Worker の裏に足す（テンプレート README「Render を使うとき」）。
- GitHub Pages のモックは今のまま残す（外部通信なし）。

## 2. 他のリポジトリから流用したもの

| 流用元 | 使っていた仕組み | テンプレートでの扱い |
|---|---|---|
| conditioning-backend | Workers が同じオリジンでフロント（`./public`）と API を出す。デプロイ時に公開リポジトリをコピー | **そのまま採用**。コピー元・ビルド・公開フォルダを `frontend.json` で指定できるようにした |
| conditioning-backend | Neon Auth を `/neondb/auth/*` で同一オリジンに中継（Cookie の Domain を外す、許可したヘッダーだけ通す、Origin を照合） | **そのまま採用**（`src/auth-proxy.mjs`） |
| conditioning-backend / swfuji-backend | JWT を `jose` と JWKS で検証。`emailVerified === true` のみ、`banned` を拒否、トークンの role は無視 | **採用**。設定を `AUTH_URL` 1つにまとめ、issuer・audience・JWKS を自動で求める |
| conditioning-backend | API を `ROUTES` 表で宣言し、Worker は形だけ検査、権限は `api.*`（SECURITY DEFINER）関数が判定。DB のエラー語 → HTTP 状態 | **採用**。アプリが書くのは `src/routes.mjs` だけにした。JS で書く `handler` 型の経路（AI など）を追加 |
| conditioning-backend / swfuji-backend | Neon の HTTP SQL。実行時ロールは関数の実行権限のみ、接続文字列のロール名とホストを検査 | **採用**。アプリごとに Neon プロジェクトを分ける前提で、ロール名を `app_api` に固定（アプリ間で設定を変えなくてよい） |
| conditioning-backend | `/v1/health` が設定の誤りを説明する（パスワードは出さない） | **採用** |
| conditioning-backend | `AUTH_ENABLED` / `API_ENABLED` の停止スイッチ | **採用**＋`AI_ENABLED` |
| conditioning-backend | GitHub Actions: 使い捨て Postgres で SQL テスト → `migrate.sh`（未適用だけ実行）→ `wrangler deploy` → health 確認。シークレット未設定ならデプロイを飛ばす | **採用**。Actions をコミットハッシュで固定、`environment: production`、PR ではテストだけ |
| swfuji-backend | ログイン系 POST の回数制限（DB に HMAC した IP・メールを保存） | **簡単にした**: Cloudflare の Rate Limiting バインディング（設定だけ、DB 不要）。AI の上限だけは正確さが要るので DB で数える |
| swfuji-backend | 機能ごとに DB ロールを分ける（reader / writer / partner …） | **見送り**。小さなアプリでは `app_api` 1つ＋関数の権限で十分。必要になったら足す |
| tax | Express + Render + Neon（プール接続）、リフレッシュトークンのハッシュ保存とローテーション、ログイン専用のレート制限、`trust proxy` 段数の固定 | **今回は使わない**。Render を足すときの注意として README に残した |
| tax | `.claude` の Read ガード・終了前の検証フック | **採用**（Stop フックで `npm test`、`.dev.vars`・鍵・デプロイ・本番マイグレーションを Claude Code から禁止） |
| financial | 静的ページのみ（バックエンドなし） | 流用するものなし |

流用しなかった理由は「簡単さ」を優先したため。どれも必要になれば元のリポジトリから持ってこられる。

## 3. セキュリティの要点（テンプレートが保証すること）

1. 秘密は3か所だけ: Worker の `DATABASE_URL`（`app_api`）、GitHub の `NEON_OWNER_DATABASE_URL`・`CLOUDFLARE_API_TOKEN`・`CLOUDFLARE_ACCOUNT_ID`。AI はバインディングなのでトークン不要。
2. ユーザーIDは必ず検証済みトークンから。リクエストの ID・ロールは使わない（テストあり）。
3. 権限は DB 関数で判定し、実行時ロールは表を読めない（SQL テストあり）。
4. API は同じオリジンからだけ。CORS を開けない。
5. 本文は形を検査し、知らないキーは拒否、サイズ上限（16KB、AI は 8KB）。
6. AI は「1人1日 N 回」「全体で1日 M 回」を DB の行ロックで正確に数え、超えたらモデルを呼ばない。システム指示はサーバー側に固定。
7. 停止スイッチで、ログイン・API・AI をそれぞれ即止められる。

## 4. Polyglottery での使い方

- private リポジトリ `polyglottery-api` をテンプレートから作る（作成はアカウント操作なので人が確認してから）。
- 実装のタスク分割は [backend-tasks.md](backend-tasks.md)。
- API の約束は [api.md](api.md)。認証は Cookie ではなく、Neon Auth の短命 JWT を `Authorization: Bearer` で送る形に変えた。

## 5. 他のアプリで使うとき

テンプレートの [README](../templates/worker-neon-api/README.md)「新しいアプリを作る」と [SETUP.md](../templates/worker-neon-api/docs/SETUP.md) の順に進める。変えるのは `wrangler.toml` の CHANGE ME、`frontend.json`、`src/routes.mjs`、`migrations/` と `sql/api.sql` だけ。

## 6. まだ確かめていないこと

- **Google ログインを同一オリジンの中継越しに通す流れ**。conditioning・swfuji はメール＋確認コードで実機確認済みだが、Google（ソーシャルログイン）は未確認。Neon Auth の Google 用リダイレクト先は Neon 側のURL（`<AUTH_URL>/callback/google`）で、そこからアプリへ戻る。最初のタスク（backend-tasks.md の T2）で実機確認する。
- フロントから Neon Auth を呼ぶ方法。依存ゼロのまま REST を直接呼べるか、公式SDKを同梱するか（同梱は依存追加なので人の確認が要る）。
