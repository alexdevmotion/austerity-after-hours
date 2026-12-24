import * as T from 'three'
import { Forms, type P } from '../../../models/forms.ts'
import { shine, tone } from '../../../models/legends/vlad-cap.ts'
import { finished } from '../../../models/legends/vlad-things.ts'

const { sin, cos, PI, hypot } = Math
const { clamp } = T.MathUtils

/** `voievod.webp` is his own model sitting for its portrait: rendered once
 * without irises, worked over with a brush, varnished and cracked. 512 x 666
 * of picture, and below it a strip with the openings between his lids. */
const picture = { w: 512, h: 666, strip: 54 }
/** In shares of the picture from its lower left corner: the pupils as he looks
 * straight ahead, and the box each lid mask was cut from. */
const eyes = [
  { x: 0.6046, y: 0.7244, cell: [0.5918, 0.71847, 0.04297, 0.02177] },
  { x: 0.4968, y: 0.7222, cell: [0.47461, 0.71622, 0.04785, 0.02102] },
] as const
/** Shares of the picture's height: an iris, and how far a glance carries. */
const iris = 0.0094,
  glance = [0.0084, 0.0034] as const

function canvas() {
  const map = new T.TextureLoader().load(new URL('./voievod.webp', import.meta.url).href)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const gaze = eyes.map(() => new T.Vector2())
  const m = new T.MeshStandardMaterial({ map, roughness: 0.42 })
  m.name = 'Ulei pe pânză'
  const k = picture.h / (picture.h + picture.strip)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uGaze: { value: gaze },
      uPupil: { value: eyes.map((e) => new T.Vector2(e.x, e.y)) },
      uCell: { value: eyes.map((e) => new T.Vector4(...e.cell)) },
    })
    s.fragmentShader =
      'uniform vec2 uGaze[2],uPupil[2];uniform vec4 uCell[2];\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          /*glsl*/ `
 vec2 at=vMapUv;
 diffuseColor*=texture2D(map,vec2(at.x,mix(${(1 - k).toFixed(5)},1.,at.y)));
 for(int n=0;n<2;n++){
  vec2 c=(at-uCell[n].xy)/uCell[n].zw;
  if(min(c.x,c.y)>0.&&max(c.x,c.y)<1.){
   vec2 cut=vec2((float(n)*128.+2.+c.x*124.)/${picture.w}.,(2.+c.y*50.)/${picture.h + picture.strip}.);
   float open=smoothstep(.25,.75,textureLod(map,cut,0.).g);
   vec2 p=(at-uPupil[n]-uGaze[n])*vec2(${(picture.w / picture.h).toFixed(5)},1.)/${iris};
   float d=length(p),e=fwidth(d);
   vec3 paint=mix(vec3(.13,.17,.065),vec3(.035,.045,.02),smoothstep(.55,1.,d)+.4*smoothstep(-.3,.8,p.y));
   paint=mix(vec3(.004,.003,.002),paint,smoothstep(.4-e,.4+e,d));
   paint+=vec3(.6,.52,.4)*(1.-smoothstep(.08,.2+e,length(p-vec2(-.26,.34))));
   diffuseColor.rgb*=1.-.45*open*smoothstep(.35,1.,c.y);
   diffuseColor.rgb=mix(diffuseColor.rgb,paint,open*(1.-smoothstep(1.-e,1.+e,d)));
  }
 }`
        )
        // Old varnish holds a little of whatever light there is.
        .replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*.035;\n#include <opaque_fragment>')
  }
  return { m, gaze }
}

/** A gilt moulding round an opening of w by h, mitred, with carved leaves. */
function frame(w: number, h: number, wide: number) {
  const f = new Forms()
  // Outwards from the picture, and forwards.
  const profile = [
    [-0.02, 0.05],
    [0, 0.13],
    [0.1, 0.2],
    [0.2, 0.15],
    [0.34, 0.24],
    [0.52, 0.5],
    [0.7, 0.56],
    [0.84, 0.46],
    [0.92, 0.3],
    [1, 0.26],
    [1, 0],
  ]
  const x = w / 2,
    y = h / 2
  const corners = [
    [-x, y],
    [x, y],
    [x, -y],
    [-x, -y],
  ]
  const along = 40
  corners.forEach(([ax, ay], side) => {
    const [bx, by] = corners[(side + 1) % 4]
    const long = hypot(bx - ax, by - ay)
    f.patch(
      tone.gold,
      along,
      profile.length - 1,
      (i, j): P => {
        const [out, up] = profile[j],
          d = out * wide,
          t = i / along
        const grow = (n: number, edge: number) => n + Math.sign(n) * d * edge
        // Mitre: the ends of every side run out with the profile.
        const px = grow(ax, 1) + (grow(bx, 1) - grow(ax, 1)) * t,
          py = grow(ay, 1) + (grow(by, 1) - grow(ay, 1)) * t
        const leaf = j > 3 && j < 8 ? 0.055 * Math.abs(sin((t * long * PI) / (wide * 0.62))) : 0
        return [px, py, (up + leaf) * wide]
      },
      shine.gold,
      (i, j) => [0.5, 0.95, 1.1, 0.5, 0.75, 1, 1.15, 0.95, 0.55, 0.8, 0.5][j] * (0.9 + 0.12 * cos(i * 2.3 + side))
    )
    // A boss on every corner.
    const cx = ax + Math.sign(ax) * wide * 0.6,
      cy = ay + Math.sign(ay) * wide * 0.6
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * PI * 2
      f.ball(
        tone.gold,
        cx + cos(a) * wide * 0.3,
        cy + sin(a) * wide * 0.3,
        wide * 0.52,
        wide * 0.17,
        wide * 0.17,
        wide * 0.12,
        6,
        shine.gold
      )
    }
    f.ball(tone.dark, cx, cy, wide * 0.6, wide * 0.2, wide * 0.2, wide * 0.16, 8, shine.gold)
  })
  const mesh = finished(f, 'Ramă aurită')
  return mesh
}

const local = new T.Vector3()
/** Vlad after the portrait at Ambras, in oils, `width` metres wide in a gilt
 * frame. It hangs on the plane z = 0 and faces +Z. The eyes follow whoever
 * draws the frame. */
export function voivodePortrait(width = 0.9): T.Group {
  const group = new T.Group()
  group.name = 'Portretul voievodului'
  const border = width * 0.115
  const w = width - border * 1.9,
    h = (w * picture.h) / picture.w
  const { m, gaze } = canvas()
  const oil = new T.Mesh(new T.PlaneGeometry(w, h), m)
  oil.name = 'Voievodul'
  oil.position.z = border * 0.1
  oil.receiveShadow = true
  oil.onBeforeRender = (_r, _s, camera) => {
    local.setFromMatrixPosition(camera.matrixWorld)
    oil.worldToLocal(local)
    eyes.forEach((e, n) => {
      const x = local.x - (e.x - 0.5) * w,
        y = local.y - (e.y - 0.5) * h
      const far = hypot(x, y, local.z) || 1
      gaze[n].set(
        (clamp((x / far) * 1.6, -1, 1) * glance[0] * picture.h) / picture.w,
        clamp((y / far) * 1.6, -1, 1) * glance[1]
      )
    })
  }
  group.add(oil, frame(w, h, border))
  return group
}
