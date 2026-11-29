import ryuImg from './assets/ryuryu-hd.png'
import sukettoImg from './assets/suketto-hd.png'
import ellieImg from './assets/ellie-hd.png'
import oniImg from './assets/gakuyukai-oni-hd.png'
import americanBoyImg from './assets/american-boy.png'
import { BOOTH_CHARACTERS } from './boothCharacters'
import { NORMAL_COMPANION_IDS } from './boothRecruitmentRules'
import type { PartyId } from './partyRules'
import type { AllySpecial } from './ellieSpecialRules'
import { COMPANION_SPECIALS } from './companionSpecials'

export interface PartyMember {
  name: string; emoji: string; img: string; maxHp: number; power: number
  role: string; color: string; description: string
  special: AllySpecial
}
const boothImages = import.meta.glob<string>('./assets/enemies/*.png', { eager: true, import: 'default', query: '?url' })
const boothMembers = Object.fromEntries(NORMAL_COMPANION_IDS.map((id, index) => {
  const character = id === 'A8' ? { name: 'アメリカンボーイ', emoji: '🌭', tint: '#c5a86d', imageFile: '' } : BOOTH_CHARACTERS[id]
  const heals = ['D4', 'POLA', 'MENARD', 'VSC', 'ATARIBA', 'CHILD-HALL'].includes(id)
  const special = COMPANION_SPECIALS[id]
  const role = special.kind === 'heal' ? special.target === 'weakest' ? '集中回復' : special.gaugeGain ? '回復・応援' : '全体回復'
    : special.kind === 'attack' ? special.healing ? '攻撃・回復' : special.gaugeGain ? '攻撃・応援' : '攻撃' : 'ランダム'
  return [id, {
    name: character.name, emoji: character.emoji, color: character.tint,
    img: id === 'A8' ? americanBoyImg : boothImages[`./assets/enemies/${character.imageFile}`],
    maxHp: heals ? 38 : 40 + index % 3 * 4, power: heals ? 10 : 12 + index % 3,
    role, description: 'ブースで出会い、一緒に祭りをめぐる仲間。', special,
  } satisfies PartyMember]
})) as Record<typeof NORMAL_COMPANION_IDS[number], PartyMember>

export const PARTY_MEMBERS: Record<PartyId, PartyMember> = {
  ...boothMembers,
  INFO: { ...boothMembers.INFO, maxHp: 44, power: 14,
    description: '基板のひらめきとケーブルのしっぽで、仲間の力をつなぐ工作好きの龍。' },
  ryu: { name: 'りゅうりゅうくん', emoji: '🐲', img: ryuImg, maxHp: 50, power: 14,
    role: '攻撃', color: '#337651', description: '龍の力で、冒険の道を切り開く。',
    special: COMPANION_SPECIALS.ryu },
  A10: { name: 'すけっと', emoji: '🐱', img: sukettoImg, maxHp: 36, power: 12,
    role: '回復', color: '#9d5870', description: 'やさしいポテトパワーで、みんなを元気に。',
    special: COMPANION_SPECIALS.A10 },
  C4: { name: 'エリーちゃん', emoji: '🦎', img: ellieImg, maxHp: 32, power: 10,
    role: 'ランダム', color: '#79609a', description: '5種類の不思議な力で、仲間の冒険を支える。',
    special: COMPANION_SPECIALS.C4 },
  'PAST-ONI': { name: '学友会の鬼', emoji: '👹', img: oniImg, maxHp: 55, power: 16,
    role: '攻撃・回復', color: '#a1584c', description: '代々の祭りの記憶を守る、頼もしい味方。',
    special: COMPANION_SPECIALS['PAST-ONI'] },
}
