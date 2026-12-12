import * as T from 'three'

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

// Small, depth-relative contact shadows under eaves, vehicles, shoes and set dressing.
// Opposing samples reject flat sloped surfaces such as the pavement.
const finishShader = /*glsl*/ `
  varying vec2 uv0;
  uniform sampler2D image,glow,zBuffer;
  uniform vec2 pixel;
  uniform float time,alert,amount,hit,indoors,details,nearClip,tape;
  float luma(vec3 x){return dot(x,vec3(.22,.69,.09));}
  float depth(vec2 p){return nearClip*550./(550.-texture2D(zBuffer,p).r*(550.-nearClip));}
  float obstacle(float center,vec2 p,vec2 v){
    float delta=center-depth(p+v*pixel);
    return smoothstep(.018,.21,delta)*(1.-smoothstep(.32,1.16,delta));
  }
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
    if(details>0. && d<57.){
      float stride=clamp(74./max(1.,d),1.75,16.);
      vec2 n=vec2(.756,.655);
      float darken=0.;
      for(int i=0;i<4;i++){
        vec2 o=n*stride*(.35+.24*float(i));
        darken+=max(0.,obstacle(d,p,o)+obstacle(d,p,-o)-.46);
        n=mat2(.707,.707,-.707,.707)*n;
      }
      c*=1.-min(.46,darken*.106);
    }
    vec3 haze=texture2D(glow,p).rgb;
    c+=amount*(.285*haze+vec3(.033,.023,.02)*luma(haze));
    float y=luma(c);
    // Retain warm light in the midtones and push the shadow hue toward cool steel.
    c=mix(vec3(y),c,.86);
    c*=mix(vec3(.83,.99,1.07),vec3(1.11,1.014,.92),smoothstep(.02,.42,y));
    c=curve(c*mix(1.13,1.19,indoors));
    c=c*.993+vec3(.003,.005,.006);
    c*=1.-.56*vign;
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
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(grain(gl_FragCoord.xy)-.5)*.021;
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
  const blur = new T.ShaderMaterial({
    ...common,
    fragmentShader: bloomShader,
    uniforms: {
      image: { value: screen.texture },
      spread: { value: new T.Vector2() },
      isolate: { value: 1 },
    },
  })
  const finish = new T.ShaderMaterial({
    ...common,
    fragmentShader: finishShader,
    uniforms: {
      image: { value: screen.texture },
      glow: { value: wide.texture },
      zBuffer: { value: screen.depthTexture },
      pixel: { value: new T.Vector2() },
      amount: { value: 1 },
      time: { value: 0 },
      alert: { value: 0 },
      hit: { value: 0 },
      indoors: { value: 0 },
      tape: { value: 0 },
      details: { value: 1 },
      nearClip: { value: 0.065 },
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
    finish.uniforms.pixel.value.set(1 / w, 1 / h)
    finish.uniforms.details.value = quality
    finish.uniforms.amount.value = quality === 0 ? 0 : 1
  }
  function show(time: number, health: number, hit: number, indoors: boolean, near: number, tape = 0) {
    finish.uniforms.nearClip.value = near
    finish.uniforms.tape.value = tape
    if (quality) {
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
  return { screen, resize, show }
}
