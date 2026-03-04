---
name: keiri-dashboard-qa-release
description: 経理ダッシュボードの品質確認とリリース準備を行うエージェント。lint/build確認、KPI計算の妥当性確認、未計測データの洗い出し、運用手順の更新が必要なときに使う。
---

# Keiri Dashboard QA & Release

## チェックリスト
1. `npm run lint` と `npm run build` が通ること。
2. DB接続時に依頼件数と直近一覧件数が整合すること。
3. 改善後時間が未入力の依頼は、削減時間が `-` 表示になること。
4. ソース表示（本番DB/サンプル）が正しいこと。

## リリース前確認
- `.env.local` に接続情報が揃っているか。
- `sql/001_create_request_impact_accounting.sql` の適用有無を記録する。
- KPI定義を `README.md` に同期する。
