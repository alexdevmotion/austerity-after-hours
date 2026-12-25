import * as T from 'three'
import { indirectShader, resolveLight } from './indirect.ts'
import { headlamps } from './headlamps.ts'
import { drivingShutter, shutterShader } from './shutter.ts'
import { preferences } from '../preferences.ts'
import { airShader } from './air.ts'
import { shaftResolve, shaftShader } from './air-shafts.ts'
import { reflectShader, roofed, sheenShader } from './reflect.ts'

export type FilmSettings = { exposure: number; aperture: number; stock: number }

/** The sun as the light shafts see it: two shadow maps and a strength. */
export type Beams = { near: T.DirectionalLight; wide: T.DirectionalLight; strength: number }

const vertexShader = /*glsl*/ `
  varying vec2 uv0;
  void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}
`
const bloomShader = /*glsl*/ `
  uniform sampler2D image;
  varying vec2 uv0;
  uniform vec2 spread;
  uniform float isolate;
  vec3 sampleGlow(vec2 p){
    vec3 col=texture2D(image,p).rgb;
    float l=dot(col,vec3(.3,.59,.11));
    return col*mix(1.,smoothstep(.42,1.26,l),isolate);
  }
  void main(){
    vec3 col=sampleGlow(uv0)*.22703;
    col+=(sampleGlow(uv0+spread*1.3846)+sampleGlow(uv0-spread*1.3846))*.31621;
    col+=(sampleGlow(uv0+spread*3.2307)+sampleGlow(uv0-spread*3.2307))*.07027;
    gl_FragColor=vec4(col,1.);
  }`

const finishShader = /*glsl*/ `
  varying vec2 uv0;
  uniform sampler2D image,glow,zBuffer;
  uniform vec2 pixel;
  uniform vec2 focus;
  uniform float exposure,stock,gamma;
  uniform float time,alert,beam,hit,indoors,details,tape;
  uniform vec2 clipDepth;
  ${airShader}
  float luma(vec3 x){return dot(x,vec3(.22,.69,.09));}
  float depth(vec2 p){return 1./mix(clipDepth.x,clipDepth.y,texture2D(zBuffer,p).r);}
  ${shutterShader}
  vec3 defocus(vec3 sharp,vec2 uv,float z,float focal){
    float coc=focus.y*abs(1./focal-1./max(.15,z));
    float size=min(coc,6.);
    if(size<.6)return sharp;
    vec2 axis=vec2(0.,size);
    vec3 sum=sharp;
    float count=1.;
    for(int i=0;i<13;i++) {
      vec2 p=uv+axis*pixel*sqrt((float(i)+.5)/13.);
      float neighbour=depth(p);
      float nearObject=smoothstep(.0,.38,z-neighbour);
      float ownBlur=smoothstep(.3,1.3,focus.y*abs(1./focal-1./max(.15,neighbour)));
      vec3 sampleCol=texture2D(image,p).rgb;
      float w=(1.-nearObject*(1.-ownBlur))*(1.+.21*min(3.,luma(sampleCol)));
      sum+=w*sampleCol; count+=w;
      axis=mat2(-.73737,-.67549,.67549,-.73737)*axis;
    }
    return mix(sharp,sum/count,smoothstep(.6,1.7,size));
  }
  // Compress before averaging, so one bright sky pixel does not outvote the
  // branch in front of it.
  vec3 fold(vec3 c){return c/(1.+luma(c));}
  vec3 fold(vec2 p){return fold(max(texture2D(image,p).rgb,vec3(0.)));}
  vec3 unfold(vec3 c){return c/max(.02,1.-luma(c));}
  /** Edge smoothing along the local gradient, after the FXAA whitepaper. */
  vec3 smoothed(vec3 sharp,vec2 p){
    float nw=luma(fold(p-pixel)),se=luma(fold(p+pixel));
    float ne=luma(fold(p+vec2(pixel.x,-pixel.y))),sw=luma(fold(p+vec2(-pixel.x,pixel.y)));
    float m=luma(fold(sharp));
    float low=min(m,min(min(nw,ne),min(sw,se))),high=max(m,max(max(nw,ne),max(sw,se)));
    if(high-low<max(.012,high*.1))return sharp;
    vec2 along=vec2(sw+se-nw-ne,nw+sw-ne-se);
    float reduce=max((nw+ne+sw+se)*.03125,.0078);
    along=clamp(along/(min(abs(along.x),abs(along.y))+reduce),-8.,8.)*pixel;
    vec3 near=.5*(fold(p-along*.12)+fold(p+along*.12));
    vec3 wide=near*.5+.25*(fold(p-along*.5)+fold(p+along*.5));
    float l=luma(wide);
    // Lettering has no long edges. Leave most of it alone.
    vec2 run=abs(along/pixel);
    return mix(sharp,unfold(l<low||l>high?near:wide),smoothstep(.5,5.,max(run.x,run.y)));
  }
  ${resolveLight}
  ${sheenShader}
  ${shaftResolve}
  float grain(vec2 p){
    return fract(52.982*.01*100.*fract(dot(p,vec2(.06711056,.00583715)) + time*11.727));
  }
  vec3 curve(vec3 x) {
    // Contrast in stops around middle grey, then a long shoulder. The small
    // lift keeps detail in charcoal clothing, a softer contrast keeps faces in
    // rooms and streets that have little light to begin with.
    float dim=max(indoors,.6*airCool.w);
    x=.18*pow(max(x,vec3(0.))*5.5556+.002,vec3(1.26-.13*dim));
    return x*(1.71*x+.86)/(x*(1.65*x+1.06)+.73);
  }
  // Autumn stock. Foliage leans to olive, the sky loses its postcard blue,
  // shadows are cool and highlights carry the sun.
  vec3 grade(vec3 c) {
    float green=max(0.,c.g-max(c.r,c.b));
    float blue=max(0.,c.b-max(c.r,c.g));
    // Sky blue holds plenty of green and turns to slate. Painted blue stays.
    float open=smoothstep(.45,.75,c.g/max(.001,c.b));
    c+=green*vec3(.2,-.3,.02)+blue*vec3(.12+.45*open,.07,-.3);
    float y=luma(c);
    c=max(mix(vec3(y),c,mix(.98,1.17,smoothstep(.01,.3,y))),0.);
    return c*mix(vec3(.93,.99,1.06),vec3(1.08,1.01,.91),smoothstep(.015,.5,y));
  }
  void main(){
    vec2 p=uv0;
    float tracking=0.;
    if(tape>0.){
      // 25 fields/s, horizontal sync wobble and an intermittent tracking
      // fault near the bottom edge. Keep steering and the HUD legible.
      float field=floor(time*25.);
      float row=floor(p.y*288.);
      float error=grain(vec2(row,field))-.5;
      float band=abs(fract(p.y+.067*time)-.5);
      tracking=(1.-smoothstep(.004,.033,band))*.68+1.-smoothstep(.0,.04,p.y);
      p.x+=tape*(.00085*sin(row*.08+field*.44)+error*(.0017+.021*tracking));
      p.y+=tape*(grain(vec2(17.,field))-.5)*.0011;
    }
    vec2 corner=p-.5;
    float vign=dot(corner,corner);
    vec4 here=texture2D(image,p);
    vec3 c=smoothed(here.rgb,p);
    float d=depth(p);
    if(displacement.w>0.)c=expose(c,p,d);
    if(details>0. && focus.x!=0.){
      float focal=focus.x<0.?depth(vec2(.5,.5)):focus.x;
      c=defocus(c,p,d,focal);
    }
    if(details>0.){
      if(d<68.)c=lit(c,p,d);
      if(here.a<.985)c=glossy(c,p,d);
      if(beam>0.)c=max(c+beams(p,d),vec3(0.));
      // Red reaches further through the film base than blue does.
      vec3 halo=texture2D(glow,p).rgb;
      c+=halo*vec3(.25,.205,.18)+luma(halo)*vec3(.062,.02,.006);
    }else c=sheen(c,here.a,p,d);
    c=curve(grade(c*exposure)*mix(1.27,1.2,indoors));
    c=c*.992+vec3(.0025,.004,.0055);
    c*=1.-.46*vign;
    c+=hit*vec3(.53,.04,.019)*smoothstep(.065,.48,vign);
    c+=alert*vec3(.20,.007,.003)*smoothstep(.21,.41,vign);
    if(tape>0.){
      vec2 bleed=vec2(.0036+.006*tracking,0.);
      vec3 split=vec3(texture2D(image,p+bleed).r,texture2D(image,p).g,texture2D(image,p-bleed*1.6).b);
      vec3 leaked=curve(split);
      float streak=.5+.5*sin(p.y*1809.5574);
      float snow=grain(vec2(floor(p.x*490.),floor(p.y*288.)))-.5;
      vec3 tv=mix(c,leaked,.36);
      tv=mix(vec3(luma(tv)),tv,.75)*vec3(1.13,1.01,.92)+vec3(.023,.018,.036);
      tv*=.78+.22*streak;
      tv+=snow*(.033+.21*tracking)+tracking*.057;
      c=mix(c,max(tv,vec3(0.)),tape);
    }
    if(stock==1.){
      float silver=clamp(dot(c,vec3(.32,.55,.13))*1.053-.009,0.,1.);
      c=silver*vec3(1.,.992,.961)+.003;
    }
    if(stock==2.)c=mix(vec3(luma(c)),c,1.24)*vec3(.933,1.011,1.146)+vec3(.009,.001,.012);
    gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(gamma)),1.);
    #include <colorspace_fragment>
    // Silver grain sits in the midtones. The rest only hides banding.
    float tone=luma(gl_FragColor.rgb);
    gl_FragColor.rgb+=(grain(gl_FragCoord.xy)-.5)*(.012+.05*tone*(1.-tone));
  }
`

export function film(renderer: T.WebGLRenderer, grain: T.Texture) {
  const half =
    renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')
  const type = half ? T.HalfFloatType : T.UnsignedByteType
  const screen = new T.WebGLRenderTarget(1, 1, { type, depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType) })
  const low = new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false }),
    wide = low.clone()
  const camera = new T.Camera()
  const common = { depthWrite: false, depthTest: false, vertexShader }
  const bounce = new T.WebGLRenderTarget(1, 1, {
    type,
    depthBuffer: false,
    magFilter: T.NearestFilter,
    minFilter: T.NearestFilter,
  })
  const clipDepth = { value: new T.Vector2() }
  const lamps = headlamps()
  const indirect = new T.ShaderMaterial({
    ...common,
    fragmentShader: indirectShader,
    uniforms: {
      ...lamps.uniforms,
      image: { value: screen.texture },
      zBuffer: { value: screen.depthTexture },
      pixel: { value: new T.Vector2() },
      scale: { value: new T.Vector2() },
      clipDepth,
      details: { value: 1 },
    },
  })
  // Where the lens stands and looks, for passes that work in world space.
  const eyeRotation = { value: new T.Matrix3() },
    eyeAt = { value: new T.Vector3() },
    scale = indirect.uniforms.scale,
    enclosed = { value: 0 }
  const mirrored = bounce.clone()
  const reflect = new T.ShaderMaterial({
    ...common,
    fragmentShader: reflectShader,
    uniforms: {
      image: { value: screen.texture },
      zBuffer: { value: screen.depthTexture },
      grain: { value: grain },
      pixel: indirect.uniforms.pixel,
      details: indirect.uniforms.details,
      indoors: enclosed,
      roofed,
      scale,
      clipDepth,
      eyeRotation,
      eyeAt,
    },
  })
  const beam = { value: 0 }
  const rays = low.clone()
  const shafts = new T.ShaderMaterial({
    ...common,
    fragmentShader: shaftShader,
    uniforms: {
      zBuffer: { value: screen.depthTexture },
      nearShade: { value: null },
      wideShade: { value: null },
      nearMatrix: { value: null },
      wideMatrix: { value: null },
      wideWeight: { value: 0 },
      details: indirect.uniforms.details,
      scale,
      clipDepth,
      beam,
      eyeRotation,
      eyeAt,
    },
  })
  const blur = new T.ShaderMaterial({
    ...common,
    fragmentShader: bloomShader,
    uniforms: {
      image: { value: screen.texture },
      spread: { value: new T.Vector2() },
      isolate: { value: 1 },
    },
  })
  const shutter = drivingShutter()
  const finish = new T.ShaderMaterial({
    ...common,
    fragmentShader: finishShader,
    uniforms: {
      image: { value: screen.texture },
      glow: { value: wide.texture },
      ...shutter.uniforms,
      inverseLens: { value: new T.Vector2() },
      indirect: { value: bounce.texture },
      mirrored: { value: mirrored.texture },
      shafts: { value: rays.texture },
      shaftStep: { value: new T.Vector2() },
      halfStep: { value: new T.Vector2() },
      eyeRotation,
      zBuffer: { value: screen.depthTexture },
      pixel: { value: new T.Vector2() },
      focus: { value: new T.Vector2() },
      exposure: { value: 1 },
      stock: { value: 0 },
      gamma: { value: 1 },
      beam,
      time: { value: 0 },
      alert: { value: 0 },
      hit: { value: 0 },
      indoors: enclosed,
      roofed,
      tape: { value: 0 },
      details: { value: 1 },
      clipDepth,
    },
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const quad = new T.Mesh(geo, blur)
  quad.frustumCulled = false
  let quality = 1
  function resize(w: number, h: number, mode: number) {
    quality = mode
    const samples = quality === 2 ? Math.min(renderer.capabilities.maxSamples, 4) : 0
    if (screen.samples !== samples) {
      screen.dispose()
      screen.samples = samples
    }
    screen.setSize(w, h)
    const div = quality === 2 ? 3 : 4
    low.setSize(Math.ceil(w / div), Math.ceil(h / div))
    wide.setSize(low.width, low.height)
    rays.setSize(mode ? low.width : 1, mode ? low.height : 1)
    finish.uniforms.shaftStep.value.set(1 / rays.width, 1 / rays.height)
    for (const target of [bounce, mirrored])
      target.setSize(mode ? Math.ceil(w / 2) : 1, mode ? Math.ceil(h / 2) : 1)
    finish.uniforms.halfStep.value.set(1 / bounce.width, 1 / bounce.height)
    indirect.uniforms.details.value = quality
    indirect.uniforms.pixel.value.set(1 / w, 1 / h)
    finish.uniforms.pixel.value.set(1 / w, 1 / h)
    finish.uniforms.details.value = quality
  }
  function pass(material: T.ShaderMaterial, target: T.WebGLRenderTarget | null) {
    quad.material = material
    renderer.setRenderTarget(target)
    renderer.render(quad, camera)
  }
  /** `day` is left out behind closed doors and at night. */
  function show(
    time: number,
    health: number,
    hit: number,
    indoors: boolean,
    view: T.PerspectiveCamera,
    day?: Beams,
    tape = 0,
    photo?: FilmSettings
  ) {
    const focus = view.focus
    const lens = finish.uniforms
    const projection = view.projectionMatrix.elements
    lens.inverseLens.value.set(2 / projection[0], 2 / projection[5])
    clipDepth.value.set(1 / view.near, 1 / view.far)
    lens.exposure.value = photo?.exposure ?? 1
    lens.stock.value = photo?.stock ?? 0
    // Lift or lower the midtones. Black and white stay where they are.
    lens.gamma.value = 1 / preferences.brightness
    lens.focus.value.set(focus, ((photo?.aperture ?? 15) * screen.height) / 720)
    lens.tape.value = tape
    enclosed.value = indoors ? 1 : 0
    eyeRotation.value.setFromMatrix4(view.matrixWorld)
    eyeAt.value.setFromMatrixPosition(view.matrixWorld)
    beam.value = 0
    if (quality) {
      scale.value.set(1 / projection[0], 1 / projection[5])
      pass(indirect, bounce)
      pass(reflect, mirrored)
      const near = day?.near.shadow.map?.depthTexture
      if (day && near && day.strength > 0.01) {
        const far = day.wide.shadow
        const u = shafts.uniforms
        beam.value = day.strength
        u.nearShade.value = near
        u.nearMatrix.value = day.near.shadow.matrix
        // One sampler type needs one kind of texture, also before the wide
        // map has been drawn for the first time.
        u.wideShade.value = far.map?.depthTexture ?? near
        u.wideMatrix.value = far.matrix
        u.wideWeight.value = far.map ? far.intensity : 0
        pass(shafts, rays)
      }
      blur.uniforms.image.value = screen.texture
      blur.uniforms.spread.value.set(1.1 / low.width, 0)
      blur.uniforms.isolate.value = 1
      pass(blur, low)
      blur.uniforms.image.value = low.texture
      blur.uniforms.spread.value.set(0, 1.1 / low.height)
      blur.uniforms.isolate.value = 0
      pass(blur, wide)
    }
    lens.time.value = time
    lens.hit.value = hit
    lens.alert.value = Math.max(0, 1 - health / 38) * (0.72 + 0.28 * Math.sin(time * 5))
    pass(finish, null)
  }
  return { screen, resize, show, lamps, shutter }
}
