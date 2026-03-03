# Claude Memory (keiri-impact-dashboard)

## 基本ルール
- 回答は日本語。
- まず `AGENTS.md` を読む。
- 既存の共通ルールは親フォルダ `../AGENTS.md` を参照する。

## Skills
- `.claude/skills`（=.agents/skills）を使用する。
- 依頼内容がスキル説明に一致する場合は該当スキルを優先して使う。

## 実装メモ
- データソースは `keiri.request_intake_accounting` を基準にする。
- 改善後時間は `request_impact_accounting` を優先し、未整備時は未計測として扱う。
