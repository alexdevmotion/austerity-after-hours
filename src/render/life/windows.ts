import * as T from 'three'
import { Batch } from '../../city/batch.ts'
import { paneShader, roomFinish } from '../../city/capital/rooms.ts'
import { roomAtlas } from '../../city/capital/room-art.ts'
import type { Simulation } from '../../simulation.ts'

// Glazing sits behind real painted timber frames. Its coordinates stay in
// the same façade frame as the architecture, including returns and loggias.
export class Casements {
  private readonly panes = new Batch()
  private readonly data = new T.Color()
  /** A negative width faces the far side of the building. */
  add(face: Batch, x: number, y: number, z: number, w: number, h: number, occupied: boolean, loggia = false) {
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2
    const code = roomFinish(this.panes.count / 4, x, y, Math.abs(w))
    this.data.setRGB(code, occupied ? 1 : 0, loggia ? 1 : 0)
    this.panes.quad(
      face.point(l, b, z),
      face.point(r, b, z),
      face.point(r, t, z),
      face.point(l, t, z),
      this.data,
      [0, 0, 4096, 4096]
    )
  }

  mount(root: T.Group) {
    if (!this.panes.count) return
    const mat = new T.ShaderMaterial({
      vertexColors: true,
      fog: true,
      uniforms: {
        ...T.UniformsUtils.clone(T.UniformsLib.fog),
        furnishings: { value: roomAtlas() },
        evening: { value: new T.Vector4() },
        seconds: { value: 0 },
      },
      vertexShader: `
        #include <fog_pars_vertex>
        varying vec4 vPane;
        varying vec4 vRoom;
        void main(){
          vec3 ray=position-cameraPosition;
          vPane=vec4(dot(ray,vec3(normal.z,0.,-normal.x)),ray.y,-dot(ray,normal),color.r);
          vRoom=vec4(uv.x,1.-uv.y,color.gb);
          vec4 mvPosition=viewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
        }
      `,
      fragmentShader: `
        #include <common>
        #include <fog_pars_fragment>
        varying vec4 vRoom;
        uniform float seconds;
        ${paneShader}

        vec3 behindGlass(vec2 st, vec3 ray, float d){
          float seed=mod(floor(vPane.w+.5)-32.,64.);
          float level=evening.x;
          float sun=1.-level;
          float hour=evening.y*3.8197186342;
          // A few kitchens are already up at dawn. Others are only lit
          // after the afternoon shift or while the television is on.
          float first=4.78+1.79*fract(seed*.726);
          float end=21.52+2.35*fract(seed*.592);
          float awake=step(first,hour)*step(hour,end);
          float supper=step(16.87+1.93*fract(seed*.413),hour)*step(.755,fract(seed*.6142));
          float day=step(8.,hour)*step(hour,16.75);
          float occupied=max(vRoom.z*(1.-day*step(1.,mod(seed,6.))),supper)*awake;
          float lit=occupied*evening.w;
          float tile=4.+2.*occupied+mod(seed,2.);
          float tv=evening.z*evening.w*(1.-lit)*step(mod(seed,3.),.5)*step(.5,mod(seed,2.));
          float loggia=vRoom.w;
          float sky=smoothstep(-.23,.77,ray.y);
          float glint=pow(max(1.-ray.z,0.),3.);
          vec3 street=mix(vec3(.016,.038,.071),vec3(.19,.317,.446),sky);
          street*=mix(1.,.092,level)*(.37+.26*fract(seed*.274)+glint*1.41);
          vec3 lamplight=vec3(1.05,.564,.206)*lit*(.24+.76*level);
          vec3 glow=lamplight+vec3(.057,.158,.36)*tv;
          vec3 pane=street+.36*glow;
          float near=(1.-smoothstep(44.,84.,d))*smoothstep(.085,.35,ray.z);
          if(near<=.001) return pane;

          vec3 inside=flatRoom(st,tile,seconds,pane,d);
          vec2 jamb=min(st,1.-st);
          float crease=(st.x*16.+.06*sin(st.y*3.4+seed));
          float folds=.74+.25*cos(6.283185*crease)*(1.-smoothstep(20.,34.,d));
          float drawn=.06+.27*fract(seed*.188)+.09*(1.-st.y);
          float lace=1.-smoothstep(drawn-.022,drawn+.018,jamb.x);
          float hem=.206+.025*cos(6.283185*crease);
          lace=max(lace,.7*(1.-smoothstep(.0,.022,abs(hem-jamb.y)))*step(.5,st.y));
          vec3 curtain=mix(vec3(.83,.73,.6),vec3(.58,.71,.75),step(4.,mod(seed,7.)));
          vec3 linen=curtain*folds*(street*.61+glow*.55+vec3(.024,.043,.071)*sun);
          inside=mix(inside,linen,lace*(.57+.26*loggia));
          // The second sheet of an enclosed balcony is dustier at its
          // edges. Keep narrow features out of the distant mip levels.
          float edge=min(jamb.x,jamb.y);
          float frost=loggia*(.48+.38*(1.-smoothstep(.04,.25,edge)));
          vec3 face=mix(inside,street+.14*glow,frost)+street*(.19+.45*glint);
          face*=.71+.29*smoothstep(.0,.087,edge);
          return mix(pane,face,near);
        }
        void main(){
          float d=max(.05,length(vPane.xyz));
          gl_FragColor=vec4(behindGlass(vRoom.xy, vPane.xyz/d, d),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }
      `,
    })
    const mesh = this.panes.emit(root, mat, 'Seara la bloc')
    mesh.geometry.computeVertexNormals()
    return (g: Simulation, dusk: number) => {
      if (!root.visible) return
      const { life } = g
      mat.uniforms.evening.value.set(
        dusk,
        (life.hour * Math.PI) / 12,
        life.home.live ? 1 : 0,
        life.home.blackout ? 0 : 1
      )
      mat.uniforms.seconds.value = g.time
    }
  }
}
