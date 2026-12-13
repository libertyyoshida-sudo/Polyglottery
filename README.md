# Polyglottery

**何歳からでも、1言語あたり約100時間で日常会話へ。** 日本語話者のための多言語学習アプリです。

1日5〜25分の「SRS復習 → 多聴・多読 → シャドーイング → アウトプット」のループに固定し、頻出語彙とフレーズの「型」に集中して、最小の努力で確実に話せる言語を増やします。

| 目標 | 指標 |
|---|---|
| 義務教育修了時に英語で日常会話ができる生徒を90%以上に | CEFR A2以上の割合 |
| 高校でもう1言語、大学でさらに2言語、社会人は年2〜3言語 | 言語ごとのA2到達 |
| 英語を「わかるけど話せない」人の90%以上が話せるように | 発話テストのA2→B1移行率 |

企画の全体像は [企画設計書](https://claude.ai/artifact/S4K3qN8Ft9u5agWqN7H8ge) を参照してください。

## モック（ログイン不要）

GitHub Pages で公開: `https://libertyyoshida-sudo.github.io/polyglottery/`（初回は下記の設定が必要）

- 会話のコア99フレーズ（英語＋スペイン語・インドネシア語、未監修）。音のつながり・学校で習った文法・質問と答えの組つき
- かんたん診断で「次に練習するフレーズ」と「次に始める言語」をおすすめ
- 赤ちゃん方式のフレーズ練習: 3回聞く → 音のつながり → うしろから積み上げ → キャッチボール → 3回言う
- なかま19人: 英語はカタカナ英語から、日本・中国・韓国・スペイン・フランス・ドイツ・ベトナム・アラビア・ポルトガル・インドネシア訛り、アメリカ・イギリス・インド・シンガポール英語まで
- 5・15・25分メニュー、SRS復習、多聴・多読、シャドーイング（お手本の声を切り替え）、独り言アウトプット
- XP・レベル・今日の目標・スタンプ帳・なかまくじ（1ループで1枚）
- 学習データはブラウザ内にだけ保存。外部への通信はありません

ローカルで確認: `npm run serve` → http://localhost:8080

## 開発

```sh
npm run check   # 静的セキュリティ検査 + テスト（依存パッケージのインストール不要）
```

- 開発の進め方: [docs/dev-workflow.md](docs/dev-workflow.md)
- 構成: [docs/architecture.md](docs/architecture.md)
- セキュリティ: [docs/security.md](docs/security.md) / 脆弱性の報告: [SECURITY.md](SECURITY.md)
- Claude Code 向けルール: [CLAUDE.md](CLAUDE.md)

### GitHub Pages の初回設定

1. Settings → Pages → Build and deployment → Source を **GitHub Actions** にする
2. `main` にマージすると `.github/workflows/pages.yml` が `site/` を公開します

このリポジトリは公開です。APIキーなどの秘密情報は置かず、バックエンドは private リポジトリで開発します。
