// The knit follows the deformed stocking. The broad scattering lobe
// and the end-on filament reflection have different angular widths.
vec3 stocking(vec3 rgb,vec3 N,vec3 L,float shadowStrength){
 float y=1381.-resting.y/.00127;
 if(y<850.)return rgb;
 vec3 H=normalize(L+vec3(0.,0.,1.));
 vec3 T=legAxis-N*dot(legAxis,N);
 T*=inversesqrt(max(.0001,dot(T,T)));
 vec3 B=cross(N,T);
 float nh=max(dot(N,H),0.),nz=clamp(N.z,0.,1.);
 float h=dot(H,B),v=dot(H,T);
 float band=1.-smoothstep(892.,900.,y);
 float knee=exp(-sq((y-993.)/32.));
 float calf=exp(-sq((y-1110.)/72.));
 float thigh=exp(-sq((y-931.)/63.));
 float ankle=smoothstep(1164.,1304.,y);
 float back=1.-smoothstep(-21.,10.,resting.z/.00127);
 float broad=exp(-8.4*h*h-3.06*v*v)*nh;
 float narrow=exp(-86.*h*h-4.6*v*v)*nh;
 float streak=exp(-710.*sq(h+.016)-6.2*v*v)*nh;
 float top=exp(-sq((y-918.)/27.));
 float density=.5+.5*(1.-band);
 float light=(.044+.014*calf+.006*knee)*broad+(.013+.018*thigh)*narrow;
 light+=streak*(.047*top+.007*calf)*(.91-.72*back);
 light*=density*(1.-.65*shadowStrength)*(1.-.49*ankle);
 // Account for the longer optical path near grazing angles, without
 // transparency sorting or a second shell on the leg.
 float lengthening=1.-exp(-.42*(1./max(.11,nz)-1.));
 vec3 film=mix(vec3(.20,.153,.183),vec3(.182,.136,.203),float(mood>0));
 rgb=mix(rgb,film,.49*lengthening);
 float silk=pow(max(1.-nz,0.),2.9)*(.23+.77*max(0.,dot(L,N)));
 rgb+=light*vec3(1.01,.928,.94)+vec3(.055,.047,.075)*silk;
 // Filter at the pixel footprint. A hint of hosiery ribs remains only
 // where the image can resolve it. Use the bind coordinates across UV joins.
 float rib=(abs(resting.x)*.80+resting.z*.42)*1155.;
 float fill=y*1.32;
 float line=cos(6.2831853*rib)*(1.-smoothstep(.16,.46,fwidth(rib)));
 float crossYarn=cos(6.2831853*fill)*(1.-smoothstep(.12,.46,fwidth(fill)));
 rgb*=1.+(.008+.009*band)*line+.005*crossYarn;
 // Soft V-shaped change of tension below the cap. The two tendons
 // remain distinct in the hollow. Sheet masks follow the skin, not the lens.
 float dx=abs(resting.x)/.00127-49.4+.10*(y-1002.);
 float py=y-1002.;
 float face=smoothstep(10.,33.,resting.z/.00127);
 float border=abs(dx+1.)-14.9+.27*py;
 float tendon=exp(-sq(border/3.4)-sq((py-3.)/13.));
 float apex=exp(-sq((py-12.+.048*dx*dx)/3.9)-sq(dx/12.));
 float seam=exp(-sq((py-.7+.13*dx-.014*dx*dx)/2.25)-sq(dx/15.));
 float folds=exp(-sq((abs(dx)-13.7-.082*py)/3.35)-sq((py+1.7)/15.));
 rgb*=1.-(.076*tendon+.063*apex)*face-(.091*seam+.070*folds)*back;
 // Occlusion between the two compressing surfaces. Roll the line
 // around the sides of the knee and taper it below the hamstrings.
 float z=resting.z/.00127;
 float side=clamp(dx/29.,-1.,1.);
 // At flexion the knit pulls over the two condyles. The easing
 // below the rim of the patella is a broad change of coverage.
 float stretched=flexion*flexion;
 float distal=py-11.-3.4*side;
 float flank=exp(-sq((z-19.5)/11.5))*smoothstep(.34,.89,abs(side));
 float condyle=exp(-sq((py+6.-4.2*side)/12.));
 float relax=exp(-sq(distal/8.7));
 float patellar=exp(-sq((py+1.)/16.))*exp(-sq((dx+.6)/15.))*face;
 float tubercle=exp(-sq((py-28.)/13.))*exp(-sq(dx/14.))*face;
 rgb*=1.+stretched*(flank*(.111*condyle-.083*relax)+.041*patellar+.043*tubercle-.038*relax*face);
 float q=py-1.35+4.2*side-5.6*side*side-1.5*exp(-sq((side+.53)/.32));
 float occlusion=(1.-smoothstep(-15.,9.,z))*(.49+.51*back);
 float undercut=smoothstep(-23.,-10.,z)*(1.-smoothstep(-9.,9.,z))*smoothstep(.1,.63,side);
 float fold=exp(-sq(q/3.2));
 float gather=exp(-sq((q-15.2+2.4*side)/3.3));
 // The first return pleat on the inside of the calf and the shorter
 // one on the outside of the thigh run in different directions.
 float calfTuck=q-12.6+4.3*side;
 float upperTuck=q+10.7+2.6*side;
 float gatherSide=exp(-sq((side+.43)/.50));
 float thighSide=exp(-sq((side-.57)/.48));
 float ripple=(.060*exp(-sq(calfTuck/2.15))-.044*exp(-sq((calfTuck-3.7)/2.6)))*gatherSide
             +(.065*exp(-sq(upperTuck/2.6))-.043*exp(-sq((upperTuck+4.4)/3.2)))*thighSide;
 float narrowFold=exp(-sq((q+1.65*side)/2.2));
 float shade=flexion*occlusion*(.096*exp(-sq(q/10.8))+.113*fold+.042*narrowFold+.026*gather+flexion*ripple);
 // Only the centre of the fold occludes both faces. The return on
 // the calf catches the light over a wider area than the crease.
 float pinch=exp(-sq((q-.25-1.8*side)/2.9));
 shade+=stretched*undercut*(.10*pinch-.061*exp(-sq((q-7.)/5.6)));
 float transition=exp(-sq((py+22.)/17.))*face;
 rgb*=1.+stretched*(.040*transition-.039*apex*face+.029*flank*condyle);
 rgb*=vec3(1.)-shade*vec3(.95,.98,.88);
 rgb+=vec3(.013,.012,.017)*flexion*occlusion*exp(-sq((q-6.5)/5.))*nz;
 return rgb;
}
