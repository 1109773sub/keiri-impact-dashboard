# デプロイ前チェックリスト・過去の失敗から学んだこと

> このファイルは過去の反省をもとに作成。Lambda や Next.js を変更・デプロイする際は必ず読むこと。

---

## 過去に起きた問題と原因

### ①`monthlyAfterHours` undefined クラッシュ（2026-03）
- **何が起きたか**: Next.js フロントに新フィールドを追加したが、Lambda の更新を忘れた。Lambda が返す JSON にそのフィールドが存在せず `undefined` になり、クライアント側でクラッシュした。
- **教訓**: Next.js ↔ Lambda のデータ契約（フィールドの追加・削除・リネーム）が変わるときは、**両側を同時に変更してから Lambda invoke テストを先に実施する**。

### ②Lambda に `node_modules` が含まれていなかった（2026-03）
- **何が起きたか**: `index.js` だけを zip してデプロイしていたため `mysql2` が見つからずクラッシュ。Lambda は常に `FunctionError: Unhandled` を返していたが、サンプルデータへのフォールバックがエラーを隠蔽し、長期間気づかなかった。
- **教訓**: `aws lambda update-function-code` が HTTP 200 を返してもランタイムが正常とは限らない。**デプロイ後は必ず `aws lambda invoke` で実動作を確認する**。

### ③サンプルデータフォールバックによるエラーの隠蔽
- **何が起きたか**: Lambda が失敗しても直接 DB 接続にフォールバックし、それも失敗するとサンプルデータが表示される。見た目は動いているためエラーに気づくのが遅れた。
- **教訓**: デプロイ後に画面が表示されることと、正しいデータが表示されることは別。**`source: "database"` になっているかを必ず確認する**。

---

## Lambda デプロイ時の必須チェックリスト

Lambda コードを変更・デプロイした場合は、**git push 前に以下を全て実施**すること。

### 1. zip に `node_modules` が含まれているか
```bash
# lambda.zip のサイズが数 KB ならほぼ確実に node_modules が抜けている
ls -lh /tmp/lambda_build/lambda.zip  # 数 MB あれば OK
```

### 2. デプロイ後に Lambda を実際に呼び出してテストする
```bash
aws lambda invoke \
  --function-name keiri_dashboard_data \
  --region ap-northeast-1 \
  --payload '{}' \
  --cli-binary-format raw-in-base64-out \
  /tmp/test_result.json

# 確認ポイント
python3 -c "
import json
raw = json.load(open('/tmp/test_result.json'))
print('FunctionError:', raw.get('FunctionError', 'none'))   # 'none' であること
body = json.loads(raw['body'])
print('statusCode:', raw.get('statusCode'))                  # 200 であること
print('source:', body.get('source'))                         # 'database' であること
print('件数:', len(body.get('recentRequests', [])))           # 0 より大きいこと
# 追加したフィールドがあれば存在確認
first = body['recentRequests'][0] if body.get('recentRequests') else {}
print('monthlyAfterHours' in first)                          # True であること（例）
"
```

### 3. データ契約チェック（フィールド追加・変更時）
- TypeScript 型（`src/types/dashboard.ts`）と Lambda の返却 JSON が一致しているか
- フロントが参照する全フィールドが Lambda レスポンスに含まれているか
- `undefined` になりうるフィールドを `formatHours` 等に渡していないか（`== null` で防御）

### 4. write 操作のテスト（書き込みロジックを変更した場合）
```bash
# 存在しない ID でエラーが正しく返ることを確認（実データを汚さない）
aws lambda invoke \
  --function-name keiri_dashboard_data \
  --region ap-northeast-1 \
  --payload '{"operation":"write","payload":{"id":99999,"担当者":"テスト"}}' \
  --cli-binary-format raw-in-base64-out \
  /tmp/write_test.json

python3 -c "
import json
raw = json.load(open('/tmp/write_test.json'))
body = json.loads(raw['body'])
print(body)  # {'error': '指定されたIDの依頼が存在しません'} であること
"
```

---

## Next.js デプロイ時のチェックリスト

```bash
npm run lint   # エラー 0 であること
npm run build  # ビルド成功であること
```

加えて、**Lambda と Next.js のデータ契約に変更がある場合**は Lambda テストを先に通してから push すること。

---

## アーキテクチャメモ（Amplify SSR の制約）

```
ブラウザ → Amplify SSR Lambda (Next.js)
                ↓ InvokeCommand
           keiri_dashboard_data Lambda (VPC 内)
                ↓ mysql2
           RDS MySQL (keiri スキーマ)
```

- Amplify SSR Lambda は VPC 外のため MySQL に直接接続できない
- 読み取り・書き込みともに `keiri_dashboard_data` Lambda 経由
- IAM ロール `HAAPHostingRuntime` に `lambda:InvokeFunction: *` 権限あり
- フォールバック順: Lambda → 直接 DB → サンプルデータ（**サンプルになったら必ず原因を調べる**）
