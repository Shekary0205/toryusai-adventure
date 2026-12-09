# 藤龍祭出展紹介アドベンチャー

高崎健康福祉大学の大学祭「藤龍祭 2026」で、来場者がスマホで遊びながら出展を知ることができるアドベンチャーゲーム。
会場マップのブースを巡り、出展にちなんだクイズにリズムに合わせて答えるクイズバトルに挑む。
勝つとスタンプがたまり、仲間が増え、屋外から室内、さらに 2002 年の過去の学園祭へと物語が進行していく。

- 公開サイト: https://toryusai-adventure.vercel.app/

<!-- スクリーンショットを docs/screenshots/ に置いて、ここに 2〜3 枚並べる -->

<p>
  <img src="docs/screenshots/map.png" alt="会場マップ（1号館屋外の模擬店エリア）" width="600">
</p>
<p>
  <img src="docs/screenshots/stamp-book.png" alt="スタンプ帳" width="200">
  <img src="docs/screenshots/battle-intro.png" alt="お料理サークルのバトル導入画面" width="200">
  <img src="docs/screenshots/quiz-battle.png" alt="KPALのクイズバトル画面" width="200">
</p>

## 見どころ

- **出展を「覚える」仕掛け**：各ブースの紹介をクイズにし、ビートに合わせて答えるタイミング判定（PERFECT / GOOD）とコンボで、楽しみながら出展内容が頭に残るようにした。バトルに勝利すると一定確率でキャラクターが仲間になり、一緒に旅を続けることができる。様々な学生団体のキャラクターが出てくるため、仲間目当てで複数回プレイする学生が多く、反復学習を生み出展内容が記憶にのこる設計となっている。
- **物語の進行設計**：スタンプの数と仲間の加入を条件に、屋外 → 室内 → 過去編と段階的に会場が解放される。

## 技術構成

- React 19 / TypeScript / Vite 8 / Tailwind CSS v4
- Supabase（Edge Functions、PostgreSQL、Row Level Security）
- Vercel でホスティング
- 画面のひな形は Figma Make で作り、その後の実装は AI コーディングエージェントと一緒に進めました

```
src/        ゲーム本体（マップ、バトル、会話、演出）
supabase/   セーブコード用のテーブルと Edge Function
docs/       物語の進行条件、キャラクター描写、セーブコードの仕様
tests/      テスト
```

## 手元で動かす

```bash
pnpm install
pnpm dev
```

## 作者

シェカリ裕真（高崎健康福祉大学 健康福祉学部 医療情報学科）
