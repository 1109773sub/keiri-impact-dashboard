# Claude Memory (keiri-impact-dashboard)

## 基本ルール
- 回答は日本語。
- まず `AGENTS.md` を読む。
- 既存の共通ルールは親フォルダ `../AGENTS.md` を参照する。

## Skills
- `.claude/skills`（=.agents/skills）を使用する。
- 依頼内容がスキル説明に一致する場合は該当スキルを優先して使う。

## デプロイ・チェックリスト
- Lambda や Next.js を変更・デプロイする前に **`docs/deployment-lessons.md`** を読むこと。
- Lambda 変更後は `aws lambda invoke` で実動作確認してから push すること（lint/build だけでは不十分）。
- 画面が表示されてもサンプルデータになっていないか必ず確認すること（`source: "database"` チェック）。

## 実装メモ
- データソース（読み取り）: `keiri.request_intake_accounting`
- **進捗管理（書き込み先）: `keiri.request_progress`**（ID=longtext）
  - `keiri.request_progress_accounting` は **絶対に使わない**（列名・型が異なる別テーブル）
  - JOIN: `LEFT JOIN request_progress p ON CAST(p.ID AS UNSIGNED) = i.ID`
  - 列名はフォームと同じ（担当者・進捗状況・優先順位・開始日・完了日 etc.）
- 改善後時間は `request_impact_accounting` を優先し、未整備時は未計測として扱う。
