import type { Point } from "./utsuroSecondRules"
export type FestivalMemoryKind = "shooting" | "fireworks" | "shrine"
export const FESTIVAL_MEMORY = {
  shooting: {
    title: "射的",
    seconds: 25,
    instruction: "動く3つの的をタップして撃ち抜こう。弾は5発！",
    briefing:
      "3つとも倒すと48ダメージの反撃。弾切れ・時間切れで味方に24ダメージ。",
    keyboard: "矢印キーで照準を動かし、Enter・スペースで射撃。",
    success: "全的命中！ 記憶を撃ち抜け！",
    resultMs: 2100,
  },
  fireworks: {
    title: "花火",
    seconds: 25,
    instruction: "火種が金色の帯に重なる瞬間、タップして打ち上げよう。",
    briefing:
      "5回のうち3発の打ち上げ成功で48ダメージの反撃。失敗・時間切れで味方に24ダメージ。",
    keyboard: "Enter・スペース、または打ち上げボタンで点火。",
    success: "大輪、開花！ 夜空いっぱいの反撃！",
    resultMs: 3400,
  },
  shrine: {
    title: "廃神社",
    seconds: 35,
    instruction: "鳥居から現れるお札を、同じ文字の光る印に貼ろう。",
    briefing:
      "お札3枚で封印が完成し、48ダメージの反撃。貼り間違い3回・時間切れで味方に24ダメージ。",
    keyboard: "矢印キーでお札を動かし、Enter・スペースで貼る。",
    success: "封印完成！ 鳥居に光が戻る！",
    resultMs: 2800,
  },
} as const
export function shootingTargets(time: number) {
  return [0, 1, 2].map((i) => ({
    x: 230 + i * 270 + Math.sin(time * 0.0014 + i * 2) * 55,
    y: 300 + Math.sin(time * 0.0018 + i * 1.7) * 62,
  }))
}
export function shotTarget(
  point: Point,
  time: number,
  hits: readonly number[],
) {
  return shootingTargets(time).findIndex(
    (p, i) =>
      !hits.includes(i) && Math.hypot(point.x - p.x, point.y - p.y) <= 66,
  )
}
export function fireworkGauge(time: number) {
  return 0.5 - Math.cos((time * Math.PI * 2) / 1800) * 0.5
}
export function fireworkLaunches(time: number) {
  const p = fireworkGauge(time)
  return p >= 0.37 && p <= 0.63
}
export const SHRINE_SEALS = [
  { x: 300, y: 330, mark: "天" },
  { x: 700, y: 330, mark: "地" },
  { x: 500, y: 170, mark: "人" },
] as const
export function sealFits(point: Point, index: number) {
  const target = SHRINE_SEALS[index]
  return !!target && Math.hypot(point.x - target.x, point.y - target.y) <= 76
}
export const TALISMAN_READY_MS = 1050
export function emergingTalisman(time: number): Point {
  const p = Math.min(1, Math.max(0, time / TALISMAN_READY_MS)),
    ease = 1 - (1 - p) ** 3
  return {
    x: 500 + Math.sin(p * Math.PI * 2) * 45 * (1 - p),
    y: 295 + ease * 305,
  }
}
