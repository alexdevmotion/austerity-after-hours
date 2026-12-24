import { layer } from './walls.ts'

/** Base paint of the twelve façades. The atlas uses the same colours, so a
 * street keeps its tone where the drawn windows take over from these. */
export const stones = [
  '#b9b29b',
  '#aeb0a4',
  '#a58a74',
  '#bfad90',
  '#a9a698',
  '#9ba09a',
  '#8f877e',
  '#858884',
  '#9c8d7a',
  '#807f79',
  '#5b625f',
  '#5e6363',
]
const linear = (hex: string) =>
  'vec3(' + [1, 3, 5].map((i) => ((parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2).toFixed(4)).join() + ')'

/** The upper floors of the inner city: recessed windows, sills, closed-in
 * loggias and the rooms behind them, in metres and without a texture per pane.
 * The layout is that of `paintBlock`, which takes over in the distance.
 * `aim` is the sight line across, up and into the wall. */
export const frontShader = /* glsl */ `
const vec3 stones[12]=vec3[12](${stones.map(linear).join()});
struct Front{vec3 paint;vec3 glow;vec2 bend;float mirror;};

float band(float x,float a,float b,float f){
  return clamp((x-a)/f+.5,0.,1.)*clamp((b-x)/f+.5,0.,1.);
}
float inRect(vec2 p,vec4 r,vec2 f){
  return band(p.x,r.x,r.z,f.x)*band(p.y,r.y,r.w,f.y);
}
vec3 bulb(float seed){
  return seed<.14?vec3(.62,.83,.74):mix(vec3(1.,.5,.17),vec3(1.,.62,.3),fract(seed*7.3));
}

// A living room of 1989 along one ray: distemper, a rug on the wall, a glazed
// cabinet and one weak bulb. Returns what daylight finds; adds its own light.
vec3 room(vec2 at,vec2 slope,float seed,float lamp,float tv,inout vec3 glow){
  float deep=2.7+1.3*fract(seed*5.7);
  vec2 edge=mix(vec2(-1.9,0.),vec2(1.9,2.62),step(vec2(0.),slope));
  vec2 reach=(edge-at)/(slope+mix(vec2(-1e-4),vec2(1e-4),step(vec2(0.),slope)));
  float t=min(min(reach.x,reach.y),deep);
  vec3 p=vec3(at+slope*t,t);
  float pick=fract(seed*13.7);
  vec3 paint=pick<.3?vec3(.52,.42,.27):pick<.5?vec3(.33,.42,.33):pick<.7?vec3(.53,.35,.29):pick<.85?vec3(.55,.52,.44):vec3(.3,.39,.46);
  vec3 c=paint;
  if(reach.y<min(reach.x,deep))c=slope.y>0.?vec3(.6,.58,.52):vec3(.13,.07,.035);
  else{
    float u=reach.x<deep?t-1.6:p.x;
    float kind=fract(seed*31.1+(reach.x<deep?.37:0.));
    c*=.94+.06*sin(u*41.)*sin(p.y*37.);
    if(kind<.36){
      vec2 q=abs(vec2(u-.1,p.y-1.55))/vec2(1.05,.62);
      float d=max(q.x,q.y);
      vec3 rug=mix(vec3(.3,.04,.035),vec3(.36,.22,.07),step(.5,fract(d*3.5+.2)));
      rug=mix(rug,vec3(.05,.08,.13),step(q.x+q.y,.55));
      c=mix(c,rug,step(d,1.));
    }else if(kind<.72){
      vec2 q=vec2(u+.2,p.y);
      float shelf=step(.9,fract(q.y*2.6))+step(.93,fract(q.x*1.6));
      vec3 cabinet=mix(vec3(.07,.032,.014),vec3(.2,.13,.09)*(.4+hash(floor(q*vec2(13.,2.6)))),step(.8,q.y)*step(shelf,.5));
      c=mix(c,cabinet,step(abs(q.x),1.1)*step(q.y,2.05));
    }else if(kind<.86)c=mix(c,vec3(.34,.3,.23),step(abs(u-.3),.24)*step(abs(p.y-1.65),.33));
  }
  c*=.5+.5*smoothstep(0.,.3,min(min(1.9-abs(p.x)+step(reach.x,deep)*.2,2.62-p.y+.1),deep-t+.12));
  if(lamp>0.){
    vec3 hung=vec3(.5*(fract(seed*3.3)-.5),2.02,1.35);
    vec3 off=p-hung;
    vec3 tint=bulb(fract(seed*17.3));
    glow+=lamp*c*tint*(.16+1.5/(1.+1.5*dot(off,off)));
    vec3 ray=vec3(slope,1.),to=hung-vec3(at,0.);
    float k=dot(to,ray)/dot(ray,ray);
    float miss=length(to-ray*k);
    glow+=lamp*tint*(.9*(1.-smoothstep(.1,.16,miss))+.1/(1.+18.*miss*miss))*step(k,t);
  }
  if(tv>0.){
    vec3 off=p-vec3(1.5,.9,1.9);
    float flicker=.72+.18*sin(airStreet.y*4.3+seed*60.)+.1*sin(airStreet.y*11.3+seed*90.);
    glow+=tv*c*vec3(.3,.52,1.)*flicker*1.4/(1.+.9*dot(off,off));
  }
  return c*(.05+.5*exp(-.75*t));
}

Front front(vec2 coord,vec2 texel,float metres,vec3 facing,vec4 stain,vec3 ink,float metresAway,float night,vec2 f){
  Front o=Front(vec3(0.),vec3(0.),vec2(0.),0.);
  vec2 tile=floor(texel/1024.);
  float style=tile.x+4.*tile.y;
  bool classic=style<3.5,office=style>9.5,social=style>3.5&&style<7.5;
  float bays=office?9.:classic?5.:6.;
  float W=metres*1024./bays;
  vec2 at=texel-tile*1024.;
  float bay=floor(at.x*bays/1024.),row=floor(at.y/170.6667);
  vec2 p=vec2(fract(at.x*bays/1024.)*W,(1.-fract(at.y/170.6667))*3.2);
  float level=floor((weather.z-4.)/3.2+.01);
  float seed=hash(vec2(bay+7.3*tone,level*3.1+tone*.17));
  float whim=hash(vec2(seed*91.7,level+bay*5.));
  float estate=hash(vec2(tone,style));
  bool fine=street.x>.5;
  float exposed=airTint.w>.5?airStreet.x:0.;

  bool inset=(social&&(bay==1.||bay==4.))||(style==8.&&bay==0.);
  float ww=W*(office?.94:inset?.93:classic?.48:.7);
  vec4 r=vec4((W-ww)*.5,office?.41:classic?.594:.931,(W+ww)*.5,office?3.03:2.6);
  if(inset){r.y=.84;r.w=2.96;}

  // The wall itself.
  vec3 stone=stones[int(style+.5)]*ink*.86;
  float id=classic||style>7.5?${layer('plaster')}:${layer('aggregate')};
  vec2 scale=vec2(classic||style>7.5?.47:.62);
  if(office){id=${layer('enamel')};scale=vec2(.71);}
  vec4 skin=wall(id,coord,scale);
  float bright=light(skin);
  float sharp=1.-smoothstep(18.,70.,metresAway);
  vec3 c=stone*(1.+(bright-1.)*(office?.5:.8));
  c*=1.+.42*(stain.x-.5)*vec3(1.,.97,.88);
  o.bend=(skin.xy*2.-1.)*sharp*(social?1.1:.8);
  vec2 toJoint=vec2(min(p.x,W-p.x),min(p.y,3.2-p.y));
  if(social){
    // Panels came from different pours, and the leaks were sealed with bitumen.
    c*=.9+.2*hash(vec2(floor(bay+.5*step(W*.5,p.x)),level)+tone);
    float gap=min(toJoint.x,toJoint.y);
    float sealed=step(.45,hash(vec2(floor(coord.y*.3+.2),bay)+tone*.3));
    float smear=1.-smoothstep(.03,.036+max(f.x,f.y),gap-.055*(stain.y-.45));
    c=mix(c,vec3(.032,.03,.028)*(.7+.5*bright),smear*sealed*.86);
    c*=1.-.7*(1.-smoothstep(.006,.012+max(f.x,f.y),gap))*(1.-smoothstep(.02,.12,f.x));
  }else if(classic){
    float loss=stain.x*.75+stain.y*.38+.08*(1.-smoothstep(0.,.8,p.y))-.05*estate;
    float gone=smoothstep(.68,.69+max(f.x,f.y)*.3,loss);
    if(gone>0.){
      vec4 bare=wall(${layer('ruin')},coord,vec2(.54));
      vec3 brick=mix(vec3(.3,.25,.19),vec3(.32,.13,.075),smoothstep(.45,.6,bare.w))*(.25+.8*light(bare));
      c=mix(c,brick*ink*1.15,gone);
      o.bend=mix(o.bend,(bare.xy*2.-1.)*1.3*sharp,gone);
      c*=1.-.45*gone*(1.-smoothstep(.69,.73,loss));
    }
    // String course, architrave and hood, cast in lime and never repainted.
    vec3 lime=ink*vec3(.5,.47,.4)*(.6+.4*bright);
    float course=band(p.y,3.03,3.21,f.y);
    float hood=style==2.?0.:inRect(p,vec4(r.x-.26,r.w+.13,r.z+.26,r.w+.3),f);
    float frame=max(0.,inRect(p,vec4(r.x-.15,r.y-.02,r.z+.15,r.w+.13),f));
    c=mix(c,lime,max(max(course,hood),frame*.8)*(1.-gone*.8));
    c*=1.-.55*band(p.y,2.93,3.03,f.y)*(1.-hood);
    c*=1.-.5*inRect(p,vec4(r.x-.22,r.w+.05,r.z+.26,r.w+.13),f);
    c*=1.-.35*inRect(p,vec4(r.z+.15,r.y-.1,r.z+.21,r.w+.05),f);
  }else if(office){
    float rib=1.-smoothstep(.02,.03+f.x,toJoint.x);
    c=mix(c,ink*vec3(.3,.29,.27),rib*.6);
    float rust=smoothstep(.2,.8,skin.w)*.8;
    c=mix(c,vec3(.15,.06,.028)*(.5+.6*bright),rust);
    o.mirror=.4*(1.-rust);
  }else{
    c*=1.-.35*(1.-smoothstep(.01,.02+f.y,toJoint.y))*(1.-smoothstep(.02,.12,f.x));
  }

  if(fine&&!social&&!office&&whim>.42&&seed>.15){
    // The flue of a gas heater below the window, and what it wrote on the wall.
    vec2 q=p-vec2(W*.5+.4*(seed-.5),.31);
    float up=max(q.y,0.);
    float soot=exp(-17.*q.x*q.x/(.5+up*1.4)-2.3*up)*smoothstep(-.14,.06,q.y);
    c*=1.-.66*soot*(.55+.9*stain.x);
    c=mix(c,vec3(.19,.16,.13)*(.5+.6*bright),inRect(q,vec4(-.1,-.1,.1,.1),f));
    c*=1.-.8*inRect(q,vec4(-.07,-.07,.07,.03),f);
  }

  // Rain runs from the sill, or from the joint of the floor above.
  bool under=p.y<r.y&&p.x>r.x-.12&&p.x<r.z+.12;
  float drop=under?r.y-p.y:3.2-p.y+.05;
  float reach=under?r.y+.35:2.6;
  if(fine&&!inset){
    float hang=wall(${layer('weather')},vec2(coord.x*.31+seed,1.-drop/reach),vec2(1.)).z;
    c*=1.-(under?.62:.45)*hang*vec3(.84,.93,1.);
    c+=vec3(.05,.016,.003)*hang*hang*step(.72,whim)*(under?1.:0.);
    o.mirror=max(o.mirror,exposed*(.1+.4*hang));
  }
  c*=1.-.16*exposed;

  // Sill with its shadow.
  if(!inset&&!office){
    float sill=inRect(p,vec4(r.x-.09,r.y-.07,r.z+.09,r.y),f);
    float gloom=inRect(p,vec4(r.x-.05,r.y-.2,r.z+.11,r.y-.07),f);
    c*=1.-.5*gloom;
    c=mix(c,ink*(whim<.4?vec3(.21,.2,.19):vec3(.36,.34,.3))*(.6+.4*bright)*(.75+.5*smoothstep(-.05,-.02,p.y-r.y)),sill);
    o.mirror=max(o.mirror,sill*exposed*.8);
  }
  if(inset){
    // The balcony front: poured, ribbed sheet or wired glass, by estate.
    float kind=whim<.16?fract(whim*37.):estate;
    float apron=inRect(p,vec4(r.x,.13,r.z,.84),f);
    if(kind>.4){
      vec3 coat=kind<.6?vec3(.2,.25,.27):kind<.8?vec3(.33,.27,.17):vec3(.17,.23,.19);
      float ridge=sin(p.x*41.);
      coat*=(.55+.45*bright)*(1.+.22*ridge*(1.-smoothstep(.03,.09,f.x)));
      coat=mix(coat,vec3(.15,.055,.025),smoothstep(.66,.8,stain.y+.25*(1.-smoothstep(.13,.3,p.y))));
      c=mix(c,coat*ink*1.2,apron);
      o.bend=mix(o.bend,vec2(cos(p.x*41.)*.4*(1.-smoothstep(.03,.09,f.x)),0.),apron);
    }else c*=1.+.05*apron;
    c=mix(c,ink*vec3(.4,.38,.34)*(.5+.5*bright),band(p.y,.8,.86,f.y)*band(p.x,r.x,r.z,f.x));
    c*=1.-.45*band(p.y,.1,.14,f.y)*band(p.x,r.x,r.z,f.x);
    c*=1.-.4*smoothstep(.35,.8,stain.z)*apron;
  }
  o.paint=c;

  float open=inRect(p,r,f);
  if(style==3.){
    float half_=ww*.5;
    vec2 q=vec2(p.x-W*.5,p.y-(r.w-half_*.62));
    if(q.y>0.)open*=1.-smoothstep(-f.x,f.x,length(q*vec2(1.,1.62))-half_);
  }
  if(open<=0.)return o;

  // Behind the opening. slope is metres sideways per metre into the wall.
  vec2 slope=aim.xy/max(aim.z,.02*length(aim));
  bool closed=inset&&seed<.56;
  float recess=closed?.05:inset?1.15:office?.09:classic?.24:.15;
  vec4 box=inset&&!closed?vec4(r.x,.05,r.z,2.96):r;
  vec2 q=p+slope*recess;
  vec2 hit=(mix(box.xy,box.zw,step(vec2(0.),slope))-p)/(slope+mix(vec2(-1e-4),vec2(1e-4),step(vec2(0.),slope)));
  float t=min(hit.x,hit.y);
  float lampShare=street.y;
  float awake=street.z*step(whim,lampShare);
  float tv=street.z*step(.5,street.w)*step(lampShare,whim)*step(whim,lampShare+.13);
  float gain=mix(.42,1.15,night);
  vec3 side=vec3(facing.z,0.,-facing.x);
  vec3 sun=vec3(dot(airSun.xyz,side),airSun.y,dot(airSun.xyz,facing));
  vec3 paint,glow=vec3(0.);
  vec2 bent=vec2(0.);
  float mirror=0.;
  if(t<recess){
    // Reveals, or the walls and slab of an open loggia.
    bool level_=hit.y<hit.x;
    float shade=level_?(slope.y>0.?.34:1.05):.62;
    shade*=1.-.45*t/recess;
    paint=stone*(.55+.45*bright)*shade*(inset?1.1:1.25);
    if(level_&&slope.y<0.&&!inset){paint=ink*vec3(.3,.28,.25)*shade;mirror=exposed*.7;}
  }else{
    float panes=office?1.:classic?2.:closed?3.+floor(whim*3.):3.;
    float bar=.05;
    vec4 w=r;
    bool glazed=true;
    float shadow=1.;
    if(sun.z>.02){
      vec2 from=q+sun.xy/sun.z*recess;
      shadow=mix(.45,1.,inRect(from,r,vec2(.05)));
    }
    if(inset&&!closed){
      // Back wall of the loggia: a door and a window.
      paint=stone*(.5+.3*bright)*.62*shadow;
      float away=min(q.x-box.x,box.z-q.x);
      paint*=.6+.4*smoothstep(0.,.5,min(away,box.w-q.y));
      vec4 door=vec4(r.x+.18,.05,r.x+.96,2.18),glass=vec4(r.x+1.02,.9,r.z-.2,2.18);
      glazed=q.y<2.18&&q.x>door.x&&q.x<glass.z&&(q.x<door.z||q.y>glass.y);
      w=q.x<door.z?door:glass;
      panes=q.x<door.z?1.:2.;
    }
    if(glazed){
      vec2 size=w.zw-w.xy;
      vec2 local=q-w.xy;
      float bw=size.x/panes;
      float nth=floor(local.x/bw);
      float transom=closed?size.y*(.45+.2*estate):size.y*.72;
      float cx=min(abs(fract(local.x/bw+.5)-.5)*bw,min(local.x,size.x-local.x)-.02);
      float cy=min(min(local.y,size.y-local.y)-.02,office?9.:abs(local.y-transom)+.012);
      float inner=min(cx,cy);
      float aa=max(f.x,f.y);
      float frame=1.-smoothstep(bar-aa*.7,bar+aa*.7,inner);
      float paneSeed=hash(vec2(seed*57.+nth*3.7,local.y>transom?1.:0.)+tone);
      float wood=hash(vec2(seed,closed?whim*9.:estate));
      vec3 sash=wood<.62?vec3(.42,.4,.35):wood<.8?vec3(.12,.06,.03):wood<.9?vec3(.13,.2,.27):vec3(.15,.22,.16);
      if(office)sash=vec3(.12,.12,.12);
      sash*=1.-.5*smoothstep(.56,.72,stain.y)*vec3(.7,.85,1.);
      sash*=ink*(.8+.3*smoothstep(.0,.02,inner))*shadow;

      int bits=int(row);
      int gone=bits==0?72:bits==2?48:bits==3?128:bits==4?16:bits==5?2:0;
      bool broken=style==11.?(gone>>int(bay)&1)==1:!inset&&paneSeed<.022;
      bool patched=!broken&&!office&&(closed?paneSeed>.86:paneSeed>.972);

      // Curtains hang a hand behind the glass.
      vec2 net=q+slope*.1;
      vec2 cloth=(net-w.xy)/size;
      float folds=.5+.5*sin(net.x*52.+3.*sin(net.x*9.+seed*20.));
      float gather=min(cloth.x,1.-cloth.x);
      float veil=0.,drape=0.;
      if(!office){
        float width=whim<.35?.5:.1+.36*fract(whim*23.);
        veil=whim<.86?1.-smoothstep(width-.02,width+.02,gather-.03*cloth.y):0.;
        drape=fract(whim*51.)<.5?1.-smoothstep(.1,.13,gather+.02*folds):0.;
        if(inset)drape=0.;
      }else veil=step(1.-cloth.y,fract(whim*9.)*.8)*step(fract(whim*31.),.55)*(.7+.3*step(.3,fract(net.y*14.)));

      vec2 into=vec2(q.x-(w.x+w.z)*.5,q.y-(inset?0.:.05));
      float lamp=awake*gain,blue=tv*gain;
      vec3 back;
      if(closed){
        // Jars, a cupboard, everything that did not fit in the flat.
        vec2 z=q+slope*.75;
        float shelf=floor((z.y-1.06)/.42);
        vec2 jar=vec2(fract(z.x/.135)-.5,fract((z.y-1.06)/.42)*.42);
        float what=hash(vec2(floor(z.x/.135),shelf)+seed*50.);
        float body=step(length(max(abs(vec2(jar.x*.135,jar.y-.1))-vec2(.03,.07),0.)),.022)*step(.3,what)*step(0.,shelf);
        vec3 pickles=what<.5?vec3(.2,.22,.07):what<.7?vec3(.35,.07,.03):what<.85?vec3(.4,.25,.07):vec3(.3,.3,.28);
        back=mix(vec3(.13,.115,.09),pickles,body*.8);
        back=mix(back,vec3(.09,.05,.025),step(jar.y,.025)*step(0.,shelf));
        if(whim>.6)back=mix(back,vec3(.1,.055,.03)*(1.+.3*step(.5,fract(z.x*1.4))),step(z.y,1.95)*step(.45,cloth.x));
        glow+=lamp*(back*1.6+.03)*bulb(seed);
        back*=.45;
      }else if(fine)back=room(into,slope,seed,lamp,blue,glow);
      else{
        back=vec3(.055,.05,.045);
        glow+=lamp*bulb(fract(seed*17.3))*.42*(.6+.4*cloth.y)+blue*vec3(.09,.16,.32);
      }
      // Pots and bottles on the ledge.
      float slot=floor(net.x/.19);
      float pot=hash(vec2(slot,seed*77.));
      vec2 g=vec2(fract(net.x/.19)-.5,net.y-w.y-.05);
      float ledge=step(pot,.32)*step(g.y,.1+.5*pot)*step(abs(g.x),.2+.2*fract(pot*9.)*step(.12,g.y));
      back=mix(back,vec3(.05,.055,.03),ledge*.8);
      glow*=1.-.75*ledge;

      vec3 lace=vec3(.44,.43,.38)*(.72+.35*folds)*shadow;
      vec2 knot=fract(net*vec2(9.,9.)+vec2(.5*mod(floor(net.y*9.),2.),0.))-.5;
      float weave=.66+.22*(1.-smoothstep(.14,.32,length(knot)))*(1.-smoothstep(.01,.05,f.x))+.2*step(cloth.y,.12);
      veil*=weave;
      vec3 through=glow;
      back=mix(back,lace*.5,veil);
      vec2 behind=vec2(into.x-.5*(fract(seed*3.3)-.5),into.y-2.02);
      glow=mix(glow,(through*.35+lamp*bulb(fract(seed*17.3))*(.1+.34/(1.+1.6*dot(behind,behind)))*(.6+.55*folds)+blue*vec3(.05,.1,.2)),veil);
      vec3 dye=fract(whim*77.)<.5?vec3(.22,.05,.035):vec3(.25,.17,.07);
      back=mix(back,dye*(.4+.5*folds),drape);
      glow=mix(glow,dye*lamp*(.25+.4*folds)*vec3(1.,.6,.3),drape*.9);

      paint=back;
      mirror=2.4;
      bent=(vec2(paneSeed,hash(vec2(paneSeed,3.1)))-.5)*.07+.018*vec2(sin(q.y*8.+q.x*3.+paneSeed*40.),cos(q.x*7.+paneSeed*30.));
      // Dust in the corners, and where the rain never reaches.
      float dust=.1+.35*smoothstep(.12,.0,inner-bar)+.25*smoothstep(.5,.8,stain.x);
      if(broken){
        vec2 star=(local-vec2((nth+.5)*bw,size.y*.5))/vec2(bw,size.y);
        float angle=atan(star.y,star.x);
        float shard=.2+.2*hash(vec2(floor(angle*2.7),paneSeed*9.))+.1*abs(fract(angle*2.7)-.5);
        if(max(abs(star.x),abs(star.y))<shard+.06){mirror=0.;paint*=.55;dust=0.;}
        paint*=1.-.5*smoothstep(.4,.0,abs(star.x))*step(0.,star.y);
      }
      if(patched){
        float board=floor(local.y/.16);
        paint=paneSeed>.94?vec3(.3,.22,.13)*(.75+.35*hash(vec2(board,seed*9.)))*(1.-.6*step(.93,fract(local.y/.16))):vec3(.33,.34,.33)*(.8+.3*folds);
        paint*=ink*shadow;glow*=.12;mirror=.3;dust=0.;
      }
      paint=mix(paint,ink*vec3(.27,.255,.22),dust*.5);
      paint=mix(paint,sash,frame);
      glow*=1.-frame;
      mirror*=1.-frame;
      if(!inset)paint*=.72+.28*smoothstep(.0,.22,min(w.w-q.y,q.x-w.x+.1));
      bent*=1.-frame;
    }
    if(inset&&!closed){
      // Washing on the line, stiff with frost.
      vec2 z=p+slope*.3;
      float peg=floor(z.x/.44);
      float item=hash(vec2(peg,seed*33.+level));
      float long_=.3+.6*fract(item*7.);
      float cloth=step(whim,.62)*step(item,.7)*step(z.y,2.42)*step(2.42-long_,z.y)*step(abs(fract(z.x/.44)-.5),.36+.05*sin(z.y*9.+item*20.));
      vec3 dye=fract(item*19.)<.5?vec3(.42,.41,.38):fract(item*19.)<.75?vec3(.16,.2,.3):vec3(.3,.1,.08);
      paint=mix(paint,dye*(.75+.25*sin(z.x*30.))*ink,cloth);
      glow*=1.-cloth;mirror*=1.-cloth;
      float wire=1.-smoothstep(.004,.006+f.y,abs(z.y-2.42));
      paint=mix(paint,vec3(.05),wire*.7*(1.-smoothstep(.01,.05,f.y)));
    }
  }
  o.paint=mix(o.paint,paint,open);
  o.glow=glow*open;
  o.bend=mix(o.bend,bent,open);
  o.mirror=mix(o.mirror,mirror,open);
  return o;
}
`

/** The ground floor of a street: board and letters, tiles, glass, and behind it
 * a pyramid of the same tin, much wrapping paper, a counter and one tube of two. */
export const storeShader = (board: string[], letter: string[], neon: number[]) => /* glsl */ `
const vec3 boards[16]=vec3[16](${board.map(linear).join()});
const vec3 letters[16]=vec3[16](${letter.map(linear).join()});
const int tubes=${neon.reduce((bits, i) => bits | (1 << i), 0)};
#ifdef USE_MAP
Front store(vec2 coord,vec2 texel,vec2 metres,vec4 stain,float night,vec2 f){
  Front o=Front(vec3(0.),vec3(0.),vec2(0.),0.);
  vec2 cell=vec2(floor(texel.x/512.),floor((texel.y-3072.)/256.));
  int which=int(cell.x+8.*cell.y+.5);
  vec2 at=texel-cell*vec2(512.,256.)-vec2(0.,3072.);
  vec2 size=vec2(512.,256.)*metres;
  vec2 p=vec2(at.x*metres.x,size.y-at.y*metres.y);
  bool closed=which>0&&which%3==0;
  bool neon=(tubes>>which&1)==1;
  float seed=hash(vec2(float(which)*3.7,tone));
  float power=street.z*(closed?0.:1.);
  float exposed=airTint.w>.5?airStreet.x:0.;
  bool warm=which%2==1;
  vec3 lamp=warm?vec3(1.,.6,.27):vec3(.72,.93,.8);
  float gain=power*mix(.5,1.05,night);

  float top=size.y-1.02;
  float bays=max(2.,floor(size.x/1.95+.5));
  float W=size.x/bays;
  float nth=floor(p.x/W);
  float door=mod(float(which)*2.+1.,bays);
  bool entry=nth==door;
  float x=p.x-nth*W;
  float foot=entry?.07:.52;
  bool sign_=p.y>top;

  float id=${layer('enamel')};vec2 scale=vec2(.71);
  bool tiled=which%4<2;
  if(!sign_&&!closed&&p.y<foot){id=tiled?${layer('tiles')}:${layer('terrazzo')};scale=vec2(tiled?.787:1.1);}
  vec4 skin=wall(id,coord,scale);
  float bright=light(skin);
  o.bend=(skin.xy*2.-1.)*.5;
  float rust=id==${layer('enamel')}?smoothstep(.12,.7,skin.w):0.;
  vec3 oxide=vec3(.15,.058,.025)*(.45+.6*bright);

  if(sign_){
    // The board, folded round its edges and hung on the cornice.
    vec4 r=vec4(.05,top+.04,size.x-.05,size.y-.05);
    vec2 s=(p-r.xy)/(r.zw-r.xy);
    vec3 coat=boards[which]*(.72+.5*(bright-.5))*(.86+.3*stain.x);
    coat=mix(coat,oxide,rust*.75);
    float edge=min(min(p.x-r.x,r.z-p.x),min(p.y-r.y,r.w-p.y));
    float face=smoothstep(-f.y,f.y,edge);
    coat*=1.+.35*(1.-smoothstep(.0,.03,r.w-p.y))-.4*(1.-smoothstep(.0,.025,p.y-r.y));
    float seam=abs(fract(p.x/1.9+.5)-.5)*1.9;
    coat*=1.-.35*(1.-smoothstep(.004,.008+f.x,seam));
    float hang=wall(${layer('weather')},vec2(coord.x*.4,s.y),vec2(1.)).z;
    coat*=1.-.55*hang;
    // Two halves of the word lie one above the other in the tile.
    vec2 q=clamp(s,0.,1.);
    float half_=step(.5,q.x);
    vec2 px=vec2(clamp(fract(q.x*1.9999)*512.,3.,509.),half_*112.+clamp((1.-q.y)*112.,2.,110.));
    vec2 dense=vec2(1024.,112.)/(r.zw-r.xy)*metres;
    vec2 uv=vec2(cell.x*512.+px.x,3072.+cell.y*256.+px.y)/4096.;
    vec3 ink3=sqrt(textureGrad(map,vec2(uv.x,1.-uv.y),dFdx(vMapUv)*dense,dFdy(vMapUv)*dense).rgb);
    float soft=clamp(max(f.x,f.y)*30.,.06,.5);
    float word=smoothstep(.55-soft,.55+soft,ink3.r);
    float own=ink3.b/max(ink3.r,.05);
    bool lost=own>.95,dead=own>.76;
    vec2 cast_=uv+vec2(-3.,-5.)/4096.*vec2(1.,1.);
    float under=smoothstep(.3,.7,sqrt(textureGrad(map,vec2(cast_.x,1.-cast_.y),dFdx(vMapUv)*dense,dFdy(vMapUv)*dense).r));
    vec3 tint=letters[which];
    o.mirror=.7*(1.-rust);
    if(neon){
      float on=power*(dead?0.:1.)*mix(.85,1.,step(.02,fract(sin(floor(airStreet.y*9.)+seed*50.)*43.)));
      coat*=1.-.3*under*(1.-word);
      coat=mix(coat,vec3(.33,.31,.29),word);
      vec3 gas=tint*tint;
      o.glow=(gas*(word*(.85+1.2*night)+pow(ink3.g,2.)*(.12+.4*night)*(1.-word))+word*(.12+.3*night)*smoothstep(.75,1.,ink3.r))*on;
      if(lost)coat=mix(coat,boards[which]*.5,word);
    }else{
      coat*=1.-.55*under*(1.-word);
      vec3 cut=tint*(.62+.35*bright)*(1.-.35*hang)*(1.-.28*smoothstep(.55,.75,stain.y));
      cut=mix(cut,oxide,smoothstep(.62,.74,stain.y+(dead?.1:0.)));
      // A fallen letter leaves its cleaner ghost and two bolts.
      if(lost)cut=boards[which]*1.25*(.7+.3*bright);
      coat=mix(coat,cut,word);
      o.glow=coat*lamp*night*power*.16;
    }
    o.paint=mix(vec3(.02),coat,face);
    o.mirror=max(o.mirror*face,exposed*.5);
    return o;
  }

  vec3 metal=(which%5<2?vec3(.17,.16,.15):which%5<4?vec3(.08,.1,.11):vec3(.17,.09,.05))*(.6+.5*bright);
  vec3 c=closed?mix(vec3(.16,.17,.165),boards[which],.25):metal;
  if(closed){
    // Shutters that came down in autumn.
    float lath=fract(p.y/.095);
    c*=(.62+.45*bright)*(1.-.5*smoothstep(.72,.98,lath)*(1.-smoothstep(.02,.07,f.y)));
    o.bend=vec2(0.,(lath-.4)*.7)*(1.-smoothstep(.02,.07,f.y));
    c=mix(c,oxide,smoothstep(.5,.72,skin.w*.6+stain.y*.5+.25*(1.-smoothstep(.0,.7,p.y))));
    c*=1.-.6*(1.-smoothstep(.02,.05,min(x,W-x)));
    o.mirror=.3;
  }else if(p.y<foot&&!entry){
    c=(tiled?vec3(.36,.33,.26):vec3(.27,.24,.21))*(.25+.75*bright);
    if(tiled&&which%8>3)c*=vec3(.5,.62,.62);
    o.mirror=.6;
  }
  c*=.8+.35*stain.x;
  c*=1.-.45*exposed*(1.-smoothstep(.2,.9,p.y));
  float splash=wall(${layer('weather')},vec2(coord.x*.23,p.y*.75),vec2(1.)).w*(1.-smoothstep(.9,1.3,p.y));
  c=mix(c,vec3(.075,.065,.052),splash*.7);
  vec4 r=vec4(.07,foot,W-.07,top-.05);
  vec2 local=vec2(x,p.y);
  float open=closed?0.:inRect(local,r,f);
  if(open>0.){
    vec2 slope=aim.xy/max(aim.z,.02*length(aim));
    vec2 q=local+slope*.09;
    vec2 over=max(r.xy-q,q-r.zw);
    vec3 paint=metal*.5,glow=vec3(0.);
    float mirror=0.;
    if(max(over.x,over.y)<0.){
      // The shop floor: lit tiles at the back, a counter, thin shelves.
      vec2 from=vec2(p.x+slope.x*.09,q.y);
      vec2 edge=mix(vec2(-.2,.08),vec2(size.x+.2,3.15),step(vec2(0.),slope));
      vec2 reach=(edge-from)/(slope+mix(vec2(-1e-4),vec2(1e-4),step(vec2(0.),slope)));
      float t=min(min(reach.x,reach.y),4.4);
      vec3 b=vec3(from+slope*t,t);
      vec3 back=vec3(.42,.41,.36);
      float shine=0.;
      if(reach.y<min(reach.x,4.4)){
        if(slope.y>0.){
          back=vec3(.4,.39,.35);
          vec2 tube=vec2(abs(mod(b.x,2.6)-1.3),min(abs(b.z-1.5),abs(b.z-3.2)));
          float works=step(.45,hash(vec2(floor(b.x/2.6),step(2.35,b.z)+seed*9.)));
          shine=step(tube.x,.62)*(1.-smoothstep(.03,.05,tube.y))*works;
        }else back=vec3(.2,.17,.14)*(.75+.25*step(.5,fract(floor(b.x*2.5)*.5+floor(b.z*2.5)*.5)*2.));
      }else{
        float u=reach.x<4.4?b.z:b.x;
        vec2 grid=abs(fract(vec2(u,b.y)/.15)-.5);
        if(b.y<1.9)back=vec3(.5,.51,.46)*(1.-.35*smoothstep(.44,.48,max(grid.x,grid.y))*(1.-smoothstep(.01,.06,f.x)));
        else back=warm?vec3(.42,.34,.22):vec3(.3,.38,.33);
        float shelf=(b.y-1.05)/.42;
        if(shelf>0.&&shelf<3.&&reach.x>=4.4){
          back=mix(back,vec3(.12,.07,.04),step(fract(shelf),.09));
          float item=hash(vec2(floor(u/.12),floor(shelf)+seed*30.));
          float tall=.3+.45*fract(item*7.);
          vec3 goods=item<.12?vec3(.4,.09,.06):item<.24?vec3(.38,.33,.2):item<.32?vec3(.1,.2,.16):back;
          if(fract(shelf)>.09&&fract(shelf)<tall&&abs(fract(u/.12)-.5)<.4)back=goods;
        }
      }
      if(street.x>.5&&reach.x>2.3&&t>2.3){
        vec2 z=from+slope*2.3;
        if(z.y<1.02&&z.y>.08){back=mix(vec3(.28,.26,.22),vec3(.16,.1,.06),step(.94,z.y))*(.9+.1*step(.04,abs(fract(z.x/.9)-.5)));t=2.3;}
      }
      float near=1./(1.+.16*t*t);
      glow=back*lamp*gain*(.12+.5*near)*(.35+.65*smoothstep(.0,1.9,b.y))*(.5+.5*smoothstep(0.,1.6,min(b.x+.2,size.x+.2-b.x)))+lamp*shine*gain*2.2;
      paint=back*(.05+.42*exp(-.7*t));
      if(!entry){
        // Window dressing, a week of wrapping paper round five tins.
        vec2 z=from+slope*.72;
        float crease=abs(airNoise(vec2(z.x*9.+z.y*5.,z.y*13.-z.x*4.)+seed*40.)-.5)+abs(airNoise(vec2(z.x*23.-z.y*17.,z.y*29.+z.x*11.))-.5)*.6;
        float sheet=1.16+.12*airNoise(vec2(z.x*2.3,seed*9.));
        vec3 paper=(which%4==0?vec3(.4,.33,.27):which%4==1?vec3(.42,.36,.22):which%4==2?vec3(.36,.39,.36):vec3(.42,.29,.25))*(.6+.8*crease);
        float cover=step(z.y,sheet);
        paint=mix(paint,paper*.42,cover);
        glow=mix(glow,paper*lamp*gain*.3*(.2+z.y*z.y*.8)*(.55+.45*cos((z.x-size.x*.5)*2.2/size.x)),cover);
        vec2 d=from+slope*.4;
        float base=r.y+.1;
        float middle=(nth+.3+.4*hash(vec2(nth,seed)))*W;
        vec2 tin=vec2((d.x-middle)/.105,(d.y-base)/.125);
        float rows=2.+floor(3.*hash(vec2(nth*3.,seed*5.)));
        float shift_=.5*mod(floor(tin.y),2.);
        float col=floor(tin.x+shift_);
        vec2 inTin=vec2(fract(tin.x+shift_)-.5,fract(tin.y));
        if(tin.y>0.&&tin.y<rows&&abs(col+.5-shift_)*2.<=(rows-floor(tin.y))+.1&&abs(inTin.x)<.46){
          vec3 can=inTin.y<.07||inTin.y>.93?vec3(.2,.2,.19):inTin.y>.36&&inTin.y<.6?vec3(.3,.25,.15):which%3==1?vec3(.36,.08,.05):vec3(.09,.2,.17);
          can*=.45+.75*sqrt(max(0.,1.-4.*inTin.x*inTin.x));
          paint=can*.5;glow=can*lamp*gain*.4;
        }
        if(d.y<base){paint=vec3(.2,.19,.17)*.6;glow=paint*lamp*gain*.7;}
      }
      // Card with the state of the supply.
      vec2 card=(q-vec2(W*.5+.18*(seed-.5),entry?1.52:1.38+.2*seed))/vec2(entry?.8:.95,.2)+.5;
      bool shown=entry||nth==mod(door+2.,bays);
      mirror=2.;
      float dust=.12+.4*smoothstep(.55,.8,stain.x)+.35*splash;
      paint=mix(paint,vec3(.2,.19,.16),dust*.55);glow*=1.-dust*.4;
      if(shown&&card.x>0.&&card.x<1.&&card.y>0.&&card.y<1.){
        vec2 px=vec2(card.x*512.,225.+(1.-card.y)*30.);
        vec2 uv=vec2(cell.x*512.+px.x,3072.+cell.y*256.+px.y)/4096.;
        vec2 dense=vec2(512./(entry?.8:.95),30./.2)*metres;
        float word=smoothstep(.35,.7,sqrt(textureGrad(map,vec2(uv.x,1.-uv.y),dFdx(vMapUv)*dense,dFdy(vMapUv)*dense).g));
        paint=mix(vec3(.47,.42,.31)*(.8+.3*bright),vec3(.07,.05,.06),word)*.75;glow=paint*lamp*gain*.35;mirror=.8;
      }
      float inner=min(min(q.x-r.x,r.z-q.x),min(q.y-(entry?.07:r.y),r.w-q.y));
      if(entry)inner=min(inner,min(abs(q.x-W*.5)+.01,q.y<.36?0.:9.));
      if(q.y>1.9)inner=min(inner,abs(q.y-2.18)+.015);
      float frame=1.-smoothstep(.045-f.x*.7,.045+f.x*.7,inner);
      paint=mix(paint,metal*1.15,frame);glow*=1.-frame;mirror*=1.-frame*.7;
      if(entry&&abs(q.x-W*.5)<.13&&abs(q.y-1.08)<.13&&abs(q.x-W*.5)>.07)paint=vec3(.32,.27,.16);
      o.bend=vec2(sin(q.y*5.+nth*2.)*.012+(hash(vec2(nth,seed))-.5)*.05,cos(q.x*6.+nth)*.012)*(1.-frame);
    }
    c=mix(c,paint,open);
    o.glow=glow*open;
    o.mirror=mix(o.mirror,mirror,open);
  }
  // The board throws its shadow on the top of the glass.
  c*=1.-.55*smoothstep(top-.35,top,p.y);
  o.paint=c;
  return o;
}
#endif
`
