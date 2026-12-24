import { MathUtils, Matrix3, Matrix4, Vector3, Vector4, type PerspectiveCamera } from 'three'
import type { Actor } from '../physics.ts'

/** Integrate the camera's translation over a short exposure. Use the actual
 * body's velocity in metres per second, independent of render rate, camera
 * cuts and orbit input. The car stays stationary relative to the lens. */
export function drivingShutter() {
  const displacement = { value: new Vector4() },
    footprint = { value: new Vector3() }
  const carFromEye = { value: new Matrix4() }
  const velocity = new Vector3(),
    rotation = new Matrix3(),
    offset = new Matrix4()
  /** `floor` is the altitude of the road under the car. */
  function update(car: Actor | undefined, view: PerspectiveCamera, quality: number, floor = 0) {
    const delta = displacement.value
    if (!quality || !car || car.speed <= 9 || car.sink > 0.14) {
      delta.setScalar(0)
      return
    }
    const p = view.projectionMatrix.elements
    const exposure = 0.0064 * MathUtils.smoothstep(car.speed, 9, 28)
    rotation.setFromMatrix4(view.matrixWorldInverse)
    velocity.set(car.velocity.x, 0, car.velocity.y).applyMatrix3(rotation).multiplyScalar(exposure)
    delta.set(0.5 * p[0] * velocity.x, 0.5 * p[5] * velocity.y, velocity.z, quality)
    offset.makeTranslation(-car.x, car.sink - floor, -car.z)
    carFromEye.value.makeRotationY(-car.yaw).multiply(offset).multiply(view.matrixWorld)
    footprint.value.set(car.w * 0.5 + 0.22, car.height + 0.42, car.d * 0.5 + 0.22)
  }
  return { uniforms: { displacement, footprint, carFromEye }, update }
}

export const shutterShader = /* glsl */ `
  uniform vec4 displacement;
  uniform mat4 carFromEye;
  uniform vec3 footprint;
  uniform vec2 inverseLens;

  vec3 expose(vec3 center, vec2 uv, float d) {
    vec2 screen = uv-.5;
    float weight = smoothstep(.105,.4,length(screen));
    if(weight < .01 || d > 92. || d < .51)return center;
    // Mask the player vehicle in body space. Includes the cabin trim,
    // instruments, mirror and wheel at every chase camera angle.
    vec3 eye = vec3(screen*inverseLens,-1.)*d;
    vec3 body = (carFromEye*vec4(eye,1.)).xyz;
    if(all(lessThan(abs(body),footprint)))return center;
    vec2 trail = (displacement.xy+screen*displacement.z)
                 / max(.4,d-displacement.z);
    float pixels = length(trail/pixel);
    if(pixels<.52)return center;
    trail *= min(1.,(displacement.w>1.?14.:9.)/pixels);
    vec3 sum=center;
    float mass=1.;
    int pairs=displacement.w>1.?5:3;
    // Offset the taps per pixel. In step they print lettering several times.
    float slip=fract(52.9829189*fract(dot(floor(uv/pixel),vec2(.06711056,.00583715))));
    for(int i=1;i<=5;i++) {
      if(i>pairs)break;
      float t=(float(i)-slip)/float(pairs);
      // A closer surface must not bleed onto a more distant one.
      for(int k=0;k<2;k++){
        vec2 tap=uv+trail*(k==0?-t:t);
        float gap=abs(depth(tap)-d);
        float accept=(1.-smoothstep(.085,.29,gap/d))*(1.-t*.36);
        sum+=texture2D(image,tap).rgb*accept;
        mass+=accept;
      }
    }
    return mix(center,sum/mass,weight*smoothstep(.52,2.1,pixels));
  }
`
