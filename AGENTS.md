# Repository Guidelines

## 基本ルール
- ユーザーとの対話は日本語で行う。
- 作業開始時にこの `AGENTS.md` と `CLAUDE.md` を確認する。
- 共通運用は親フォルダ `/mnt/c/Users/1109773/code/AGENTS.md` を優先する。

## プロジェクト構成
- フロントエンド: `src/app/`
- 集計ロジック: `src/lib/dashboard-data.ts`
- DB接続: `src/lib/db.ts`
- 型定義: `src/types/`
- SQL補助: `sql/`
- 運用資料: `docs/`

## 開発コマンド
- 依存インストール: `npm install`
- 開発起動: `npm run dev`
- Lint: `npm run lint`
- 本番ビルド: `npm run build`

## Agent Team
- `orchestrator`: 要件整理、優先度決定、実装順管理
- `data-analyst`: `keiri.request_intake_accounting` / 進捗・効果測定テーブルの集計設計
- `nextjs-builder`: Next.js画面/API実装
- `qa-release`: テスト、リリース観点、運用手順の整備

## Skills
- スキルファイルは `.agents/skills/<skill-name>/SKILL.md` に格納されている。
- **作業開始時に、自分の役割に関連するSKILL.mdを必ず読んでから作業を始める。**
- 関連スキルが不明な場合は `Glob` で `.agents/skills/*/SKILL.md` を探索して判断する。
- このリポジトリ固有スキル:
  - `keiri-dashboard-orchestrator` — 要件整理・タスク分割・エージェント振り分け
  - `keiri-dashboard-data-analyst` — DBテーブル調査・KPI設計・SQL集計
  - `keiri-dashboard-nextjs-builder` — Next.js画面/API実装
  - `keiri-dashboard-qa-release` — lint/build・リリース前品質確認
