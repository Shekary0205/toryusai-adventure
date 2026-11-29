import internal from './assets/committee-memories/internal.png'
import external from './assets/committee-memories/external.png'
import publicity from './assets/committee-memories/publicity.png'
import planning from './assets/committee-memories/planning.png'
import headquarters from './assets/committee-memories/headquarters.png'
import gate from './assets/committee-memories/gate.png'
import secretary from './assets/committee-memories/secretary.png'
import accounting from './assets/committee-memories/accounting.png'
import liaison from './assets/committee-memories/liaison.png'
import type { CommitteeMemoryId } from './committeeMemoryRules'

const committeeMemoryCharacters: Record<CommitteeMemoryId, string> = { internal, external, publicity, planning, headquarters, gate, secretary, accounting, liaison }
export default committeeMemoryCharacters

export function preloadCommitteeMemories() {
  Object.values(committeeMemoryCharacters).forEach(src => { const image = new Image(); image.src = src })
}
