import ryuryu from './assets/ryuryu-hd.png'
import suketto from './assets/suketto-hd.png'
import ellie from './assets/ellie-hd.png'
import utsuro from './assets/utsuro-standing.png'
import DialogueWindow from './DialogueWindow'
import { timeHolePartyLineAt, timeHoleStoryLineAt, type TimeHoleStory } from './timeHolePartyDialogue'

const PARTY = {
  ryu: { name: 'りゅうりゅうくん', image: ryuryu, color: '#8fe3ae' },
  suketto: { name: 'すけっと', image: suketto, color: '#f0a5a5' },
  ellie: { name: 'エリーちゃん', image: ellie, color: '#efb4ed' },
  utsuro: { name: 'ウツロ', image: utsuro, color: '#c4b9dd' },
}

export default function TimeHoleConversation({ elapsed, story }: { elapsed: number; story?: TimeHoleStory }) {
  const line = story ? timeHoleStoryLineAt(story, elapsed) : timeHolePartyLineAt(elapsed)
  if (!line) return null
  const speaker = PARTY[line.speaker]
  return <aside className="time-flight-conversation" aria-label="仲間たちの自動会話">
    <img key={line.speaker} src={speaker.image} alt="" aria-hidden="true" />
    <div key={line.index} className="time-flight-message" role="status" aria-live="polite" aria-atomic="true">
      <DialogueWindow speaker={speaker.name} text={line.text} speakerColor={speaker.color} footer="自動送り ▼" />
    </div>
  </aside>
}
