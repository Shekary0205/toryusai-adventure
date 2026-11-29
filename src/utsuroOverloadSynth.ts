import createUtsuroDragonSynth, { type DragonVoice, type DragonPercussion } from './utsuroDragonSynth'
import createBossSynth from './bossSynth'
import createUtsuroElectricGuitar from './utsuroElectricGuitar'

export type OverloadVoice = DragonVoice | 'extraPower' | 'extraLead' | 'rave' | 'metalBell' | 'bitRun' | 'robot' | 'siren'
export type OverloadPercussion = DragonPercussion | 'clap' | 'tom' | 'ride'
export default function createUtsuroOverloadSynth(ctx: BaseAudioContext, tonalBus: AudioNode, bpm = 180, drumBus: AudioNode = tonalBus) {
  const base = createUtsuroDragonSynth(ctx, tonalBus, bpm, drumBus)
  const guitar = createUtsuroElectricGuitar(ctx, tonalBus, bpm)
  const robot = createBossSynth(ctx, tonalBus, drumBus)
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), samples = noise.getChannelData(0)
  let seed = 191
  for (let i = 0; i < samples.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; samples[i] = seed / 2147483648 - 1 }
  function color(voice: 'rave' | 'metalBell' | 'bitRun' | 'siren', t: number, f: number, duration: number, volume: number, pan: number) {
    const gain = ctx.createGain(), filter = ctx.createBiquadFilter(), stereo = ctx.createStereoPanner()
    const release = voice === 'metalBell' ? .22 : .035, end = t + duration + release
    filter.type = 'lowpass'; filter.frequency.value = voice === 'rave' ? 3100 : voice === 'siren' ? 2400 : 6000
    stereo.pan.value = pan; filter.connect(gain); gain.connect(stereo); stereo.connect(tonalBus)
    gain.gain.setValueAtTime(.0001, t); gain.gain.linearRampToValueAtTime(volume, t + .004)
    gain.gain.exponentialRampToValueAtTime(Math.max(.0001, volume * (voice === 'metalBell' ? .08 : .55)), t + duration)
    gain.gain.exponentialRampToValueAtTime(.0001, end)
    const nodes: AudioNode[] = [gain, filter, stereo], sources: OscillatorNode[] = []
    const osc = (frequency: number, type: OscillatorType, level: number) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = frequency; o.type = type; g.gain.value = level
      o.connect(g); g.connect(filter); nodes.push(o,g); sources.push(o); return o
    }
    if (voice === 'metalBell') {
      const carrier = osc(f, 'sine', .8), modulator = ctx.createOscillator(), index = ctx.createGain()
      modulator.frequency.value = f * 2.71; index.gain.setValueAtTime(f * 1.9, t); index.gain.exponentialRampToValueAtTime(f * .015, t + duration)
      modulator.connect(index); index.connect(carrier.frequency); nodes.push(modulator,index); sources.push(modulator)
    } else if (voice === 'rave') {
      for (const ratio of [.994,1,1.006]) osc(f * ratio, 'sawtooth', .24)
      osc(f * 2, 'square', .12)
      filter.frequency.setValueAtTime(4800,t); filter.frequency.exponentialRampToValueAtTime(1500,t+duration)
    } else if (voice === 'siren') {
      const o = osc(f, 'sawtooth', .6)
      o.frequency.setValueAtTime(f * .5,t); o.frequency.exponentialRampToValueAtTime(f * 2,t+duration)
      stereo.pan.setValueAtTime(pan,t); stereo.pan.linearRampToValueAtTime(-pan,t+duration)
    } else {
      const o = osc(f, 'square', .4); osc(f * 2, 'triangle', .25)
      for (let k=1;k<4;k++) if(k*.025<duration) o.frequency.setValueAtTime(f*[1,2,1,.5][k],t+k*.025)
    }
    for (const source of sources) {source.start(t);source.stop(end+.01)}
    sources[0].onended=()=>nodes.forEach(node=>node.disconnect())
  }
  return {
    note(voice: OverloadVoice,t:number,f:number,duration:number,volume:number,pan=0) {
      if(voice==='extraPower'||voice==='extraLead') guitar.note(voice==='extraPower'?'power':'lead',t,f,duration,volume,pan)
      else if(voice==='robot') robot.digital(t,f,duration,volume,'stutter')
      else if(voice==='rave'||voice==='metalBell'||voice==='bitRun'||voice==='siren') color(voice,t,f,duration,volume,pan)
      else base.note(voice,t,f,duration,volume,pan)
    },
    drum(kind:OverloadPercussion,t:number,volume=1) {
      if(kind==='kick'||kind==='snare'||kind==='hat'||kind==='crash') {base.drum(kind,t,volume);return}
      const gain=ctx.createGain(), filter=ctx.createBiquadFilter(), stereo=ctx.createStereoPanner()
      const duration=kind==='ride'?.3:kind==='clap'?.13:.19
      const source=kind==='tom'?ctx.createOscillator():ctx.createBufferSource()
      if(source instanceof OscillatorNode) {source.frequency.setValueAtTime(230,t);source.frequency.exponentialRampToValueAtTime(85,t+.15)}
      else source.buffer=noise
      filter.type=kind==='tom'?'lowpass':'highpass';filter.frequency.value=kind==='tom'?1400:kind==='ride'?6200:1100
      stereo.pan.value=kind==='tom'?-.4:kind==='ride'?.6:-.15
      source.connect(filter);filter.connect(gain);gain.connect(stereo);stereo.connect(drumBus)
      const level=volume*(kind==='tom'?.24:kind==='clap'?.16:.07)
      gain.gain.setValueAtTime(level,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
      if(kind==='clap') for(const offset of [.013,.026]) {gain.gain.setValueAtTime(level*.9,t+offset);gain.gain.exponentialRampToValueAtTime(.0001,t+offset+.07)}
      source.start(t);source.stop(t+duration+.04)
      source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();stereo.disconnect()}
    },
  }
}
