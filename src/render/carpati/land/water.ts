import * as T from 'three'
import { reservoir, highLake, pool, tailrace, waters } from '../../../carpati/terrain/shore.ts'
import type { Palette } from './paint.ts'

// The alpine lakes sit at three different elevations. Trace a few short
// rays against the same coarse height atlas used by the landscape instead
// of drawing the city and the entire mountain range once per lake.
const vertex = `
 varying vec3 vWorld;
 varying vec2 vLake;
 #include <fog_pars_vertex>
 void main(){
   vec4 mvPosition=modelViewMatrix*vec4(position,1.);
   vWorld=(modelMatrix*vec4(position,1.)).xyz;
   vLake=uv;
   gl_Position=projectionMatrix*mvPosition;
   #include <fog_vertex>
 }
`
const fragment = `
 varying vec3 vWorld;
 varying vec2 vLake;
 uniform float clock,haze,farWater;
 uniform sampler2D hills,bed,rough,shoreline,reflectedImage;
 uniform float reflectedPlane,reflectionWeight;
 uniform mat4 reflectedMatrix;
 uniform vec3 lightSource,tint;
 #include <fog_pars_fragment>
 void main(){
   vec2 world=vWorld.xz;
   float wet=(texture2D(shoreline,vLake).r-.5)*70.;
   if(farWater<.5 && wet< -1.02)discard;
   float t=clock*.34;
   vec2 drift=vec2(t*.0026,-t*.0008);
   float a=texture2D(rough,world*vec2(.0016,.0065)+drift).g;
   float b=texture2D(rough,world*vec2(.00091,.0077)-drift*.76).g;
   float grain=texture2D(rough,world*vec2(.0039,.0137)+vec2(0.,t*.006)).r;
   float m=.52*sin(dot(world,vec2(.371,.944))+t+a*1.7)+.48*sin(dot(world,vec2(-.277,1.61))-t*1.11+b);
   float choppy=smoothstep(.04,.44,abs(normalize(vWorld-cameraPosition).y));
   vec3 N=normalize(vec3((.058*(b-.5)+.005*m)*(.48+choppy),1.,(.093*(a-.5)+.033*(grain-.5))*(.45+choppy)));
   vec3 v=normalize(vWorld-cameraPosition);
   vec3 ray=reflect(v,N);
   float cosEye=max(.0,dot(-v,N));
   float fresnel=.206+.65*pow(1.-cosEye,3.);
   float sun=max(.0,dot(ray,normalize(lightSource)));
   vec3 sky=mix(fogColor*.97,vec3(.178,.444,.714),smoothstep(.0,.56,ray.y));
   float hit=0.,height=0.;
   float weight=abs(reflectedPlane-vWorld.y)<.06?reflectionWeight:0.;
   vec4 clip=reflectedMatrix*vec4(vWorld,1.);
   vec2 reflectedUv=clip.xy/max(.01,clip.w)*.5+.5;
   vec2 margin=abs(reflectedUv-.5);
   weight*=1.-smoothstep(.457,.498,max(margin.x,margin.y));
   if(farWater<.5 && weight<.999){
     float d=12.;
     for(int i=0;i<11;i++){
       vec3 p=vWorld+ray*d;
       float h=texture2D(hills,(-p.xz-605.)/1880.).r*510.;
       float intersect=smoothstep(-.9-.037*d,2.+.038*d,h-p.y);
       height=mix(height,h,(1.-hit)*intersect);
       hit=max(hit,intersect);
       d*=1.491;
     }
   }
   vec3 reflected=mix(vec3(.048,.094,.069),vec3(.157,.165,.173),smoothstep(108.,309.,height));
   reflected=mix(reflected,vec3(.61,.697,.743),smoothstep(320.,396.,height));
   sky=mix(sky,reflected*(.934+.12*b+.041*m),hit*.88);
   if(weight>.001){
     vec2 offset=vec2(.26*N.x,.32*N.z)+vec2(.003,.002)*m;
     vec3 mirrored=texture2D(reflectedImage,reflectedUv+offset).rgb;
     sky=mix(sky,mirrored/(1.-.86*haze),weight*.94);
   }
   vec3 color=mix(tint*(.84+.16*b+.19*a),sky,fresnel);
   if(farWater<.5) {
     vec3 pebbles=texture2D(bed,world*.3+.057*N.xz).rgb*vec3(.51,.68,.57);
     float waterEdge=1.-smoothstep(.02,5.,wet);
     color=mix(color,pebbles,.66*waterEdge);
     color+=vec3(.293,.307,.297)*(1.-smoothstep(.0,.23,abs(wet-.47-.21*m)))*grain;
   }
   color+=vec3(1.,.898,.662)*(.176*pow(sun,71.)+2.55*pow(sun,699.))*(1.-hit);
   float estuary=length((world+vec2(1062.,2179.))*vec2(.8,1.));
   if(estuary<18.){
     float wash=smoothstep(.15,.43,a*.41+b*.52+.08*sin(estuary*2.7-t*6.));
     color=mix(color,vec3(.78,.89,.92),wash*(1.-smoothstep(3.,16.,estuary)));
   }
   color*=1.-.86*haze;
   gl_FragColor=vec4(color,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
 }
`

function map(bytes: Uint8Array, n: number) {
  const tex = new T.DataTexture(bytes, n, n, T.RedFormat)
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

export function lakes(root: T.Group, palette: Palette, contours: Uint8Array) {
  const skyline = map(contours, 188)
  const { rough, clock, haze, bed, lightSource } = palette.common
  const mirror = root.parent?.userData.passMirror
  type Sheet = { x: number; z: number; y: number; rx: number; rz: number }
  function basin(label: string, p: Sheet, color: number, distance?: (x: number, z: number) => number) {
    const n = distance ? 192 : 1,
      depth = new Uint8Array(n * n)
    if (distance)
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const d = distance(p.x + p.rx * (((x + 0.5) * 2) / n - 1), p.z - p.rz * (((y + 0.5) * 2) / n - 1))
          depth[x + y * n] = Math.round(255 * Math.max(0, Math.min(1, 0.5 + d / 70)))
        }
    const ink = new T.ShaderMaterial({
      uniforms: {
        ...T.UniformsUtils.clone(T.UniformsLib.fog),
        rough,
        clock,
        haze,
        bed,
        lightSource,
        reflectedImage: distance && mirror ? mirror.image : { value: null },
        reflectedPlane: mirror?.plane ?? { value: -32 },
        reflectedMatrix: mirror?.matrix ?? { value: new T.Matrix4() },
        reflectionWeight: distance && mirror ? mirror.weight : { value: 0 },
        hills: { value: skyline },
        shoreline: { value: map(depth, n) },
        tint: { value: new T.Color(color) },
        farWater: { value: distance ? 0 : 1 },
      },
      fog: true,
      vertexShader: vertex,
      fragmentShader: fragment,
    })
    const body = new T.Mesh(new T.PlaneGeometry(2 * p.rx, 2 * p.rz).rotateX(-Math.PI / 2), ink)
    body.position.set(p.x, p.y, p.z)
    body.name = label
    if (distance) body.userData.passLake = p
    root.add(body)
  }
  basin('Lacul Vidraru', waters.vidraru, 0x236368, reservoir)
  basin('Lacul Bâlea', waters.balea, 0x286775, highLake)
  basin('Bâlea / bazin', waters.cataract, 0x2d7877, pool)
  basin('Argeș', waters.arges, 0x387a75, tailrace)
  // End of the original 3192 m square ground. Two pieces continue the sky
  // colour in the gap between the shoreline and the non-playable divide.
  basin('Depresiune / vest', { x: -2850, y: -0.09, z: -1594, rx: 1260, rz: 2500 }, 0x335660)
  basin('Depresiune / nord', { x: -320, z: -2850, rx: 1270, rz: 1260, y: -0.09 }, 0x335660)
}
