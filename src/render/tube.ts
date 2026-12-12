/** A convex CRT and its own signal. The final pixels inside the main set
 * match screen space, so the camera can dolly straight through the glass. */
export const tubeVertex = /*glsl*/ `
  attribute vec2 program;
  varying vec2 v,id;
  void main(){
    v=uv;
    id=program;
    vec2 k=(v-.5)*2.;
    vec3 p=position;
    p.xy*=vec2(1.)-.047*k.yx*k.yx;
    p.z+=.105*(1.-k.y*k.y)*(1.-k.x*k.x);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
  }`

export const tubeFragment = /*glsl*/ `
  uniform sampler2D sheet,live;
  varying vec2 v,id;
  uniform float t,ending,travel;
  uniform vec2 size;
  float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  vec3 grade(vec3 x){
    x=max(vec3(.0),x-.003);
    return x*(1.71*x+.86)/(x*(1.65*x+1.06)+.73);
  }
  vec3 tap(float k,vec2 p) {
    vec2 tc=vec2(mod(k,4.),2.-floor(k/4.));
    return texture2D(sheet,(tc+clamp(p,.009,.991))/vec2(4.,3.)).rgb;
  }
  void main(){
    float n=id.y;
    bool mainSet=id.x<.5;
    float cut=mainSet ? smoothstep(.60,1.,travel) : 0.;
    vec2 s=gl_FragCoord.xy/size;
    vec2 k=(v-.5)*2.;
    float r=dot(k,k);
    vec2 edge=abs(k)-vec2(.862,.816);
    float mask=length(max(edge,0.)*vec2(1.33,1.))-.163;
    if(mask>0.)discard;
    float frame=floor(t*23.96);
    float grain=hash(floor(gl_FragCoord.xy*vec2(.84,1.))+vec2(frame,n));
    float l=floor(v.y*264.);
    float row=hash(vec2(l+n*117.,frame));
    float rolling=fract(v.y+t*(.72+.012*n)+n*.461);
    float drop=1.-smoothstep(.0,.08,abs(rolling-.4));
    float change=1.-smoothstep(.0,.064,min(abs(t-.62),abs(t-2.27)));
    float burst=(mainSet?change:(1.-smoothstep(0.,.09,abs(fract(t*.63+n*.33)-.6))))*(1.-cut);
    vec2 p=v+k*r*.021;
    p.x+=.0032*(row-.5)+.004*drop*sin(t*47.+v.y*39.)+burst*(row-.45)*.054;
    float ch=id.x;
    if(mainSet){
      if(ending>.5)ch=t<.71?15.:2.;
      else ch=t<.62?0.:(t<2.27?1.:15.);
    }
    else if(ending>.5&&ch!=13.&&ch!=14.)ch=8.+mod(n,4.);
    vec3 c=vec3(.002,.003,.004);
    if(ch<12.5) {
      float d=(.0036+burst*.012+drop*.004)*(1.-cut);
      c=tap(ch,p);
      c.r=tap(ch,p+vec2(d,0.)).r;
      c.b=tap(ch,p-vec2(d,0.)).b;
    }else if(ch>14.5) {
      vec2 tv=(p-.5)*min(vec2(1.),vec2(1.36*size.y/size.x,size.x/size.y/1.36))+.5;
      c=grade(texture2D(live,mix(tv,s,cut)).rgb*1.17);
      if(!mainSet)c=vec3(.72,.92,1.)*dot(c,vec3(.23,.66,.11));
    }else if(ch>13.5)c=vec3(.68,.86,1.)*pow(grain,2.)*.74;
    if(ch!=13.) {
      float raster=sin(v.y*1237.);
      float stripe=sin(gl_FragCoord.x*2.0944);
      float flicker=.968+.023*sin(t*77.+n)+.013*sin(t*33.);
      c*=mix(flicker-.23*drop+.076*raster+.029*stripe,1.,cut);
      c+=(grain-.48)*(.029+burst*.23)*(1.-cut);
      c+=vec3(.034,.042,.044)*(1.-cut);
      c*=1.-min(.47,r*.28)*(1.-cut);
      c*=mainSet?1.06:(.30+mod(n,4.)*.044);
      c=mix(c,c.bgr,burst*.58);
    }
    // A broad softbox and a narrow strip light reflected in the curved glass.
    float soft=1.-smoothstep(.0,.44,length((k-vec2(-.56,.74))*vec2(.56,1.13)));
    float bar=k.y-k.x*.13+.135*k.x*k.x;
    float line=smoothstep(.71,.745,bar)*(1.-smoothstep(.82,.85,bar))*(1.-smoothstep(-.8,.22,k.x));
    float rim=(1.-smoothstep(.001,.036,-mask))*smoothstep(.33,.9,k.y);
    c+=vec3(.67,.87,.96)*(.15*line+.058*soft+.082*rim)*(1.-cut);
    c*=.77+.23*smoothstep(0.,.036,-mask);
    float bezel=1.-.84*dot(s-.5,s-.5);
    c*=mix(bezel,1.,cut);
    gl_FragColor=vec4(max(c,vec3(0.)),1.);
    #include <colorspace_fragment>
  }`

export const caseVertex = /*glsl*/ `
  varying vec3 vPos,vNormal,paint,vLocal;
  void main(){
    vec4 p=instanceMatrix*vec4(position,1.);
    mat3 m=mat3(instanceMatrix);
    vNormal=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
    vPos=p.xyz;
    vLocal=position;
    paint=instanceColor;
    gl_Position=projectionMatrix*modelViewMatrix*p;
  }`
export const caseFragment = /*glsl*/ `
  uniform sampler2D noiseMap;
  varying vec3 vPos,vNormal,paint,vLocal;
  void main(){
    vec3 n=normalize(vNormal);
    vec3 view=normalize(cameraPosition-vPos);
    vec3 halfVector=normalize(normalize(vec3(-.72,1.1,.77))+view);
    vec2 uv=vPos.xy+vPos.z*vec2(.39,.55);
    float noise=texture2D(noiseMap,uv*1.3).r;
    float wear=texture2D(noiseMap,uv*vec2(.14,1.6)).g;
    float bright=1.-smoothstep(1.,4.5,length(vPos.xy*vec2(.9,1.3)));
    float area=smoothstep(-.48,.06,vPos.z);
    float key=max(0.,dot(n,normalize(vec3(-.72,1.1,.77))));
    float rim=max(0.,dot(n,normalize(vec3(.8,.71,-.92))));
    float accent=pow(max(0.,dot(n,halfVector)),28.);
    float fresnel=pow(1.-clamp(dot(n,view),0.,1.),4.);
    float seam=1.-.27*smoothstep(.42,.50,max(abs(vLocal.x),abs(vLocal.y)));
    vec3 color=paint*vec3(.27,.29,.34);
    color+=key*paint*vec3(1.,.80,.61)*1.32;
    color+=vec3(.41,.70,1.)*(rim*.43+fresnel*.11)+
           vec3(1.,.85,.70)*(.37*accent+.007*area);
    color*=mix(.39,1.,bright)*(.52+.48*area)*(.72+noise*.37+wear*.17)*seam;
    color+=max(paint-1.,0.)*1.25;
    color+=.005*noise;
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`
