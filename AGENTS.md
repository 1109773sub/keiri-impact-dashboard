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
- 共通スキルは `.agents/skills` のシンボリックリンク経由で参照する。
- このリポジトリ固有スキル:
  - `keiri-dashboard-orchestrator`
  - `keiri-dashboard-data-analyst`
  - `keiri-dashboard-nextjs-builder`
  - `keiri-dashboard-qa-release`
