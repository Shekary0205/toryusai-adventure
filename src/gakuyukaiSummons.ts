import dogImage from './assets/gakuyukai-dog.png'
import birdImage from './assets/gakuyukai-bird.png'
import takoImage from './assets/gakuyukai-tako.png'
import { SUMMON_MAX_HP, SUMMON_NAMES, TAKO_MAX_HP, type SummonKind } from './pastTakoRules'

export const SUMMON_APPEARANCES = {
  dog: { name: SUMMON_NAMES.dog, emoji: '🐕', img: dogImage, tint: '#b59d89', fullBody: true, maxHp: SUMMON_MAX_HP },
  bird: { name: SUMMON_NAMES.bird, emoji: '🐦', img: birdImage, tint: '#a49489', fullBody: true, maxHp: SUMMON_MAX_HP },
  tako: { name: SUMMON_NAMES.tako, emoji: '🐙', img: takoImage, tint: '#b58b81', fullBody: true, maxHp: TAKO_MAX_HP },
} satisfies Record<SummonKind, object>
