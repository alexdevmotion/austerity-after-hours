import * as T from 'three'
import { Batch } from '../../city/batch.ts'
import { waterBeads } from '../../models/vehicles/beading.ts'
import { weathering } from '../../models/vehicles/enamel.ts'
import { reflections } from '../../models/vehicles/reflections.ts'
import { vehicleLight } from '../../models/vehicles/surroundings.ts'

let glazing: T.ShaderMaterial | undefined

/** The street and passing cars see the same sky, wetness and nearby lights.
 * Project the shared street profile onto the glass. An extra mirror camera
 * for each row of shops would redraw the whole neighbourhood. */
export function hangGlass(face: Batch, root: T.Group) {
  if (!face.count) return
  const material = (glazing ??= new T.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    fog: true,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      ...vehicleLight,
      beads: { value: waterBeads() },
      oxide: { value: weathering() },
    },
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 worldGlass, facing, green;
      void main(){
        facing=normal;
        green=color;
        worldGlass=position;
        vec4 mvPosition=viewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <common>
      #include <fog_pars_fragment>
      varying vec3 worldGlass, facing, green;
      uniform sampler2D beads, oxide;
      uniform float rainfall;
      ${reflections}
      void main(){
        vec3 delta=cameraPosition-worldGlass;
        float metres=max(.003,length(delta));
        vec3 eye=delta/metres;
        vec3 n=gl_FrontFacing?facing:-facing;
        vec3 tangent=vec3(n.z,0.,-n.x);
        vec2 st=vec2(dot(tangent,worldGlass),worldGlass.y);
        float closeUp=1.-smoothstep(5.,15.,metres);
        float weathered=texture2D(oxide,st*vec2(.73,.38)).r;
        float lower=1.-smoothstep(.72,1.31,st.y+.135*(weathered-.5));
        float mist=lower*(.43+.75*weathered);
        float grazing=pow(1.-clamp(dot(n,eye),0.,1.),3.);
        // All of these storefronts face east. Beyond the door, let someone
        // inside see through the glass even against a low evening sky.
        float outside=smoothstep(-.4,.07,eye.x);
        float wet=closeUp*rainfall;
        vec2 normalShift=vec2(.0);
        float gloss=0.;
        if(wet>.001) {
          vec3 beadsHere=texture2D(beads,st*1.52).rgb;
          float rivulets=texture2D(beads,st*vec2(1.13,.77)+vec2(.21,weather.x*.063)).a;
          normalShift=(beadsHere.rg-.502+vec2(.0,.37*rivulets))*wet*.31;
          gloss=wet*(beadsHere.b*.58+rivulets*.26);
        }
        n=normalize(n+tangent*normalShift.x+vec3(.0,normalShift.y,.0));
        vec3 ray=reflect(-eye,n);
        vec3 street=surroundings(worldGlass,ray);
        float catchLight=smoothstep(.04,.31,ray.y);
        vec3 surface=green*(.047+.097*mist)*(1.-weather.y*.4);
        surface+=street*(.31+.52*outside+.2*grazing);
        surface+=vec3(.61,.85,1.)*gloss;
        float alpha=.075+.37*grazing+.12*catchLight+.16*mist+.027*weathered;
        alpha*=.54+.46*outside;
        gl_FragColor=vec4(surface,min(.76,alpha+.48*gloss));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  }))
  const mesh = face.emit(root, material, 'Vitrine / exterior')
  mesh.geometry.computeVertexNormals()
}
