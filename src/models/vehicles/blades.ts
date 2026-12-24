import * as T from 'three'
import { bodyOf, Estafette } from '../../fleet.ts'
import { black, iron, tube, type Coach, type Surface } from './fabrication.ts'
import type { P } from '../forms.ts'
import type { Profile } from './profiles.ts'

type Pattern = { left: number; right: number; reach: number; arc: number }
export type BladeFrame = {
  pivots: T.Vector4
  axis: T.Vector4
  bow: T.Vector3
}
const shapes = new Map<number, BladeFrame>(),
  measured = new Map<number, BladeFrame>()
/** The glass a style wears now: the measured one as soon as there is one. */
export const windscreen = (style: number) => measured.get(style) ?? shapes.get(bodyOf(style))

// On the forward-control D6 the windscreen stops below the roof cap.
export const postalGlass = { shoulder: 1.135, top: 1.816 }
export function passengerPattern(p: Profile, single: boolean) {
  const base = p.style === Estafette ? postalGlass.shoulder : p.belt(p.frontGlass)
  const height = (p.style === Estafette ? postalGlass.top : p.eave) - base
  const rake = p.header - p.frontGlass
  const reach = Math.min(p.roofHalf - 0.039, Math.hypot(height, rake) - 0.071)
  return {
    base,
    height,
    rake,
    left: single ? 0 : -reach,
    right: single ? 0 : 0.007,
    reach,
    arc: single ? 2.838 : 1.425,
  }
}

/** Measure the rake and curvature from the same press that builds the glass.
 * The two parked arms stay in the steel batch. Finishes -1 and -1.25 select
 * their separate shafts in the vertex shader. Geometry is shared whether the
 * car is parked, in traffic or being driven. */
export function exteriorBlades(f: Coach, style: number, glass: Surface, pattern: Pattern, baked = false) {
  const { left, right, reach, arc } = pattern
  const bottom = glass(0.5, 0),
    top = glass(0.5, 1),
    edge = glass(1, 0),
    middle = glass(0.5, 0.5)
  const rake = Math.atan2(top[2] - bottom[2], top[1] - bottom[1])
  const c = Math.cos(rake),
    s = Math.sin(rake)
  const length = Math.hypot(top[2] - bottom[2], top[1] - bottom[1])
  const relief = (point: P) => (point[1] - bottom[1]) * s - (point[2] - bottom[2]) * c
  const side = relief(edge) / edge[0] ** 2,
    rise = (4 * relief(middle)) / length ** 2
  const y = bottom[1] + 0.009,
    z = bottom[2] - 0.011
  ;(baked ? measured : shapes).set(style, {
    pivots: new T.Vector4(left, right, y, z),
    axis: new T.Vector4(c, s, reach, arc),
    bow: new T.Vector3(side, rise, length),
  })

  const dir = Math.sign(arc)
  for (const shaft of left === right ? [left] : [left, right]) {
    const coat = shaft === left ? -1 : -1.25
    const at = (u: number, v: number, offset = 0): P => {
      const x = shaft + dir * u
      const d = offset + side * x * x + rise * v * (length - v)
      return [x, y + c * v + s * d, z + s * v - c * d]
    }
    const mid = reach * 0.539
    const h = dir < 0 ? 0.089 : 0.046
    f.rod(iron, at(0, 0), at(mid, h + 0.01, 0.022), 0.008, f.detailed ? 6 : 4, coat)
    const n = f.detailed ? 7 : 3
    tube(
      f,
      black,
      Array.from({ length: n + 1 }, (_, i) => at(0.052 + ((reach - 0.052) * i) / n, h + (0.018 * i) / n, 0.003)),
      0.0075,
      coat,
      5
    )
    if (f.detailed) {
      f.rod(black, at(0, 0, -0.015), at(0, 0, 0.013), 0.016, 7, coat)
      for (const dir of [-1, 1])
        f.rod(
          iron,
          at(mid, h + 0.01, 0.022),
          at(mid + dir * reach * 0.256, h + 0.01 + dir * 0.004, 0.005),
          0.0049,
          5,
          coat
        )
    }
  }
}

export const bladePose = /* glsl */ `
uniform vec4 shafts, bladeRotation;
uniform vec3 curve;
vec3 swingBlade(vec3 p) {
  vec2 slope = bladeRotation.xy;
  vec2 towards = vec2(slope.y,-slope.x);
  float horizontal = finish < -1.125 ? shafts.y : shafts.x;
  vec2 origin = vec2(p.x, dot(p.yz-shafts.zw,slope));
  vec2 arm = origin - vec2(horizontal,0.);
  vec2 swept = vec2(horizontal,0.) + mat2(bladeRotation.z,bladeRotation.w,-bladeRotation.w,bladeRotation.z) * arm;
  float x = curve.x*(swept.x*swept.x-origin.x*origin.x);
  float y = curve.y*(swept.y-origin.y)*(curve.z-origin.y-swept.y);
  return vec3(swept.x,p.yz+slope*(swept.y-origin.y)+towards*(x+y));
}
`

// Two passages per cycle. The glass gradually picks up water again after
// the rubber has passed, including during the pause at the bottom of the arc.
export const bladeFilm = /* glsl */ `
uniform vec4 screenArea, screenAxis;
float bladeTrail(float x, float y, float stroke) {
  vec2 delta = vec2(sign(stroke)*x,y)/screenAxis.z;
  float a = atan(delta.y,delta.x)-.092;
  if(a<0. || a>abs(stroke) || dot(delta,delta)>1.) return 1.;
  float outward = acos(clamp(1.-2.*a/abs(stroke),-1.,1.))*.165521;
  float t = mod(weather.x,2.4);
  float age = min(mod(t-outward,2.4),mod(t-(1.04-outward),2.4));
  return .09+.91*smoothstep(.058,1.55,age);
}
float remainingWater(vec3 p) {
  float depth = dot(p.yz-screenArea.zw,vec2(screenAxis.y,-screenAxis.x));
  if(abs(depth)>.132 || screenAxis.z<.1) return 1.;
  float y = dot(p.yz-screenArea.zw,screenAxis.xy);
  return min(bladeTrail(p.x-screenArea.x,y,screenAxis.w),bladeTrail(p.x-screenArea.y,y,screenAxis.w));
}
`
