import { groundY } from './carpati/grade.ts'
import { coverTunnel } from '../life/weather.ts'
import * as T from 'three'
import { airShader } from './air.ts'
import { rainfall } from '../life/weather.ts'
import { footImpressions, type Walker } from './life/footprints.ts'
import { flurries } from './life/flurries.ts'
import { type Simulation } from '../simulation.ts'
import { type Fire } from '../atmosphere.ts'
import { distance, inLobby, local } from '../world.ts'
import { type Sound } from '../audio.ts'

// The plume is made of separate rising, wind-drifted volumes. Advecting
// their turbulence with their age avoids sliding a single sheet over a building.
function plume(scene: T.Scene, noise: T.Texture, smoke: boolean) {
  const limit = 72,
    groups = smoke ? 11 : 3
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: smoke ? T.NormalBlending : T.AdditiveBlending,
      defines: smoke ? { SMOKE: 1 } : {},
      uniforms: { time: { value: 0 }, noiseMap: { value: noise } },
      vertexShader: /*glsl*/ `
      varying vec2 uv0;
      varying vec4 params;
      varying float range;
      varying vec3 ray;
      uniform float time;
      void main(){
        vec4 source=instanceMatrix[3];
        float s=instanceMatrix[0].x;
        float id=instanceMatrix[1].y;
        float seed=source.x*.394+source.z*.243+id*11.932;
        float age=fract(id+time*(.16/(.42+s*.52)));
        vec3 p=source.xyz;
        vec2 size;
        #ifdef SMOKE
          float height=s*(s<1.?5.1:12.)*age;
          p.x+=s*.31*sin(seed+age*7.)+.135*height+.016*height*height;
          p.z+=s*.32*cos(seed+age*4.)+.11*height;
          p.y+=height+s*.9;
          size=vec2(1.,1.24)*(s*(1.15+age*4.85)+height*.16);
        #else
          float spread=.29*s;
          p.x+=spread*sin(seed*2.);
          p.z+=spread*cos(seed*2.);
          p.y+=s*.84;
          size=vec2(1.32,2.24)*s;
        #endif
        vec4 centre=viewMatrix*vec4(p,1.);
        range=length(centre.xyz);
        ray=p-cameraPosition;
        centre.xy+=position.xy*size;
        gl_Position=projectionMatrix*centre;
        uv0=uv;
        params=vec4(age,seed,s,source.w);
      }
    `,
      fragmentShader: /*glsl*/ `
      varying vec2 uv0;varying vec4 params;varying float range;
      uniform float time;
      uniform sampler2D noiseMap;
      varying vec3 ray;
      ${airShader}
      float octave(vec2 v){
        return texture2D(noiseMap,v*.001953125).r*.52+
          texture2D(noiseMap,v*.0041).g*.28+
          texture2D(noiseMap,v*.0091).b*.14+
          texture2D(noiseMap,v*.0184).g*.06;
      }
      void main(){
        vec2 q=uv0-.5;
        float seed=params.y;
        float age=params.x;
        float visibility=(1.-smoothstep(74.,225.,range))*smoothstep(.4,2.,range);
        #ifdef SMOKE
          float n=octave(q*(6.+5.*age)+vec2(seed+age*3.,seed-time*.63));
          float d=length(q)*2.;
          float fade=(1.-smoothstep(.55,1.,age))*smoothstep(.01,.13,age);
          float detail=smoothstep(.04,.79,.78-d+(n-.38)*1.57);
          vec3 plume=mix(vec3(.016,.017,.018),vec3(.143,.132,.122),n*n+age*.6);
          plume+=vec3(.32,.08,.019)*pow(max(0.,1.-age*3.1),2.)*(1.-uv0.y);
          plume=inAir(plume,ray,.8,320.);
          gl_FragColor=vec4(plume,.83*detail*fade*visibility*(1.-smoothstep(.8,1.,d)));
        #else
          float y=uv0.y;
          float shift=time*3.38+seed;
          float wav=octave(vec2(q.x*4.+seed,y*4.-shift));
          float x=q.x+(wav-.45)*y*.86;
          float n=octave(vec2(x*9.+seed,y*6.-shift*2.7));
          float core=(n*.69+wav*.56)-abs(x)*1.31-y*.95;
          float fire=smoothstep(.012,.14,core);
          float fade=(1.-smoothstep(.29,.49,abs(q.x)))*smoothstep(.034,.15,y)*(1.-smoothstep(.68,.99,y));
          vec3 color=mix(vec3(1.33,.048,.002),vec3(3.43,.68,.018),smoothstep(.08,.33,core));
          color+=vec3(.55,1.08,.31)*smoothstep(.27,.53,core);
          gl_FragColor=vec4(color,(fire*.9+.09*exp(-dot(q,q)*8.))*fade*visibility);
        #endif
        #include <colorspace_fragment>
      }
    `,
    }),
    limit * groups
  )
  mesh.frustumCulled = false
  mesh.renderOrder = smoke ? 13 : 14
  mesh.count = 0
  mesh.name = smoke ? 'Chimneys' : 'Street fires'
  scene.add(mesh)
  const matrix = new T.Matrix4()
  return (time: number, sources: Fire[], g: Simulation) => {
    mesh.material.uniforms.time.value = time
    mesh.count = 0
    const emit = (x: number, y: number, z: number, scale: number) => {
      for (let j = 0; j < groups; j++) {
        matrix.makeScale(scale, (j + 0.12) / groups, 1)
        matrix.setPosition(x, y, z)
        mesh.setMatrixAt(mesh.count++, matrix)
      }
    }
    for (const f of sources) {
      if (distance(g.player, f) > 218) continue
      emit(f.x, f.size < 1 ? 0.86 : 0.31, f.z, f.size)
    }
    if (smoke) {
      for (const a of [g.dacia, ...(g.traffic?.engines ?? [])]) {
        if (!a.active || a.hp > 68 || distance(a, g.player) > 45) continue
        const bonnet = local(a, 0, -a.d * (a.height > 2.6 ? 0.46 : 0.31))
        emit(bonnet.x, groundY(bonnet) + a.height * 0.49, bonnet.z, 0.28 + (68 - a.hp) * 0.009)
      }
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}

function embers(scene: T.Scene, sources: Fire[]) {
  const locations: number[] = [],
    random: number[] = []
  for (const fire of sources)
    for (let i = 0; i < 60; i++) {
      locations.push(fire.x, 0.68, fire.z)
      random.push(Math.random(), Math.random(), Math.random(), fire.size)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(locations, 3))
  geo.setAttribute('seed', new T.Float32BufferAttribute(random, 4))
  const points = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { time: { value: 0 } },
      vertexShader: /*glsl*/ `
      uniform float time;
      attribute vec4 seed;
      varying float opacity;
      void main(){
        float age=fract(seed.y+time*(.28+seed.z*.65));
        float a=seed.x*36.+age*4.;
        vec3 p=position;
        p+=seed.w*vec3(sin(a)*(.16+.48*age)+.41*age*age,age*3.63+.14,cos(a)*(.27+.5*age));
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(23./max(.1,-v.z),1.,4.);
        opacity=(1.-age)*(1.-smoothstep(28.,94.,-v.z))*(.5+.45*sin(time*12.+seed.x*611.));
      }`,
      fragmentShader: /*glsl*/ `
      varying float opacity;
      void main(){gl_FragColor=vec4(3.7,1.26,.105,opacity*(1.-smoothstep(.03,.46,length(gl_PointCoord-.5))));}
    `,
    })
  )
  points.frustumCulled = false
  points.renderOrder = 15
  scene.add(points)
  return points
}

function drizzle(scene: T.Scene) {
  const geo = new T.BufferGeometry(),
    lines = []
  for (let i = 0; i < 1390; i++) {
    const x = Math.random(),
      y = Math.random(),
      z = Math.random()
    lines.push(x, y, z, x, y, z)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(lines, 3))
  const mesh = new T.LineSegments(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 }, level: { value: 1 } },
      vertexShader: /*glsl*/ `
      uniform float time,level; varying float alpha; varying vec3 shine;
      ${airShader}
      void main(){
        float end=mod(float(gl_VertexID),2.);
        vec3 p=position*vec3(30.,16.,30.);
        p.xz+=time*vec2(2.4,.9);
        p.xz=mod(p.xz-cameraPosition.xz+15.,30.)-15.+cameraPosition.xz;
        p.y=mod(p.y-time*16.,16.)+max(0.,cameraPosition.y-6.);
        p+=end*vec3(.034,-.24,.014);
        vec4 v=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        // Drops bend the sky into the lens, most of all from beside the sun.
        float through=airPhase(dot(normalize(p-cameraPosition),airSun.xyz));
        shine=(airTint.rgb+airCool.rgb)*1.05+airGlow.rgb*(.2+2.4*through)+airCool.w*vec3(.16,.15,.14);
        alpha=level*(.048+.073*position.x)*smoothstep(.9,4.,-v.z)*(1.-smoothstep(8.,16.,-v.z))*(1.-end*.62);
        // Keep the outside rain visible through the portal before entry.
        if(abs(p.x-(${coverTunnel.x.toFixed(2)}))<${coverTunnel.width} && p.z<${coverTunnel.start.toFixed(2)} && p.z>${coverTunnel.end.toFixed(2)})alpha=0.;
      }`,
      fragmentShader:
        'varying float alpha; varying vec3 shine; void main(){gl_FragColor=vec4(shine*vec3(.93,1.,1.06),alpha);}',
    })
  )
  mesh.renderOrder = 16
  mesh.frustumCulled = false
  scene.add(mesh)
  return mesh
}

export function weather(scene: T.Scene, grain: T.Texture, sources: Fire[], audio: Sound, walker: Walker) {
  const smoke = plume(scene, grain, true),
    flame = plume(scene, grain, false)
  const snow = flurries(scene)
  const boots = footImpressions(scene, walker)
  const sparks = embers(scene, sources),
    rain = drizzle(scene)
  let next = 19.5,
    flash = -1,
    lastTime = 0
  return (g: Simulation) => {
    const t = g.time
    if (t < lastTime) {
      next = 19.5
      flash = -1
    }
    lastTime = t
    const outdoors = !g.state.upstairs && !g.life.indoors && !inLobby(g.player)
    const winter = outdoors ? g.life.winter : 0
    const intensity = rainfall(g)
    if (t >= next) {
      flash = intensity > 0.37 && outdoors ? t : -10
      next = t + 24 + Math.random() * 33
      if (flash === t && winter < 0.18) audio.thunder(275 + Math.random() * 600, Math.random() * 1.7 - 0.85)
    }
    const age = t - flash
    smoke(t, sources, g)
    flame(t, sources, g)
    const positions = sparks.geometry.getAttribute('position') as T.BufferAttribute
    for (let i = 0; i < sources.length; i++) {
      const origin = sources[i],
        start = i * 60
      if (Math.abs(positions.getX(start) - origin.x) < 0.001 && Math.abs(positions.getZ(start) - origin.z) < 0.001)
        continue
      for (let j = start; j < start + 60; j++) positions.setXYZ(j, origin.x, 0.68, origin.z)
      positions.addUpdateRange(start * 3, 180)
      positions.needsUpdate = true
    }
    sparks.material.uniforms.time.value = t
    rain.material.uniforms.time.value = t
    snow(g, winter)
    boots(g, outdoors)
    rain.material.uniforms.level.value = intensity
    rain.visible = outdoors && intensity > 0.001 && !g.life.mountain?.ride
    return outdoors && winter < 0.18 ? Math.exp(-age * 10) * 0.83 + Math.exp(-Math.abs(age - 0.19) * 24) * 0.46 : 0
  }
}
