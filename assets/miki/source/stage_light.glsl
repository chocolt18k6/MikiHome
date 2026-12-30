// Value design in display space, with metallic and hair micro-lobes in linear light.
// Faces keep their painted lighting planes. The camera never offsets the vertices.
uniform int mood; // 0 proofing, 1 twilight, 2 dusk, 3 moonlight, 4 portrait studio
uniform float seconds;
float sq(float x){return x*x;}
float band(float x,float w,float feather){
    return 1.-smoothstep(w,w+feather,abs(x));
}
// The key direction is expressed in the posed head's frame. Shape the
// cheek shadow as a curved plane, keeping eyes and mouth above this wash.

vec3 facePlanes(vec3 color,vec3 localKey,vec3 N,float shadowMask,float contact){
   vec3 p=resting/.00127;p.y=1381.-p.y;
   float u=abs(p.x),top=smoothstep(213.,258.,p.y);
   float facing=smoothstep(7.,37.,p.z)*top*(1.-smoothstep(330.,345.,p.y));
   float side=localKey.x;
   float warmth=smoothstep(.06,.83,abs(side));
   float across=p.x*sign(side);
   float orbit=band(p.y-269.,9.,7.)*smoothstep(10.,19.,u)*(1.-smoothstep(51.,57.,u));
   float mouth=band(p.y-312.,3.,7.)*(1.-smoothstep(8.,20.,u));
   float clear=facing*(1.-.7*orbit)*(1.-.79*mouth);
   // Continuous cheek curve, with a lifted shadow above the lower lid.
   float bridge=exp(-sq((p.y-286.)/8.55));
   float volume=exp(-sq((p.y-292.)/20.5));
   float boundary=-83.+66.*warmth+13.*(1.-smoothstep(-.54,.48,localKey.z));
   boundary+=8.*bridge-7.*volume-4.7*orbit+5.5*smoothstep(302.,323.,p.y);
   float sdf=across-boundary;
   float soft=1.-smoothstep(-13.,11.,sdf);
   float hard=1.-smoothstep(-1.2,2.7,sdf);
   float crescent=exp(-sq((sdf-1.3)/4.1))*warmth;
   float mask=(.076*hard+.12*soft)*clear;
   color*=mix(vec3(1.),vec3(.85,.57,.67),mask);
   color+=vec3(.026,.004,.003)*clear*crescent;
   float temple=band(p.y-259.,14.,16.)*smoothstep(5.,52.,u);
   float lidTint=smoothstep(.19,.62,contact)*temple*clear;
   color*=1.-vec3(.018,.061,.048)*lidTint;
   // A small, soft-edged wedge under the tip, spread by oblique lighting.
   vec2 nose=vec2(p.x,p.y-287.72);
   float x=nose.x+side*(2.17+.27*nose.y);
   float fall=1.-smoothstep(.29,1.42,length(vec2(x/(.87+2.64*warmth+.155*clamp(nose.y,-1.,3.)),(nose.y-1.26)/2.95)));
   float shine=exp(-dot(nose/vec2(1.25,2.6),nose/vec2(1.25,2.6)));
   color*=1.-vec3(.062,.115,.119)*fall*clear*(.32+.64*warmth)*(1.-shine);
   float fold=smoothstep(.24,.54,contact)*exp(-sq((p.y-252.)/9.))*clear;
   color*=1.-vec3(.024,.037,.043)*fold;
   // Local bounce from the lit cheek and a small pale rim on the cool side.
   float pearly=volume*smoothstep(25.,40.,u)*(1.-smoothstep(50.,60.,u));
   float wrap=pearly*clear*pow(1.-max(0.,N.z),2.1);
   color+=vec3(.051,.039,.063)*wrap;
   return color;
}
vec3 stageLight(vec3 rgb,vec3 base,vec3 N,vec3 L,float contact,float d,float halfLight){
   float side=mood==2?-1.:1.;
   float cool=mood==3?1.:0.;
   vec3 rimTint=mix(vec3(1.,.785,.632),vec3(.676,.821,1.),cool);
   vec3 keyTint=mix(vec3(1.024,.996,.991),vec3(.939,.963,1.052),cool);
   vec3 shadowTint=mix(vec3(.748,.762,.91),vec3(.882,.763,.817),float(mood==2));
   vec3 bounce=vec3(.099,.104,.22);
   if(mood==2){
      rimTint=vec3(1.12,.717,.394);
      keyTint=vec3(1.086,1.004,.922);
      shadowTint=vec3(.87,.692,.832);
      bounce=vec3(.231,.133,.159);
   }else if(mood==3){
      rimTint=vec3(.633,.903,1.07);
      keyTint=vec3(.908,.988,1.095);
      shadowTint=vec3(.671,.767,.962);
      bounce=vec3(.083,.159,.251);
   }
   if(mood==4){
      rimTint=vec3(1.18,1.066,.967);
      keyTint=vec3(.987,.963,.956);
      shadowTint=vec3(.763,.737,.816);
      bounce=vec3(.136,.115,.194);
   }
   vec3 backLight=mood==2?normalize(vec3(.972,.466,-.765)):normalize(vec3(-.53*side,1.,-.67));
   vec3 returnLight=normalize(vec3(.922*side,.135,-.73));
   if(mood==4){
     backLight=normalize(vec3(-.39,.862,-.462));
     returnLight=normalize(vec3(.813,.253,-.893));
   }
   float fresnel=1.-clamp(N.z,0.,1.);
   float back=max(0.,dot(N,backLight));
   float ret=max(0.,dot(N,returnLight));
   float roll=pow(back,1.62)*(.48+.52*smoothstep(.12,.42,back));
   float lower=pow(ret,1.44)*(.5+.5*smoothstep(.07,.35,ret));
   float heaven=.74+.27*smoothstep(.76,1.55,world.y);
   float sky=clamp(N.y*.5+.5,0.,1.);
   float floorBounce=smoothstep(.23,.79,-N.y);
   float key=smoothstep(.053,.172,d)*(1.-contact*.87);
   float lightSide=smoothstep(-.24,.71,d)*(1.-contact*.69);
   float shadow=1.-lightSide*.44-key*.56;
   float amb=smoothstep(.18,.65,world.y);
   float v=dot(rgb,vec3(.24,.58,.18));
   vec3 env=vec3(.034,.039,.074)*(.52+.48*sky);
   vec3 backGlow=(rimTint*roll*.71+vec3(.378,.501,.856)*lower*.711)*heaven;
   vec3 rimSpec=vec3(0.);
   vec3 shade=rgb;
   if(m==2){
      // Bright, narrow anisotropic reflections wrap around the crown.
      float crown=smoothstep(1.398,1.558,resting.y);
      float coolRim=.1+.9*smoothstep(.24,.69,ret);
      float silk=smoothstep(.04,.34,v);
      shade=rgb*mix(vec3(.80,.78,.967),keyTint,lightSide*.72+.25);
      shade+=env*(.396+.21*crown)+sky*vec3(.026,.028,.035);
      float plane=smoothstep(.065,.47,lightSide)*(.36+.64*crown);
      vec3 graphite=vec3(dot(shade,vec3(.29,.6,.11)));
      shade=mix(shade,graphite,plane*.16)*(1.-.046*crown);
      shade+=rimTint*crown*(.012+.069*sq(sky))*smoothstep(.23,1.,.5-.49*N.x*side);
      rimSpec=backGlow*(.73+.366*silk);
      rimSpec+=max(0.,N.y)*rimTint*crown*pow(fresnel,1.69)*.292;
      rimSpec+=.069*coolRim*vec3(.45,.69,1.)*fresnel;
      shade+=vec3(.032,.012,.048)*floorBounce;
   }else if(m==6){
      vec2 at=u*512.+vec2(-256.,224.);
      float eye=band(at.y-402.,21.,47.)*(1.-smoothstep(164.,215.,abs(at.x)));
      float face=smoothstep(.024,.072,resting.z);
      float skin=smoothstep(.21,.54,v);
      float soft=1.-smoothstep(-.50,.08,d);
      float cut=1.-smoothstep(-.275,-.185,d);
      float fringe=(1.-smoothstep(364.,417.,at.y))*contact;
      float hairBelow=contact*smoothstep(122.,193.,abs(at.x));
      float occlusion=.048*shadow+.173*soft+.235*cut+.36*fringe+.173*hairBelow;
      float throat=smoothstep(569.,646.,at.y);
      float beak=band(at.x-4.,2.,4.)*band(at.y-468.,3.,5.)*face;
      float neckLight=throat*(.11+.15*contact);
      float amount=(occlusion+neckLight)*(.36+.64*skin)*(1.-.69*eye);
      vec3 warm=vec3(.989,.939,.934);
      shade=mix(rgb*warm,rgb*vec3(.867,.651,.743),amount);
      shade+=vec3(.02,.013,.032)*skin*(.25+floorBounce);
      shade+=mix(vec3(.024,.008,.005),vec3(.001,.019,.048),cool)*lightSide*skin;
      shade-=vec3(.014,.022,.019)*beak*(1.-.63*lightSide);
      shade+=vec3(.011,.013,.028)*sq(eye);
      shade=facePlanes(shade,transpose(rot*headAxes)*L,N,shadow,contact);
      rimSpec=backGlow*(.28*skin+.048)*(1.-eye*.7);
   }else if(m==9){
      // Keep the reflected window and the violet lower meniscus inside
      // the same curved cap. Keep highlight energy out of its dark rim.
      vec2 p=(u-.5)*43.;
      vec3 eyeKey=transpose(rot*headAxes)*L;
      vec2 spot=vec2(2.76*side-1.16*eyeKey.x,-.83-1.07*eyeKey.y)+.136*vec2(sin(seconds*1.256637),cos(seconds*.628318));
      vec2 dd=p-spot;
      float glow=exp(-.312*dot(dd,dd));
      float sun=1.-smoothstep(.29,.69,length(dd*vec2(1.,1.17)));
      float sparkle=exp(-3.26*dot(dd,dd));
      float r=length((p-vec2(.0,.38))/vec2(11.81,12.54));
      float pool=exp(-sq((p.y-7.1)/2.76)-sq((p.x+.26)/7.52));
      float reservoir=smoothstep(3.2,7.6,p.y)*(1.-smoothstep(.81,.98,r));
      float breakLine=smoothstep(.19,.33,sin(.54*p.x+.49*p.y)+.85*cos(1.21*p.x-.13*p.y));
      float lowerBand=reservoir*exp(-sq((r-.764)/.073));
      float luma=dot(rgb,vec3(.28,.62,.1));
      float highlight=smoothstep(.75,.981,luma);
      shade=rgb*mix(vec3(.999,.978,1.002),vec3(1.),highlight);
      shade+=vec3(.071,.081,.136)*pool+vec3(.043,.024,.062)*lowerBand*breakLine;
      shade+=vec3(.046,.075,.102)*glow+vec3(.48,.51,.692)*sun+vec3(.277,.342,.316)*sparkle;
      shade+=vec3(.016,.025,.025)*smoothstep(-1.,1.,eyeKey.x*p.x*.24)*(1.-luma);
   }else if(m==7){
      shade=rgb*vec3(.959,.946,.969)+vec3(.012,.015,.033)*smoothstep(.08,.68,v);
   }else if(m==4){
      shade=rgb*vec3(1.11,1.125,1.21)+vec3(.018,.012,.032);
      rimSpec=backGlow*.12;
   }else if(m==1){
      float calf=1.-smoothstep(.724,.808,resting.y);
      float shadowSkirt=smoothstep(.571,.727,resting.y);
      vec3 warmth=mix(vec3(.832,.736,.8),keyTint,lightSide*.65+.24);
      shade=rgb*warmth+env*.32;
      // A broad occlusion under the flounce, and diffuse skin bounce.
      float skinLight=.857+.118*smoothstep(-.23,.66,d)-.056*shadowSkirt;
      vec3 leg=base*vec3(1.03,.956,.962)*skinLight+env*.57;
      shade=mix(shade,leg,calf*.925);
      rimSpec=backGlow*.67;
   }else{
      // Diffuse cel bands and broad cloth reflection. Separate sheens
      // for wool, silk bow, metal hardware, calfskin and hosiery.
      vec3 R=reflect(vec3(0,0,-1),N);
      float upper=smoothstep(.12,.38,R.y);
      float strip=R.y-.216*R.x*side;
      float streak=band(strip-.27,.043,.071)+.42*band(strip-.47,.022,.05);
      float envWindow=band(R.x+.417*side,.14,.28)*smoothstep(.07,.32,R.y);
      float gloss=max(0.,halfLight);
      float masked=1.-contact*.69;
      shade=rgb*mix(keyTint,shadowTint,shadow*.88);
      shade=mix(shade,shade*vec3(.87,.812,.935),1.-amb);
      shade+=env*(.71+.41*fresnel)+bounce*(floorBounce*.236+.12*(1.-key));
      rimSpec=backGlow*(.78+v*.5);
      if(m==0){
         float silk=smoothstep(.09,.32,base.r-base.g);
         float coat=smoothstep(.27,.55,base.g)*(1.-silk);
         float enamel=step(1.433,resting.y)*step(.033,resting.x);
         float velvet=.07*pow(fresnel,1.22)*smoothstep(.0,.5,d+.28)+.022*pow(gloss,9.);
         shade+=vec3(.921,.881,1.)*velvet*(.62+.66*coat);
         shade+=vec3(1.,.46,.54)*(.126*pow(gloss,20.)+.154*streak*pow(gloss,4.)+.042*sky)*silk*masked;
         shade+=enamel*(vec3(.13,.088,.19)+vec3(.59,.49,.85)*streak*masked);
         // The collar is matte poplin. Retain the folds and stitch work in
         // pale fabric instead of carrying the full velvet highlight.
         float poplin=smoothstep(.643,.801,base.g)*(1.-enamel);
         float shoulder=smoothstep(.54,.74,base.g)*(1.-enamel);
         shade-=vec3(.02,.015,.014)*shoulder;
         vec3 bright=max(shade-vec3(.683),vec3(0.));
         shade-=(.276+.103*max(N.y,0.))*bright*poplin;
         shade+=poplin*(.18+.38*contact)*vec3(.003,-.021,-.01);
         rimSpec*=1.-.361*poplin;
         shade*=mix(vec3(1.),vec3(.954,.979,.923),silk);
         if(enamel>.5)rimSpec*=.54;
      }else if(m==3){
         vec3 gold=base*vec3(1.024,.986,.936);
         float bounceMetal=band(strip+.43,.109,.18);
         vec3 reflectColor=gold*(.31+.23*sky+.27*upper+.24*lightSide+.29*bounceMetal);
         reflectColor+=vec3(.15,.17,.288)*fresnel+vec3(.079,.072,.092);
         reflectColor+=mix(gold,rimTint,.38)*(.82*streak+.72*envWindow+.27*pow(gloss,13.));
         reflectColor+=vec3(.932,.844,.711)*(.91*pow(gloss,58.)+.23*pow(fresnel,5.));
         // Antique silver chain and polished brass use separate edge
         // values. Preserve the silhouette of small open links in backlight.
         float brass=smoothstep(.144,.244,base.r-base.b);
         float groove=band(strip+.061,.036,.137)*(.7+.3*sky);
         vec3 aged=reflectColor*(vec3(.782,.771,.799)-.139*groove);
         aged+=vec3(.172,.153,.147)*pow(gloss,68.)*upper;
         shade=mix(aged,reflectColor*(1.-.071*groove),brass)*(1.-contact*.39);
         rimSpec*=.743+.319*brass;
      }else if(m==5){
         float smoothLeather=1.-step(.224,abs(resting.x))*step(.717,resting.y);
         float rough=.27+.73*smoothLeather;
         shade+=vec3(.164,.139,.174)*rough*masked*(.36*upper+.48*envWindow+.33*streak);
         shade+=vec3(.066,.053,.068)*pow(gloss,5.)*rough;
         float satchel=step(.862,resting.y)*step(resting.y,1.055)*step(resting.x,.028)*step(.066,resting.z);
         shade=mix(shade,shade*vec3(.763,.732,.739)-vec3(.018,.018,.02)+vec3(.029,.025,.021)*smoothstep(.68,.88,N.y),satchel);
         rimSpec*=.82;
      }else if(m==8){
         float s=abs(resting.x)/.00127;
         float y=(1.75387-resting.y)/.00127;
         float knee=exp(-sq((y-983.)/43.));
         float bandTop=1.-smoothstep(879.,916.,y);
         float shine=.052*pow(gloss,9.)+.008*pow(gloss,32.);
         float weave=.45+.55*max(N.z,.0);
         vec3 nylon=mix(vec3(.617,.63,.762),vec3(.96,.911,1.038),lightSide);
         shade=mix(shade,rgb*nylon+env*.68,.77);
         shade=mix(shade,base*mix(vec3(.72,.717,.812),vec3(.966,.94,1.01),smoothstep(-.22,.74,d))+env*.644,bandTop*.90);
         shade+=vec3(.96,.824,.872)*(.023*weave+shine*(.72+.235*knee))*(1.-.44*bandTop)*masked;
         shade+=vec3(.115,.088,.119)*pow(fresnel,2.37)*(.22+.78*lightSide);
         // Facing fabric in the crook of a flexed knee screens out
         // the studio's backlight before the rest of the leg does.
         float foldY=(resting.y/.00127-379.)/23.;
         float shield=flexion*(1.-smoothstep(-18.,8.,resting.z/.00127))*exp(-foldY*foldY);
         rimSpec*=.57-.51*shield;
      }
   }
   if(mood==2){
     float lowSun=pow(max(0.,dot(N,normalize(vec3(.892,.285,.192)))),2.1);
     vec3 honey=vec3(1.,.581,.322);
     float fine=m==6?.29:m==9?.073:m==2?.89:.61;
     shade+=honey*(.132*lowSun+.025*floorBounce)*fine*(1.-.43*contact);
     shade*=mix(vec3(1.023,.968,.951),vec3(1.,1.,1.),float(m==9));
     if(m==3)rimSpec+=honey*pow(ret,6.)*.343;
   }else if(mood==3){
     float silver=pow(max(0.,dot(N,normalize(vec3(-.67,.566,.244)))),3.2);
     shade+=vec3(.419,.707,.947)*silver*(m==6?.043:m==9?.01:.088)*(1.-.47*contact);
     if(m==3)shade=mix(shade,shade*vec3(.89,.976,1.267),.72);
     if(m==2)rimSpec*=1.12;
   }else if(mood==4){
     float facePart=float(m==6||m==7||m==9);
     float strip=smoothstep(.13,.76,N.y-.28*N.x);
     float top=strip*pow(max(0.,1.-N.z),1.57);
     float rising=smoothstep(.39,1.18,world.y);
     // A large overhead diffuser and a narrow folding flag create a
     // pearl edge at the crown, notches in the ribbon and the shoe welt.
     float bounceCloth=smoothstep(.14,.7,-N.y)*(.33+.67*contact);
     if(m==0||m==2||m==5||m==8){
       vec3 fieldLight=vec3(.104,.102,.137)*(.26+.74*sky);
       shade+=fieldLight*(.183+.244*pow(fresnel,1.59)+.239*(1.-rising));
       shade*=vec3(.958,.974,.962);
       shade+=vec3(.051,.034,.061)*bounceCloth;
       if(m==8)shade+=vec3(.016,.012,.014)*pow(max(0.,halfLight),10.);
     }
     vec3 specular=vec3(.991,.912,.841)*top;
     rimSpec=mix(rimSpec,vec3(dot(rimSpec,vec3(.35,.45,.2))),.327);
     rimSpec*=mix(vec3(.894,.791,.859),vec3(1.),rising);
     rimSpec+=specular*(m==2?.267:m==8?.11:.196)*(1.-.84*facePart);
     if(m==6)shade=mix(shade,shade*vec3(.985,.966,.95)+vec3(.012,.01,.015),.89);
     if(m==2){
       // Retain dark bunches below the narrow high light on the crown.
       float crest=smoothstep(1.406,1.536,resting.y);
       float grazing=pow(smoothstep(.48,.997,fresnel),1.33);
       float depth=smoothstep(.121,.344,v);
       rimSpec*=1.-crest*(.502+.118*(1.-depth))*(1.-.776*grazing);
       shade+=vec3(.012,.006,.0)*strip*lightSide;
       shade-=vec3(.012,.014,.013)*crest*(1.-grazing);
     }

   }
   // The web of a fingerless glove receives little direct rim light
   // between thumb and forefinger. Suppress the false white split.
   if(m==5){
      vec3 q=vec3(abs(resting.x),1.75387-resting.y,resting.z)/.00127;
      float web=exp(-sq((q.x-220.)/17.)-sq((q.y-731.)/19.)-sq((q.z-28.)/13.));
      rimSpec*=1.-.88*smoothstep(.04,.61,web);
   }
   shade+=rimSpec;
   return max(shade,vec3(0.));
}
