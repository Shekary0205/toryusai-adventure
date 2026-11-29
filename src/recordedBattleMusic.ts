// The rendered master preserves instruments that the shared step sequencer lacks.
export default function createRecordedBattleMusic(ctx: AudioContext, destination: AudioNode) {
  const buffers = new Map<string, Promise<AudioBuffer>>()
  let source: AudioBufferSourceNode | null = null
  let selected: string | undefined
  let generation = 0
  let startedAt = 0
  let tempo = 140
  const stop = () => {
    generation++
    selected = undefined
    source?.stop()
    source?.disconnect()
    source = null
  }
  return {
    setTrack(url: string | undefined, bpm = 140, restart = false) {
      if (url === selected && !restart) return
      stop()
      if (!url) return
      selected = url
      tempo = bpm
      const request = generation
      if (!buffers.has(url)) {
        buffers.set(url, fetch(url).then(response => {
          if (!response.ok) throw new Error(`Battle music: HTTP ${response.status}`)
          return response.arrayBuffer()
        }).then(bytes => ctx.decodeAudioData(bytes)))
      }
      const decoded = buffers.get(url)!
      void decoded.then(buffer => {
        if (request !== generation || ctx.state === 'closed') return
        source = ctx.createBufferSource()
        source.buffer = buffer
        source.loop = true
        source.loopStart = 0
        source.loopEnd = buffer.duration
        source.connect(destination)
        startedAt = ctx.currentTime + .03
        source.start(startedAt)
      }).catch(error => {
        if (buffers.get(url) === decoded) buffers.delete(url)
        if (request === generation) selected = undefined
        console.warn('Battle music could not be loaded', error)
      })
    },
    beat: () => source ? Math.max(0, ctx.currentTime - startedAt) * tempo / 60 : null,
    stop,
    // Drops decoded PCM of every track except the selected one, which keeps playing or decoding untouched.
    // A released track is fetched and decoded again the next time it is selected.
    release() {
      for (const url of [...buffers.keys()]) if (url !== selected) buffers.delete(url)
    },
  }
}
