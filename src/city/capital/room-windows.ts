import * as T from 'three'
import { roomAtlas } from './room-art.ts'
import { paneShader } from './rooms.ts'

/** One indexed range for the glass. Reorder triangles before upload,
 * leaving positions, normals, lighting and facade bounds untouched. */
export function separateGlass(mesh: T.Mesh, glass: T.Material) {
  const geo = mesh.geometry,
    finish = geo.getAttribute('finish'),
    indices = geo.index!.array
  let end = indices.length
  for (let i = 0; i < end;) {
    if (finish.getX(indices[i]) < 32) {
      i += 3
      continue
    }
    end -= 3
    for (let j = 0; j < 3; j++) {
      const saved = indices[i + j]
      indices[i + j] = indices[end + j]
      indices[end + j] = saved
    }
  }
  if (end === indices.length) return
  geo.addGroup(0, end, 0)
  geo.addGroup(end, indices.length - end, 1)
  mesh.material = [mesh.material as T.Material, glass]
}

export function apartmentGlass(map: T.Texture | null, evening: T.Vector4, skylineFog: string) {
  return new T.ShaderMaterial({
    name: 'Ferestre',
    vertexColors: true,
    fog: true,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      evening: { value: evening },
      seconds: { value: 0 },
      sheet: { value: map },
      furnishings: { value: typeof document === 'undefined' ? null : roomAtlas() },
    },
    vertexShader: `
      #include <fog_pars_vertex>
      attribute float finish;
      varying vec4 vPane;
      varying vec3 paneTint, sheetUV;
      flat varying vec3 outward;
      void main(){
        outward=normal;
        // All apartment meshes are stationary. Interpolate the unnormalised
        // eye ray so both triangles share one perspective across the mullion.
        vec3 ray=position-cameraPosition;
        vPane=vec4(dot(ray,vec3(normal.z,0.,-normal.x)),ray.y,-dot(ray,normal),finish);
        paneTint=color;
        sheetUV=vec3(uv,position.y);
        vec4 mvPosition=viewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <common>
      #include <fog_pars_fragment>
      varying vec3 paneTint, sheetUV;
      flat varying vec3 outward;
      uniform sampler2D sheet;
      uniform float seconds;
      ${paneShader}

      void main(){
        vec2 grid=vec2(sheetUV.x,1.-sheetUV.y)*vec2(8.,6.);
        float tile=floor(grid.x);
        vec2 uv=fract(grid);
        vec2 jamb=min(uv,1.-uv);
        float post=smoothstep(.014,.025,abs(uv.x-.498));
        float mask=post*smoothstep(.056,.074,min(jamb.x,jamb.y));
        vec3 paper=texture2D(sheet,sheetUV.xy).rgb*paneTint;
        float seed=mod(floor(vPane.w+.5)-32.,64.);
        float hour=evening.y*3.8197186342;
        float first=4.78+1.79*fract(seed*.726);
        float end=21.52+2.35*fract(seed*.592);
        bool away=hour<first||hour>end||(hour>=8.&&hour<16.75&&mod(seed,6.)>=1.);
        float day=1.-evening.x;
        vec3 pane=paper*mix(vec3(.13,.21,.36),vec3(.69,.78,.87),day);
        vec3 frame=min(pane,vec3(.013,.012,.014)+day*vec3(.076,.056,.037));
        if(evening.w<.5 || (away && tile>5.5)){
          if(evening.w>.5)tile=tile==6.?5.:4.;
          pane=vec3(.002,.005,.012)+paper*vec3(.023,.037,.057)+vec3(.008,.028,.052)*day;
        }else if(tile>5.5){
          pane+=paper*vec3(1.11,.78,.42)*(.37+1.05*evening.x);
        }else if(tile==5. && mod(seed,3.)<.5){
          pane+=paper*vec3(.38,.67,.91)*evening.z;
        }
        float metres=max(length(vPane.xyz),.1);
        float facing=clamp(vPane.z/metres,0.,1.);
        if(vPane.w<159.5){
          float detail=(1.-smoothstep(42.,86.,metres))*smoothstep(.13,.42,facing);
          if(detail>.001 && mask>.0){
            vec3 interior=flatRoom(uv,tile,seconds,pane,metres);
            pane=mix(pane,interior,detail);
          }
        }
        // Each old pane leans its own way and bends its piece of sky.
        if(airTint.w>.5){
          float lean=fract(seed*.377+step(.498,uv.x)*.41);
          vec2 bow=.05*(vec2(lean,fract(lean*7.3))-.5)+.014*vec2(sin(uv.y*11.+seed),cos(uv.x*9.+seed));
          vec3 eye=vPane.xyz/metres;
          vec3 back=normalize(vec3(eye.xy+2.*bow,-eye.z));
          vec3 ray=vec3(outward.z,0.,-outward.x)*back.x+vec3(0.,back.y,0.)-outward*back.z;
          float skyline=.2+.13*sin(floor(ray.x*5.)*3.7+floor(ray.z*5.)*2.1);
          vec3 street=airSky(vec3(ray.x,max(.02,ray.y),ray.z))*mix(.2,1.,smoothstep(skyline-.03,skyline+.03,ray.y));
          pane+=street*(.12+.75*pow(1.-facing,4.))*(.75+.5*lean);
        }
        float edge=1.-facing;
        pane=mix(frame,pane+vec3(.01,.014,.017)*edge*edge*edge*edge,mask);
        gl_FragColor=vec4(pane,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 weather=sheetUV;
        ${skylineFog}
      }
    `,
  })
}
