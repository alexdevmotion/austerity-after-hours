import * as T from 'three'
import { Batch, type Vec } from './batch.ts'

// Expand each tiny bulb in view space. Storing a metre-wide panel in
// the ordinary batch also lets the prop renderer extinguish a broken lamp
// by hiding exactly those four vertices. One draw covers the entire road.
export function glints() {
  const panel = new Batch()
  function add(at: Vec, colour: number, id?: string) {
    if (id) panel.beginProp('pole', id, 'hide')
    panel.panel(...at, 1, 1, [0, 0, 4096, 4096], colour)
    if (id) panel.endProp()
  }
  function finish(parent: T.Object3D, name: string, width: number) {
    const material = new T.ShaderMaterial({
      transparent: true,
      vertexColors: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { width: { value: width }, strength: { value: 1 } },
      vertexShader: `
        uniform float width, strength;
        varying vec2 offset;
        varying vec3 tint;
        void main(){
          offset=step(vec2(.5),uv)-.5;
          vec4 p=modelViewMatrix*vec4(position-vec3(offset,0.),1.);
          float alive=step(.01,dot(position,position));
          tint=color*strength*alive*smoothstep(.35,2.4,-p.z)*(1.-smoothstep(27.,178.,-p.z));
          p.xy+=offset*width;
          p.z+=.24;
          gl_Position=projectionMatrix*p;
        }
      `,
      fragmentShader: `
        varying vec2 offset;
        varying vec3 tint;
        void main(){
          float r=length(offset);
          float glow=.73*exp(-r*11.)+1.29*exp(-r*38.);
          gl_FragColor=vec4(tint,glow*(1.-smoothstep(.38,.5,r)));
        }
      `,
    })
    const mesh = panel.emit(parent, material, name)
    mesh.geometry.boundingSphere!.radius += width
    return (dusk: number, visible = true) => {
      material.uniforms.strength.value = 0.55 + 1.24 * dusk
      mesh.visible = visible
    }
  }
  return { add, finish }
}
