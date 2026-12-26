import aurelia from './art/aurelia.webp'
import aureliaTall from './art/aurelia-portrait.webp'
import sere from './art/sere.webp'
import sereTall from './art/sere-portrait.webp'
import nemi from './art/nemi.webp'
import nemiTall from './art/nemi-portrait.webp'
import isen from './art/isen.webp'
import isenTall from './art/isen-portrait.webp'
import pelago from './art/pelago.webp'
import pelagoTall from './art/pelago-portrait.webp'
import vesper from './art/vesper.webp'
import vesperTall from './art/vesper-portrait.webp'

type Point = [x: number, y: number]

export interface Observation {
  title: string
  body: string
  // Percentages of the uncropped painting, measured from its top left.
  landscape: Point
  portrait: Point
}

export interface World {
  name: string
  chapter: string
  art: string
  tallArt: string
  alt: string
  atmosphere: 'coast' | 'sand' | 'forest' | 'ice' | 'clouds' | 'night'
  opening: [string, string]
  entry: string[]
  notes: Observation[]
}

export const worlds: World[] = [
  {
    name: 'Aurelia',
    chapter: 'The long sunset',
    art: aurelia,
    tallArt: aureliaTall,
    alt: 'A traveler in a red cloak looks across a golden sea. An enormous ringed planet hangs over the setting sun.',
    atmosphere: 'coast',
    opening: ['The sun takes forty years to set here.', 'I arrived with six minutes to spare.'],
    entry: [
      'The woman who sold me the ferry ticket was closing up. She had been a little girl when the bottom of the sun first touched the water. Her father had lifted her onto this very counter to see.',
      'I asked her where to go for the best view. She pointed up the hill, then took off her apron and came with me.',
      'For five minutes we talked about the price of getting a piano out to the islands. For the last one we stood very still.',
      'In the dark she found my sleeve. “Look,” she said. The windows had come on, all the way down the coast.',
    ],
    notes: [
      {
        title: 'The silver road',
        body: 'For a few days each year, the rings cast a thin path of shade across the sea. The ferries follow it to keep the butter cold.',
        landscape: [38, 42], portrait: [28, 35],
      },
      {
        title: 'The great blue eye',
        body: 'That storm has been turning for nine hundred years. In the first drawing of it, made in charcoal on a cave wall, someone has given it eyelashes.',
        landscape: [72, 25], portrait: [69, 23],
      },
      {
        title: 'Afterlight',
        body: 'The plankton store a little daylight in their shells. Even now, if I trail my fingers in the water, I can write my name in gold.',
        landscape: [53, 73], portrait: [48, 50],
      },
    ],
  },
  {
    name: 'Sere',
    chapter: 'The borrowed hour',
    art: sere,
    tallArt: sereTall,
    alt: 'A caravan crosses a sea of orange dunes beneath a broken stone ring. Blocks of sandstone hang motionless in the air.',
    atmosphere: 'sand',
    opening: ['The gate gives back one hour of your life.', 'I spent mine in a kitchen.'],
    entry: [
      'I had a speech prepared. There were things I had meant to say to my brother, things I had polished for years on the long crossings.',
      'But there he was, eight years old, standing on a box to reach the flour. There I was, six, with both hands already in the dough.',
      'We made twelve animals. A horse went into the oven, fell over in the heat and came out a seal. I had forgotten how funny that was.',
      'When the desert came back, I had a little flour in the crease of my elbow. I folded my sleeve over it.',
    ],
    notes: [
      {
        title: 'The waiting stones',
        body: 'A mason once scratched the date on a falling stone. Four generations of her family have added their names beneath it, each a little closer to the ground.',
        landscape: [44, 18], portrait: [41, 22],
      },
      {
        title: 'The hour gate',
        body: 'Only the inside of the arch is worn smooth. On the way out, almost everyone runs a hand along the stone for as long as they can reach.',
        landscape: [77, 42], portrait: [78, 32],
      },
      {
        title: 'The return party',
        body: 'The last person in every caravan carries fresh water and a small mirror. Some travelers come back quite unsure of their age.',
        landscape: [54, 68], portrait: [51, 46],
      },
    ],
  },
  {
    name: 'Nemi',
    chapter: 'The listening wood',
    art: nemi,
    tallArt: nemiTall,
    alt: 'House-sized flowers light a green forest. A rope bridge leads the traveler over a series of small waterfalls.',
    atmosphere: 'forest',
    opening: ['Nothing opens here until the forest is quiet.', 'It took me three days to stop humming.'],
    entry: [
      'I can account for the humming. On a ship the engine lives just below the floor. After a few months your bones learn the sound and carry on making it, long after you land.',
      'I took off my boots. I put my bag down. I sat on a damp log and watched a beetle go to considerable trouble to get around my thumb.',
      'Somewhere in the course of its journey I must have fallen silent. A hundred lamps came on above us.',
      'The beetle, briefly made of emerald, went about its business.',
    ],
    notes: [
      {
        title: 'Hushbells',
        body: 'The petals are warm on the inside. At night the small birds sleep in them, their feet making little shadows on the silk.',
        landscape: [41, 27], portrait: [42, 23],
      },
      {
        title: 'A shaft of noon',
        body: 'The canopy lets the sun through for eleven minutes. The ferns turn together. From the bridge it looks like a crowd following a ball.',
        landscape: [68, 34], portrait: [70, 28],
      },
      {
        title: 'The living bridge',
        body: 'Both ends are still growing. Once a week the bridge keeper comes down with a pair of scissors and gives the handrails a trim.',
        landscape: [62, 70], portrait: [59, 45],
      },
    ],
  },
  {
    name: 'Isen',
    chapter: 'The echo season',
    art: isen,
    tallArt: isenTall,
    alt: 'Green aurora curtains sweep over blue ice spires and a dark, frozen lake scored by delicate white cracks.',
    atmosphere: 'ice',
    opening: ['An echo takes a year to cross the lake.', 'This morning I heard myself arrive.'],
    entry: [
      'I had forgotten how frightened I sounded. I had come over the pass in a whiteout and, seeing the lights below, called out the first thing that came to mind.',
      '“Is there a room?”',
      'By now I know which stair creaks, where they keep the extra quilts, how the stove likes to be coaxed on a cold morning. I have a key to the front door.',
      'I walked down to the shore and cupped my hands around my mouth.',
      '“Yes,” I called. “And the bed is made.”',
    ],
    notes: [
      {
        title: 'The choir',
        body: 'Each spire has its own pitch. In the spring a few give way, and the tuning forks in the school music room have to be filed down again.',
        landscape: [31, 28], portrait: [32, 30],
      },
      {
        title: 'Green weather',
        body: 'The lights move too slowly to see them change. Look away to thread a needle and a whole curtain has fallen in your absence.',
        landscape: [69, 27], portrait: [72, 27],
      },
      {
        title: 'The listening ice',
        body: 'Ear to the lake, I can hear last winter’s sleds. The little skip in the rhythm is the loose board on the mail cart.',
        landscape: [50, 74], portrait: [58, 50],
      },
    ],
  },
  {
    name: 'Pelago',
    chapter: 'The sky tide',
    art: pelago,
    tallArt: pelagoTall,
    alt: 'An enormous blue whale and two young ones swim through a pink sky above hill towns and flowering trees.',
    atmosphere: 'clouds',
    opening: ['The year begins when the whales return.', 'Everyone was looking up except the baker.'],
    entry: [
      'She kept her eyes on a glass of water on the counter. “You can see them first in here,” she said.',
      'A little ridge formed on the surface, then another inside it. The spoons began to chatter in their drawer. By the time the first great shadow ran down the street, she was already outside with a tray of warm buns.',
      'We ate them on the steps. A calf tried a turn above the clock tower, missed by the width of a cloud, and came back to try again.',
      'On its third attempt the whole town cheered.',
    ],
    notes: [
      {
        title: 'The old navigator',
        body: 'Her star chart is written in pale spots along her side. The harbor master recognizes her by a small, improbable cluster in the shape of a teacup.',
        landscape: [42, 26], portrait: [41, 21],
      },
      {
        title: 'Flying lessons',
        body: 'The little ones have yet to learn that they can sleep in flight. They take turns resting their chins on one another’s backs.',
        landscape: [70, 40], portrait: [69, 28],
      },
      {
        title: 'The bell towers',
        body: 'There are ropes in all the towers, but no bells. Pull one and a hatch opens in the roof, so the sound of the migration can fill the house.',
        landscape: [53, 59], portrait: [52, 37],
      },
    ],
  },
  {
    name: 'Vesper',
    chapter: 'The night watch',
    art: vesper,
    tallArt: vesperTall,
    alt: 'A copper-domed observatory glows above a mountain valley. A meteor crosses a river of stars.',
    atmosphere: 'night',
    opening: ['The observatory keeps a record of every star.', 'Tonight they let me name a patch of dark.'],
    entry: [
      'The keeper opened a drawer of index cards. Between two thick bundles there was a space just wide enough for a finger.',
      '“We leave a little room,” she said. “Occasionally somebody finds something.”',
      'Through the brass eyepiece I saw a field of salt on black glass. I turned the wheel until a small, perfectly empty triangle came into view. I sat there until the tea went cold.',
      'On the card, in my best hand, I wrote Elsewhere. Then I slipped it into the drawer and left a little room on either side.',
    ],
    notes: [
      {
        title: 'The brass eye',
        body: 'The wheel that turns the dome has a shallow hollow on its rim. Two centuries of astronomers have rested a thumb in the same place.',
        landscape: [24, 29], portrait: [24, 31],
      },
      {
        title: 'The river of stars',
        body: 'On the ceiling of the nursery in the valley, this whole river has been painted from memory. It runs the other way.',
        landscape: [59, 26], portrait: [58, 24],
      },
      {
        title: 'Porch lights',
        body: 'At midnight the village puts its lights out for the telescopes. One porch stays lit until the keeper makes it down the hill.',
        landscape: [58, 70], portrait: [55, 46],
      },
    ],
  },
]

export const totalNotes = worlds.reduce((sum, world) => sum + world.notes.length, 0)
export const numberLabel = (index: number) => String(index + 1).padStart(2, '0')
