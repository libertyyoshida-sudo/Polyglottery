# アーキテクチャ設計

企画の前提は [企画設計書](https://claude.ai/artifact/S4K3qN8Ft9u5agWqN7H8ge) の「ビジョンと到達目標」「技術構成案」「MVP範囲」を参照。ここではリポジトリと実装の構成を決める。

## 1. 方針（3行）

1. **公開リポジトリには、ブラウザに届いてよいものだけを置く。** 秘密情報・バックエンド・個人データは private 側にしかない。
2. **学習体験の中核（SRS・メニュー編成・進捗計算）は端末内で完結する純粋関数にする。** サーバーは同期・認証・AI呼び出しだけを担い、オフラインでも学べる。
3. **素材（例文・音声）は学習時に生成しない。** 制作時に一度だけ生成→ネイティブ監修→静的配信。品質とAPI費用の両方を守る。

## 2. リポジトリ構成

| リポジトリ | 公開 | 中身 | デプロイ先 |
|---|---|---|---|
| `polyglottery`（このリポジトリ） | public | フロントエンド、設計ドキュメント、APIの契約（型・仕様）、モック用サンプル素材 | フェーズ1: GitHub Pages / フェーズ2: Cloudflare Pages |
| `polyglottery-api`（新設） | private | API サーバー、DBマイグレーション、認証、AI・音声APIの呼び出し | Render（Web Service）＋ Neon |
| `polyglottery-content`（必要になったら新設） | private | 頻度リスト、生成プロンプト、監修ワークフロー、素材ビルド | 成果物（JSON・音声）だけを R2 / 静的ファイルとして公開 |

API の仕様は公開リポジトリの `docs/api.md`（将来は `contracts/openapi.yaml`）に置き、両リポジトリがそれに従う。APIの形が公開されていても安全なように、認可はすべてサーバー側で行う（隠すことを防御にしない）。

## 3. フェーズ別の構成

### フェーズ1: ログイン不要の静的モック（今ここ）

```mermaid
flowchart LR
  U[学習者のブラウザ] -->|HTTPS| P[GitHub Pages<br/>site/ の静的ファイル]
  U --- L[(localStorage<br/>学習状態)]
  U --- S[Web Speech API<br/>音声合成]
```

- サーバー・個人情報・外部通信なし（CSP の `connect-src 'none'` で強制）。
- 学習状態は端末内のみ。読み込み時にスキーマ検証し、壊れていたら初期化する。
- 依存パッケージゼロ・ビルドなし（`site/` をそのまま配信）。サプライチェーン攻撃面とCI時間を最小にするため。

### フェーズ2: Googleログインつき本番

```mermaid
flowchart LR
  U[ブラウザ] -->|app.<domain>| CFP[Cloudflare Pages<br/>静的フロント]
  U -->|api.<domain>| CF[Cloudflare<br/>WAF・レート制限・Turnstile]
  CF --> R[Render Web Service<br/>polyglottery-api]
  R --> N[(Neon Postgres)]
  R --> G[Google OIDC]
  R --> AI[Claude API / 音声API]
  U -->|cdn.<domain>| R2[Cloudflare R2<br/>監修済み素材・音声]
```

**独自ドメインが必須な理由:** `*.github.io` と `*.onrender.com` は別サイト扱いなので、ログイン用Cookieがサードパーティ扱いになり主要ブラウザで送られない。`app.` と `api.` を同じ独自ドメインの下に置けば同一サイトになり、`SameSite=Lax` の HttpOnly Cookie で安全にセッションを保てる。よってログイン導入と同時にフロントを Cloudflare Pages（独自ドメイン）へ移す。GitHub Pages はモック・デモ用として残してよい。

| 層 | 採用 | 補足 |
|---|---|---|
| フロント | 静的SPA（MVPから Vite + TypeScript、PWA） | モックは無依存のES Modules。MVP着手時に移行（[decisions.md](decisions.md) ADR-002） |
| 端末DB | フェーズ1: localStorage → MVP: IndexedDB | オフライン復習。サーバーとは差分同期 |
| API | Render Web Service（Node.js + TypeScript） | private。ステートレス、水平スケール可 |
| DB | Neon Postgres | ブランチ機能でPRごとの検証DB。本番は接続プーラー経由 |
| 認証 | Google OIDC（Authorization Code + PKCE）をAPI側で処理 | トークンはブラウザに渡さない（BFF方式） |
| エッジ | Cloudflare（DNSプロキシ、WAF、レート制限、Turnstile、R2） | API費用を浪費するbotをエッジで止める |
| 生成AI | Claude API（API経由のみ） | 制作時はバッチ＋プロンプトキャッシュ。実行時は添削・会話のみで上限つき |

## 4. ログインの流れ（フェーズ2）

```mermaid
sequenceDiagram
  participant B as ブラウザ(app.)
  participant A as API(api.)
  participant G as Google
  B->>A: GET /auth/google/start
  A->>A: state・nonce・PKCE verifier を生成し<br/>署名つき短命Cookie(5分)に保存
  A-->>B: 302 → Google（code_challenge, state, nonce）
  B->>G: 同意
  G-->>B: 302 → api./auth/google/callback?code&state
  B->>A: callback
  A->>A: state照合 → code+verifierでトークン交換<br/>ID Token検証（iss・aud・exp・nonce・email_verified）
  A->>A: セッション作成（DBにはIDのハッシュのみ保存）
  A-->>B: Set-Cookie: __Host-sid; HttpOnly; Secure; SameSite=Lax; Path=/<br/>302 → app.
```

- セッションIDは256bit乱数、DBにはSHA-256ハッシュだけ保存。30日ローリング、ログアウト・不審時は即失効。
- 状態変更APIは `Origin` ヘッダーの照合＋`SameSite` で CSRF を防ぐ。CORS は `https://app.<domain>` だけを credentials つきで許可。
- 未成年利用（学校導入）時は保護者同意・学校管理アカウントの設計を別途行う（[security.md](security.md) §5）。

## 5. データモデル（概要）

意味（日本語）→ 言語別の表現 → ユーザー別の復習状態、の3階層。言語追加は「表現と音声を足すだけ」にする。

| テーブル | 主な列 | 備考 |
|---|---|---|
| `meanings` | id, ja, stage, tags | 全言語共通の意味ID（例: `how-much`） |
| `expressions` | id, meaning_id, lang, text, romanization, audio_url, reviewed_by, reviewed_at | 監修済みのみ配信 |
| `users` | id, google_sub, email, display_name, created_at | 集めるのはこれだけ |
| `sessions` | id_hash, user_id, expires_at, user_agent_hash | 生のセッションIDは保存しない |
| `card_states` | user_id, expression_id, due, stability, difficulty, reps, lapses, updated_at | FSRS の状態。端末と同期 |
| `review_logs` | user_id, expression_id, rating, reviewed_at, elapsed_ms | 到達速度・アルゴリズム調整用 |
| `study_days` | user_id, day, minutes | 連続日数・学習時間 |
| `test_results` | user_id, lang, taken_at, vocab, listening, speaking, cefr_estimate | 週次テスト |

発話音声は採点後に破棄し、保存しない。

## 6. フロントのモジュール境界

```
site/
  index.html        CSP・エントリ
  styles.css
  js/
    app.js          UI（DOM操作のみ。ロジックを持たない）
    srs.js          SRSスケジューラ（純粋関数）
    plan.js         メニュー編成・連続日数・推定カバー率（純粋関数）
    store.js        保存と検証（信頼できない入力として扱う）
    data.js         サンプル素材（MVPでは監修済みJSONの読み込みに置換）
    characters.js   なかま（キャラ）と声の選択 pickVoice（純粋関数）
    game.js         XP・レベル・目標・スタンプ・くじ（純粋関数）
    avatar.js       キャラのSVGをDOM APIで描画
tests/              node:test による単体テスト（純粋関数を対象）
```

- **純粋関数はDOMと時刻に依存させない**（`now` を引数で渡す）。テストが速く、AIが変更しても壊れたことがすぐわかる。
- **UIは薄く**。UIの不具合はE2E（MVPで Playwright を追加）で捕まえる。

## 7. 未決事項

- 独自ドメイン名（フェーズ2の前提）
- 音声認識・音声合成APIの言語別選定（特にベンガル語・ミャンマー語）
- `polyglottery-content` を分けるか、`polyglottery-api` に同居させるか（素材の量が増えた時点で判断）
