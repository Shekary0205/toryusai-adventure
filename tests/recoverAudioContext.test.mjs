import test from 'node:test'
import assert from 'node:assert/strict'
import recoverAudioContext from '../src/recoverAudioContext.ts'

function fixture(t, { stuck = false, pendingSuspend = false } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const document = new EventTarget(), window = new EventTarget()
  document.hidden = false
  globalThis.document = document
  globalThis.window = window
  const ctx = new EventTarget()
  ctx.state = 'running'
  ctx.currentTime = 10
  const calls = []
  ctx.resume = () => {
    calls.push('resume')
    if (!stuck) ctx.state = 'running'
    return new Promise(() => {})
  }
  ctx.suspend = () => {
    calls.push('suspend')
    if (!pendingSuspend) ctx.state = 'suspended'
    return pendingSuspend ? new Promise(() => {}) : Promise.resolve()
  }
  const fire = (target, name) => target.dispatchEvent(new Event(name))
  const close = () => { ctx.state = 'closed'; fire(ctx, 'statechange') }
  t.after(() => { close(); delete globalThis.document; delete globalThis.window })
  assert.equal(recoverAudioContext(ctx), ctx)
  return { ctx, calls, document, window, fire, close, tick: ms => t.mock.timers.tick(ms) }
}

test('a running but frozen audio clock gets a delayed foreground suspend/resume cycle', t => {
  const f = fixture(t)
  f.document.hidden = true; f.fire(f.document, 'visibilitychange')
  f.tick(1000)
  assert.deepEqual(f.calls, [])
  f.document.hidden = false; f.fire(f.document, 'visibilitychange')
  f.tick(500)
  assert.deepEqual(f.calls, ['suspend'])
  f.fire(f.ctx, 'statechange')
  assert.deepEqual(f.calls, ['suspend']) // Do not cancel the necessary delay.
  f.tick(250)
  assert.deepEqual(f.calls, ['suspend', 'resume'])
  f.ctx.currentTime += .5; f.tick(500)
  assert.deepEqual(f.calls, ['suspend', 'resume'])
})

test('healthy clocks are left alone and repeated home/return cycles remain recoverable', t => {
  const f = fixture(t)
  f.ctx.currentTime++; f.tick(500)
  assert.deepEqual(f.calls, [])
  for (let i = 0; i < 3; i++) {
    f.fire(f.window, 'pagehide')
    f.ctx.state = 'interrupted'
    f.fire(f.ctx, 'statechange')
    f.fire(f.window, 'pageshow')
    f.ctx.currentTime++; f.tick(500)
  }
  assert.deepEqual(f.calls, ['resume', 'resume', 'resume'])
})

test('a pending suspend cannot prevent the timed resume or subsequent gesture retry', t => {
  const f = fixture(t, { stuck: true, pendingSuspend: true })
  f.ctx.state = 'interrupted'; f.fire(f.window, 'focus')
  f.tick(500); f.tick(250)
  assert.deepEqual(f.calls, ['resume', 'suspend', 'resume'])
  f.fire(f.window, 'touchend')
  assert.equal(f.calls.at(-1), 'resume')
  assert.equal(f.calls.length, 4)
})

test('backgrounding during repair cancels queued work; returning through visibility alone recovers', t => {
  const f = fixture(t)
  f.tick(500)
  f.fire(f.window, 'pagehide')
  f.tick(1000)
  assert.deepEqual(f.calls, ['suspend'])
  f.fire(f.document, 'visibilitychange')
  assert.deepEqual(f.calls, ['suspend', 'resume'])
})

test('failed recovery is bounded and a later tap permits another attempt', t => {
  const f = fixture(t, { stuck: true })
  for (let i = 0; i < 2; i++) { f.tick(500); f.tick(250) }
  f.tick(500); f.tick(10000)
  assert.equal(f.calls.filter(c => c === 'suspend').length, 2)
  f.fire(f.window, 'pointerdown'); f.tick(500)
  assert.equal(f.calls.filter(c => c === 'suspend').length, 3)
})

test('closing a context removes listeners and cancels pending repair', t => {
  const f = fixture(t)
  f.tick(500); f.close(); f.tick(1000)
  f.fire(f.window, 'focus'); f.fire(f.window, 'touchend')
  f.fire(f.document, 'visibilitychange')
  assert.deepEqual(f.calls, ['suspend'])
})
