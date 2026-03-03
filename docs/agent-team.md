# エージェントチーム編成

## 目的
- 経理部の依頼管理から、実装・進捗・効果測定までを Claude Code 上で役割分担して回す。

## チーム構成
| Agent | 主担当 | 主な入出力 |
|---|---|---|
| `orchestrator` | 依頼整理と全体進行 | ヒアリング要件、優先度、実施計画 |
| `design-lead` | 情報設計・画面体験 | 大量件数向けレイアウト、配色・タイポ、UI方針 |
| `data-analyst` | DB調査と集計仕様 | `keiri.request_intake_accounting` / `request_progress_accounting` / `request_impact_accounting` のSQL、KPI定義 |
| `coding-lead` | Next.js実装統括 | API/型/集計/画面の実装計画、レビュー観点 |
| `nextjs-builder` | UI/API実装 | Next.js App Router、`/api/dashboard`、表示ロジック |
| `qa-release` | テストとリリース準備 | lint/build結果、受入観点、デプロイ手順 |

## 推奨ワークフロー
1. `orchestrator` が依頼粒度を揃え、バックログを作成。
2. `design-lead` が大量件数でも使える UI 導線（検索/ソート/ページング）を定義。
3. `data-analyst` がテーブル定義を確認し、必要な派生指標（タスク重み等）を確定。
4. `coding-lead` が型とAPI仕様を固め、`nextjs-builder` が UI と API を実装。
5. `qa-release` が検証し、未計測項目（改善後時間など）を埋める運用を提案。

## 運用ルール
- 改善後時間は `request_impact_accounting` に蓄積し、ダッシュボードで自動集計する。
- 集計根拠は SQL と画面のラベルを一致させる。
- KPI定義変更時は `README.md` と `src/lib/dashboard-data.ts` の両方を更新する。
