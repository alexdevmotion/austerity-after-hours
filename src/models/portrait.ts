import * as T from 'three'

const anchors = new WeakMap<T.BufferGeometry, T.Vector3>()

export function eyeAnchor(mesh: T.SkinnedMesh) {
  const g = mesh.geometry
  const cached = anchors.get(g)
  if (cached) return cached
  const { bones, boneInverses } = mesh.skeleton
  const head = boneInverses[bones.findIndex((b) => b.name === 'Head')]
  const { position, uv1 } = g.attributes
  const v = new T.Vector3(),
    bounds = new T.Box3()
  for (let i = 0; i < position.count; i++) {
    if (uv1.getX(i) > 0.06) continue
    v.fromBufferAttribute(position, i).applyMatrix4(head)
    v.x = Math.abs(v.x)
    bounds.expandByPoint(v)
  }
  const eye = bounds.getCenter(new T.Vector3())
  if (!bounds.isEmpty()) eye.z = bounds.max.z - (bounds.max.x - bounds.min.x) * 0.5
  anchors.set(g, eye)
  return eye
}

/** Reshape the same baked head around the temples, cheek fat, nose and
 * jawline. This operates before skinning so the lips and eyes keep their
 * expression targets. Inputs are in the head bone's local frame. */
export function ageHead(v: T.Vector3, older: boolean) {
  if (v.y < -0.126 || v.y > 0.106 || v.z < 0.004) return
  const x = Math.abs(v.x),
    y = v.y
  const soft = (n: number, s: number) => Math.exp(-((n / s) ** 2))
  const cheek = soft(x - 0.043, 0.026) * soft(y + 0.013, 0.039)
  const jaw = soft(y + 0.047, 0.028)
  const chin = soft(x, 0.028) * soft(y + 0.065, 0.021)
  const nose = soft(x, 0.013) * soft(y + 0.006, 0.016)
  const side = Math.sign(v.x)
  v.x +=
    side * ((older ? 0.007 : 0.004) * cheek + 0.004 * jaw - 0.002 * soft(y - 0.05, 0.026) * soft(x - 0.065, 0.019))
  v.y -= (older ? 0.009 : 0.005) * cheek + 0.003 * jaw + 0.0025 * nose
  v.z += 0.003 * cheek + (older ? 0.003 : -0.002) * chin + 0.003 * nose
}

/** Use the rest pose so colour stays attached to the cheeks and eyelids as
 * they move. Pixel derivatives soften fine creases outside portrait range. */
export const portraitFunctions = `
  float foldLine(float q,float width) {
    float blur = clamp(fwidth(q)*.59,.00021,.006);
    return 1.-smoothstep(max(.00001,width-blur),width+blur,abs(q));
  }
  float flushAt(vec2 p,vec2 origin,vec2 size) {
    vec2 d=(p-origin)/size;
    return exp(-dot(d,d));
  }
`
export const portraitColour = `
  float glint=0., oily=0., thin=0., lidded=1.;
  vec2 cornea=vec2(0.);
  float hair=step(.075,vFabric.x)*(1.-step(.149,vFabric.x));
  if (eyes>.5&&uEye.z>.01) {
    vec2 iris=vec2(abs(vHead.x)-uEye.x,vHead.y-uEye.y+.00137);
    iris*=.957-.05*uIlie;
    float d=length(iris);
    float edge=clamp(fwidth(d),.00024,.0014);
    // The upper lid and its lashes shade the ball more than the light does.
    float lid=smoothstep(-.0005,.0052,iris.y);
    lidded=1.-.8*lid;
    float blood=texture2D(uWeave,iris*vec2(3.,11.)).r;
    vec3 sclera=mix(vec3(.62,.575,.53),vec3(.6,.4,.35),.5*smoothstep(.0055,.0125,d)+.12*blood);
    sclera*=(1.-.62*lid)*(1.-.35*smoothstep(-.003,-.0065,iris.y));
    // Fibres run out from the pupil, with a paler ring half way.
    float ray=texture2D(uWeave,vec2(atan(iris.y,iris.x)*.19,d*4.)).r;
    vec3 dye=uDye*(.55+.75*ray)*(1.+.75*smoothstep(.0022,.0034,d)*(1.-smoothstep(.0036,.005,d)));
    dye*=1.+.7*smoothstep(.001,-.004,iris.y);
    dye*=1.-.62*lid;
    dye*=1.-.82*smoothstep(.0045,.0059,d);
    cornea=-.42*iris/.0059*(1.-smoothstep(.0052,.0068,d))*vec2(sign(vHead.x),1.);
    dye=mix(vec3(.006,.004,.004),dye,smoothstep(.00282-edge,.00282+edge,d));
    vec3 eye=mix(dye,sclera,smoothstep(.00586-edge,.00586+edge,d));
    diffuseColor.rgb=mix(diffuseColor.rgb,eye,.94);
    vec2 lamp=vec2(.00152*sign(vHead.x),.00156);
    glint=1.-smoothstep(.00042,.00119+edge,length(iris-lamp));
    glint+=.28*(1.-smoothstep(.00018,.00082+edge,length(iris+.93*lamp)));
  }
  if(skin>.5) {
    // Ears, nostrils and fingers let the sun through.
    float side=abs(vHead.x);
    thin=side>.3 ? .3*smoothstep(.56,.64,-vHead.y) : smoothstep(.069,.082,side)*(1.-smoothstep(.02,.06,vHead.z))*step(-.09,vHead.y);
    if(side<.3) thin=max(thin,.5*flushAt(vec2(side,vHead.y),vec2(.012,-.009),vec2(.006,.005))*step(.08,vHead.z));
  }
  if(skin>.5&&uTailored>.5&&closeUp>0.) {
    float x=abs(vHead.x);
    if(x>.3){
      // These rigid hands hang below the shoulder in the bind pose.
      // Colour stays on the knuckles when either arm is raised.
      float fingers=smoothstep(.461,.574,-vHead.y);
      diffuseColor.rgb*=1.+closeUp*(vec3(-.052,-.11,-.118)+vec3(.039,-.093,-.064)*fingers
                                  +.093*(thread.r-.5)+.113*(stain-.5));
    }else{
      float throat=smoothstep(.057,.099,-vHead.y)*(1.-smoothstep(.105,.191,-vHead.y));
      float ear=smoothstep(.064,.078,x)*(1.-smoothstep(.033,.077,vHead.z));
      diffuseColor.rgb*=1.+closeUp*(vec3(.091,-.097,-.101)*ear-.39*throat);
      softEdge*=1.-.76*closeUp*throat;
    }
  }
  if (skin>.5&&vHead.z>.014&&abs(vHead.x)<.093&&abs(vHead.y)<.105) {
    vec2 p=vec2(abs(vHead.x),vHead.y);
    p.y-=clamp(uEye.y-.0315,0.,.01)*smoothstep(-.006,.035,p.y);
    float cheek=flushAt(p,vec2(.042,.001),vec2(.021,.017));
    float orbit=flushAt(p,vec2(.031,.029),vec2(.024,.012));
    float lip=flushAt(p,vec2(.004,-.03),vec2(.017,.0065));
    float sides=flushAt(p,vec2(.017,-.008),vec2(.007,.009));
    vec2 skinUV=vHead.xy+vHead.z*vec2(.51,-.39);
    float tone=thread.r;
    float warmth=texture2D(uWeave,skinUV*.241).r;
    float tilt=1.-smoothstep(.043,.082,p.x);
    float nose=flushAt(p,vec2(.004,-.006),vec2(.014,.009));
    float lift=flushAt(p,vec2(.026,.046),vec2(.028,.0046));
    float blush=(.4+.6*uFace.y)*((.68+.46*warmth)*cheek+.62*nose);
    oily=max(nose,max(.8*lip,flushAt(p,vec2(0.,.062),vec2(.03,.016))));
    diffuseColor.rgb *= 1.-.14*orbit-.117*sides+.063*lift;
    diffuseColor.rgb *= 1.+vec3(.205,-.088,-.054)*blush+vec3(.115,-.242,-.183)*lip;
    diffuseColor.rgb *= 1.+.164*(tone-.5)+.058*(warmth-.5);
    // Keep detail on the near cheek and chin in bright shop windows.
    diffuseColor.rgb *= 1.-.123*smoothstep(.41,.78,diffuseColor.r);
    if(uTailored>.5) {
      float mouth=flushAt(p,vec2(.002,-.031),vec2(.019,.007));
      float inner=1.-smoothstep(.02,.025,vHead.z-uEye.z);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.044,.009,.008),mouth*inner);
      if(closeUp>0.) {
        float bridge=flushAt(p,vec2(.004,.016),vec2(.006,.018));
        float wing=flushAt(p,vec2(.01,-.011),vec2(.007,.0036));
        float jaw=flushAt(p,vec2(.048,-.034),vec2(.024,.022));
        float cheekbone=flushAt(p,vec2(.043,.008),vec2(.023,.009));
        float crease=flushAt(p,vec2(.03,.037),vec2(.023,.005));
        float chin=flushAt(p,vec2(.009,-.043),vec2(.018,.0047));
        float relief=.115*bridge+.089*cheekbone-.23*wing-.185*jaw-.156*crease-.24*chin;
        vec3 cold=vec3(.122,-.077,-.046)*(cheek+.65*nose+.51*lip);
        diffuseColor.rgb*=1.+closeUp*(relief+cold+vec3(-.083,-.048,.019)*orbit);
      }
    }
    if(uFace.z>0.) {
      // A day or two since the last blade. It grows below the cheekbone
      // and around the mouth, in dots at arm's length.
      float grown=(1.-smoothstep(-.03,.016,p.y-.91*p.x+.043))*(1.-lip)*smoothstep(.0,.04,vHead.z);
      float dots=mix(.75,1.4*(1.-thread.r),1.-smoothstep(1.,3.5,vViewPosition.z));
      diffuseColor.rgb*=1.-uFace.z*grown*dots*vec3(.5,.45,.38);
    }
    if(uAge>.0) {
      float under=p.x-.031;
      float tear=p.y-.017-13.*under*under;
      float smile=p.x-(.018+.396*clamp(-p.y-.006,0.,.04));
      float side=1.-smoothstep(.017,.024,abs(p.y+.025));
      float wing=p.x-.042;
      float crows=foldLine(p.y-.029+.68*wing,.00053)+foldLine(p.y-.029+.28*wing,.00048);
      float creases=side*.208*foldLine(smile,.00122)
        +.196*foldLine(tear,.001)* (1.-smoothstep(.011,.021,abs(under)))
        +.18*crows*smoothstep(0.,.007,wing)*(1.-smoothstep(.009,.027,wing))
        +.163*foldLine(p.y-.055-.0022*sin(p.x*117.),.0008)*tilt;
      float ridge=side*.085*foldLine(smile-.0023,.0013);
      float speck=texture2D(uWeave,p*.43+vHead.z*.28).r;
      float spot=smoothstep(.82,.962,speck)*(.22+.78*cheek);
      diffuseColor.rgb *= vec3(1.,.959,.913) *
        (1.+uAge*(ridge-creases-.118*orbit-.066*side*tilt-.225*spot+.122*(tone-.5)));
    }
    if(uIlie>.5) {
      // Stubble thins between the jaw and the cheekbones. Preserve the
      // cheek scar and the lips while easing the edge of the baked beard.
      float jaw=p.y-.91*p.x+.043;
      float beard=1.-smoothstep(-.039,.021,jaw);
      float brow=flushAt(p,vec2(.024,.043),vec2(.017,.004));
      float darkness=1.-smoothstep(.09,.47,diffuseColor.r);
      float fade=1.-smoothstep(.009,.037,abs(jaw));
      float cheekFade=fade*smoothstep(.019,.032,p.x)*(1.-smoothstep(.064,.077,p.x));
      float grain=texture2D(uWeave,(p+vec2(-.49,.13)*vHead.z+vHead.x*.13)*4.91).r;
      vec3 stubble=mix(vec3(.544,.232,.109),vec3(.329,.147,.077),beard);
      stubble *= 1.+(.17+.37*beard)*(grain-.5)+.174*(warmth-.5);
      float dy=vHead.y-uEye.y;
      float scar=foldLine(vHead.x-.036+.44*dy+.0007*sin(450.*dy),.00104)
        *smoothstep(-.05,-.037,dy)*(1.-smoothstep(-.022,-.008,dy));
      diffuseColor.rgb=mix(diffuseColor.rgb,stubble,
        ((.18+.16*darkness)*beard+.694*cheekFade)*(1.-lip)*smoothstep(.008,.041,vHead.z));
      diffuseColor.rgb *= 1.+vec3(.17,-.193,-.117)*scar;
      diffuseColor.rgb *= 1.+.081*brow;
    }
  }
  if(hair>.5&&uEye.z>.01) {
    float arch=smoothstep(.036,.054,vHead.z)*(1.-smoothstep(.053,.063,abs(vHead.x)))
      *smoothstep(-.006,.006,vHead.y-uEye.y)*(1.-smoothstep(.03,.044,vHead.y-uEye.y));
    float shade=dot(diffuseColor.rgb,vec3(.22,.71,.07));
    float strand=thread.r;
    vec3 fibre=diffuseColor.rgb;
    if(uIlie>.5) {
      float whisker=(1.-smoothstep(.001,.006,vHead.y))*smoothstep(.081,.099,vHead.z);
      // Dark curls with grey brushed in at the temples, as on the poster.
      float temple=smoothstep(.05,.07,abs(vHead.x))*smoothstep(-.03,.02,vHead.z)*(1.-smoothstep(.07,.11,vHead.y));
      vec3 curl=vec3(.03,.019,.0135)*(.5+1.75*sqrt(shade))*(.4+1.2*strand);
      fibre=mix(curl,vec3(.13,.115,.1)*(.35+1.3*strand),.62*temple*smoothstep(.35,.8,strand));
      vec3 bristle=mix(vec3(.15,.092,.058),vec3(.31,.25,.19),smoothstep(.56,.72,strand)*.7)*(.45+1.2*strand);
      fibre=mix(fibre,bristle,.92*whisker);
    }else if(uTailored>.5){
      vec3 dye=uHair*clamp(.394+1.065*sqrt(shade),.37,1.26);
      float beard=1.-smoothstep(.009,.032,vHead.y);
      fibre=mix(fibre,dye,.46+.17*beard);
      if(uAge>.5)fibre=mix(fibre,dye+.013,.796);
    }
    fibre=mix(fibre,uLocks.rgb*(.3+1.55*sqrt(shade))*(.35+1.3*strand),uLocks.a);
    // A moustache is always a little fairer than the head.
    float beard=(1.-smoothstep(.001,.012,vHead.y))*smoothstep(.06,.08,vHead.z);
    fibre*=1.+.75*beard*(1.-uIlie);
    float grey=.012*uAge;
    fibre=mix(fibre,(mix(vec3(.11,.071,.047),uLocks.rgb*1.4,.6*uLocks.a)+grey)*(.45+1.2*strand),arch*.85);
    if(uTailored>.5&&closeUp>0.) {
      float nap=thread.r;
      float light=smoothstep(.003,.128,vHead.y);
      fibre*=1.+closeUp*(.449*(nap-.5)+.126*light-.196*(1.-light));
    }
    diffuseColor.rgb=fibre*(.839+.322*strand);
  }
`
