import generalImg from './assets/shisai-committee-button-uniform-v4.png'
import headquartersImg from './assets/shisai-headquarters-member.png'
import internalImg from './assets/shisai-internal-member.png'
import externalImg from './assets/shisai-external-member.png'
import publicityImg from './assets/shisai-publicity-member.png'
import type { PastStopId } from './pastStoryProgress'

interface CommitteeCharacter {
  name: string
  image: string
}

export const PAST_COMMITTEE_CHARACTERS: Partial<Record<PastStopId, CommitteeCharacter>> = {
  'PAST-GATE': { name: '入り口の実行委員', image: generalImg },
  'PAST-ENTRANCE': { name: '本部の案内担当', image: generalImg },
  'PAST-HQ': { name: '紫祭の本部メンバー', image: headquartersImg },
  'PAST-INTERNAL': { name: '内部部門の実行委員', image: internalImg },
  'PAST-EXTERNAL': { name: '外部部門の実行委員', image: externalImg },
  'PAST-PUBLICITY': { name: '広報部門の実行委員', image: publicityImg },
}
