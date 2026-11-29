import type { PartyId } from './partyRules.ts'
import { ELLIE_SPECIAL_DESCRIPTION, type AllySpecial, type SpecialHealing } from './ellieSpecialRules.ts'

// 技名・演出文は各キャラ専用。数値の説明と戦闘処理は、この定義を共通で使う。
export const COMPANION_SPECIALS: Record<PartyId, AllySpecial & { description: string }> = {
  ryu: { name: '龍神の咆哮', description: '祭りへの想いを龍の咆哮に変え、道を切り開く！', kind: 'attack', power: 42 },
  A10: { name: '助っ人ポテトパワー', description: 'ほくほくポテトとやさしい肉球で、みんなを元気に！', kind: 'heal', power: 50, effect: 'potato-paw' },
  C4: { name: '不可思議な干渉', description: '（どんな力が届くかな？攻撃・回復・復活・攻撃強化・2ターン無敵のどれかが発動！）', kind: 'random' },
  'PAST-ONI': { name: '祭りの守り手', description: '代々の祭りの記憶を背に、鬼の一撃と仲間へのエール！', kind: 'attack', power: 45, healing: { power: 8, target: 'all' } },
  A1: { name: '千灯まつり花火', description: '提灯に集めたにぎわいが、まばゆい花火になって弾ける！', kind: 'attack', power: 32, gaugeGain: 20 },
  A2: { name: '梅みそぐるぐる大旋風', description: '背中のみそ樽をひと回し！梅の香る旋風で、自分も元気に！', kind: 'attack', power: 36, healing: { power: 20, target: 'self' } },
  A3: { name: 'こんがりカステラ流星群', description: 'ころころの竜パワーを、焼きたて色の流星にして放つ！', kind: 'attack', power: 46 },
  A4: { name: 'ワッフル鉄壁シュート', description: '格子の体で踏ん張り、傷ついた仲間へ元気のパスをつなぐ！', kind: 'attack', power: 32, healing: { power: 24, target: 'weakest' } },
  A5: { name: '炭火くしやきスマッシュ', description: 'ラケットに炭火の勢いを乗せ、香ばしい一球を打ち込む！', kind: 'attack', power: 44 },
  A7: { name: 'タコシェル・クランチバースト', description: 'パリッと弾けるシェルの力で、竜の元気を解き放つ！', kind: 'attack', power: 48 },
  A8: { name: 'アメリカン・ホームランパンチ', description: '大きく構えてフルスイング！自慢の拳で豪快にかっ飛ばす！', kind: 'attack', power: 50 },
  A9: { name: 'ぽかぽかキムチ大噴火', description: 'お鍋の熱気が大噴火！仲間には、ぽかぽかの元気をおすそわけ！', kind: 'attack', power: 30, healing: { power: 12, target: 'all' } },
  B1: { name: '獅子舞やきそば大車輪', description: '麺のたてがみをなびかせ、獅子舞のようにぐるりと突撃！', kind: 'attack', power: 46 },
  C1: { name: '黄金稲穂の大豊作', description: '小さな一粒の想いが実り、黄金の穂波で仲間を満たす！', kind: 'heal', power: 30 },
  C2: { name: 'ぷるぷる味噌リバウンド', description: 'ぷるんと弾んで体当たり！ひんやりパワーで自分も回復！', kind: 'attack', power: 34, healing: { power: 24, target: 'self' } },
  C3: { name: '四つ味しっぽトルネード', description: '四つの味を思わせる甘い旋風を、巻きしっぽで巻き起こす！', kind: 'attack', power: 44 },
  D3: { name: 'ときめきハートアロー', description: '出会いのときめきを矢に込めて、仲間の心にも元気を届ける！', kind: 'attack', power: 30, healing: { power: 12, target: 'all' } },
  D4: { name: 'おまもり若葉のゆりかご', description: 'やわらかな葉っぱで、いちばん疲れた仲間をそっと包む！', kind: 'heal', power: 48, target: 'weakest' },
  E1: { name: 'おかえり全力しっぽ', description: '待っていたよ！全力のしっぽで、次の一歩の元気を届ける！', kind: 'heal', power: 18, gaugeGain: 30 },
  CAT: { name: '猫又ふせん乱れ貼り', description: '二本のしっぽでふせんをぺたぺた！ひらめきの目印を残す！', kind: 'attack', power: 30, gaugeGain: 25 },
  CRAFT: { name: 'ぬくもり糸のリペア', description: 'ほつれた元気をひと針ずつ、やさしい糸で縫い合わせる！', kind: 'heal', power: 46, target: 'weakest' },
  POLICE: { name: 'みまもり翼の敬礼', description: '大きな翼で仲間を見守り、安心して進める力を届ける！', kind: 'heal', power: 24, gaugeGain: 15 },
  ATARIBA: { name: 'おだまきほっとひと息', description: '葉っぱのえりを揺らして、みんなにほっとするひとときを！', kind: 'heal', power: 32 },
  DRIVING: { name: '安全確認・わんわんターン', description: '左右よし！くるりと身をひるがえし、仲間を気づかう一撃！', kind: 'attack', power: 32, healing: { power: 22, target: 'weakest' } },
  POLA: { name: 'うるおいレインシャワー', description: 'きらめくしずくを雨に変え、仲間みんなにうるおいを！', kind: 'heal', power: 30 },
  LOCOMO: { name: 'いきいきロコステップ', description: '一歩ずつ、しっかり！軽快な足踏みで次の力をたくわえる！', kind: 'heal', power: 20, gaugeGain: 25 },
  MENARD: { name: 'てのひら花咲くケア', description: '花びらの手で、いちばん疲れた仲間に元気の花を咲かせる！', kind: 'heal', power: 42, target: 'weakest', gaugeGain: 10 },
  VSC: { name: 'しあわせおすそわけ便', description: '小さな翼でお菓子のような元気を、みんなへ少しずつ！', kind: 'heal', power: 24, gaugeGain: 15 },
  'CUTE-SHOP': { name: 'ぎゅっとリボンハグ', description: 'ふわふわの腕とリボンで、傷ついた仲間をぎゅっと応援！', kind: 'heal', power: 44, target: 'weakest' },
  'R-love': { name: '想いよ届け・封筒の翼', description: '大切な想いを封筒の翼に乗せ、元気がほしい仲間のもとへ！', kind: 'heal', power: 38, target: 'weakest', gaugeGain: 20 },
  SPONSOR: { name: 'ご縁むすびの大きな輪', description: '祭りを支える想いを結び、次の必殺へつながる輪を作る！', kind: 'heal', power: 16, gaugeGain: 35 },
  ADMISSIONS: { name: 'ひらめきの本・大開放', description: '学びのページを一気に開き、光る知識を次の力に変える！', kind: 'attack', power: 28, gaugeGain: 30 },
  CHILDCARE: { name: '年輪どまんなかショット', description: '年輪の真ん中を見すえて、ぶれない狙いで一発勝負！', kind: 'attack', power: 46 },
  AROMA: { name: '葉っぱの栓のアロマミスト', description: 'フラスコの栓をぽん！やさしい香りで、みんなの気分を整える！', kind: 'heal', power: 22, gaugeGain: 20 },
  PHOTO: { name: 'ほしあかりフラッシュ', description: '角の星をきらりと光らせ、とっておきの一瞬を焼きつける！', kind: 'attack', power: 40, gaugeGain: 10 },
  ATELIER: { name: '虹色パレット・大筆一閃', description: '大きな筆で虹の軌跡を描き、仲間の元気にも彩りを添える！', kind: 'attack', power: 32, healing: { power: 10, target: 'all' } },
  'CHILD-HALL': { name: 'つみきのお城でひと休み', description: '積み上げたお城にみんなを招き、遊び疲れた心を元気に！', kind: 'heal', power: 28, gaugeGain: 10 },
  SMASH: { name: 'ファイナル・ボタンラッシュ', description: 'ここぞの入力で決める！ナイト渾身のフィニッシュ！', kind: 'attack', power: 50 },
  BEER: { name: 'ともだちリングリレー', description: 'つないだ手から元気をリレー！友だちの輪が次の力になる！', kind: 'heal', power: 18, gaugeGain: 30 },
  'CONCEPT-CAFE': { name: '旅するナンのスパイス風', description: 'ナンをひと振り、スパイスの風！旅の仲間にも元気を運ぶ！', kind: 'attack', power: 30, healing: { power: 14, target: 'all' } },
  HAUNTED: { name: 'うらめしや・びっくり大作戦', description: '勇気を出して、うらめしや！とびきりの驚きをお届け！', kind: 'attack', power: 42, gaugeGain: 10 },
  PLAY: { name: '木の実ぽんぽん大冒険', description: 'お気に入りのボールと一緒に弾んで、遊ぶ元気を次へつなぐ！', kind: 'attack', power: 32, gaugeGain: 20 },
  INFO: { name: 'ラズパイ・オーバークロック', description: '基板が輝き、ケーブルのしっぽから龍の電撃！仲間へもひらめきをつなぐ！', kind: 'attack', power: 36, gaugeGain: 25 },
  ENNICH: { name: '大当たりカプセル花火', description: 'おなかのカプセルがぱかっ！大当たりの光がはじけ飛ぶ！', kind: 'attack', power: 44, gaugeGain: 5 },
  MUSIC: { name: '夜空のアンコールコード', description: '翼を広げてかき鳴らす、次の一曲につながる大音響！', kind: 'attack', power: 34, gaugeGain: 20 },
  POMP: { name: 'しっぽ舞うフィナーレステップ', description: 'しっぽまで弾むフィナーレ！踊る元気が次の見せ場を呼ぶ！', kind: 'attack', power: 30, gaugeGain: 30 },
  BINGO: { name: '星ぞろい・ビンゴフィーバー', description: 'カードの星が一直線！そろった喜びを大きな一撃に！', kind: 'attack', power: 48 },
  RB: { name: 'ブーストホーン・フルスロットル', description: 'タイヤを相棒に助走して、力強い角で一気に駆け抜ける！', kind: 'attack', power: 48 },
}

function healingFor(special: AllySpecial): SpecialHealing | undefined {
  return special.kind === 'heal' ? { power: special.power, target: special.target ?? 'all' }
    : special.kind === 'attack' ? special.healing : undefined
}

export function specialSummary(special: AllySpecial): string {
  if (special.kind === 'random') return ELLIE_SPECIAL_DESCRIPTION
  const parts: string[] = []
  if (special.kind === 'attack') parts.push(`敵に${special.power}ダメージ`)
  const healing = healingFor(special)
  if (healing) {
    const target = healing.target === 'self' ? '自分' : healing.target === 'weakest' ? 'HP割合が最も低い味方1人' : '味方全員'
    parts.push(`${target}のHPを${healing.power}回復`)
  }
  if (special.gaugeGain) parts.push(`発動後の必殺ゲージ＋${special.gaugeGain}%`)
  return parts.join('／')
}

interface SpecialAlly { hp: number; maxHp: number; abducted?: boolean }

// HP 0・離脱中の仲間には効かず、最大HPを超えない。対象は発動時のHP割合で選ぶ。
// 敵ダメージは既存のボス専用処理に渡し、段階移行を飛ばさない。
export function resolveCompanionSpecial<T extends SpecialAlly>(party: readonly T[], caster: number, special: Exclude<AllySpecial, { kind: 'random' }>) {
  const restored = party.map(() => 0)
  if (!party[caster] || party[caster].hp <= 0 || party[caster].abducted) {
    return { party: [...party], restored, damage: 0, gaugeGain: 0 }
  }
  const healing = healingFor(special)
  const eligible = party.flatMap((ally, index) => ally.hp > 0 && !ally.abducted ? [index] : [])
  if (healing) {
    const targets = healing.target === 'self' ? [caster] : healing.target === 'weakest'
      ? eligible.slice().sort((a, b) => party[a].hp / party[a].maxHp - party[b].hp / party[b].maxHp).slice(0, 1)
      : eligible
    for (const index of targets) restored[index] = Math.max(0, Math.min(healing.power, party[index].maxHp - party[index].hp))
  }
  return {
    party: party.map((ally, index) => restored[index] > 0 ? { ...ally, hp: ally.hp + restored[index] } : ally),
    restored,
    damage: special.kind === 'attack' ? special.power : 0,
    gaugeGain: special.gaugeGain ?? 0,
  }
}
