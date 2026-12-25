import { cast } from './cast.ts'
import { garageName, type DriveMode } from './fleet.ts'
import { outingPhotos } from './life/menu.ts'
import { activityOf, chapterOf, locationOf, type Bookmark } from './life/outing.ts'
import { Pocket } from './life/pocket.ts'
import { isOuting, routes, type Outing } from './life/places.ts'
import { nightPhotos } from './night/menu.ts'
import { isChallenge, venues, type Challenge } from './night/venues.ts'
import { papers, type Job } from './plan/districts.ts'
import cover from './materials/cota.webp'
import './arrival.css'

type Assignment = Job | Challenge | Outing
type Card = {
  title: string
  area: string
  detail: string
  keys: ReadonlyArray<readonly string[]>
  image: string
  vertical?: boolean
}
const help: Record<Outing, string> = {
  line: 'E joins the queue. Press E again to leave your bag and check the fruit stand before your turn.',
  works:
    'At the inspection bench, pass parts with four holes and a diameter of 62–66 mm. Visit PECO after your shift.',
  promenade:
    'Try an amandină or ask Vasile for the papers. To enter the Dacia draw, find Dad’s savings book in No. 16.',
  pass: 'Brake before the turn and follow the co-driver. The red cable car runs between Bâlea Cascadă and the lake.',
  sea: 'Press E by the towels to talk, share a drink or kick a ball. Follow the loudspeakers to the volleyball court.',
  hagi: 'Aim with the mouse or WASD, hold Space for power and bend the ball with Q and E while it charges.',
  nadia: 'Balance with A and D. Press the key on the card as the ring closes, then hold still on the landing.',
  dracula:
    'Drive on past the inn and follow the road up through the forest. Take the garlic. The castle gate closes at dusk.',
  ignat:
    'Ignat, 20 December, is the day of the Christmas pig. Take bread to the pen or talk to Veta. After dinner, carry a plate to each neighbour.',
}
function choose(style?: number, mode?: DriveMode, job?: Assignment): Card {
  if (isOuting(job)) {
    const r = routes[job]
    return {
      image: outingPhotos[job],
      title: r.label,
      area:
        (job === 'pass' || job === 'dracula'
          ? 'Carpați ’89  /  '
          : job === 'sea'
            ? 'Costinești ’89  /  '
            : 'București ’89  /  ') + r.location,
      detail: help[job],
      keys: [
        ['E', 'Interact'],
        ['I', 'Bag'],
        ['B', 'Bus'],
        ['C', 'View'],
      ],
    }
  }
  if (job && isChallenge(job)) {
    const r = venues[job]
    const open = job === 'heist' ? 'Press F beside the van. ' : 'Press E to start. '
    return {
      image: nightPhotos[job],
      vertical: true,
      title: r.title,
      area: r.site + '  /  ' + r.sport,
      detail: open + r.sub,
      keys: r.keys,
    }
  }
  if (job) {
    const paper = papers[job]
    return {
      image: cover,
      title: paper.name,
      area: 'Planul cincinal  /  Street jobs',
      detail: paper.start,
      keys: [
        ['E', 'Interact'],
        ['M', 'Map'],
        ['X', 'Abandon job'],
      ],
    }
  }
  if (style !== undefined)
    return {
      image: nightPhotos.circuit,
      vertical: true,
      title: garageName(style),
      area: 'Autobaza  /  ' + mode,
      detail:
        mode === 'Pursuit'
          ? 'Break contact and lose five stars. The clock starts when you move.'
          : 'The keys are yours. Take the ring road into the outer districts or park up and explore on foot.',
      keys: [
        ['W S', 'Drive'],
        ['C', 'View'],
        ['R', 'Radio'],
        ['F', 'Exit'],
      ],
    }
  return {
    image: cover,
    title: 'S-a dat apă!',
    area: 'București 2039  /  Canal 0',
    detail: `“The water’s on!” says Canal 0. ${cast.ilie} has cold taps and a bill for 972 m³ of it. Look around with the mouse and follow the gold marker.`,
    keys: [
      ['WASD', 'Move'],
      ['E', 'Interact'],
      ['F', 'Car'],
      ['M', 'Map'],
    ],
  }
}

function returning(b: Bookmark): Card {
  const chapter = chapterOf(b)
  const shot: Card = {
    image: outingPhotos[chapter],
    title: locationOf(b),
    area:
      chapter === 'pass'
        ? 'Carpați  /  Octombrie 1989'
        : chapter === 'sea'
          ? 'Litoral  /  August 1989'
          : 'România  /  Decembrie 1989',
    detail:
      chapter === 'pass'
        ? 'Your mountain road book has directions to the dam, the chalet and both cable stations.'
        : chapter === 'sea'
          ? 'Open Bilet la mare in your bag to find the games, the radio station and the hotel.'
          : 'Open your bag to check your errands, set a marker or see what you brought home.',
    keys: [
      ['E', 'Interact'],
      ['I', 'Bag'],
      ['B', 'Bus'],
      ['C', 'View'],
    ],
  }
  switch (activityOf(b, Pocket.open())) {
    case 'car':
      shot.detail = 'You’re back at the wheel. The map shows your marker and the roads out of town.'
      shot.keys = [
        ['W S', 'Drive'],
        ['M', 'Map'],
        ['C', 'View'],
        ['F', 'Exit'],
      ]
      break
    case 'metro':
      shot.detail = 'Your ticket is still valid. Check the destination boards, then board through an open door.'
      shot.keys = [
        ['WASD', 'Move'],
        ['E', 'Board'],
        ['C', 'Sit'],
      ]
      break
    case 'inspection':
      shot.detail = 'Your timecard is on the bench. Pass parts with four holes and a diameter of 62–66 mm.'
      shot.keys = [
        ['A', 'Pass'],
        ['D', 'Return'],
        ['X', 'Abandon shift'],
      ]
      break
    case 'press':
      shot.detail = 'Pick up where you left off. Bring the press down as the needle crosses the target.'
      shot.keys = [
        ['Space', 'Stamp'],
        ['X', 'Abandon shift'],
      ]
      break
    case 'ration':
    case 'fruit':
      shot.detail =
        'Your place is safe. Stay in line to order at the till, or leave a bag while you run an errand.'
      shot.keys = [
        ['E', 'Leave bag'],
        ['X', 'Leave queue'],
      ]
      break
    case 'held':
      shot.detail = 'The queue is moving. Get back to your bag before the shopkeeper gives your place away.'
  }
  return shot
}

/** Each step, and how much of the bar comes before it. */
const steps: [string, number][] = [
  ['Loading the city', 0],
  ['Building the city', 0.72],
  ['Drawing the first frame', 0.93],
]
export function arrival(style?: number, mode?: DriveMode, job?: Assignment, bookmark?: Bookmark) {
  const shot = bookmark ? returning(bookmark) : choose(style, mode, job)
  const panel = document.createElement('section')
  panel.id = 'arrival'
  panel.classList.toggle('upright', !!shot.vertical)
  panel.innerHTML =
    '<img alt=""><article><small></small><h2></h2><p></p><div></div></article><aside role="status"><span></span><i></i><b></b></aside>'
  panel.querySelector('img')!.src = shot.image
  panel.querySelector('small')!.textContent = shot.area
  panel.querySelector('h2')!.textContent = shot.title
  panel.querySelector('p')!.textContent = shot.detail
  for (const [key, verb] of shot.keys) {
    const pair = document.createElement('span'),
      cap = document.createElement('kbd')
    cap.textContent = key
    pair.append(cap, verb)
    panel.querySelector('article div')!.appendChild(pair)
  }
  document.body.appendChild(panel)
  // More files can join the count while it runs. Never let the bar go back.
  let filled = 0
  function fill(share: number) {
    filled = Math.max(filled, share)
    panel.style.setProperty('--ready', String(filled))
  }
  function stage(n: number) {
    const [step, before] = steps[n]
    panel.querySelector('aside b')!.textContent = '0' + (n + 1) + ' / 0' + steps.length
    panel.querySelector('aside span')!.textContent = step
    panel.dataset.step = String(n)
    fill(before)
  }
  stage(0)
  return { stage, downloaded: (share: number) => fill(share * steps[1][1]), close: () => panel.remove() }
}

// Let the compositor present the next card before a synchronous scene build.
export const painted = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
