import * as T from 'three'
import { stand } from '../../src/models/flora/atlas.ts'
import { grow } from '../../src/models/flora/grow.ts'
import { kindOf, kinds, traits, variants } from '../../src/models/flora/species.ts'
import { encode, expose, image, plate } from './bake.ts'

/** Renders every modelled plant from two sides for the distant cards, in the
 * same channels as the leaf sheet. Bark carries a mood below 0.24. */
export async function trees() {
  const renderer = new T.WebGLRenderer({ antialias: false })
  const load = (name: string) => image('/src/materials/' + name + '.webp')
  const uniforms = {
    map: { value: await load('flora/leaves_color') },
    relief: { value: await load('flora/leaves_normal') },
    bark: { value: await load('natural/bark_diff') },
  }
  for (const u of [uniforms.bark]) u.value.wrapS = u.value.wrapT = T.RepeatWrapping
  const make = (fragmentShader: string) =>
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
        attribute vec4 trait,grain;varying vec4 vTrait;varying vec2 vUv;varying vec3 vN,vG;varying float vZ;
        void main(){vUv=uv;vTrait=trait;
          vec4 p=viewMatrix*modelMatrix*vec4(position,1.);vZ=p.z;
          vN=normalMatrix*normal;vG=normalMatrix*grain.xyz;
          gl_Position=projectionMatrix*p;}`,
      fragmentShader:
        `varying vec4 vTrait;varying vec2 vUv;varying vec3 vN,vG;varying float vZ;uniform sampler2D map,relief,bark;\n` +
        fragmentShader,
    })
  const materials = [
    make(`void main(){
      if(vTrait.x<.5){
        float l=dot(pow(texture2D(bark,vUv).rgb,vec3(2.2)),vec3(.3,.6,.1));
        gl_FragColor=vec4(clamp(l*2.7,.12,1.)*vTrait.y*1.25,.04,vZ,1.);return;}
      vec4 s=texture2D(map,vUv);
      if(s.a<.42)discard;
      float v=(s.g-.3)/.7;
      float mood=smoothstep(.22,.78,.5+(v-.5)*.6+(vTrait.z-.5)*.75);
      gl_FragColor=vec4(s.r*(.35+.65*vTrait.y)*mix(.7,1.,s.b),s.g<.24?.04:.3+.7*mood,vZ,1.);}`),
    make(`void main(){
      vec4 s=texture2D(map,vUv);
      if(vTrait.x>.5&&s.a<.42)discard;
      vec3 n=normalize(vN);
      if(vTrait.x>.5){
        vec2 q=(texture2D(relief,vUv).xy*2.-1.)*.55;
        vec3 g=normalize(vG-n*dot(vG,n));
        n=normalize(n+cross(g,n)*q.x+g*q.y);
      }else if(!gl_FrontFacing)n=-n;
      gl_FragColor=vec4(n,1.);}`),
  ]
  const out = plate(stand.size, stand.size)
  const outlines: Record<string, [number, number][][]> = {}
  const spans: Record<string, [number, number]> = {}
  for (const species of kinds) {
    const tree = traits[species].habit === 'crown' || traits[species].habit === 'conifer'
    for (let v = 0; v < variants; v++) {
      const geometry = grow(species, v, true)
      const b = geometry.boundingBox!
      const reach = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z) * 1.02,
        height = b.max.y * 1.015
      const scene = new T.Scene()
      scene.add(new T.Mesh(geometry, materials[0]))
      const kind = kindOf(species, v)
      spans[kind] = [reach * 2, height]
      outlines[kind] = [0, 1].map((view) => {
        const camera = new T.OrthographicCamera(-reach, reach, height, 0, 0.1, 100)
        const a = (view * Math.PI) / 2
        camera.position.set(50 * Math.sin(a), 0, 50 * Math.cos(a))
        camera.lookAt(0, 0, 0)
        camera.updateMatrixWorld()
        return expose(renderer, scene, camera, materials, out, stand.cell(kind, view, tree), {
          reach: 0.075,
          strength: 1.3,
          depth: reach * 0.36,
        })
      })
    }
  }
  renderer.dispose()
  return {
    width: out.width,
    height: out.height,
    color: encode(out, 'color'),
    normal: encode(out, 'normal'),
    outlines,
    spans,
  }
}
