import { useEffect, useRef, useState } from 'react'
import FestivalEnding from './FestivalEnding'
import playUtsuroFinaleSound from './utsuroFinaleAudio'

export default function AwakeningPreview() {
  const [playing, setPlaying] = useState(false)
  const [soundOn, setSoundOn] = useState(false)
  const [take, setTake] = useState(0)
  const audio = useRef<AudioContext | null>(null)
  const output = useRef<GainNode | null>(null)
  useEffect(() => () => { void audio.current?.close().catch(() => {}) }, [])

  const enableSound = () => {
    if (!audio.current || audio.current.state === 'closed') {
      audio.current = new AudioContext()
      output.current = audio.current.createGain()
      output.current.gain.value = .65
      output.current.connect(audio.current.destination)
    }
    void audio.current.resume().catch(() => {})
    output.current!.gain.value = .65
    setSoundOn(true)
  }
  const stop = () => {
    if (output.current) output.current.gain.value = 0
    void audio.current?.close().catch(() => {})
    audio.current = null; output.current = null
    setSoundOn(false)
    setPlaying(false)
  }

  return <main className="flex h-dvh flex-col bg-[#100d21] text-[#fff4dc]">
    <header className="flex min-h-12 shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-2 text-xs">
      <span>藤の龍、覚醒 · プレビュー</span>
      {playing && <button className="rounded border border-white/30 px-3 py-2" onClick={stop}>最初から再生</button>}
    </header>
    <div className="relative min-h-0 flex-1">
      {playing ? <FestivalEnding key={take} previewScene="awakening" onExit={stop} exitLabel="もう一度見る" soundOn={soundOn}
        getAudio={() => audio.current && output.current ? { context: audio.current, output: output.current } : null}
        onToggleSound={() => { if (soundOn) { if (output.current) output.current.gain.value = 0; setSoundOn(false) } else enableSound() }}
        onSound={cue => { if (soundOn && audio.current?.state === 'running' && output.current) playUtsuroFinaleSound(audio.current, output.current, cue) }} />
        : <section className="absolute inset-0 grid place-content-center gap-6 px-6 text-center">
          <span className="text-xs tracking-[.3em] text-purple-200">藤龍祭 出展紹介アドベンチャー</span>
          <h1 className="text-3xl font-medium sm:text-5xl" style={{ fontFamily: 'serif' }}>藤の龍、覚醒</h1>
          <p className="text-sm leading-7 text-purple-100/75">大木の龍、暴風、光の衝撃波。<br />覚醒シーンからすぐに再生できます。</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button className="rounded-lg border border-amber-200/70 bg-amber-100/10 px-6 py-4" onClick={() => { enableSound(); setTake(value => value + 1); setPlaying(true) }}>音ありで再生</button>
            <button className="rounded-lg border border-white/25 px-6 py-4" onClick={() => { if (output.current) output.current.gain.value = 0; setSoundOn(false); setTake(value => value + 1); setPlaying(true) }}>音なしで再生</button>
          </div>
        </section>}
    </div>
  </main>
}
