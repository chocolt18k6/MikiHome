'use strict';
// Shared exterior lighting. Directions, heights and street coordinates
// are expressed in the same local frame as minato.js.
Apt.scenery={
  vertex:`#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 n;
    layout(location=2) in vec3 c;
    layout(location=3) in float material;
    uniform mat4 vp,cars[16];
    out vec3 world,normal,color;
    flat out int kind;
    void main(){
      world=position;normal=n;color=c;kind=int(material);
      if(kind>=27&&kind<=29){
        mat4 car=cars[gl_InstanceID];
        world=(car*vec4(position,1.)).xyz;
        normal=mat3(car)*n;
        if(kind==29&&gl_InstanceID%8!=(position.z>0.?7:0)){
          color=vec3(.256);kind=27;
        }
      }
      gl_Position=vp*vec4(world,1.);
    }`,
  clouds:`
    // Project two cloud layers at different altitudes. Their sunward
    // edges pick up a silver lining, the thicker centres shade themselves.
    #ifdef COMPANION
      float cover=weather.x;
      float timeDrift=.0015*air.x+.0046*windTravel;
      float rain=weather.y,snow=weather.z,haze=weather.w;
    #else
      float cover=.225,timeDrift=sin(phase)*1.52;
      float rain=0.,snow=0.,haze=0.;
    #endif
    float up=max(h,0.);
    vec2 pos=dir.xz/(up+.128);
    vec2 curlUV=pos*vec2(1.34,1.66)+vec2(timeDrift,2.73);
    vec2 wind=normalize(vec2(.95,.328));
    float curl=fbm(curlUV*.723+7.13);
    vec2 p=curlUV+.73*vec2(curl-.5,noise(curlUV*1.17)-.5);
    float bank=fbm(p);
    float textureCloud=fbm(p*2.931+wind*timeDrift*.782-4.24);
    float mass=.827*bank+.274*textureCloud-.048;
    float low=smoothstep(.007,.12,h);
    float edge=.61-.31*cover;
    float density=smoothstep(edge-.037,edge+.104,mass)*mix(low,1.,cover*cover);
    density=mix(density,1.,smoothstep(.774,.987,cover)*.923);
    float backlit=pow(max(0.,dot(dir,s)),7.);
    float depth=smoothstep(edge-.019,edge+.192,mass);
    float glow=clamp(4.1*(bank-fbm(p+normalize(s.xz+vec2(.001))*.115)),0.,1.);
    vec3 white=mix(vec3(1.,.773,.615),vec3(.994,.997,1.),day.y);
    vec3 grey=mix(vec3(.461,.435,.553),vec3(.61,.71,.817),day.y);
    vec3 cloud=mix(white,grey,.16+.61*depth+.14*cover-.16*glow);
    cloud+=vec3(1.,.924,.78)*(.066+.203*backlit)*(1.-depth)*(.37+.63*glow);
    cloud=mix(cloud,vec3(.083,.109,.174)+vec3(.115,.098,.137)*mass,day.z);
    float scud=noise(p*vec2(.78,.57)+vec2(.944*timeDrift,15.));
    cloud*=1.-rain*(.218+.395*mass);
    cloud+=snow*mix(vec3(-.147,-.136,-.089),vec3(.071,.094,.103),day.z);
    cloud*=1.+(scud-.5)*(.7*rain+.28*snow);
    // High, wind-sheared filaments above the broken layer.
    vec2 high=(pos*vec2(.88,3.51)+vec2(.62*timeDrift,17.8));
    float wisp=smoothstep(.526,.79,fbm(high+curl*2.47));
    base=mix(base,white,wisp*.26*low*(1.-cover)*(1.-day.z));
    base+=vec3(.196,.119,.07)*exp(-radius*3.3)*(1.-day.z);
    float above=smoothstep(-.013,.007,s.y);
    base+=above*vec3(1.,.82,.514)*(1.3*(1.-smoothstep(.008,.0105,radius))+
      .62*exp(-radius*36.)+.19*exp(-radius*12.));
    base=mix(base,cloud,density);
    #ifdef COMPANION
      base=mix(base,vapour(),clamp(.34*cover*cover+.51*haze,0.,.95));
      base=mix(base,vapour(),.79*veil(3650.)*(1.-smoothstep(.0,.266,h)));
    #endif
  `,
  hills:`
    if(h<.041){
      float az=atan(dir.x,-dir.z);
      float land=1.-smoothstep(.91,1.65,abs(az-.258));
      float clearAir=(1.-smoothstep(.23,.83,cover))*(1.-smoothstep(.1,.43,haze));
      vec3 ridge=mix(vec3(.462,.396,.478),vec3(.438,.572,.714),day.y);
      ridge=mix(ridge,vec3(.066,.08,.143),day.z);
      // From this window Kengamine is at azimuth 250.64 degrees,
      // apparent elevation about 1.65 degrees including earth curvature.
      float da=az+.09348,x=abs(da);
      if(x<.192&&clearAir>.01){
        float flank=max(0.,x-.0032);
        float line=.02884-.553*flank/(1.+6.8*flank);
        float scree=fbm(vec2(az*243.,36.32));
        line+=(scree-.49)*.002-.0012*exp(-abs(da+.027)*214.);
        float coverSnow=.174;
        #ifdef COMPANION
          coverSnow=mix(.1,.94,air.z);
        #endif
        float snowLine=.023-.009*coverSnow+.0047*(scree-.5);
        float snowCap=coverSnow*smoothstep(snowLine,snowLine+.0024,h);
        float sunward=.5+.44*clamp(da*42.,-1.,1.)*s.x;
        vec3 rock=mix(ridge,vec3(.89,.923,.944),snowCap*(.41+.49*sunward));
        rock=mix(rock,vec3(.455,.299,.398),.61*(1.-day.y));
        float top=1.-smoothstep(line-.0006,line+.0007,h);
        base=mix(base,rock,top*clearAir*mix(.66,.395,day.y)*(1.-day.z));
      }
      // Successive foothills have lower contrast in humid air.
      for(int j=0;j<3;j++){
        float f=float(j);
        float coarse=fbm(vec2(az*7.23+f*24.,f+53.2));
        float fine=fbm(vec2(az*32.6+f*17.,f+1.56));
        float top=((coarse-.49)*.032+(fine-.5)*.011+.0085-.0069*f)*land
          +((coarse-.5)*.009-.011-.003*f)*(1.-land);
        float alpha=(.253+.112*f)*(1.-smoothstep(top-.0006,top+.001,h));
        #ifdef COMPANION
          alpha*=1.-veil(5120.-f*1210.);
          alpha*=1.-.715*cover*cover;
        #endif
        float altitude=smoothstep(-.019,.011,h);
        base=mix(base,ridge,alpha*(.47+.44*altitude));
      }
      // Low haze links the mountains to the far roofs, replacing a
      // sharp blue cutout at the edge of the geographic dataset.
      vec3 distant=mix(horizon(dir),ridge,.285);
      float band=(1.-smoothstep(-.035,.016,h))*clearAir;
      base=mix(base,distant,.68*band);
    }
    // City light scatters well above the ridge; do not clip it at the
    // top of the terrain band. Office districts make warmer patches.
    if(day.z>0.){
      float glow=.717+.371*noise(dir.xz*7.+vec2(1.1,2.4));
      base+=vec3(.099,.071,.044)*day.z*exp(-abs(h)*13.)*(1.-.47*haze)*glow;
    }
  `,
  buildings:`
    precision highp sampler2DShadow;
    uniform sampler2DShadow district;
    uniform sampler2D rooftops,streets;
    uniform mat4 citySun;
    uniform float streetTime;
    // Filter small features over a pixel. For distant windows blend
    // towards occupied floor area rather than point-sampling a bright dot.
    float band(float u,float a,float b,float width){
      return smoothstep(a-width,a+width,u)*(1.-smoothstep(b-width,b+width,u));
    }
    float sunReach(vec3 n,float nd,float dist){
      if(nd<.005||dist>1870.)return 0.;
      // The shadow texels cover 1.16 m. Compare each texel at the
      // depth of the receiver plane *there*, then interpolate visibility.
      // A flat bias caused diagonal stripes on the railway and plazas.
      vec3 q=(citySun*vec4(world,1.)).xyz*.5+.5;
      float limit=max(abs(q.x-.5),abs(q.y-.5));
      if(limit>.495)return .92;
      vec3 normalLS=(citySun*vec4(n,0.)).xyz;
      vec2 slope=(1190./2310.)*(1190.*normalLS.xy)/max(.065,-2310.*normalLS.z);
      vec2 f=fract(q.xy*2048.-.5);
      vec3 u=vec3(1.,0.,slope.x)/2048.,v=vec3(0.,1.,slope.y)/2048.;
      q.z-=.000056;
      q-=f.x*u+f.y*v;
      float a=mix(mix(texture(district,q),texture(district,q+u),f.x),
                  mix(texture(district,q+v),texture(district,q+u+v),f.x),f.y);
      return mix(a,.92,smoothstep(.428,.495,limit));
    }
    float heightAt(vec2 p){
      float h=textureLod(rooftops,p/2048.+.5,0.).r*510.;
      return h*(1.-smoothstep(976.,1024.,max(abs(p.x),abs(p.y))));
    }
    // Reverse the incident view ray at a sheet of glass. The real
    // neighbouring roof heights cut silhouettes out of the reflected sky.
    vec3 reflectionAt(vec3 ray,vec3 n,float y,float dist,float tint){
      vec3 r=reflect(ray,n);
      float skyline=smoothstep(-.152,.096,r.y);
      float glint=pow(max(0.,dot(sun,r)),23.);
      float tower=0.;
      if(dist<1240.){
        float t=14.;
        for(int i=0;i<5;i++){
          float end=heightAt(world.xz+r.xz*t)-y-r.y*t;
          tower=max(tower,smoothstep(-4.,6.,end));
          t*=1.94;
        }
        tower*=1.-smoothstep(719.,1240.,dist);
      }
      vec3 hue=mix(vec3(.286,.409,.478),vec3(.471,.573,.678),tint);
      vec3 sky=mix(vec3(.851,.492,.329),vec3(.623,.773,.868),day.y);
      vec3 c=mix(hue,sky,.16+.69*skyline);
      c+=vec3(.638,.434,.237)*glint;
      c=mix(c,vec3(.132,.187,.224)+hue*.245,.82*tower);
      return c;
    }
    void facade(inout vec3 c,out vec3 lights,out float power,vec3 ray,vec3 n,
                float y,float dist){
      bool glass=kind==3||kind==4;
      bool strip=kind==15;
      bool balcony=kind==2;
      vec2 along=kind==4?(abs(n.z)>abs(n.x)?vec2(1,0):vec2(0,1)):vec2(n.z,-n.x);
      float edge=dot(world.xz,along);
      float house=hash(floor(color.rg*255.+.5)+(kind==4?0.:floor(dot(n.xz,world.xz)*.5+.01))*.07);
      float floorH=balcony?3.16:glass?3.94:strip?3.72:3.28;
      float pitch=balcony?4.04+house:glass?2.03+.418*house:strip?2.71:2.67+1.36*house;
      vec2 p=vec2(edge/pitch+house*7.56,y/floorH);
      vec2 cell=floor(p),q=fract(p);
      vec2 aa=clamp(fwidth(p)*.48,.009,.62);
      float farPane=smoothstep(.177,.51,max(aa.x,aa.y));
      float bay=hash(cell+house*137.);
      float stack=hash(vec2(floor(cell.x*.283),house*309.));
      float floorID=hash(vec2(house*37.,cell.y));
      float suite=hash(vec2(floor(cell.x*.255),cell.y)+house*35.);
      float height=band(q.y,balcony?.103:glass?.087:.203,.872,aa.y);
      float width=band(q.x,glass?.04:strip?.06:balcony?.116:.192,
        glass?.96:strip?.946:balcony?.898:.816,aa.x);
      float panes=mix(width*height,glass?.706:strip?.56:.41,farPane);
      float mullion=1.-band(abs(q.x-.5),.024,1.,aa.x);
      if(balcony||strip)panes*=1.-.46*mullion*(1.-farPane);
      float ledge=mix(band(q.y,.817,.987,aa.y),.17,farPane);
      float skyView=.57+.43*smoothstep(4.,76.,y);
      if(dist<780.){
        float facing=heightAt(world.xz+15.5*n.xz);
        skyView*=1.-.16*smoothstep(-9.,24.,facing-y);
      }
      vec3 reflected=reflectionAt(ray,n,y,dist,house);
      vec3 pane=reflected*(.736+.23*stack);
      pane*=.82+.25*mix(floorID,suite,.513);
      vec3 frame=c;
      if(glass){
        pane=mix(pane,pane*color*1.6,.46);
        frame=mix(c,pane,.36);
        // Spandrel panels and groups of structural fins.
        float fin=band(fract(p.x*.2),.003,.068,.25*aa.x);
        frame*=.828+.117*smoothstep(.126,.865,q.y);
        pane+=.046*smoothstep(.58,.73,stack);
        c=mix(frame,pane,panes);
        c=mix(c,c*1.19+.067,fin*(1.-farPane)*.79);
        if(kind==4)c+=.048;
      }else{
        pane*=mix(.64,.92,house);
        float blind=smoothstep(.67,.83,bay)*band(q.y,.392+.19*suite,.903,aa.y);
        pane=mix(pane,mix(vec3(.47,.48,.431),vec3(.647,.601,.538),bay),blind*.583);
        frame*=.857+.167*stack;
        if(balcony){
          frame*=.743+.257*smoothstep(.67,.82,q.y);
          float wall=band(q.x,.046,.097,aa.x);
          frame+=.105*wall*(1.-farPane);
        }
        c=mix(frame,pane,panes);
        if(balcony){
          float rail=band(q.y,.042,.292,aa.y);
          c=mix(c,mix(frame,reflected,.46)+.08,rail*(1.-farPane));
          c+=.139*band(q.y,.262,.324,aa.y)*(1.-farPane);
          c*=1.-.27*ledge;
        }else if(strip)c*=1.-ledge*.22;
      }
      // Window recesses, blinds, a strip of ceiling light and a darker
      // sill. Keep these in local facade coordinates, away from the sky.
      float detail=(1.-smoothstep(243.,648.,dist))*(1.-farPane);
      float shadeEdge=band(q.y,.711,.878,aa.y);
      float inner=band(q.x,.10,.18,aa.x);
      float midrail=band(q.x,.448,.498,aa.x)*step(.46,stack);
      float panels=1.-.54*midrail-.28*inner;
      c*=1.-detail*panes*(.33*shadeEdge+.223*inner+.23*midrail);
      if(!balcony&&!strip&&!glass){
        c+=detail*vec3(.112,.1,.092)*band(q.y,.168,.232,aa.y);
        c*=1.-.184*detail*band(q.y,.093,.147,aa.y);
      }
      if(glass||strip){
        float line=band(q.y,.812,.879,aa.y)*band(q.x,.18,.852,aa.x);
        c+=vec3(.104,.119,.087)*line*detail*smoothstep(.3,.8,floorID);
        c*=1.-.17*detail*band(q.y,.001,.048,aa.y);
      }
      c*=skyView;
      // A shared row and suite switch, individual blinds, and a cooler
      // office palette. The illuminated groups survive downsampling.
      float occupied=glass?.45*floorID+.38*suite+.17*bay:
        balcony?.63*bay+.14*floorID+.23*suite:.38*bay+.36*suite+.26*floorID;
      float rate=glass?.56:balcony?.635:.642;
      float prob=rate+.14*(house-.5)+.15*(1.-day.w);
      float lit=smoothstep(prob-.044,prob+.056,occupied);
      float office=glass?.74+.26*suite:strip?.664*suite:.209*suite;
      vec3 warm=mix(vec3(1.,.562,.236),vec3(1.,.814,.548),floorID);
      lights=mix(warm,mix(vec3(.587,.775,.978),vec3(1.,.955,.818),floorID),office);
      float shade=.384+.343*bay+.287*floorID;
      float silhouettes=1.-band(q.y,.18,.45,aa.y)*step(.591,hash(cell+7.))*.46;
      float ceiling=band(q.y,.76,.873,aa.y)*band(q.x,.224,.776,aa.x);
      shade*=mix(1.,silhouettes*panels*(.893+.67*ceiling),detail);
      float distant=mix(.016,.207,smoothstep(.32,.77,suite*.49+floorID*.51));
      power=day.w*mix(panes*lit*shade,distant,farPane*.92);
      if(balcony)power*=1.-.74*band(q.y,0.,.27,aa.y);
      // A few shop windows and illuminated entrances at street level.
      float lobby=band(y,1.,5.61,1.)*smoothstep(.45,.93,stack);
      power+=.54*lobby*day.w;
    }
    vec3 avenue(float direct){
      // Two narrow lanes each way. All lighting is evaluated in metres,
      // including the moving reflections on a wet road.
      float x=color.x,y=color.y,route=color.z;
      float ax=abs(x),side=sign(x);
      float px=clamp(.42*fwidth(y),.09,2.);
      float divider=1.-smoothstep(.06,.17+.6*px,abs(ax-3.94));
      float dash=1.-smoothstep(3.-px,3.+px,mod(y,9.));
      float line=1.-smoothstep(.09,.16+.7*px,abs(ax-7.21));
      float meridian=1.-smoothstep(.11,.26+px,ax);
      float crosswalk=band(mod(y+27.*route,181.),.1,4.81,px)*step(.456,fract(ax*.86));
      float paint=divider*dash+line+meridian+crosswalk;
      vec3 asphalt=mix(vec3(.304,.322,.354),vec3(.51,.502,.481),direct);
      asphalt+=min(paint,1.)*.209;
      float lamp=exp(-.082*pow(abs(mod(y,38.)-19.),2.));
      float edge=smoothstep(3.6,7.95,ax);
      vec3 sodium=vec3(1.,.574,.216)*(.073+.359*edge)*(.29+.712*lamp);
      asphalt=mix(asphalt,vec3(.034,.043,.063)+sodium+paint*.059,day.z);
      float lane=step(3.94,ax);
      float offset=abs(ax-(1.96+lane*3.84));
      float key=route*4.91+lane*13.11+side*.483;
      float gap=18.+hash(vec2(key,5.))*14.;
      float t=side*y-streetTime*(6.5+lane*2.11+hash(vec2(key,1.))*2.4)+key*11.;
      float car=hash(vec2(floor(t/gap),key));
      float m=mod(t,gap)-gap*(.27+.46*hash(vec2(floor(t/gap),key+13.)));
      float traffic=step(.219,hash(vec2(floor(t/gap),key+1.771)));
      float body=(1.-smoothstep(.78,1.02+.52*px,offset))*(1.-smoothstep(1.76,2.31+px,abs(m)));
      float windscreen=band(abs(m),.64,1.36,.41);
      vec3 enamel=mix(vec3(.102,.146,.177),vec3(.786,.799,.786),smoothstep(.278,.81,car));
      enamel*=1.-.45*windscreen;
      asphalt=mix(asphalt,enamel*(1.-.779*day.z),body*traffic);
      float lens=traffic*exp(-1.26*offset*offset);
      vec3 clear=vec3(1.32,1.189,.829),brake=vec3(1.54,.078,.036);
      float near=exp(-abs(m-1.91)*1.41),tail=exp(-abs(m+1.99)*1.43);
      float beam=exp(-abs(m-3.19)*.39)*smoothstep(1.,2.4,m);
      float wet=0.;
      #ifdef COMPANION
        wet=weather.y;
      #endif
      asphalt+=day.w*(clear*near+brake*tail)*lens*(.968+.714*wet);
      asphalt+=day.w*clear*beam*lens*(.29+.37*wet);
      return asphalt;
    }
  `,
  surface:`
      float nd=dot(n,sun),lit=nd*day.x;
      float sunMask=sunReach(n,lit,dist);
      float direct=max(lit,0.)*sunMask;
      vec3 tint=mix(vec3(.998,.532,.274),vec3(1.,.954,.841),day.y);
      vec3 ambient=mix(vec3(.435,.446,.597),vec3(.588,.649,.736),day.y);
      vec3 diffuse=ambient*(.938+.111*n.y)+tint*direct*.686;
      vec3 c=color*diffuse;
      float light=0.;
      vec3 windowLight=vec3(0.);
      bool windows=(kind>0&&kind<5||kind==15)&&abs(n.y)<.4;
      if(windows){
        facade(c,windowLight,light,ray,n,y,dist);
      }else if(kind==16){
        vec2 p=world.xz/vec2(2.056,4.122);
        vec2 d=abs(fract(p)-.5),aa=clamp(fwidth(p),.01,.6);
        vec2 line=1.-smoothstep(vec2(.027),vec2(.04)+aa*.39,d);
        float vents=hash(floor(p));
        c*=.943+.041*vents-.034*max(line.x,line.y)*(1.-smoothstep(290.,673.,dist));
        c*=.886+.164*noise(world.xz*.099)+.072*noise(world.xz*.751);
      }else if(kind==18){
        vec2 a=abs(fract(world.xz/vec2(1.34,2.17))-.5);
        c+=vec3(.127,.135,.142)*(1.-smoothstep(0.,.112,min(a.x,a.y)));
        c+=vec3(.043,.062,.085)*n.y;
      }else if(kind==19&&abs(n.y)<.35){
        float gate=1.-smoothstep(.365,.42,abs(fract((world.z+world.x)*.51)-.5));
        c*=.897-.18*gate-.124*gate*step(.52,fract(y*2.51));
      }else if(kind==24){
        float r=length(color.rg-.5);
        c=diffuse*vec3(.71,.729,.74)*(.412+.55*smoothstep(.38,.453,r)+.232*(1.-smoothstep(.03,.086,r)));
      }else if(kind==20){
        c*=.76;
      }else if(kind==26){
        float lateral=abs(fract(color.x)-.5),rail=color.z>1.5?.217:.136;
        float width=clamp(fwidth(color.x)*.51,.009,.24);
        float steel=band(lateral,rail-.032,rail+.032,width);
        float sleepers=1.-smoothstep(.07,.264,abs(fract(color.y*1.56)-.5));
        sleepers=mix(sleepers,.28,smoothstep(.21,.684,fwidth(color.y)));
        float ballast=.84+.197*noise(world.xz*.664);
        vec3 bed=color.z>1.5?vec3(.588,.578,.555):vec3(.397,.339,.293);
        bed*=ballast*(1.-.171*sleepers*(1.-smoothstep(.267,.32,lateral)));
        c=mix(bed,vec3(.746,.735,.706),steel)*diffuse;
      }else if(kind==28){
        windowLight=vec3(.97,.88,.694);
        light=.85*day.w;
      }else if(kind==25){
        // Surveyed lanes, paths, greenery and the canals east of the
        // railway. Sample in the roof atlas basis and fade the survey edge.
        vec3 site=texture(streets,world.xz/2048.+.5).rgb;
        float blend=1.-smoothstep(754.,1005.,dist);
        float park=smoothstep(.058,.146,site.g-site.r);
        float canal=smoothstep(.025,.102,site.b-site.g);
        float curb=smoothstep(.46,.661,site.r);
        c=mix(c,site*diffuse,blend);
        c*=.91+.136*noise(world.xz*.393);
        if(dist<617.){
          vec2 off=vec2(4.3,0.);
          float nearWall=max(max(heightAt(world.xz+off),heightAt(world.xz-off)),
                             max(heightAt(world.xz+off.yx),heightAt(world.xz-off.yx)));
          c*=1.-.258*smoothstep(2.,37.,nearWall)*(1.-smoothstep(455.,617.,dist));
        }
        c+=vec3(.028,.058,.081)*canal*noise(world.xz*.072);
        vec2 lane=mat2(.917,.398,-.398,.917)*world.xz;
        vec2 block=fract(lane/vec2(26.,38.));
        vec2 bulb=(block-.5)*vec2(2.6,3.8);
        float spots=exp(-1.7*dot(bulb,bulb));
        windowLight=vec3(1.,.648,.346);
        light=(.578*spots*(.192+curb)+.038)*day.w*(1.-.81*park);
      }else if(kind==21){
        vec2 branch=world.xz+world.y*vec2(.518,.642);
        float leaves=.71*noise(branch*.752)+.29*noise(branch*1.621);
        c*=.365+.933*leaves+.38*n.y;
        c+=vec3(.063,.071,.012)*max(0.,lit);
        #ifdef COMPANION
          c=mix(c,c*vec3(1.133,.91,.852),air.z);
        #endif
      }else if(kind==23){
        vec2 floorKey=vec2(floor(dot(world.xz,vec2(.131,.097))),floor(y*.289));
        c*=.81+.178*hash(floorKey);
        windowLight=mix(vec3(.706,.804,.949),vec3(.99,.692,.483),hash(floorKey+4.));
        light=.49*day.w*smoothstep(.674,.971,hash(floorKey));
      }
      if(kind==6||kind>=8&&kind<=14){
        c=tower(n,y-18.,lit);
      }else if(kind==5){
        c=mix(c,vec3(1.27,.736,.308),day.w);
      }else if(kind==7){
        // Housing visible in daylight. Only the lens emits after dusk.
        c=mix(c,vec3(1.27,.104,.038),day.w);
      }else if(kind==29){
        c=mix(c,color*1.397,day.w);
      }else if(kind==22){
        c=avenue(direct);
      }else{
        vec3 dim=vec3(.022,.03,.051)+c*vec3(.168,.209,.284);
        float districtGlow=noise(world.xz*.0068);
        dim+=vec3(.056,.03,.018)*districtGlow*(1.-smoothstep(50.,145.,y));
        dim+=vec3(.042,.024,.017)*(1.-smoothstep(7.,29.,y));
        if(windows)dim+=vec3(.048,.039,.047)*smoothstep(112.,255.,y);
        c=mix(c,dim,day.z);
        c=mix(c,windowLight,clamp(light,0.,1.));
      }
      // Dense air stays low. Keep the nearest roof silhouettes clear
      // while reducing contrast in the distant city and against the sun.
      float high=smoothstep(81.,315.,y);
      float fog=1.-exp(-dist*mix(.000455,.00029,day.z)*(1.082-.27*high));
      if(kind==6||kind>=8&&kind<=14)fog*=.397;
      else if(kind==5||kind==7)fog*=.434;
      vec3 mist=mix(vec3(.717,.595,.626),vec3(.663,.761,.851),day.y);
      mist=mix(mist,vec3(.08,.114,.201),day.z);
      mist=mix(mist,horizon(ray),.746*smoothstep(-.149,.073,ray.y));
      // Preserve the contrast order from the hills to the nearest
      // roof. Night haze picks up pools of light above the city.
      if(kind==23){
        mist=mix(mist,horizon(ray),.38);
        mist*=1.-.091*(1.-day.z);
        fog*=mix(.806,.994,smoothstep(1680.,4510.,dist));
      }
      mist+=day.z*vec3(.073,.042,.021)*(.41+.59*noise(world.xz*.0023));
      c=mix(c,mist,fog);
      c+=mix(vec3(.364,.144,.048),vec3(.116,.139,.161),day.y)
        *pow(max(dot(ray,sun),0.),12.)*fog*(1.-day.z);
  `
};
