import { composeBoothBgm, type BoothScore } from './battleBgmComposer.ts'

// Dedicated indoor battle songs. Dialogue/gacha events are not battle targets.
export const INDOOR_SCORES: BoothScore[] = [
  {
    id: 'YANASE-LOBBY', name: '青信号の突破口', key: 'C', mode: 'dorian', groove: 'drive', form: 'chase', color: 'riff', chords: [1, 4, 7, 6, 1, 5],
    verse: ['1 5 . 1 3 6 . 3', '4 8 . 4 6 9 . 6'],
    chorus: ['7 9 - 11 12 - 11 9', '6 8 - 10 12 - 10 8', '8 10 - 12 10/9 8 5 3', '9 11 - 12 11/9 7 5 .'],
    bridge: ['4 8 . 6 9 8 6 4', '5 9 . 7 11 12 11 9'],
  },
  {
    id: 'POLICE', name: '夜警の追跡線', key: 'F#', mode: 'minor', groove: 'motor', form: 'chase', color: 'riff', chords: [1, 6, 4, 7, 1, 5],
    verse: ['1 2/1 . 5 3 2/1 . 5', '6 7/6 . 3 1 7/6 . 3'],
    chorus: ['8 - 6 4 6/8 11 10 -', '9 - 7 4 7/9 11 12 -', '12 - 10 8 5 8/10 9 8', '11 - 9 7 5 7/9 7 .'],
    bridge: ['4 5/4 6 8 6 5/4 8 10', '5 6/5 7 9 7 8/9 11 12'],
  },
  {
    id: 'POLA', name: '水鏡の剣舞', key: 'D', mode: 'dorian', groove: 'offbeat', form: 'rondo', color: 'bells', chords: [1, 4, 6, 7, 4, 1],
    verse: ['5 - 3 . 6 5 2/3 1', '8 - 6 . 9 8 5/6 4'],
    chorus: ['10 - - 12 10 8 6 8', '11 - - 12 11 9 7 9', '11 10 8 - 6 8/9 10 -', '12 10 8 - 5 3/5 8 -'],
    bridge: ['6 - 8 . 10 8 6/5 4', '7 - 9 . 11 9 7/6 5'],
  },
  {
    id: 'R-love', name: '封蝋に秘めた火花', key: 'Bb', mode: 'minor', groove: 'breaks', form: 'anthem', color: 'bells', chords: [1, 6, 4, 7, 3, 5],
    verse: ['3 - . 5 2 1 - 3', '1 - . 3 7 6 - 8'],
    chorus: ['8 - 11 - 10 8 6 4', '9 - 12 - 11 9 7 4', '10 - 12 14 12 - 10 7', '11 - 9 7 5 - 7 .'],
    bridge: ['4 - . 8 6 5 4 6', '5 - . 9 7 8 9 11'],
  },
  {
    id: 'SPONSOR', name: '結び目の連携陣', key: 'F', mode: 'mixolydian', groove: 'taiko', form: 'anthem', color: 'taiko', chords: [1, 7, 4, 1, 7, 5],
    verse: ['1 3 - 5 6 5 - 3', '7 2 - 4 5 4 - 2'],
    chorus: ['6 8 - - 10 8 6 -', '8 10 - - 12 10 8 -', '9 11 12 - 11 9 7 4', '7 9 11 - 9 7 5 -'],
    bridge: ['4 6 - 8 10 8 - 6', '5 7 - 9 11 12 11 .'],
  },
  {
    id: 'ADMISSIONS', name: '未来を開く一撃', key: 'E', mode: 'major', groove: 'drive', form: 'anthem', color: 'chip', chords: [1, 6, 4, 5, 1, 6],
    verse: ['3 5 8 - 7 5 3 .', '6 8 10 - 9 8 6 .'],
    chorus: ['8 - 10 11 10 - 8 6', '9 - 11 12 11 - 9 7', '12 - 10 8 9/10 12 10 8', '13 - 12 10 8 - 6 -'],
    bridge: ['6 8 10 - 8/9 10 11 -', '7 9 11 - 9/10 11 12 .'],
  },
  {
    id: 'CAT', name: '月影ねこまねき', key: 'A', mode: 'minor', groove: 'offbeat', form: 'rondo', color: 'bells', chords: [1, 4, 6, 5, 4, 1],
    verse: ['5 . 3 1/2 3 . 5 7', '6 . 4 2/3 4 . 6 8'],
    chorus: ['10 . 8 - 6 8/10 12 -', '9 . 7 - 5 7/9 11 -', '11 10 . 8 6/5 4 6 -', '12 10 . 8 5/3 2 1 -'],
    bridge: ['8 . 6 4/5 6 . 8 10', '9 . 7 5/6 7 9 11 .'],
  },
  {
    id: 'LOCOMO', name: '踏み出せロコステップ', key: 'G', mode: 'mixolydian', groove: 'stomp', form: 'duel', color: 'taiko', chords: [1, 4, 1, 6, 4, 5],
    verse: ['1 . 1 3 - 5 3 -', '4 . 4 6 - 8 6 -'],
    chorus: ['8 . 8 10 - 12 10 -', '10 . 10 12 - 13 12 -', '11 8 6 - 4 6/8 10 -', '12 11 9 - 7 5 2 -'],
    bridge: ['4 . 6 8 - 6 8 10', '5 . 7 9 - 7 9 11'],
  },
  {
    id: 'MENARD', name: '花弁の守り手', key: 'Eb', mode: 'dorian', groove: 'offbeat', form: 'anthem', color: 'bells', chords: [1, 4, 6, 7, 1, 4],
    verse: ['3 6 - 5 . 3 2 1', '6 9 - 8 . 6 5 4'],
    chorus: ['8 10 - - 12 13 10 -', '9 11 - - 12 14 11 -', '10 12 10 8 . 5 8 10', '11 10 8 6 . 4 6 8'],
    bridge: ['6 8 - 10 . 8 6 4', '7 9 - 11 . 9 11 12'],
  },
  {
    id: 'CHILDCARE', name: '照準は木漏れ日の先', key: 'B', mode: 'phrygian', groove: 'breaks', form: 'duel', color: 'riff', chords: [1, 2, 6, 4, 2, 1],
    verse: ['1 . . 5 2/1 3 . 5', '2 . . 6 4/2 1 . 4'],
    chorus: ['8 . 10 - 13 12/10 8 -', '6 . 8 - 11 10/8 6 -', '9 6 - 4 2 4/6 9 -', '8 5 - 3 2 1 5 .'],
    bridge: ['4 . 6 . 8/6 5 4 8', '5 . 7 . 9/7 8 9 11'],
  },
  {
    id: 'RYU-STORE', name: '翡翠龍の宝物庫', key: 'D', mode: 'major', groove: 'taiko', form: 'anthem', color: 'taiko', chords: [1, 5, 4, 6, 2, 5],
    verse: ['1 - 5 6 8 - 5 3', '2 - 5 7 9 - 7 5'],
    chorus: ['8 - - 6 8 10 11 -', '10 - - 8 10 12 13 -', '11 9 6 - 4 6 9 -', '12 11 9 7 5 - 7 -'],
    bridge: ['4 - 8 6 10 - 8 6', '5 - 9 7 11 12 11 .'],
  },
  {
    id: 'CRAFT', name: '歯車と糸の攻防', key: 'C#', mode: 'dorian', groove: 'motor', form: 'duel', color: 'chip', chords: [1, 4, 7, 6, 4, 5],
    verse: ['1/5 3 . 5/1 3 6 . 5', '4/8 6 . 8/4 6 9 . 8'],
    chorus: ['7/9 11 - 9 7/9 12 - 11', '6/8 10 - 8 6/8 12 - 10', '11 - 8/6 4 6/8 10 8 -', '12 - 11/9 7 5/7 9 7 .'],
    bridge: ['4/6 8 . 6/4 8 10 . 8', '5/7 9 . 7/5 9 11 12 11'],
  },
  {
    id: 'AROMA', name: '錬香の臨界点', key: 'F', mode: 'harmonic', groove: 'gallop', form: 'chase', color: 'bells', chords: [1, 6, 4, 5, 6, 1],
    verse: ['1 3/2 1 5 . 7/6 5 3', '6 8/7 6 3 . 5/3 2 1'],
    chorus: ['8 - 11 10/8 6 - 8 11', '9 - 12 11/9 7 - 9 12', '13 12 10 - 8 10/12 13 -', '12 10 8 - 7 5/3 2 1'],
    bridge: ['4 6/5 4 8 . 10/9 8 6', '5 7/6 5 9 11 12 11 .'],
  },
  {
    id: 'SMASH', name: '決戦コントローラー', key: 'E', mode: 'minor', groove: 'gallop', form: 'duel', color: 'chip', chords: [1, 7, 6, 4, 1, 5],
    verse: ['1/1 5 3 . 1/1 6 5 .', '7/7 4 2 . 7/7 5 4 .'],
    chorus: ['8 10/12 13 - 12 10/8 6 -', '6 8/10 11 - 10 8/6 4 -', '8 12/10 8 5 8 10/12 10 -', '9 12/11 9 7 5 7/9 7 .'],
    bridge: ['4/4 8 6 . 4/4 9 8 6', '5/5 9 7 . 9/11 12 11 .'],
  },
  {
    id: 'DRIVING', name: '峠を越える反撃', key: 'A', mode: 'major', groove: 'gallop', form: 'chase', color: 'riff', chords: [1, 6, 2, 5, 4, 1],
    verse: ['5 3 1/3 5 6 . 5 3', '8 6 3/6 8 9 . 8 6'],
    chorus: ['9 11 9/6 4 6 - 9 11', '12 11 9/7 5 7 - 9 12', '11 - 10/8 6 4 6 8 -', '12 - 10/8 5 3 5 8 -'],
    bridge: ['8 6 4/6 8 10 . 8 6', '9 7 5/7 9 11 12 11 .'],
  },
  {
    id: 'BEER', name: 'つながる輪のバースト', key: 'C', mode: 'major', groove: 'offbeat', form: 'rondo', color: 'chip', chords: [1, 6, 4, 5, 6, 3],
    verse: ['3 . 5 - 8 6 5/3 1', '6 . 8 - 10 9 8/6 3'],
    chorus: ['6 . 8 10 - 8 11 10', '7 . 9 11 - 9 12 11', '10 8 6 - 8/10 12 13 -', '12 10 7 - 5/7 9 10 -'],
    bridge: ['4 . 6 - 8 10 8/6 4', '5 . 7 - 9 11 12/11 9'],
  },
  {
    id: 'PHOTO', name: '星を裂くシャッター', key: 'F#', mode: 'dorian', groove: 'breaks', form: 'anthem', color: 'bells', chords: [1, 4, 6, 7, 1, 4],
    verse: ['5 - . 8 6 . 3 1', '8 - . 11 9 . 6 4'],
    chorus: ['13 - - 12 10 8 - 6', '14 - - 12 11 9 - 7', '12 10 - 8 5 . 8/10 12', '11 10 - 8 6 . 4/6 8'],
    bridge: ['8 - . 10 6 8 11 -', '9 - . 11 7 9 12 .'],
  },
  {
    id: 'ATELIER', name: '極彩の筆撃', key: 'Bb', mode: 'major', groove: 'drive', form: 'rondo', color: 'bells', chords: [1, 6, 4, 2, 5, 1],
    verse: ['1 3/5 6 - 5 3 8 .', '6 8/10 12 - 10 8 6 .'],
    chorus: ['10 8/6 4 - 6 8 11 -', '11 9/6 4 - 6 9 11 -', '12 11/9 7 - 9 11 12 -', '12 10/8 5 - 3 5 8 -'],
    bridge: ['4 6/8 10 - 8 6 11 .', '5 7/9 11 - 9 11 12 .'],
  },
  {
    id: 'CUTE-SHOP', name: 'リボンブレイカー', key: 'G', mode: 'harmonic', groove: 'breaks', form: 'duel', color: 'chip', chords: [1, 6, 4, 5, 6, 1],
    verse: ['3 1 . 5/3 2 1 . 7', '1 6 . 3/1 7 6 . 5'],
    chorus: ['8 6 . 11/10 8 - 6 4', '9 7 . 12/11 9 - 7 5', '10 8 6 - 13/12 10 8 -', '12 10 8 - 7/5 3 2 1'],
    bridge: ['6 4 . 8/6 5 4 . 10', '7 5 . 9/7 11 12 11 .'],
  },
  {
    id: 'ATARIBA', name: 'おだまき旋風陣', key: 'A', mode: 'mixolydian', groove: 'taiko', form: 'rondo', color: 'taiko', chords: [1, 7, 4, 1, 7, 5],
    verse: ['1 5 6 . 5/3 2 3 -', '7 4 5 . 4/2 1 2 -'],
    chorus: ['8 6 4 - 8/10 11 10 8', '10 8 5 - 8/10 12 10 8', '11 9 7 - 9/11 12 11 9', '12 11 9 - 7/5 2 5 .'],
    bridge: ['4 8 10 . 8/6 5 6 -', '5 9 11 . 9/7 11 12 .'],
  },
  {
    id: 'VSC', name: '小さな翼の大攻勢', key: 'D', mode: 'mixolydian', groove: 'drive', form: 'anthem', color: 'bells', chords: [1, 4, 6, 7, 4, 1],
    verse: ['3 - 5 6 5 - 8 5', '6 - 8 9 8 - 11 8'],
    chorus: ['8 - 10 - 12 10 8/6 5', '9 - 11 - 12 11 9/7 4', '11 10 8 - 6 4 6 8', '12 10 8 - 5 3 5 8'],
    bridge: ['4 - 6 8 10 - 8/6 4', '5 - 7 9 11 - 12/11 9'],
  },
  {
    id: 'CONCEPT-CAFE', name: '異国の炎舞', key: 'E', mode: 'phrygian', groove: 'offbeat', form: 'duel', color: 'taiko', chords: [1, 2, 6, 7, 2, 1],
    verse: ['1 2 . 5/3 2 . 1 5', '2 4 . 6/4 2 . 4 6'],
    chorus: ['10 8 - 6 8/10 13 12 -', '11 9 - 7 9/11 14 12 -', '9 6 4 - 6/9 10 9 6', '8 5 3 - 2/1 5 3 1'],
    bridge: ['4 6 . 8/6 4 . 6 8', '5 7 . 9/7 5 7 9 11'],
  },
  {
    id: 'CHILD-HALL', name: 'つみき城の大防衛', key: 'F', mode: 'major', groove: 'stomp', form: 'rondo', color: 'taiko', chords: [1, 4, 6, 2, 5, 1],
    verse: ['1 1 5 - 3 3 6 -', '4 4 8 - 6 6 9 -'],
    chorus: ['8 8 12 - 10 10 13 -', '9 9 11 - 6 6 9 -', '12 11 9 7 5 - 9 11', '12 10 8 5 3 - 5 8'],
    bridge: ['4 4 8 - 6 8 10 -', '5 5 9 - 7 9 11 .'],
  },
  {
    id: 'HAUNTED', name: '影踏みの回廊', key: 'C#', mode: 'phrygian', groove: 'stomp', form: 'duel', color: 'bells', chords: [1, 2, 6, 4, 2, 1],
    verse: ['1 - . 2 5 - 2 .', '2 - . 4 6 - 4 .'],
    chorus: ['13 - 12 10 8 - 6 8', '11 - 10 8 6 - 4 6', '9 - 6 4 2 4/6 9 -', '8 - 5 3 2 1 2 .'],
    bridge: ['4 - . 6 8 - 6 10', '5 - . 7 9 11 12 .'],
  },
  {
    id: 'INFO', name: 'ひらめき回路の龍', key: 'G', mode: 'dorian', groove: 'motor', form: 'duel', color: 'chip', chords: [1, 4, 7, 6, 4, 5],
    verse: ['1 5/8 . 5 3 6/8 . 5', '4 8/11 . 8 6 9/11 . 8'],
    chorus: ['8 10/12 10 8 - 6 8/10 12', '7 9/11 9 7 - 5 7/9 11', '11 8/6 8 11 12 - 10 8', '12 9/7 9 12 11 - 9 5'],
    bridge: ['4 . 6/8 10 8 . 6/4 8', '5 . 7/9 11 9 11 12 -'],
  },
]

export const INDOOR_BGM = INDOOR_SCORES.map(score => ({ roomId: score.id, style: composeBoothBgm(score) }))
