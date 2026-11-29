# セーブコード

6桁の数字は、発行した時点の進行状況に対応する番号です。DB_test
（`kbqsdmladecqxgejlriq`）の `toryusai_private.saves` に、既存の検証付き
`RYU1` コードを保存します。発行ごとに別の番号を割り当て、以前の保存を上書きしません。
自動更新や有効期限はありません。進行後は新しく発行してください。

## 接続

フロントエンドのビルド環境には次の公開設定が必要です。

```dotenv
VITE_SAVE_CODE_URL=https://kbqsdmladecqxgejlriq.supabase.co/functions/v1/toryusai-save-code
VITE_SAVE_CODE_PUBLIC_KEY=<DB_test の publishable key>
```

ローカルの `.env.local` / `.env.production` と Vercel の Production に設定済みです。
秘密鍵を `VITE_` 変数に設定しないでください。

## サーバー

- マイグレーション：`supabase/migrations/20261012175610_toryusai_short_save_codes.sql`
- Edge Function：`supabase/functions/toryusai-save-code/`
- 保存テーブルは非公開スキーマに配置し、RLS を有効化。一般利用者向けのポリシーを作らず、直接の列挙・読み取り・書き込みを拒否します。RLS の「ポリシーなし」という情報通知は、このサーバー専用の構成では意図した状態です。
- RPC は `SECURITY INVOKER` で、`service_role` のみ実行できます。
- 関数は `apikey` ヘッダーの公開キーを検証し、サーバー内の秘密キーで RPC を呼びます。公開キーはログイン認証の代わりではありません。6桁コードを知っている人はその記録を復元できます。
- IP アドレスそのものは保存せず、HMAC 値で発行を毎分60回、読み取りを毎分120回に制限します。
- コードの衝突時は別の番号で再試行し、同時発行でも既存データを上書きしません。
- 旧 `RYU1` コードは引き続き通信不要で読み込めます。通信失敗時には長いバックアップコードの発行も選べます。

DB_test は別のアプリと共用です。このリポジトリにはゲーム用の追加マイグレーションだけを保持しています。既存の共用テーブルや別の Edge Function は変更しないでください。

## 検証

```sh
node --test tests/shortRecoveryCode.test.mjs tests/recoveryCode.test.mjs
npx tsc --noEmit
npm run build
```

実サーバーで発行・復元、別ブラウザでの全進行項目の一致、再読み込み後の記録保持、
320px 幅の表示とコピー、旧コードの通信不要な復元を確認しています。
