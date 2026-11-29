import { boothCompanionId, type NormalCompanionId } from './boothRecruitmentRules.ts'

export const PARTY_LIMIT = 3
export const PARTY_IDS = ['ryu', 'A10', 'C4', 'PAST-ONI'] as const
export type PartyId = typeof PARTY_IDS[number] | NormalCompanionId

export function formationUnlocked(roster: readonly PartyId[]): boolean {
  return new Set(roster).size > PARTY_LIMIT
}

// Saved selections are ordered, unique, recruited members. Fill missing slots safely.
export function normalizeFormation(value: unknown, roster: readonly PartyId[]): PartyId[] {
  const candidates: unknown[] = [...(Array.isArray(value) ? value : []), ...roster]
  return [...new Set(candidates.filter((id): id is PartyId => roster.includes(id as PartyId)))].slice(0, PARTY_LIMIT)
}

export function battleFormation(roster: readonly PartyId[], selected?: readonly PartyId[], opponent?: string): PartyId[] {
  const eligible = roster.filter(id => id !== opponent && id !== (opponent ? boothCompanionId(opponent) : undefined) && !(id === 'PAST-ONI' && opponent === 'B2')
    && !(id === 'C4' && opponent === 'KPAL-INDOOR')
    && !(id === 'ryu' && opponent === 'RYU-STORE'))
  return normalizeFormation(selected, eligible)
}

export function swapPartyMember(party: readonly PartyId[], incoming: PartyId, slot: number, roster: readonly PartyId[]): PartyId[] {
  if (!roster.includes(incoming) || !Number.isInteger(slot) || slot < 0 || slot >= party.length) return [...party]
  const next = [...party]
  const previous = next.indexOf(incoming)
  if (previous >= 0) next[previous] = next[slot]
  next[slot] = incoming
  return next
}
