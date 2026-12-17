/** The existing finish byte identifies a dwelling in both levels of detail.
 * Keep intermediate loggia panes separate. Their UVs are cropped to one sash,
 * so only a casement in the wall behind them should receive a complete room. */
export const loggiaGlass = 160
export function roomFinish(i: number, x: number, y: number, width: number) {
  const hash = Math.imul(i + Math.round(x * 37 + y * 139), 0x9e3779b9)
  const seed = (hash ^ (hash >>> 16)) & 63
  return 32 + (width < 2.2 ? 64 : 0) + seed
}

export function flatPower(hour: number) {
  const minute = Math.floor(hour * 60 + 0.00001)
  return minute >= 1239 && minute < 1251 ? 0 : 1
}

export const paneShader = `
  varying vec4 vPane;
  uniform sampler2D furnishings;
  uniform vec4 evening;

  vec3 flatRoom(vec2 uv, float tile, float time, vec3 pane, float metres){
    float code=floor(vPane.w+.5)-32.;
    float seed=mod(code,64.);
    float style=mod(seed,4.);
    float height=2.67, depth=2.54+.19*mod(seed,5.);
    float width=code>=64.?2.04:2.57;
    vec2 win=vec2(width*(uv.x-.5),1.53+(code>=64.?2.04:1.78)*(.5-uv.y));
    vec2 slope=vPane.xy/max(vPane.z,.04);
    // Intersect the actual room box. A shallow sight line reaches the
    // back wall, a steeper one the ceiling or one of the side walls.
    vec2 boundary=mix(vec2(-1.86,0.),vec2(1.86,height),step(vec2(0.),slope));
    vec2 reach=abs(boundary-win)/max(abs(slope),vec2(.0001));
    float t=min(min(reach.x,reach.y),depth);
    vec3 at=vec3(win+t*slope,t);
    float lit=step(5.5,tile)*evening.w;
    float tv=evening.w*evening.z*step(4.5,tile)*step(tile,5.5)*step(mod(seed,3.),.5);
    float flicker=tv*(.71+.19*sin(time*4.32+seed)+.09*sin(time*10.79));
    float level=evening.x;
    float plane=.92+.18*mod(seed,4.);
    float offset=-.72+.24*mod(seed,7.);
    vec2 lamp=vec2(offset,plane);
    vec2 spot=at.xz-lamp;
    float glow=1./(1.+1.2*dot(spot,spot));
    vec3 wall;
    float screen=0.;
    if(reach.y<min(depth,reach.x)){
      float edge=min(1.86-abs(at.x),depth-t);
      wall=(at.y>1. ? vec3(.87,.75,.59) : vec3(.26,.17,.11))*(.51+.7*glow);
      wall*=.64+.36*smoothstep(0.,.21,edge);
    }else{
      bool side=reach.x<depth;
      float u=side?t/depth:.5+at.x/3.72;
      if(mod(seed,8.)>=4.) u=1.-u;
      float back=tv>.5?0.:style;
      float id=side?mod(back+1.+mod(floor(seed*.25)+(at.x<0.?0.:1.),3.),4.):back;
      vec2 cell=vec2(mod(id,2.),floor(id*.5));
      vec2 coord=cell+.028+.944*vec2(u,1.-at.y/height);
      float lod=clamp(log2(.062*metres),0.,3.1);
      vec4 texel=textureLod(furnishings,vec2(coord.x*.5,1.-coord.y*.5),lod);
      wall=texel.rgb*(side?.76:1.);
      screen=1.-smoothstep(.38,.95,texel.a);
      float seam=side?depth-at.z:1.86-abs(at.x);
      wall*=.52+.48*smoothstep(.0,.32,min(seam,height-at.y));
    }
    vec3 light=mix(vec3(.14,.17,.22),vec3(.012,.022,.053),level);
    light+=vec3(1.38,.88,.42)*lit*(.43+.58*level)*(.87+glow*.23);
    light+=vec3(.08,.26,.56)*flicker;
    vec3 room=wall*light+vec3(.48,.73,1.04)*screen*flicker;

    // A pendant sits between the window and the furniture, anchored to
    // the ceiling. Moving along the pavement changes their overlap.
    if(plane<t && mod(seed,5.)>.5){
      vec2 q=win+slope*plane-vec2(offset,2.09+.056*mod(seed,3.));
      float a=abs(q.x);
      float cord=(1.-smoothstep(.008,.025,a))*step(.08,q.y);
      float shade=1.-smoothstep(.108,.139,max(abs(q.y),a-.081+.45*q.y));
      room=mix(room,vec3(.057,.039,.023),cord);
      vec3 enamel=style==1.?vec3(.19,.28,.24):style==2.?vec3(.6,.15,.035):vec3(1.29,.89,.53);
      room=mix(room,enamel*light,shade);
      float bulb=1.-smoothstep(.036,.103,length((q+vec2(0.,.109))*vec2(.74,1.)));
      room+=lit*vec3(1.72,1.27,.63)*bulb;
    }
    // A short crossing behind the net curtains every few dozen seconds.
    if(lit>.5 && mod(seed,5.)<1.5 && t>.69){
      float walk=fract(time*(.021+.0004*seed)+seed*.317);
      vec2 q=win+slope*.69-vec2((walk-.5)*15.,1.61+.022*sin(time*7.+seed));
      float head=length((q-vec2(.033,.035))*vec2(1.,.79))-.117;
      float coat=max(abs(q.x)-.216,q.y+.12+1.62*q.x*q.x);
      room*=.17+.83*smoothstep(-.012,.045,min(head,coat));
    }
    // Keep folds and a little reflected sky on the viewer's side of the room.
    float fold=abs(uv.x-.5);
    float veil=tile==6.?.16+.48*smoothstep(.24,.42,fold):tile==5.?.68*smoothstep(.17,.24,fold):0.;
    if(tile==7.)veil+=.43*(1.-smoothstep(.24,.29,uv.y));
    float reflection=.27+.6*smoothstep(.12,1.2,slope.y)+.38*smoothstep(.23,1.4,abs(slope.x));
    vec3 sky=vec3(.014,.041,.067)*reflection*(1.-.85*level);
    return mix(room,pane,veil)+pane*.082+sky;
  }
`
