import ryuryu from './assets/ryuryu-hd.png'
import suketto from './assets/suketto-hd.png'
import ellie from './assets/ellie-hd.png'
import { rollPartyLineAt } from './capsulePartyDialogue'
import DialogueWindow from './DialogueWindow'

const PARTY = {
  ryu: { name: 'りゅうりゅうくん', image: ryuryu },
  suketto: { name: 'すけっと', image: suketto },
  ellie: { name: 'エリーちゃん', image: ellie },
}

export default function RollPartyConversation({ elapsed }: { elapsed: number }) {
  const line = rollPartyLineAt(elapsed)
  if (!line) return null
  const speaker = PARTY[line.speaker]
  return <aside className="ig-party-dialogue" aria-label="仲間たちの自動会話">
    <img key={line.speaker} className="ig-party-portrait" src={speaker.image} alt="" aria-hidden="true"/>
    <div key={line.index} className="ig-party-message" role="status" aria-live="polite" aria-atomic="true">
      <DialogueWindow speaker={speaker.name} text={line.text} speakerColor={line.speaker === 'ryu' ? '#8fe3ae' : '#f0a5a5'}
        footer="自動送り ▼"/>
    </div>
  </aside>
}
