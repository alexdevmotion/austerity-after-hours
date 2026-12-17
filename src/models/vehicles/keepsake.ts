import * as T from 'three'
import { Coach } from './fabrication.ts'

/** A leather strip sits on the lip of the radio pod. The paper curls
 * towards the windscreen, below the driver's sightline. */
function mount(body: T.Group, trim: T.Material) {
  const holder = new T.Group()
  holder.name = 'Satul Nou'
  holder.position.set(0.019, 0.892, -0.626)
  holder.rotation.set(-0.334, -0.147, -0.013, 'YXZ')
  const canvas = document.createElement('canvas')
  canvas.width = 544
  canvas.height = 388
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const paper = new T.PlaneGeometry(0.128, 0.091, 12, 4)
  const points = paper.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i) / 0.064,
      y = points.getY(i) / 0.091 + 0.5
    points.setY(i, y * 0.091)
    points.setZ(i, 0.0036 * (1 - x * x) * y - 0.0042 * y ** 3)
  }
  paper.computeVertexNormals()
  const photo = new T.Mesh(
    paper,
    new T.MeshLambertMaterial({ map, color: 0x918479, emissiveMap: map, emissive: 0xc3b29a })
  )
  photo.name = 'Family print'
  // Two folded brass tabs on the leather strip grip the corners.
  const clips = new Coach()
  clips.bezel(0x261e19, 0, -0.002, -0.009, 0.135, 0.011, 0.011, 0.002, 0.066, 2)
  for (const s of [-1, 1]) {
    clips.bezel(0x936031, s * 0.058, 0.0037, 0.001, 0.009, 0.013, 0.0016, 0.001, 0.31, 2)
    clips.rod(0xe4c28a, [s * 0.054, 0.009, 0.002], [s * 0.062, 0.009, 0.002], 0.0011, 6, 0.61)
  }
  holder.add(photo, new T.Mesh(clips.finalize(), trim))
  body.add(holder)

  function develop(image: HTMLImageElement) {
    const c = canvas.getContext('2d')!
    // Narrow the whole mount for a portrait. Retain the complete exposure,
    // including family members near either edge of a wide shot.
    const aspect = image.width / image.height
    const scale = T.MathUtils.clamp((aspect * 312 + 36) / canvas.width, 0.48, 1)
    holder.scale.x = scale
    const width = canvas.width * scale
    const w = Math.min(width - 36, 312 * aspect),
      h = w / aspect
    c.setTransform(1 / scale, 0, 0, 1, 0, 0)
    c.fillStyle = '#fff2d6'
    c.fillRect(0, 0, width, 388)
    c.drawImage(image, (width - w) / 2, 174 - h / 2, w, h)
    c.fillStyle = '#29364a'
    c.font = 'italic bold 30px Georgia, serif'
    c.textAlign = 'center'
    c.fillText(scale < 0.7 ? '20 XII 1989' : 'Satul Nou   ·   20 XII 1989', width / 2, 365, width - 94)
    const shade = c.createLinearGradient(0, 0, width, 388)
    shade.addColorStop(0, 'rgba(255,230,191,0.12)')
    shade.addColorStop(0.62, 'rgba(255,239,213,0)')
    shade.addColorStop(1, 'rgba(74,38,12,0.24)')
    c.fillStyle = shade
    c.fillRect(0, 0, width, 388)
    map.needsUpdate = true
  }
  return { holder, develop }
}

/** Start decoding on recall, so the print can be ready on the first
 * driver frame. A late decode must never reinstate a retake or cleared save. */
export function keepsake(body: T.Group, trim: T.Material) {
  let print: ReturnType<typeof mount> | undefined
  let current: string | undefined
  let inCabin = false,
    ready = false
  return (active: boolean, data?: string) => {
    inCabin = active
    if (print) print.holder.visible = active && ready && data === current
    if (data === current) return
    current = data
    ready = false
    if (!data || !/^data:image\/(webp|jpeg);base64,/.test(data) || typeof Image === 'undefined') return
    const image = new Image()
    image.onload = () => {
      if (current !== data || !image.width || !image.height) return
      print ??= mount(body, trim)
      print.develop(image)
      ready = true
      print.holder.visible = inCabin
    }
    image.src = data
  }
}
