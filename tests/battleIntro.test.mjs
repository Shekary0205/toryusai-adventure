import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { UTSURO_BATTLE_ID, UTSURO_INTRO_MS } from '../src/utsuroBattleRules.ts'

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const introEffect = app.slice(app.indexOf('  // Intro curtain'), app.indexOf('  // 勝利演出'))

function runIntro({ id = 'KPAL-INDOOR', dialogue = true, hasStampBook = true, unmountAt } = {}) {
  let now = 0
  let phase = 'intro'
  let dependencies
  let cleanup
  const timers = new Map()
  // React compares effect dependencies on every beat render. Recreate dialogue
  // each time, as Battle does when its optional encountered prop is omitted.
  for (; now <= 6000; now += 100) {
    if (now === unmountAt) cleanup?.()
    if (unmountAt === undefined || now < unmountAt) {
      runInNewContext(introEffect, {
        phase, hasStampBook, room: { id }, isSuketto: id === 'A10',
        isUtsuro: id === UTSURO_BATTLE_ID, isUtsuroSecond: false, UTSURO_INTRO_MS,
        tutorialSeen: false, TUTORIAL_BOOTH_ID: 'A6',
        battleDialogue: { intro: dialogue ? [{ text: 'こんにちは' }] : undefined },
        setPhase(next) { phase = next },
        setTimeout(callback, delay) { const token = {}; timers.set(token, { callback, at: now + delay }); return token },
        clearTimeout(token) { timers.delete(token) },
        useEffect(effect, next) {
          if (!dependencies || next.some((value, index) => !Object.is(value, dependencies[index]))) {
            cleanup?.()
            dependencies = next
            cleanup = effect()
          }
        },
      })
    }
    for (const [token, timer] of timers) {
      if (timer.at <= now) { timers.delete(token); timer.callback() }
    }
  }
  return phase
}

test('室内KPALはビートごとに再描画されても登場演出から会話に進む', () => {
  assert.equal(runIntro(), 'boothTalk')
})

test('初回チュートリアル・すけっと会話・通常バトルへの分岐を保つ', () => {
  assert.equal(runIntro({ id: 'A6', hasStampBook: false }), 'tutorial')
  assert.equal(runIntro({ id: 'A10' }), 'sukettoTalk')
  assert.equal(runIntro({ id: 'A1', dialogue: false }), 'fight')
})

test('画面を閉じたら登場演出のタイマーを解除する', () => {
  assert.equal(runIntro({ unmountAt: 1000 }), 'intro')
})

test('大行列ドラゴンも共通の開始演出から会話へ進む', () => {
  assert.equal(runIntro({ id: 'PAST-DRAGON' }), 'boothTalk')
  assert.equal(runIntro({ id: 'PAST-DRAGON', unmountAt: 1000 }), 'intro')
})

test('ウツロの登場後は会話を待ち、離脱すると登場タイマーを解除する', () => {
  assert.equal(runIntro({ id: UTSURO_BATTLE_ID }), 'boothTalk')
  assert.equal(runIntro({ id: UTSURO_BATTLE_ID, unmountAt: 4000 }), 'intro')
})
