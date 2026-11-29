export type TakoAction = { kind: 'attack' | 'hurt'; id: number }
export const TAKO_ACTION_MS = { attack: 660, hurt: 480 } as const

// BGMとタイミングバーが参照する拍位置を受け取る。無音でも同じ周期で動く。
export function takoBeatPose(beats: number) {
  const beat = Number.isFinite(beats) ? beats : 0
  const pulse = Math.cos(beat * Math.PI * 2)
  return {
    y: 3.5 * (pulse - 1),
    rotate: Math.sin(beat * Math.PI) * 2.2,
    scaleX: 1 + pulse * .025,
    scaleY: 1 - pulse * .03,
  }
}
