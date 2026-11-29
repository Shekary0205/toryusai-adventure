import { SUBSPACE_END, UTSURO_FALL_IMPACT } from './subspaceSequence.ts'
import { createUtsuroEnemy, stepUtsuroEnemy, utsuroRadius, type UtsuroEnemy } from './timeHoleUtsuro.ts'
import { flightBounds, playerHitPoint } from './timeHoleLayout.ts'
import { timeHoleStoryDuration, UTSURO_ENTRANCE_SECONDS, UTSURO_LINE_COUNT, type TimeHoleStory } from './timeHolePartyDialogue.ts'
import { bossHitRadius, bossVulnerable, createTimeHoleBoss, stepTimeHoleBoss, TIME_HOLE_BOSS_DISTANCE, type TimeHoleBoss } from './timeHoleBoss.ts'

export type TimeHolePhase = 'ready' | 'playing' | 'paused' | 'over'
export type TimeHoleEnemy = {
  id: number; x: number; y: number; baseY: number; hp: number; maxHp: number
  kind: 'wisp' | 'crystal' | 'memory' | 'hunter' | 'weaver'; seed: number; age: number; speed: number; fireIn: number; flash: number
}
export type TimeHoleBurst = { x: number; y: number; age: number; kind: 'hit' | 'break' | 'hurt' | 'memory'; seed: number; points?: number }
export type TimeHoleShot = { x: number; y: number; age: number }
export type TimeHoleHostile = { x: number; y: number; vx: number; vy: number; age: number; kind?: 'boss' }
export type TimeHoleGame = {
  phase: TimeHolePhase; elapsed: number; distance: number; score: number; kills: number; combo: number
  hp: number; energy: number; sector: number; aspect: number; wave: number
  player: { x: number; y: number }; aim: { x: number; y: number }
  invincible: number; pulse: number; damageFlash: number; shotClock: number; spawnClock: number; nextId: number
  boss: TimeHoleBoss | null; bossDefeated: boolean
  story: TimeHoleStory | null; storyTime: number; utsuroMet: boolean
  utsuroLine: number; utsuroReady: boolean
  utsuro: UtsuroEnemy | null; fallTime: number | null
  rift: { x: number; gapY: number; age: number } | null; riftsPassed: number
  enemies: TimeHoleEnemy[]; bursts: TimeHoleBurst[]; shots: TimeHoleShot[]; hostiles: TimeHoleHostile[]
}
export const TIME_HOLE_RIFT_GAP = .19
export const TIME_HOLE_RIFT_WARNING = 1.6
export const TIME_HOLE_RIFT_DISTANCES = [7600, 8500, 9300] as const
export const TIME_HOLE_UTSURO_APPROACH = 9000
export const TIME_HOLE_UTSURO_DISTANCE = 10000
export const TIME_HOLE_MAX_HP = 5
export function timeHoleShootingActive(game: TimeHoleGame): boolean {
  return game.phase === 'playing' && game.fallTime === null && game.story !== 'utsuro'
    && !(game.bossDefeated && !game.utsuroMet && game.distance >= TIME_HOLE_UTSURO_APPROACH
      && !game.enemies.length && !game.hostiles.length)
}
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export function createTimeHoleGame(aspect = 2.5): TimeHoleGame {
  const player = { x: Math.max(.32, flightBounds(aspect).minX), y: .5 }
  return { phase: 'ready', elapsed: 0, distance: 0, score: 0, kills: 0, combo: 0, hp: TIME_HOLE_MAX_HP,
    energy: 100, sector: 1, aspect, wave: 0, player, aim: { ...player },
    rift: null, riftsPassed: 0, boss: null, bossDefeated: false, story: null, storyTime: 0, utsuroMet: false, utsuroLine: 0, utsuroReady: false, utsuro: null, fallTime: null, invincible: 0, pulse: 0, damageFlash: 0, shotClock: 0, spawnClock: .6, nextId: 1, enemies: [], bursts: [], shots: [], hostiles: [] }
}
export function beginTimeHoleGame(aspect = 2.5): TimeHoleGame { return { ...createTimeHoleGame(aspect), phase: 'playing' } }
export function retryTimeHoleBoss(game: TimeHoleGame, aspect = game.aspect): TimeHoleGame {
  return { ...beginTimeHoleGame(aspect), distance: TIME_HOLE_BOSS_DISTANCE, sector: 5,
    elapsed: game.elapsed, score: game.score, kills: game.kills, wave: game.wave,
    boss: createTimeHoleBoss(aspect), invincible: 2.8, spawnClock: 1.4 }
}
export function retryAfterTimeHoleBoss(game: TimeHoleGame, aspect = game.aspect): TimeHoleGame {
  return { ...beginTimeHoleGame(aspect), distance: TIME_HOLE_BOSS_DISTANCE, sector: 5,
    elapsed: game.elapsed, score: game.score, kills: game.kills,
    bossDefeated: true, story: 'afterBoss', invincible: 2.8, spawnClock: 1.4 }
}
export function advanceUtsuroConversation(game: TimeHoleGame): TimeHoleGame {
  if (game.phase !== 'playing' || game.story !== 'utsuro' || game.storyTime < UTSURO_ENTRANCE_SECONDS || game.utsuroReady) return game
  return game.utsuroLine + 1 >= UTSURO_LINE_COUNT
    ? beginUtsuroBattle(game)
    : { ...game, utsuroLine: game.utsuroLine + 1 }
}
export function beginUtsuroBattle(game: TimeHoleGame): TimeHoleGame {
  return { ...game, player: createTimeHoleGame(game.aspect).player, aim: createTimeHoleGame(game.aspect).aim, phase: 'playing', story: null, utsuroReady: true, utsuro: createUtsuroEnemy(),
    rift: null, distance: TIME_HOLE_UTSURO_DISTANCE, bossDefeated: true, utsuroMet: true, hp: TIME_HOLE_MAX_HP, energy: 100,
    invincible: 2, pulse: 0, damageFlash: 0, fallTime: null, shots: [], hostiles: [], enemies: [], bursts: [] }
}
function damageUtsuro(game: TimeHoleGame, amount: number) {
  if (!game.utsuro || game.fallTime !== null) return
  game.utsuro.hp = Math.max(0, game.utsuro.hp - amount); game.utsuro.flash = 1
  game.energy = Math.min(100, game.energy + amount)
  if (game.utsuro.hp === 0) {
    game.fallTime = 0; game.score += 1200; game.kills++; game.invincible = 99
    game.hostiles = []; game.shots = []; game.enemies = []
    game.bursts.push({ x: game.utsuro.x, y: game.utsuro.y, age: 0, kind: 'break', seed: 1, points: 1200 })
  }
}
export function pauseTimeHoleGame(game: TimeHoleGame): TimeHoleGame {
  return game.phase === 'playing' ? { ...game, phase: 'paused' } : game.phase === 'paused' ? { ...game, phase: 'playing' } : game
}
export function enemyRadius(enemy: TimeHoleEnemy) { return enemy.kind === 'weaver' ? .05 : enemy.kind === 'hunter' ? .04 : enemy.kind === 'crystal' ? .054 : enemy.kind === 'memory' ? .026 : .037 }
function destroyEnemy(game: TimeHoleGame, enemy: TimeHoleEnemy) {
  const point = { x: enemy.x, y: enemy.y }
  if (enemy.kind === 'memory') {
    game.energy = Math.min(100, game.energy + 23); game.score += 50
    game.bursts.push({ ...point, age: 0, kind: 'memory', seed: enemy.seed, points: 50 })
  } else {
    game.combo++; game.kills++
    const points = (enemy.kind === 'weaver' ? 240 : enemy.kind === 'hunter' ? 160 : enemy.kind === 'crystal' ? 180 : 100) * Math.min(4, 1 + Math.floor(game.combo / 5))
    game.score += points; game.energy = Math.min(100, game.energy + 5)
    game.bursts.push({ ...point, age: 0, kind: 'break', seed: enemy.seed, points })
  }
}
function damageBoss(game: TimeHoleGame, amount: number) {
  if (!game.boss || !bossVulnerable(game.boss)) return
  const boss = game.boss
  boss.hp = Math.max(0, boss.hp - amount); boss.flash = 1
  if (boss.hp > 0) {
    game.energy = Math.min(100, game.energy + amount * .7)
    game.bursts.push({ x: boss.x, y: boss.y, age: 0, kind: 'hit', seed: boss.age })
    return
  }
  boss.phase = 'defeated'; boss.phaseTime = 0; game.bossDefeated = true
  game.score += 2500; game.kills++; game.combo++; game.hostiles = []; game.shots = []
  game.hp = Math.min(TIME_HOLE_MAX_HP, game.hp + 1); game.energy = Math.min(100, game.energy + 35)
  game.invincible = Math.max(game.invincible, 3); game.spawnClock = 1.4
  game.bursts.push({ x: boss.x, y: boss.y, age: 0, kind: 'break', seed: boss.age, points: 2500 })
}
export function useTimeHoleBreath(game: TimeHoleGame): TimeHoleGame {
  if (game.phase !== 'playing' || game.energy < 100 || game.story === 'utsuro' || game.fallTime !== null) return game
  const next: TimeHoleGame = { ...game, utsuro: game.utsuro ? { ...game.utsuro } : null, boss: game.boss ? { ...game.boss } : null, enemies: game.enemies.filter(enemy => enemy.x > 1.05), hostiles: [], bursts: [...game.bursts], energy: 0, pulse: 1, invincible: Math.max(game.invincible, 1.3) }
  game.enemies.filter(enemy => enemy.x <= 1.05).forEach(enemy => destroyEnemy(next, enemy))
  damageBoss(next, 26)
  damageUtsuro(next, 18)
  next.energy = 0
  return next
}
// Swept collision: even a fast bullet on a late frame cannot pass through a target.
export function segmentHitsCircle(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, radius: number): boolean {
  const dx = bx - ax, dy = by - ay
  const t = clamp(((cx - ax) * dx + (cy - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1)
  return Math.hypot(ax + t * dx - cx, ay + t * dy - cy) <= radius
}
function spawnWave(game: TimeHoleGame, random: () => number) {
  const wave = game.wave++, aimedY = clamp(game.player.y, .2, .75)
  if (game.bossDefeated && !game.utsuroMet && game.distance >= 7000) {
    const weaver = game.distance >= 8100 && wave % 2 === 0
    const count = weaver ? 1 : game.distance >= 8700 ? 3 : 2
    for (let i = 0; i < count; i++) {
      const y = clamp(.3 + random() * .35 + (i - (count - 1) / 2) * .18, .2, .75)
      game.enemies.push({ id: game.nextId++, x: 1.1 + i * .16, y, baseY: y,
        hp: weaver ? 5 : 2, maxHp: weaver ? 5 : 2, kind: weaver ? 'weaver' : 'hunter', seed: random() * 30,
        age: 0, speed: weaver ? .12 : .24, fireIn: weaver ? 1.6 : 99, flash: 0 })
    }
    // 裂け目と弾幕の合間に、時空砲を再充填する記憶を届ける。
    game.enemies.push({ id: game.nextId++, x: 1.48, y: .5, baseY: .5, hp: 1, maxHp: 1,
      kind: 'memory', seed: random() * 30, age: 0, speed: .16, fireIn: 99, flash: 0 })
    return
  }
  const pattern = wave % 5
  const base = pattern === 0 ? aimedY : .25 + random() * .45
  const count = pattern === 3 ? 2 : pattern === 4 ? 4 : 3
  const speed = Math.min(.25, .135 + game.sector * .009)
  for (let i = 0; i < count; i++) {
    const crystal = pattern === 3 || (game.sector > 3 && i === 0 && pattern === 1)
    const y = clamp(base + (pattern === 1 ? (i - 1) * .19 : pattern === 3 ? (i - .5) * .28 : Math.sin(i * 1.3) * .1), .14, .79)
    game.enemies.push({ id: game.nextId++, x: 1.09 + i * (pattern === 1 ? .06 : .115), y, baseY: y,
      hp: crystal ? 4 : 1, maxHp: crystal ? 4 : 1, kind: crystal ? 'crystal' : 'wisp', seed: random() * 30,
      age: 0, speed: speed * (crystal ? .64 : 1), fireIn: crystal ? 2.1 + i * .45 : 99, flash: 0 })
  }
  if (wave % 2 === 1) game.enemies.push({ id: game.nextId++, x: 1.42, y: base, baseY: base, hp: 1, maxHp: 1,
    kind: 'memory', seed: random() * 30, age: 0, speed: speed * .85, fireIn: 99, flash: 0 })
}
export function stepTimeHoleGame(game: TimeHoleGame, seconds: number, target: { x: number; y: number }, random = Math.random, aspect = game.aspect): TimeHoleGame {
  if (game.phase !== 'playing') return game
  const dt = clamp(Number.isFinite(seconds) ? seconds : 0, 0, .05)
  if (!dt) return game
  if (game.fallTime !== null) {
    return { ...game, fallTime: Math.min(SUBSPACE_END, game.fallTime + dt), hp: game.fallTime + dt >= UTSURO_FALL_IMPACT ? 0 : game.hp, pulse: Math.max(0, game.pulse - dt * 2),
      shots: [], hostiles: [], enemies: [], bursts: [], invincible: 0 }
  }
  if (game.story === 'utsuro') {
    const storyTime = Math.min(UTSURO_ENTRANCE_SECONDS, game.storyTime + dt)
    return { ...game, elapsed: game.elapsed + dt, storyTime,
      invincible: 2, spawnClock: 1.4, pulse: Math.max(0, game.pulse - dt * 1.15),
      bursts: [], shots: [], hostiles: [], enemies: [] }
  }
  const bounds = flightBounds(aspect)
  const aim = { x: clamp(target.x, bounds.minX, bounds.maxX), y: clamp(target.y, bounds.minY, bounds.maxY) }
  const next: TimeHoleGame = { ...game, aspect, elapsed: game.elapsed + dt, distance: game.boss || game.utsuro ? game.distance : game.distance + dt * (90 + Math.min(45, game.sector * 3)),
    aim, player: { x: clamp(game.player.x + (aim.x - game.player.x) * (1 - Math.exp(-13 * dt)), bounds.minX, bounds.maxX),
      y: clamp(game.player.y + (aim.y - game.player.y) * (1 - Math.exp(-13 * dt)), bounds.minY, bounds.maxY) },
    invincible: Math.max(0, game.invincible - dt), pulse: Math.max(0, game.pulse - dt * 1.15), damageFlash: Math.max(0, game.damageFlash - dt * 3),
    energy: Math.min(100, game.energy + dt * 2.8), shotClock: game.shotClock - dt, spawnClock: game.spawnClock - dt,
    rift: game.rift ? { ...game.rift } : null,
    boss: game.boss ? { ...game.boss } : null, utsuro: game.utsuro ? { ...game.utsuro } : null,
    enemies: game.enemies.map(enemy => ({ ...enemy })), hostiles: game.hostiles.map(shot => ({ ...shot })),
    bursts: game.bursts.map(burst => ({ ...burst, age: burst.age + dt })).filter(burst => burst.age < .85),
    shots: game.shots.map(shot => ({ ...shot })) }
  // 中ボス後の会話は通常の飛行・射撃と並行して進める。
  if (game.story === 'afterBoss') {
    next.storyTime = game.storyTime + dt
    if (next.storyTime >= timeHoleStoryDuration('afterBoss')) next.story = null
  }
  if (!next.bossDefeated && !next.boss && next.distance >= TIME_HOLE_BOSS_DISTANCE) {
    next.distance = TIME_HOLE_BOSS_DISTANCE; next.boss = createTimeHoleBoss(aspect)
    next.enemies = []; next.hostiles = []; next.shots = []; next.spawnClock = 1.4
    next.invincible = Math.max(next.invincible, 2.8)
  }
  const oldBoss = game.boss ?? next.boss
  if (next.boss) {
    const update = stepTimeHoleBoss(next.boss, dt, playerHitPoint(next.player, aspect), aspect)
    next.boss = update.boss; next.hostiles.push(...update.shots)
  }
  if (next.utsuro) {
    const update = stepUtsuroEnemy(next.utsuro, dt, playerHitPoint(next.player, aspect), aspect)
    next.utsuro = update.enemy; next.hostiles.push(...update.shots)
  }
  next.sector = 1 + Math.floor(next.distance / 1500)
  if (oldBoss && !next.boss && next.bossDefeated) {
    return { ...next, story: 'afterBoss', storyTime: 0, enemies: [], hostiles: [], shots: [] }
  }
  const approachingUtsuro = next.bossDefeated && !next.utsuroMet && next.distance >= TIME_HOLE_UTSURO_APPROACH
  if (approachingUtsuro && next.distance >= TIME_HOLE_UTSURO_DISTANCE) {
    next.distance = TIME_HOLE_UTSURO_DISTANCE
    // 残った敵・弾・裂け目は通常更新で退場させ、消去で場面を切り替えない。
    if (!next.enemies.length && !next.hostiles.length && !next.shots.length && !next.bursts.length && !next.rift && next.hp > 0) {
      return { ...next, story: 'utsuro', storyTime: 0, utsuroMet: true, pulse: 0 }
    }
  }
  if (next.bossDefeated && !next.boss && !next.utsuroMet) {
    if (!next.rift && next.distance < 9600 && next.distance >= (TIME_HOLE_RIFT_DISTANCES[next.riftsPassed] ?? Infinity)) {
      next.rift = { x: 1.04, gapY: [.35, .65, .45][next.riftsPassed], age: 0 }
      next.riftsPassed++
    }
    if (next.rift) {
      next.rift.age += dt
      if (next.rift.age > TIME_HOLE_RIFT_WARNING) next.rift.x -= dt * .32
      if (next.rift.x < -.1) next.rift = null
    }
  }
  if (!approachingUtsuro && !next.boss && !next.utsuro && next.spawnClock <= 0) { spawnWave(next, random); next.spawnClock += Math.max(1.05, 2.35 - (next.sector - 1) * .1) }
  const oldPositions = new Map(game.enemies.map(enemy => [enemy.id, { x: enemy.x, y: enemy.y }]))
  const hitPoint = playerHitPoint(next.player, aspect)
  const previousHitPoint = playerHitPoint(game.player, aspect)
  for (const enemy of next.enemies) {
    enemy.age += dt; enemy.x -= enemy.speed * dt; enemy.flash = Math.max(0, enemy.flash - dt * 5)
    enemy.y = enemy.baseY + Math.sin(enemy.age * (enemy.kind === 'crystal' ? 1.6 : 3) + enemy.seed) * (enemy.kind === 'hunter' ? .13 : enemy.kind === 'memory' ? .018 : .055)
    enemy.fireIn -= dt
    if ((enemy.kind === 'crystal' || enemy.kind === 'weaver') && enemy.fireIn <= 0 && enemy.x < 1 && enemy.x > next.player.x + .1) {
      const dx = (hitPoint.x - enemy.x) * aspect, dy = hitPoint.y - enemy.y, distance = Math.hypot(dx, dy) || 1
      const speed = .52 + Math.min(.2, next.sector * .018)
      const angle = Math.atan2(dy, dx)
      for (const spread of enemy.kind === 'weaver' ? [-.24, 0, .24] : [0]) {
        next.hostiles.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle + spread) * speed / aspect,
          vy: Math.sin(angle + spread) * speed, age: 0, ...(enemy.kind === 'weaver' ? { kind: 'boss' as const } : {}) })
      }
      enemy.fireIn = 2.7
    }
  }
  const ceaseFire = !timeHoleShootingActive(next)
  if (ceaseFire) next.shotClock = .145
  if (next.shotClock <= 0 && !ceaseFire) {
    next.shotClock += .145
    next.shots.push({ x: next.player.x + .008, y: next.player.y, age: 0 })
  }
  for (const shot of next.shots) {
    const oldX = shot.x; shot.x += dt * 1.05; shot.age += dt
    const hit = [...next.enemies].filter(enemy => enemy.hp > 0 && enemy.x < 1.07).sort((a, b) => a.x - b.x).find(enemy => {
      const old = oldPositions.get(enemy.id) ?? enemy
      return segmentHitsCircle((oldX - old.x) * aspect, shot.y - old.y, (shot.x - enemy.x) * aspect, shot.y - enemy.y, 0, 0, enemyRadius(enemy) + .012)
    })
    if (!hit && next.boss && oldBoss && bossVulnerable(next.boss) && segmentHitsCircle(
      (oldX - oldBoss.x) * aspect, shot.y - oldBoss.y,
      (shot.x - next.boss.x) * aspect, shot.y - next.boss.y, 0, 0, bossHitRadius(aspect) + .012)) {
      shot.age = 10; damageBoss(next, next.boss.phase === 'recover' ? 2 : 1)
    }
    if (!hit && next.utsuro && game.utsuro && next.fallTime === null && segmentHitsCircle(
      (oldX - game.utsuro.x) * aspect, shot.y - game.utsuro.y,
      (shot.x - next.utsuro.x) * aspect, shot.y - next.utsuro.y, 0, 0, utsuroRadius(aspect))) {
      shot.age = 10; damageUtsuro(next, 1)
    }
    if (hit) {
      hit.hp--; hit.flash = 1; shot.age = 10
      if (hit.hp <= 0) destroyEnemy(next, hit)
      else next.bursts.push({ x: hit.x, y: hit.y, age: 0, kind: 'hit', seed: hit.seed })
    }
  }
  const hurt = () => {
    if (next.invincible > 0) return
    next.hp--; next.combo = 0; next.invincible = 1.4; next.damageFlash = 1
    next.bursts.push({ ...hitPoint, age: 0, kind: 'hurt', seed: next.elapsed })
  }
  if (next.rift && next.rift.age > TIME_HOLE_RIFT_WARNING) {
    const oldX = game.rift?.x ?? next.rift.x
    const crossed = Math.min(oldX - previousHitPoint.x, next.rift.x - hitPoint.x) <= .035 / aspect
      && Math.max(oldX - previousHitPoint.x, next.rift.x - hitPoint.x) >= -.035 / aspect
    if (crossed && Math.abs(hitPoint.y - next.rift.gapY) > TIME_HOLE_RIFT_GAP - .031) hurt()
  }
  if (next.boss && oldBoss && bossVulnerable(next.boss) && segmentHitsCircle(
    (oldBoss.x - previousHitPoint.x) * aspect, oldBoss.y - previousHitPoint.y,
    (next.boss.x - hitPoint.x) * aspect, next.boss.y - hitPoint.y, 0, 0, bossHitRadius(aspect) + .028)) hurt()
  for (const shot of next.hostiles) {
    const oldX = shot.x, oldY = shot.y
    shot.x += shot.vx * dt; shot.y += shot.vy * dt; shot.age += dt
    if (segmentHitsCircle((oldX - previousHitPoint.x) * aspect, oldY - previousHitPoint.y, (shot.x - hitPoint.x) * aspect, shot.y - hitPoint.y, 0, 0, .041)) { hurt(); shot.age = 10 }
  }
  for (const enemy of next.enemies) {
    if (enemy.hp <= 0) continue
    const old = oldPositions.get(enemy.id) ?? enemy
    if (segmentHitsCircle((old.x - previousHitPoint.x) * aspect, old.y - previousHitPoint.y, (enemy.x - hitPoint.x) * aspect, enemy.y - hitPoint.y, 0, 0, enemyRadius(enemy) + .031)) {
      if (enemy.kind === 'memory') { enemy.hp = 0; destroyEnemy(next, enemy) }
      else { hurt(); enemy.hp = 0 }
    }
  }
  next.enemies = next.enemies.filter(enemy => enemy.hp > 0 && enemy.x > -.15)
  next.shots = next.shots.filter(shot => shot.x < 1.1 && shot.age < 1.5)
  next.hostiles = next.hostiles.filter(shot => shot.age < 7 && shot.x > -.1 && shot.x < 1.1 && shot.y > -.1 && shot.y < 1.1)
  if (next.hp <= 0) next.phase = 'over'
  return next
}
