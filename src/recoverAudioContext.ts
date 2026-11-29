/** Recover the audio clock as well as the reported state after mobile interruption. */
export default function recoverAudioContext(ctx: AudioContext): AudioContext {
  let disposed = false
  let pageHidden = false
  let cycling = false
  let attempts = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const visible = () => !disposed && !pageHidden && !document.hidden && ctx.state !== 'closed'
  const cancel = () => { clearTimeout(timer); timer = undefined; cycling = false }
  const resume = () => {
    if (!visible()) return
    // A previous resume promise can remain pending on Safari. Never await it
    // before allowing another user gesture to retry.
    void ctx.resume().catch(() => {})
  }
  const verify = () => {
    if (!visible() || timer !== undefined) return
    const before = ctx.currentTime
    timer = setTimeout(() => {
      timer = undefined
      if (!visible() || ctx.currentTime > before) { attempts = 0; return }
      if (attempts >= 2) return // A later tap can start a fresh recovery attempt.
      attempts++
      cycling = true
      // Safari may report "running" while currentTime is frozen. A foreground
      // suspend/resume cycle repairs that state; resume must not wait on suspend.
      void ctx.suspend().catch(() => {})
      timer = setTimeout(() => {
        timer = undefined
        cycling = false
        if (!visible()) return
        resume()
        verify()
      }, 250)
    }, 500)
  }
  const recover = () => {
    if (!visible()) return
    if (!cycling && ctx.state !== 'running') resume()
    verify()
  }
  const gesture = () => {
    if (!visible()) return
    attempts = 0
    // Keep resume inside the gesture even if a timed recovery is in progress.
    if (cycling) cancel()
    recover()
  }
  const hide = () => {
    cancel()
    attempts = 0
    // Let the OS interrupt the context. Suspending while backgrounding can
    // itself leave Safari stuck; any repair cycle runs only in the foreground.
  }
  const visibility = () => {
    if (document.hidden) hide()
    else { pageHidden = false; recover() }
  }
  const pageHide = () => { pageHidden = true; hide() }
  const pageShow = () => { pageHidden = false; recover() }
  const stateChange = () => {
    if (ctx.state === 'closed') cleanup()
    else if (!cycling) recover()
  }
  const cleanup = () => {
    disposed = true
    cancel()
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('pagehide', pageHide)
    window.removeEventListener('pageshow', pageShow)
    window.removeEventListener('focus', recover)
    window.removeEventListener('pointerdown', gesture, true)
    window.removeEventListener('touchend', gesture, true)
    window.removeEventListener('keydown', gesture, true)
    ctx.removeEventListener('statechange', stateChange)
  }
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', pageHide)
  window.addEventListener('pageshow', pageShow)
  window.addEventListener('focus', recover)
  window.addEventListener('pointerdown', gesture, true)
  window.addEventListener('touchend', gesture, true)
  window.addEventListener('keydown', gesture, true)
  ctx.addEventListener('statechange', stateChange)
  recover()
  return ctx
}
