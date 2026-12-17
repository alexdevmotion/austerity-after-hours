/** Tailor the two shopfront coats in bind space. Both halves of the long
 * coat have their own UV island. Travelling across the join in metres keeps
 * the belt, placket and buttonholes together while the wearer leans over.
 * The blue blazer has a shorter hem and higher pockets. */
export const tailoring = `
  float closeUp=1.-smoothstep(3.6,7.4,vViewPosition.z);
  float softEdge=1.;
  if(closeUp>0. && uStreetCut>0. && vFabric.y>.5){
    bool longCoat=uStreetCut>1.5;
    float x=abs(vHead.x), y=-vHead.y;
    float seam=max(.00065,vViewPosition.z*.00071);
    vec3 shell=diffuseColor.rgb;
    // Keep wool flecks close to the dye. The original lining is cut much
    // lighter below the waist and has a narrow raised pipe down the vent.
    float lint=1.+.204*(thread.g-.5)+.154*(thread.r-.5)-.224*mud;
    vec3 wool=uCoat*lint;
    shell=mix(shell,wool*.857,.157);
    if(longCoat) shell*=1.-.111*smoothstep(.552,.639,y);
    if(vHead.z>.014 && x<.218){
      softEdge-=closeUp*.92;
      float front=smoothstep(.014,.049,vHead.z);
      float lapel=x-(longCoat?.125-.343*y:.107-.307*y);
      float bib=1.-smoothstep(.325,.386,y);
      float falloff=smoothstep(.093,.155,y)*front*bib;
      float piping=1.-smoothstep(.001,.0025+seam,abs(lapel-.005));
      float facing=smoothstep(-.001,.005,lapel)*(1.-smoothstep(.018,.049,lapel));
      float turn=1.-smoothstep(.003,.011,abs(lapel+.003));
      shell*=1.+falloff*(.367*facing+.282*piping-.366*turn);
      if(longCoat){
        float lining=falloff*(1.-smoothstep(-.017,-.004,lapel));
        shell=mix(shell,vec3(.049,.05,.058)*lint,lining*.85);
      }
      // Slanted welt pockets with a shadow under the lower fold.
      float welt=x-(longCoat?.161:.101)+(y-(longCoat?.788:.529))*.506;
      float cut=abs(y-(longCoat?.788:.529));
      float lengthwise=front*(1.-smoothstep(-seam,seam,cut-(longCoat?.073:.050)));
      float pocket=1.-smoothstep(.001,.005+seam,abs(welt+.008));
      float binding=1.-smoothstep(.007,.009+seam,abs(welt-.003));
      float stitch=1.-smoothstep(.0008,.0016+seam,abs(welt-.008));
      shell*=1.+lengthwise*(.216*binding+.421*stitch-.574*pocket);
      float line=vHead.x+(longCoat?.016:.011);
      float flap=smoothstep(.327,.394,y)*front;
      shell*=1.+flap*(.182*(1.-smoothstep(.001,.004+seam,abs(line-.005)))
                      -.52*(1.-smoothstep(.001,.006+seam,abs(line))));
    }
    if(longCoat&&y>.541&&y<.723){
      float belt=y-.639+.012*vHead.x;
      float edge=abs(belt);
      float shadow=1.-smoothstep(.028,.052,edge);
      float leather=1.-smoothstep(.028-seam,.028+seam,edge);
      float loop=abs(x-.117);
      float keeper=1.-smoothstep(.008,.01+seam,loop);
      float topstitch=1.-smoothstep(.0007,.0015+seam,abs(edge-.022));
      vec3 strap=vec3(.041,.024,.02)*lint;
      strap*=1.-4.81*belt+.497*topstitch+.43*keeper-.4*(1.-smoothstep(.001,.005+seam,abs(loop-.01)));
      shell=mix(shell*(1.-.51*shadow),strap,leather);
      if(vHead.z>.105 && x<.055){
        vec2 rim=vec2(x-.033,edge-.0195);
        float frame=max(rim.x,rim.y);
        float metal=1.-smoothstep(.0022,.0038+seam,abs(frame));
        float prong=(1.-smoothstep(.001,.0023+seam,edge))*(1.-smoothstep(.018,.021+seam,abs(vHead.x-.017)));
        vec3 brass=vec3(.314,.207,.097)*(.92-.33*smoothstep(-.002,.002,frame)+.31*thread.r-9.*belt);
        shell=mix(shell,brass,max(metal,prong));
      }
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,shell,closeUp);
  }
`
