# keiri-impact-dashboard

経理部の業務効率化依頼を可視化する Next.js ダッシュボードです。  
`keiri.request_intake_accounting` を起点に、進捗情報と改善後工数を重ねて成果を定量表示します。

## 1. できること
- 依頼総数 / 完了件数 / 月次削減時間の KPI 表示
- 改善前工数×頻度による「タスク重みスコア（0-100）」の比較
- 送信者別の依頼件数ランキング
- 改善実施者ランキング（件数・削減時間）
- 利用ツールランキング
- 直近依頼一覧（検索・絞り込み・ページング・列ソート）
- 改善実施者での確実なソート表示
- DB未接続時のサンプルデータ表示

## 2. データソース
- 受付: `keiri.request_intake_accounting`
- 進捗: `keiri.request_progress_accounting`（存在時のみ利用）
- 効果測定: `keiri.request_impact_accounting`（存在時のみ利用）

`request_impact_accounting` が未作成の場合は、`sql/001_create_request_impact_accounting.sql` を適用してください。

## 3. セットアップ
```bash
npm install
cp .env.example .env.local
npm run dev
```

`http://localhost:3000` を開くとダッシュボードを確認できます。

## 4. 環境変数
`.env.local` に以下を設定します。

```env
# Option A: 直接指定
DB_HOST=
DB_PORT=3306
DB_USER=
DB_PASSWORD=
DB_NAME=keiri
DB_SCHEMA=keiri
DB_IMPACT_TABLE=request_impact_accounting
DASHBOARD_FETCH_LIMIT=300

# Option B: SSMパラメータ経由（Amplify想定）
USE_SSM=true
SSM_PARAM_NAME=/amplify/mysql_haap
AWS_REGION=ap-northeast-1

# Optional fallback (JSON/DSN)
# MYSQL_HAAP={"host":"...","user":"...","password":"...","database":"keiri","port":3306,"schema":"keiri"}
```

`USE_SSM=true` の場合、`SSM_PARAM_NAME`（既定 `/amplify/mysql_haap`）から  
`{host,user,password,database[,port,schema]}` 形式のJSONを取得して接続します。

## 5. 開発コマンド
```bash
npm run lint
npm run build
```

## 6. API
- `GET /api/dashboard`
  - 画面と同じ集計結果を JSON で返します。

## 7. エージェントチーム
詳細は `docs/agent-team.md`。

- `orchestrator`: 要件整理・実装順序管理
- `design-lead`: 大量件数向けUI/情報設計
- `data-analyst`: SQL/KPI設計
- `coding-lead`: 型/API/実装統括
- `nextjs-builder`: Next.js 実装
- `qa-release`: 品質確認・リリース判定

## 8. スキル配置
- 共通: `.agents/skills/*`（親フォルダの共通スキルへリンク）
- 本リポジトリ固有:
  - `.agents/skills/keiri-dashboard-orchestrator`
  - `.agents/skills/keiri-dashboard-data-analyst`
  - `.agents/skills/keiri-dashboard-nextjs-builder`
  - `.agents/skills/keiri-dashboard-qa-release`
