import * as T from 'three'
import { makePerson } from '../../../models/people.ts'
import { Acrobat } from '../../../models/legends/nadia-acrobat.ts'
import { Coaching } from '../../../models/legends/nadia-coach.ts'
import { nadiaKit, trainingKit } from '../../../models/legends/nadia.ts'
import { ch, change, flatten, stance, type Pose } from '../../../models/legends/nadia-pose.ts'
import { Rig } from '../../../models/legends/nadia-rig.ts'
import { Desk } from '../../../models/legends/nadia-judges.ts'
import { confusion } from '../../../legends/nadia/routine.ts'
import type { Nadia } from '../../../legends/nadia/index.ts'
import { apparatus, beam, floor, mat, mats } from '../../../legends/nadia/places.ts'
import type { Simulation } from '../../../simulation.ts'
import type { Performer } from '../view.ts'

const { clamp } = T.MathUtils

/** Only the body: the street's own shadow patch belongs on flat ground. */
function bare(p: Performer) {
  for (const o of p.root.children) if ((o as T.Mesh).isMesh) o.visible = false
}
const face = (p: Performer) => {
  let near: T.SkinnedMesh | undefined
  p.root.traverse((o) => {
    if ((o as T.SkinnedMesh).isSkinnedMesh && o.name !== 'Distant') near ??= o as T.SkinnedMesh
  })
  return near!
}

/** Ilie as an athlete: the street body with its training kit on. */
function gymnast() {
  const p = makePerson('ilie')
  const near = face(p)
  p.animate(0, 0, false, false, 0, { wardrobe: 'vacanta' })
  p.root.traverse((o) => {
    if (o.name !== 'Unirea · vacanta') return
    const layer = o as T.SkinnedMesh
    layer.geometry = trainingKit(near)
    layer.updateMorphTargets()
    layer.castShadow = true
  })
  p.root.name = 'Ilie · bârnă'
  return p
}

/** Hands on the keyboard of the upright, seat on the round stool. */
const keys = 0.735 - 0.49
const seated: Pose = change(stance, {
  f: 0,
  u: 0.09,
  bend: 3,
  nod: 8,
  arms: { w: 1 },
  la: { p: [0.43, 0.16, keys], q: 0 },
  ra: { p: [0.43, -0.16, keys], q: 0 },
  ll: { w: 1, p: [0.42, 0.13, -0.49], q: 6, o: 6 },
  rl: { w: 1, p: [0.45, -0.1, -0.49], q: -4, o: 6 },
})

export interface Cast {
  /** Ilie on the beam, and Nadia when she shows how. */
  acrobat: Acrobat
  showing: Acrobat
  update(g: Simulation, dt: number): void
}

export function* troupe(root: T.Group): Generator<void, Cast> {
  const coach = makePerson('citizen', 3, undefined, nadiaKit)
  coach.root.name = 'Nadia Comăneci'
  root.add(coach.root)
  const coachFace = face(coach)
  yield
  const pianist = makePerson('citizen', 6, 'office')
  pianist.root.name = 'Doamna Viorica'
  root.add(pianist.root)
  const p = apparatus.piano
  pianist.root.position.set(p.x - p.w / 2 - 0.62, floor + 0.49, p.z)
  yield
  // Three judges behind their table, facing the beam.
  const panel = [
    makePerson('citizen', 3, 'office'),
    makePerson('citizen', 1, 'clerk'),
    makePerson('citizen', 6, 'neighbour'),
  ]
  const j = apparatus.judges
  panel.forEach((q, i) => {
    q.root.position.set(j.x + (i - 1) * 1.36, floor, j.z - 0.78)
    q.root.rotation.y = Math.PI
    root.add(q.root)
  })
  yield
  const b = apparatus.benches
  const outfits = ['neighbour', 'shopper', 'factory', 'neighbour', 'shopper', 'clerk', 'shopper'] as const
  const crowd: Performer[] = []
  for (let i = 0; i < outfits.length; i++) {
    const q = makePerson('citizen', [4, 6, 1, 9, 2, 0, 11][i], outfits[i])
    const row = i % 2
    q.root.position.set(b.x + (row ? -0.36 : 0.5), floor, b.z - 2.5 + i * 0.84)
    q.root.rotation.y = -Math.PI / 2 + ((i * 7) % 5) * 0.05 - 0.1
    root.add(q.root)
    crowd.push(q)
    if (i % 2) yield
  }
  for (const q of [...panel, ...crowd, pianist])
    q.root.traverse((o) => {
      if (o instanceof T.LOD && o.levels.length > 1) o.levels[1].distance = 13
    })

  const teaching = new Coaching(0.905)
  const showing = new Acrobat(0.905)
  const acrobat = new Acrobat(1)
  const playing = new Rig(0.93)
  const desk = new Desk()
  const sheet = new Float32Array(playing.pose.length)
  const left = ch.arm[0] + 6,
    right = ch.arm[1] + 6
  let ilie: Performer | undefined, ilieFace: T.SkinnedMesh | undefined
  const origin = new T.Vector3(beam.x, beam.top, beam.z)
  const everyone = [...panel, ...crowd]
  let clock = 0,
    clap = 0,
    frame = 0,
    smile = 0,
    height = floor

  function moment(n: Nadia) {
    const run = n.run!
    const { landing, balance, motion } = run
    const step = run.score.steps[Math.min(run.index, run.score.steps.length - 1)]
    return {
      motion,
      lean: balance.lean,
      spin: balance.spin,
      sat: landing.sat,
      next: step.s0,
      steps: landing.steps + landing.lunges,
    }
  }
  function update(g: Simulation, dt: number) {
    clock += dt
    frame++
    const n = g.life.legends.nadia
    const { run, coach: c } = n
    const on = n.active && !!run
    const shown = on && run.shown
    if (on && !shown && !ilie) {
      ilie = gymnast()
      ilieFace = face(ilie)
      root.add(ilie.root)
    }
    if (ilie) ilie.root.visible = on && !shown
    if (on && !shown) {
      acrobat.update(ilie!.root, moment(n), origin, dt)
      ilie!.animate(clock, 0, false, false, 0, { wardrobe: 'vacanta', choreography: acrobat.rig.choreography })
      bare(ilie!)
      const m = ilieFace!.morphTargetInfluences
      if (m) {
        const strain = clamp(Math.abs(run.balance.lean) * 2.6 + (run.phase === 'flight' ? 0.5 : 0), 0, 1)
        m[2] = Math.max(m[2], strain)
      }
    }
    if (shown) {
      showing.update(coach.root, moment(n), origin, dt)
      coach.animate(clock, 0, false, false, 0, { choreography: showing.rig.choreography })
    } else {
      const onMat = c.x > mats.x0 && c.x < mats.x1 && Math.abs(c.z - beam.z) < beam.z - mats.z0
      height += ((onMat ? mat + floor : floor) - height) * Math.min(1, dt * 12)
      teaching.update(coach.root, c, height, dt)
      coach.animate(clock, 0, false, false, 0, { choreography: teaching.rig.choreography })
    }
    bare(coach)
    const m = coachFace.morphTargetInfluences
    if (m) {
      const warm = c.mood === 'clap' ? 0.9 : c.mood === 'explain' ? 0.55 : shown ? 0.4 : 0.34
      smile += (warm - smile) * Math.min(1, dt * 3)
      const speaking = (on && !!n.speech) || c.mood === 'explain'
      m[5] = smile
      m[2] = 0
      m[1] = speaking ? 0.42 * Math.max(0, Math.sin(clock * 9.1) * Math.sin(clock * 3.3 + 1)) : 0
    }

    // The pianist's hands follow the beat, one low note and two chords.
    const { music } = n
    const beatNow = music ? music.clock / music.beat : 0
    clap += (n.applause - clap) * Math.min(1, dt * 4)
    flatten(seated, 0.93, sheet)
    playing.pose.set(sheet)
    const bar = beatNow % 3
    const down = (at: number) => Math.exp(-(((bar - at + 3) % 3) * 6))
    // The wrists: along the keyboard, then height.
    playing.pose[left + 1] += bar < 0.6 ? 0.2 : 0.02
    playing.pose[left + 2] += music ? 0.045 * (1 - Math.max(down(0), down(1), down(2))) : 0.012
    playing.pose[right + 1] += music ? -0.14 * Math.sin(beatNow * 0.7) - 0.06 * Math.sin(beatNow * 2.1) : 0
    playing.pose[right + 2] += music ? 0.03 * Math.abs(Math.sin(beatNow * Math.PI)) : 0.012
    pianist.root.rotation.y = -Math.PI / 2
    pianist.animate(clock + 3, 0, false, false, 0, { choreography: playing.choreography })
    bare(pianist)

    const puzzled = on && run.phase === 'marking' && run.baffled ? run.since - confusion.from : -1
    everyone.forEach((q, i) => {
      if (i < panel.length) {
        const acting = puzzled >= 0
        q.root.position.y = acting ? floor + 0.52 : floor
        if (acting)
          return void q.animate(clock + i * 1.7, 0, false, false, 0, {
            choreography: desk.choreography(i, puzzled),
          })
      }
      if ((frame + i) % 2) return
      q.animate(clock + i * 1.7, 0, false, false, 0, { audience: true, clapping: clap > 0.3 && i !== 2 })
    })
  }
  return { acrobat, showing, update }
}
