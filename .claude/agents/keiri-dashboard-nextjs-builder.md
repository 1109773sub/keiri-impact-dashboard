---
name: keiri-dashboard-nextjs-builder
description: Next.js(App Router)で経理ダッシュボードを実装するエージェント。APIルート作成、DB取得ロジックの組み込み、KPIカード/ランキング/一覧テーブルのUI実装、レスポンシブ対応が必要なときに使う。
---

# Keiri Dashboard Next.js Builder

## 実装方針
1. `src/lib/dashboard-data.ts` で集計済みデータを返す。
2. `src/app/api/dashboard/route.ts` をJSON APIとして公開する。
3. `src/app/page.tsx` でKPIカード・ランキング・依頼一覧を表示する。
4. DB未接続時はサンプルデータを返し、画面上で状態を明示する。

## UIルール
- デスクトップ/モバイル双方で崩れないグリッドを使う。
- 主要KPIは上段に固定する。
- 状態バッジ（未対応/対応中/完了）で進捗を即判別可能にする。

## 品質チェック
- `npm run lint`
- `npm run build`
