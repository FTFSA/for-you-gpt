import type { Point } from './instrument'
import { worlds } from '../worlds'
import ticket from './art/ticket.webp'
import hour from './art/hour.webp'
import petal from './art/petal.webp'
import key from './art/ice-post.webp'
import glass from './art/baker.webp'
import card from './art/keeper.webp'

interface Signal {
  name: string
  bearing: number
  altitude: number
  frequency: number // tenths of a MHz
  points: Point[]
  art: string
  alt: string
  subject: string
  letter: string[]
  from: string
  ps: string
}

// In order of the journey. Each path is also a short score.
export const signals: Signal[] = [
  {
    name: 'The sail', bearing: 18, altitude: 26, frequency: 893,
    points: [[.48,.63],[.48,.09],[.83,.56],[.09,.57],[.28,.8],[.74,.8],[.92,.62]],
    art: ticket, alt: 'The ticket seller at her little window, with the last light on the water.',
    subject: 'An estimate',
    letter: [
      'I did find out what it costs to take a piano to the islands. You pay by the leg.',
      'I took the legs off. Now they want to know whether it can be persuaded to go as hand luggage.',
      'I’ve set aside a ticket in case you’re still interested. You never did say if you could play.',
    ],
    from: 'Mara, at the ferry office',
    ps: 'The children have been writing on the water again. I recognized your handwriting among theirs.',
  },
  {
    name: 'The hourglass', bearing: 72, altitude: 48, frequency: 924,
    points: [[.26,.14],[.76,.14],[.51,.5],[.23,.86],[.78,.86],[.36,.3]],
    art: hour, alt: 'A man in a warm kitchen holding up a little seal made of bread.',
    subject: 'For your feet',
    letter: [
      'The lady with the piano sent me a drawing. I measured both my legs and added two inches for yours, in case you’ve grown.',
      'I’m sending you the box I used to stand on to reach the flour. Set it in front of the pedals.',
      'I am quite tall enough now.',
    ],
    from: 'Your brother',
    ps: 'I saw you turn round at the gate. I held up the seal so it could see you too.',
  },
  {
    name: 'The hushbell', bearing: 143, altitude: 16, frequency: 962,
    points: [[.42,.09],[.6,.18],[.73,.42],[.77,.63],[.9,.76],[.51,.78],[.12,.76],[.27,.55],[.33,.28]],
    art: petal, alt: 'The bridge keeper tending the great luminous flowers of Nemi.',
    subject: 'A length of bridge',
    letter: [
      'I’ve put four lengths of handrail in the mail. They’re good and strong. Use them to sling the piano down to the deck.',
      'Once it’s aboard, water the knots. They’ll come undone looking for somewhere to put down roots.',
      'I caught myself humming your tune this morning. It’s had a dreadful effect on the flowers.',
    ],
    from: 'Tavi, keeper of the bridge',
    ps: 'One of the cuttings has a little bird asleep in it. Please let her get off wherever she likes.',
  },
  {
    name: 'The key', bearing: 201, altitude: 55, frequency: 989,
    points: [[.73,.44],[.89,.25],[.69,.09],[.5,.27],[.61,.42],[.18,.82],[.1,.69]],
    art: key, alt: 'A room key and a glass tuning fork on the blue quilt at the inn.',
    subject: 'Middle C',
    letter: [
      'Enclosed, one tuning fork. Strike it against your knee. That’s the sound of the tall spire behind the school, as of Tuesday.',
      'When you’ve got the piano in tune, play something towards the lake, will you?',
      'Next winter is looking rather long.',
    ],
    from: 'Oren, at the inn',
    ps: 'The mail cart has a new board. We ought to be able to hear the difference by March.',
  },
  {
    name: 'The little whale', bearing: 258, altitude: 28, frequency: 1027,
    points: [[.13,.53],[.21,.32],[.41,.26],[.68,.46],[.89,.21],[.84,.49],[.68,.59],[.5,.76],[.23,.74]],
    art: glass, alt: 'The baker holds up a glass of water as a whale crosses the morning sky.',
    subject: 'Mind the paint',
    letter: [
      'That calf you saw making turns above the clock tower has got herself a job.',
      'She’s to lift your piano over the rail. If she takes two or three runs at it, keep very still and let her concentrate.',
      'You might clap when she’s finished. She remembers that.',
    ],
    from: 'Ada, at the bakery',
    ps: 'Her first few stars have come in, just behind the left flipper. We think they’re going to be a spoon.',
  },
  {
    name: 'The paper kite', bearing: 324, altitude: 51, frequency: 1068,
    points: [[.61,.07],[.88,.29],[.51,.59],[.32,.24],[.52,.12],[.45,.43],[.37,.68],[.14,.86]],
    art: card, alt: 'The astronomer holding a spare index card in the light of her lamp.',
    subject: 'An amendment',
    letter: [
      'The islands asked for a chart of the night sky. They’ve had forty years of evening and are rather out of practice.',
      'I copied ours and left your little triangle empty. Then I thought, what a good place to put a piece of music.',
      'I’ll leave the drawing desk open for you.',
    ],
    from: 'Lin, the night watch',
    ps: 'There are two porch lights on tonight. One of them is yours.',
  },
]

export function nextMissing(received: Set<string>, after = -1) {
  for (let step = 1; step <= signals.length; step++) {
    const index = (after + step) % signals.length
    if (!received.has(worlds[index].name)) return index
  }
  return 0
}

export const mhz = (frequency: number) => (frequency / 10).toFixed(1) + ' MHz'
