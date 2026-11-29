import type { CSSProperties } from 'react'
import { BOOTH_CHARACTERS } from './boothCharacters'
import { MEMORY_SHOTS, memoryShotFrame } from './subspaceMemorySequence'
import lantern from './assets/enemies/a1.png'
import castella from './assets/enemies/a3.png'
import lion from './assets/enemies/b1.png'
import bond from './assets/enemies/sponsor.png'
import './subspaceMemories.css'

export const MEMORY_PORTRAITS = [lantern, castella, lion, bond]

export default function SubspaceMemories({ time }: { time: number }) {
  return <div className="subspace-recollections">
    {MEMORY_SHOTS.map((shot, index) => {
      const state = memoryShotFrame(index, time), person = BOOTH_CHARACTERS[shot.character]
      return <article key={shot.character} className="subspace-memory-shot" data-memory-shot={index} data-side={shot.side} data-motif={shot.motif}
        aria-hidden={state.opacity === 0} style={{ '--memory-opacity': state.opacity, '--memory-enter': state.enter, '--memory-leave': state.leave, '--memory-progress': state.progress, '--memory-color': shot.color } as CSSProperties}>
        <div className="subspace-memory-halo" aria-hidden="true" />
        <div className="subspace-memory-words">
          <span>出展団体 ｜ {shot.organizer}</span>
          <h2>{shot.exhibition}</h2>
          <i aria-hidden="true" />
        </div>
        <figure className="subspace-memory-portrait">
          <img src={MEMORY_PORTRAITS[index]} alt={person.name} decoding="async" />
          <figcaption>{person.name}</figcaption>
        </figure>
        <svg className="subspace-memory-thread" viewBox="0 0 1000 700" preserveAspectRatio="none" aria-hidden="true">
          {/* Three soft strokes stand in for one stroke under blur(7px) (tools/fit_soft_strokes.py). */}
          <g className="subspace-memory-thread-haze">{[0, 1, 2].map(layer => <path key={layer} d="M-80 490C200 210 260 680 540 460S920 190 1080 320" />)}</g>
          <path pathLength="1" d="M-80 490C200 210 260 680 540 460S920 190 1080 320" />
          <path className="subspace-memory-thread-return" pathLength="1" d="M1090 440C860 670 670 450 500 620" />
        </svg>
      </article>
    })}
  </div>
}
