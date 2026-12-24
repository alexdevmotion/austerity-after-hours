import * as T from 'three'
import { makePerson } from '../../models/people.ts'
import type { makeCar } from '../../models/vehicles.ts'
import { familyDuration } from '../../audio/family-lines.ts'
import type { Homecoming } from '../../life/homecoming.ts'
import type { Simulation } from '../../simulation.ts'
import { smallPrint } from '../../photo/album.ts'
import { bilingual } from '../../subtitles.ts'
import './homecoming.css'

type Person = ReturnType<typeof makePerson>
type Vehicle = ReturnType<typeof makeCar>
type Vec = [number, number, number]
type Mark = [eye: Vec, look: Vec, field: number, focus?: number]
const { smoothstep, lerp } = T.MathUtils
const stocks = ['Color', 'Alb-negru', 'Diapozitiv']
const poses = ['La poartă', 'Tata și cu mine', 'Mașina noastră']

// The front of the prize car shares the plane of focus with the two
// people. The village gate is open between x=302.5 and 308.65.
function portrait(angle: number): Mark {
  switch (angle) {
    case 1:
      return [[303.66, 1.54, 1006.46], [303.135, 1.389, 1009.43], 28.5, 2.91]
    case 2:
      return [[308.23, 1.171, 1005.09], [305.47, 1.06, 1010.245], 43.5]
    default:
      return [[304.86, 1.497, 1003.23], [305.032, 1.144, 1010.165], 38.5]
  }
}

function track(time: number, angle: number): Mark {
  if (time < 2.87) {
    const u = smoothstep(time, 0, 3.8)
    return [[306.324 - 0.963 * u, 0.782 + 0.264 * u, 1007.281], [305.438, 0.786 + 0.351 * u, 1009.608], 35, 2.4]
  }
  if (time < 7.13) {
    const u = smoothstep(time, 2, 7.23)
    return [[302.6 + 0.536 * u, 1.49 + 0.089 * u, 1007.71], [303.64, 1.488, 1009.37], 24.5, 1.81]
  }
  if (time < 13.37) {
    const u = smoothstep(time, 6.85, 13.43)
    return [[305.39 + 0.627 * u, 1.31 + 0.138 * u, 1006.47], [303.379 + 0.082 * u, 1.294, 1009.38], 27.8, 3.55]
  }
  if (time < 17.45) {
    const u = smoothstep(time, 12.76, 18.3)
    return [[302.53 + 0.592 * u, 1.593, 1007.934], [303.485, 1.487, 1009.27], 29, 1.556]
  }
  const [eye, look, fov] = portrait(angle)
  const u = 1 - smoothstep(time, 17.42, familyDuration)
  return [[eye[0] + u * 0.259, eye[1] + u * 0.167, eye[2] + u * 0.658], look, fov + u * 1.25]
}

function familyLens(cam: T.PerspectiveCamera, f: Homecoming) {
  const [eye, look, fov, depth] = track(f.time, f.angle)
  cam.position.set(...eye)
  cam.lookAt(...look)
  cam.near = 0.049
  cam.focus = depth ?? 0
  cam.fov = Math.min(
    92,
    (360 / Math.PI) * Math.atan(Math.tan((Math.PI * fov) / 360) * Math.max(1, 1.53 / cam.aspect))
  )
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}

/** Reuse the two owned models only for the render. Physics keeps the actual
 * parked poses and the following street frame places both actors again. */
export function familyScene(scene: T.Scene, hud: HTMLElement) {
  const father = makePerson('citizen', 43, 'tata')
  scene.add(father.root)
  const matte = document.createElement('section')
  matte.className = 'family-frame'
  matte.innerHTML = `<header><span>Satul Nou</span> 20 decembrie 1989</header>
    <p class="family-voice"></p><footer></footer>
    <figure><img alt="Tata și cu mine, at the village gate"><figcaption>Tata și cu mine <em>20 XII 1989</em></figcaption></figure>`
  hud.append(matte)
  const caption = matte.querySelector('p')!,
    controls = matte.querySelector('footer')!
  const picture = matte.querySelector('figure')!,
    image = matte.querySelector('img')!
  let original: HTMLCanvasElement | undefined
  let last = ''
  function display(f: Homecoming) {
    const msg = f.error || (f.line?.text ?? '')
    const instructions = f.captured
      ? (f.saved ? 'Framed at No. 16' : 'Session only') +
        '      ·      Space   Retake      ·      Enter   Save PNG      ·      E   Leave'
      : f.ready
        ? '←  ' +
          poses[f.angle] +
          '  →      ·      F   ' +
          stocks[f.stock] +
          '      ·      Space   Take photo      ·      R   Replay      ·      E   Leave'
        : 'Space   Skip to photograph      ·      X   Leave'
    if (last === msg + instructions) return
    last = msg + instructions
    caption.hidden = !msg
    bilingual(caption, msg, f.line && !f.error ? 'Tata   /   ' : '')
    controls.textContent = instructions
    picture.hidden = !f.captured
    matte.classList.toggle('exposed', f.captured)
    matte.classList.toggle('camera-ready', f.ready)
    if (f.captured && f.portrait) image.src = f.portrait
  }
  function hide() {
    if (matte.hidden) return
    father.root.visible = false
    matte.hidden = true
    hud.classList.remove('in-village')
    original = undefined
    last = ''
  }
  function show(g: Simulation, cam: T.PerspectiveCamera, ilie: Person, car: Vehicle) {
    const f = g.life.family,
      t = f.time
    if (!f.active) return hide()
    hud.classList.add('in-village')
    matte.hidden = false
    display(f)
    familyLens(cam, f)
    const turn = smoothstep(t, 15.8, 18.56)
    const look = turn > 0.66 ? cam.position : { x: 302.51, y: 1.591, z: 1009.25 }
    const wave = smoothstep(t, 17.56, 19.65)
    const talking = !!f.line
    const a = 1 - smoothstep(t, 13.34, 16.91)
    car.root.visible = true
    car.root.position.set(306.42, 0.013, 1011.049)
    car.root.rotation.y = 0.754
    car.animate(g.time + t, 0, 0, false, undefined, false, 0)
    ilie.root.visible = true
    ilie.root.position.set(302.735 - a * 0.16, 0.008, 1009.33 - a * 0.209)
    ilie.root.rotation.set(
      0,
      lerp(-1.553, Math.atan2(302.735 - cam.position.x, 1009.33 - cam.position.z), turn),
      0
    )
    ilie.animate(t, 0, false, false, 0, { wardrobe: g.life.wardrobe })
    father.root.visible = true
    father.root.position.set(303.563, 0.009, 1009.383)
    father.root.rotation.set(
      0,
      lerp(0.844, Math.atan2(303.563 - cam.position.x, 1009.383 - cam.position.z) * 0.73, turn),
      0
    )
    father.animate(t, 0, false, false, 0, {
      task: wave > 0 ? 'greet' : talking ? 'chat' : undefined,
      taskPhase: wave > 0 ? 0.5 * wave : undefined,
      speaking: talking,
      gaze: look,
    })
  }
  function capture(f: Homecoming, screen: HTMLCanvasElement) {
    if (!f.active || !(f.shutter || f.download)) return
    try {
      if (f.shutter) {
        // Freeze the exact exposure before the snow or subjects move. Keep
        // a single full-size print in memory until the player leaves.
        original = document.createElement('canvas')
        original.width = screen.width
        original.height = screen.height
        original.getContext('2d')!.drawImage(screen, 0, 0)
        f.expose(smallPrint(original))
      }
      if (f.download && original) {
        const a = document.createElement('a')
        a.href = original.toDataURL('image/png')
        a.download = 'Satul-Nou-20-XII-1989.png'
        a.click()
        f.download = false
      }
    } catch {
      f.failed()
    }
    display(f)
  }
  return { show, hide, capture, father: father.root }
}
