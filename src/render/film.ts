import * as T from 'three'
import { indirectShader, resolveLight } from './indirect.ts'
import { headlamps } from './headlamps.ts'
import { drivingShutter, shutterShader } from './shutter.ts'
import { preferences } from '../preferences.ts'

export type FilmSettings = { exposure: number; aperture: number; stock: number }

const vertexShader = /*glsl*/ `
  varying vec2 uv0;
  void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}
`
const bloomShader = /*glsl*/ `
  uniform sampler2D image;
  varying vec2 uv0;
  uniform vec2 spread;
  uniform float isolate;
  uniform sampler2D zBuffer;
  uniform vec4 sun;
  float shafts(){
    // The alpha plane of the second, low-resolution bloom pass is free.
    // Integrate the visible sky toward the disc. A roof, a passing lorry
    // and even the fingers of the plane trees cut the beam in screen space.
    vec2 delta=sun.xy-uv0;
    float radial=length(vec2(delta.x*sun.w,delta.y));
    if(sun.z==0. || isolate>0. || radial>.8)return 0.;
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float visible=0.;
    for(int i=0;i<18;i++){
      float step=(float(i)+jitter)/18.;
      vec2 p=uv0+delta*(1.-step*step);
      float open=smoothstep(.999976,.999996,texture2D(zBuffer,p).r);
      visible+=open*(1.-step*.63);
    }
    return visible*(sun.z/12.62)*exp2(-radial*6.37)*(1.-smoothstep(.59,.8,radial));
  }
  vec3 sampleGlow(vec2 p){
    vec3 col=texture2D(image,p).rgb;
    float l=dot(col,vec3(.3,.59,.11));
    return col*mix(1.,smoothstep(.42,1.26,l),isolate);
  }
  void main(){
    vec3 col=sampleGlow(uv0)*.22703;
    col+=(sampleGlow(uv0+spread*1.3846)+sampleGlow(uv0-spread*1.3846))*.31621;
    col+=(sampleGlow(uv0+spread*3.2307)+sampleGlow(uv0-spread*3.2307))*.07027;
    gl_FragColor=vec4(col,shafts());
  }`

const finishShader = /*glsl*/ `
  varying vec2 uv0;
  uniform sampler2D image,glow,zBuffer;
  uniform vec2 pixel;
  uniform vec2 focus;
  uniform float exposure,stock,gamma;
  uniform float time,alert,amount,hit,indoors,details,tape;
  uniform vec2 clipDepth;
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
  ${resolveLight}
  float grain(vec2 p){
    return fract(52.982*.01*100.*fract(dot(p,vec2(.06711056,.00583715)) + time*11.727));
  }
  vec3 curve(vec3 x) {
    // Smooth shoulder with enough toe to keep detail in charcoal clothing.
    x=max(vec3(.0),x-.003);
    return x*(1.71*x+.86)/(x*(1.65*x+1.06)+.73);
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
    vec3 c=texture2D(image,p).rgb;
    vec3 l=texture2D(image,p-vec2(pixel.x,0.)).rgb;
    vec3 r=texture2D(image,p+vec2(pixel.x,0.)).rgb;
    vec3 t=texture2D(image,p+vec2(0.,pixel.y)).rgb;
    vec3 b=texture2D(image,p-vec2(0.,pixel.y)).rgb;
    vec2 edge=vec2(luma(t)-luma(b),luma(l)-luma(r));
    float diff=length(edge);
    vec2 tap=pixel*edge/max(diff,.0001)*.52;
    vec3 average=(texture2D(image,p+tap).rgb+texture2D(image,p-tap).rgb)*.5;
    c=mix(c,average,smoothstep(.048,.25,diff)*.83);
    float d=depth(p);
    if(displacement.w>0.)c=expose(c,p,d);
    if(details>0. && focus.x!=0.){
      float focal=focus.x<0.?depth(vec2(.5,.5)):focus.x;
      c=defocus(c,p,d,focal);
    }
    if(details>0. && d<68.)c=lit(c,p,d);
    vec4 mist=texture2D(glow,p);
    vec3 haze=mist.rgb;
    c+=amount*(.243*haze+vec3(.033,.023,.02)*luma(haze));
    c+=amount*mist.a*vec3(.257,.134,.061)*(.51+.49*smoothstep(0.,7.,d));
    c*=exposure;
    float y=luma(c);
    // Retain warm light in the midtones and push the shadow hue toward cool steel.
    c=max(mix(vec3(y),c,1.16),0.);
    c*=mix(vec3(.9,.98,1.03),vec3(1.14,1.015,.89),smoothstep(.02,.42,y));
    c=curve(c*mix(1.13,1.19,indoors));
    c=c*.993+vec3(.003,.005,.006);
    c*=1.-.34*vign;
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
    gl_FragColor.rgb+=(grain(gl_FragCoord.xy)-.5)*.017;
  }
`

export function film(renderer: T.WebGLRenderer) {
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
  const blur = new T.ShaderMaterial({
    ...common,
    fragmentShader: bloomShader,
    uniforms: {
      image: { value: screen.texture },
      spread: { value: new T.Vector2() },
      isolate: { value: 1 },
      zBuffer: { value: screen.depthTexture },
      sun: { value: new T.Vector4() },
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
      halfStep: { value: new T.Vector2() },
      zBuffer: { value: screen.depthTexture },
      pixel: { value: new T.Vector2() },
      focus: { value: new T.Vector2() },
      exposure: { value: 1 },
      stock: { value: 0 },
      gamma: { value: 1 },
      amount: { value: 1 },
      time: { value: 0 },
      alert: { value: 0 },
      hit: { value: 0 },
      indoors: { value: 0 },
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
    bounce.setSize(mode ? Math.ceil(w / 2) : 1, mode ? Math.ceil(h / 2) : 1)
    finish.uniforms.halfStep.value.set(1 / bounce.width, 1 / bounce.height)
    indirect.uniforms.details.value = quality
    indirect.uniforms.pixel.value.set(1 / w, 1 / h)
    finish.uniforms.pixel.value.set(1 / w, 1 / h)
    finish.uniforms.details.value = quality
    finish.uniforms.amount.value = quality === 0 ? 0 : 1
  }
  const projected = new T.Vector3()
  function show(
    time: number,
    health: number,
    hit: number,
    indoors: boolean,
    view: T.PerspectiveCamera,
    solarDir: T.Vector3,
    light: number,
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
    const sun = blur.uniforms.sun.value
    sun.z = 0
    if (quality && light > 0 && !indoors) {
      projected.copy(solarDir).transformDirection(view.matrixWorldInverse)
      if (projected.z < -0.22) {
        projected.applyMatrix4(view.projectionMatrix)
        const border = Math.max(Math.abs(projected.x), Math.abs(projected.y))
        const fade = 1 - T.MathUtils.smoothstep(border, 0.81, 1)
        sun.set(0.5 + 0.5 * projected.x, 0.5 + 0.5 * projected.y, light * fade, view.aspect)
      }
    }
    finish.uniforms.tape.value = tape
    if (quality) {
      quad.material = indirect
      const projection = view.projectionMatrix.elements
      indirect.uniforms.scale.value.set(1 / projection[0], 1 / projection[5])
      renderer.setRenderTarget(bounce)
      renderer.render(quad, camera)
      quad.material = blur
      blur.uniforms.image.value = screen.texture
      blur.uniforms.spread.value.set(1.1 / low.width, 0)
      blur.uniforms.isolate.value = 1
      renderer.setRenderTarget(low)
      renderer.render(quad, camera)
      blur.uniforms.image.value = low.texture
      blur.uniforms.spread.value.set(0, 1.1 / low.height)
      blur.uniforms.isolate.value = 0
      renderer.setRenderTarget(wide)
      renderer.render(quad, camera)
    }
    quad.material = finish
    finish.uniforms.time.value = time
    finish.uniforms.hit.value = hit
    finish.uniforms.alert.value = Math.max(0, 1 - health / 38) * (0.72 + 0.28 * Math.sin(time * 5))
    finish.uniforms.indoors.value = indoors ? 1 : 0
    renderer.setRenderTarget(null)
    renderer.render(quad, camera)
  }
  return { screen, resize, show, lamps, shutter }
}
