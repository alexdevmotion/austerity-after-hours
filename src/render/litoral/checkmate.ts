import * as T from 'three'
import { chessSet } from '../../city/litoral/chess.ts'
import { coast } from '../../litoral.ts'
import { type GardenChess, type Man, type Kind } from '../../litoral/chess.ts'
import { clamp } from '../../world.ts'
import { legends } from './board-ink.ts'

const plaza = coast.chess
const file = (i: number) => ((i & 7) - 3.5) * plaza.square
const row = (i: number) => (3.5 - (i >> 3)) * plaza.square

function opening() {
  const board: Man[] = []
  for (const white of [true, false]) {
    for (let i = 0; i < 8; i++) {
      board.push({ kind: 'p', white, at: i + (white ? 8 : 48) })
      board.push({ kind: 'rnbqkbnr'[i] as Kind, white, at: i + (white ? 0 : 56) })
    }
  }
  return board
}

const top = new T.Plane(new T.Vector3(0, 1, 0), -plaza.top)
export function boardPoint(cam: T.PerspectiveCamera, x: number, y: number) {
  const ray = new T.Raycaster()
  ray.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), cam)
  const p = ray.ray.intersectPlane(top, new T.Vector3())
  if (!p) return -1
  const u = Math.floor((p.x - plaza.x) / plaza.square + 4)
  const v = Math.floor((plaza.z - p.z) / plaza.square + 4)
  return u >= 0 && u <= 7 && v >= 0 && v <= 7 ? u + 8 * v : -1
}
export function landscape(cam: T.PerspectiveCamera) {
  cam.position.set(plaza.x, 15.2, plaza.z + 6.04)
  const span = Math.max(cam.aspect <= 1.5 ? 7.04 : 6.25, 5.59 / cam.aspect)
  cam.fov = (2 * Math.atan(span / 16.348) * 180) / Math.PI
  cam.lookAt(plaza.x, 0, plaza.z + 0.52)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}

const outline = (colour: number) => {
  const edge = new T.Shape()
  edge.moveTo(-0.5, -0.5)
  edge.lineTo(-0.5, 0.5)
  edge.lineTo(0.5, 0.5)
  edge.lineTo(0.5, -0.5)
  edge.closePath()
  const hole = new T.Path()
  hole.moveTo(-0.426, -0.426)
  hole.lineTo(0.426, -0.426)
  hole.lineTo(0.426, 0.426)
  hole.lineTo(-0.426, 0.426)
  hole.closePath()
  edge.holes.push(hole)
  return new T.Mesh(
    new T.ShapeGeometry(edge).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: colour, toneMapped: false })
  )
}

export function garden(scene: T.Scene, material: T.Material) {
  const root = new T.Group()
  root.name = 'Șah în aer liber'
  root.position.set(plaza.x, plaza.top + 0.006, plaza.z)
  scene.add(root)
  const start = opening(),
    templates = chessSet(material)
  const models = new Map<string, T.Object3D[]>()
  const cursor = outline(0xff8e27),
    selected = outline(0x24f8bc)
  const shadow = new T.InstancedMesh(
    new T.CircleGeometry(0.33, 15).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x261713, transparent: true, opacity: 0.38, depthWrite: false }),
    32
  )
  const dots = new T.InstancedMesh(
    new T.RingGeometry(0.065, 0.127, 20).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x073c54 }),
    32
  )
  dots.frustumCulled = shadow.frustumCulled = false
  const suggestion = outline(0xffff87)
  root.add(cursor, selected, suggestion, dots, shadow)
  const mat = new T.Matrix4()
  for (const piece of start) {
    const type = piece.kind + Number(piece.white)
    const group = models.get(type) ?? []
    const clone = templates[piece.kind][+!piece.white].clone()
    root.add(clone)
    group.push(clone)
    models.set(type, group)
  }
  let display: Man[] | undefined
  let used: T.Object3D[] = []
  let lastCursor = -2,
    lastSelected = -2,
    lastHint = -2
  let print: ReturnType<typeof legends> | undefined
  return (camera: T.PerspectiveCamera, game?: GardenChess) => {
    root.visible = !!game || camera.position.distanceToSquared(root.position) < 83 ** 2
    if (!root.visible) return
    if (game) print ??= legends(root)
    print?.(game && !game.slide ? game.board : undefined)
    const board = game?.board ?? start
    const refresh = display !== board
    if (refresh) {
      for (const row of models.values()) for (const item of row) item.visible = false
      const counts = new Map<string, number>()
      used = board.map((piece) => {
        const type = piece.kind + Number(piece.white)
        const i = counts.get(type) ?? 0
        counts.set(type, i + 1)
        const model = models.get(type)![i]
        model.visible = true
        return model
      })
      display = board
      shadow.count = board.length
    }
    if (refresh || game) {
      for (let i = 0; i < board.length; i++) {
        const at = board[i].at
        let x = file(at),
          z = row(at),
          lift = 0
        const slide = game?.slide
        if (game && slide && at === slide.to) {
          const t = clamp((game.time - slide.since) / 0.403, 0, 1),
            k = 1 - t * t * (3 - 2 * t)
          x += (file(slide.from) - x) * k
          z += (row(slide.from) - z) * k
          lift = 0.36 * Math.sin(Math.PI * t)
        }
        used[i].position.set(x, lift, z)
        shadow.setMatrixAt(i, mat.makeTranslation(x, 0.007, z))
      }
      shadow.instanceMatrix.needsUpdate = true
    }
    const focus = game?.cursor ?? -1,
      from = game?.selected ?? -1,
      target = game?.hint?.to ?? -1
    if (!refresh && lastCursor === focus && lastSelected === from && lastHint === target) return
    lastCursor = focus
    lastSelected = from
    lastHint = target
    cursor.visible = !!game
    cursor.position.set(file(focus), 0.016, row(focus))
    selected.visible = from >= 0
    selected.position.set(file(from), 0.024, row(from))
    suggestion.visible = target >= 0
    suggestion.position.set(file(target), 0.021, row(target))
    const moves = game?.choices ?? []
    dots.count = moves.length
    moves.forEach(({ to }, i) => dots.setMatrixAt(i, mat.makeTranslation(file(to), 0.016, row(to))))
    dots.instanceMatrix.needsUpdate = true
  }
}
