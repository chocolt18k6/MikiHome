'use strict';
// Only compiled for companion.html. weather = cloud, rain, snow, haze.
// air = clock in seconds, wind, winter tower palette, bedroom curtain.
Apt.atmosphere={
  common:`
    uniform vec4 weather,air;
    uniform vec4 lunar;
    uniform vec3 moonlight;
    uniform float windTravel;
    float veil(float metres){
      float optical=1.09*weather.y+1.31*weather.z+2.85*weather.w*weather.w;
      return 1.-exp(-optical*metres*.00083);
    }
    vec3 vapour(){
      vec3 low=mix(vec3(.662,.736,.807),vec3(.429,.525,.624),weather.y);
      vec3 dusk=mix(vec3(.138,.171,.267),vec3(.071,.12,.194),weather.y);
      return mix(mix(low,dusk,day.z),mix(vec3(.766,.816,.873),vec3(.262,.299,.408),day.z),weather.z);
    }`,
  moon:`
    // Sample the sphere in its local sky basis. Fade across the terminator
    // using the surface incidence and a pixel footprint, retaining a fine limb.
    float moonPixel=max(length(dFdx(dir)),length(dFdy(dir)));
    if(lunar.y>-.02&&lunar.w>.0001){
      const float sizeM=.0163;
      vec3 rayDelta=(dir-lunar.xyz)/sizeM;
      float r=length(rayDelta);
      float phaseLight=smoothstep(.0,.07,lunar.w);
      float strength=phaseLight*(.12+.88*pow(lunar.w,.72));
      vec3 lightSide=moonlight-dot(moonlight,lunar.xyz)*lunar.xyz;
      float scatter=length(rayDelta-.41*lightSide*(1.-lunar.w));
      float nearGlow=exp(-1.68*max(.0,scatter-.81));
      float farGlow=exp(-.41*scatter);
      base+=day.z*strength*(vec3(.121,.133,.164)*nearGlow+vec3(.158,.186,.284)*farGlow);
      float aa=clamp(.88*moonPixel/sizeM,.021,.26);
      if(r<1.+aa){
        vec3 right=normalize(cross(lunar.xyz,vec3(0.,1.,0.)));
        vec3 up=cross(right,lunar.xyz);
        vec2 q=vec2(dot(rayDelta,right),dot(rayDelta,up));
        float mu=sqrt(max(0.,1.-dot(q,q)));
        vec3 n=right*q.x+up*q.y-lunar.xyz*mu;
        // Shallow tonal relief in the maria. The last sunlit ridges blend
        // into a faint blue-grey unlit hemisphere, strongest at crescent.
        vec2 rock=q*vec2(2.78,3.17)+vec2(61.32,93.71)+.34*mu;
        float terrain=fbm(rock);
        float basins=smoothstep(.426,.678,terrain+.049*q.y);
        float albedo=1.02-.167*basins+.052*(noise(rock*5.)-.5);
        float incidence=dot(n,moonlight)+.084*(terrain-.5);
        float edge=.104+1.16*aa;
        float sunrise=smoothstep(-edge,edge*1.62,incidence);
        float diffuse=pow(max(.0,incidence),.34);
        float radiance=albedo*(.62+.46*diffuse)*(.92+.08*mu);
        vec3 ivory=mix(vec3(1.,.814,.621),vec3(1.,.961,.862),smoothstep(.003,.135,lunar.y));
        vec3 earthshine=vec3(.17,.202,.279)*(.65+.35*albedo);
        float shade=day.z*phaseLight*(.15+.33*(1.-lunar.w));
        vec3 face=mix(mix(base,earthshine,shade),ivory*radiance,sunrise*mix(.36,1.,day.z));
        base=mix(base,face,(1.-smoothstep(1.-aa,1.+aa,r))*phaseLight);
      }
    }`,
  city:`
    float rain=weather.y,snow=weather.z;
    float wet=rain+snow;
    c*=mix(vec3(1.),vec3(.835,.891,.946),weather.x*(1.-day.z));
    if(wet>.008){
      if(kind<5||kind>=15&&kind!=22&&kind<28){
        // The top faces carry wet skylight or settled snow. Leave lit windows warm.
        float roof=smoothstep(.28,.87,n.y);
        float patchiness=noise(world.xz*.193);
        vec3 dust=mix(vec3(.932,.959,1.),vec3(.45,.524,.665),day.z);
        vec3 sheen=mix(vapour(),vec3(.93,.862,.768),.19*day.w);
        c*=1.-rain*(.27-.16*roof)*(1.-light);
        c=mix(c,sheen,rain*roof*(.34+.48*patchiness));
        float settled=smoothstep(.03,.13,snow)*smoothstep(.09,.57,snow+.39*(patchiness-.58));
        c=mix(c,dust,roof*settled*(.77+.23*patchiness));
        c+=day.z*wet*windowLight*light*.42;
      }
      // Drifting bands of precipitation across the distant skyline.
      vec2 airColumn=ray.xz*vec2(8.1,6.9)+ray.y*1.1+vec2(.037,.013)*windTravel;
      float mistBand=noise(airColumn)+.37*noise(airColumn*3.8);
      c=mix(c,vapour(),min(.7,smoothstep(220.,1640.,dist)*wet*mistBand*.51));
    }
    c=mix(c,vapour(),weather.x*weather.x*smoothstep(920.,2830.,dist)*.61);
    vec3 glow=halo(ray,dist)*(1.+.66*wet);
    float opacity=veil(dist);
    if(kind>=5&&kind<=14)opacity*=1.-.22*wet;
    frag=vec4(mix(c+glow,vapour(),opacity),1.);
  `,
  glass:`
    uniform vec4 weather,air;
    uniform sampler2D exterior;
    float grain(vec2 n){
      vec3 t=fract(vec3(n.xyx)*vec3(.1327,.1291,.2611));
      t+=dot(t,t.zyx+37.73);
      return fract((t.x+t.z)*t.y);
    }
    uniform sampler2D randomMap;
    float softNoise(vec2 p){
      vec2 f=fract(p);
      return textureLod(randomMap,(floor(p)+f*f*(3.-2.*f)+.5)/256.,0.).r;
    }
    // Water is evaluated in metres on the actual pane. Slopes bend the
    // exterior, while the swept strip clears condensation and pinned drops.
    struct Water {
      vec2 slope;
      float cap;
      float glint;
      float film;
      float swept;
    };
    void cap(inout Water w,vec2 offset,vec2 radii,float alpha,float pixel){
      vec2 q=offset/radii;
      float aa=clamp(.54*pixel/radii.x,.056,1.5);
      float r=length(q);
      if(r>=1.+aa)return;
      float coverage=alpha*min(1.,radii.x*2.2/pixel)*(1.-smoothstep(1.-aa,1.+aa,r));
      vec2 n=q/max(1.,r);
      // Flatten at the contact line. The brighter lower crescent comes from
      // the sky, with a much smaller catchlight on the upper meniscus.
      float limb=smoothstep(.47,.94,r);
      float low=1.-smoothstep(.02,.32+.34*aa,abs(r-.69));
      float glint=low*max(0.,-n.y+.24*n.x)*.68;
      glint+=.68*(1.-smoothstep(.0,.27+.34*aa,length(n-vec2(-.34,.51))));
      glint-=.22*limb+.24*max(n.y,0.);
      w.slope=mix(w.slope,-n*(.66+.53*limb),coverage);
      w.glint=mix(w.glint,glint,coverage);
      w.cap=max(w.cap,coverage);
    }
    // Scattered beads adhere to the glass. Different sites fill at different
    // rates. Tiny beads are attenuated before they become subpixel sparkles.
    void pinned(inout Water w,vec2 p,float freq,float t,float wet,float pixel){
      vec2 q=p*freq;
      q.y+=grain(vec2(floor(q.x),freq))*18.;
      vec2 id=floor(q)+freq*.67;
      float k=grain(id);
      float amount=smoothstep(k*.94,k*.94+.12,wet);
      if(amount<.001)return;
      float a=grain(id+3.41),b=grain(id-1.56);
      vec2 f=fract(q)-.5-.56*(vec2(a,b)-.5);
      float shape=grain(id+7.2);
      float r=.038+.111*shape*shape*shape;
      float age=fract(t*(.022+.063*b)+a*13.);
      float fill=smoothstep(.0,.54,age)*(1.-smoothstep(.86,1.,age));
      // Some sites stay wet. Smaller splashes nucleate between runs, then
      // shrink away before the start of a new cycle.
      float fixedSite=smoothstep(.35,.84,shape);
      amount*=mix(smoothstep(.0,.08,fill),1.,fixedSite);
      r*=mix(.35,.74,fixedSite)+mix(.89,.38,fixedSite)*fill;
      f.x+=f.y*(a-.5)*.32;
      f.y*=.97+.16*b-.22*shape;
      f.x*=1.+clamp(f.y/r,-1.,1.)*.12*shape;
      cap(w,f,vec2(r),amount,pixel*freq);
    }
    // A run has a persistent winding path, independent of the passing head.
    // The two scales represent occasional long runs and shorter capillary
    // slips. The integrated velocity never reverses, even while almost stuck.
    void runnel(inout Water w,vec2 p,float t,float rain,float pixel,bool longRun){
      float lane=longRun?.143:.077;
      float col=floor(p.x/lane);
      float a=grain(vec2(col,lane*51.)),b=grain(vec2(col,18.4+lane));
      float pitch=(longRun?1.27:.61)*(.8+.41*b);
      float clock=t*(longRun?.72+.81*a:.51+.69*a)+b*46.;
      float slip=clock-1.21*sin(clock)+.122*sin(2.*clock);
      float travel=slip*(longRun?.131:.051);
      float phase=(p.y+travel)/pitch+13.*a;
      vec2 id=vec2(col,floor(phase))+lane*117.;
      float chance=grain(id+1.56);
      float wet=smoothstep(chance-.059,chance+.059,
        longRun?smoothstep(.09,.99,rain):.92*rain);
      if(wet<.001)return;
      float seed=grain(id+8.62),r=grain(id-2.01);
      float dy=(fract(phase)-.18-.14*(b-.5))*pitch;
      if(dy<-.036||dy>.70*pitch)return;
      // Low-frequency drift follows hydrophilic spots. Fine deflections
      // stay in place after the head has passed, as do the remaining beads.
      vec2 axis=vec2(seed*217.+col,p.y);
      float curve=softNoise(axis*vec2(1.,5.6))-.5;
      float kink=softNoise(axis*vec2(2.,23.))-.5;
      float tooth=softNoise(axis*vec2(4.,91.))-.5;
      float path=lane*((seed-.5)*.48+curve*.227+kink*.076)+tooth*.0019;
      float dx=p.x-(col+.5)*lane-path;
      float radius=(longRun?.00315:.0019)*(1.+.94*r);
      float aa=min(.012,pixel*.64);
      if(abs(dx)>radius*2.1+aa)return;
      float speed=.42-.508*cos(clock)+.102*cos(2.*clock);
      float lengthY=pitch*(.27+.38*r)*(.64+.36*rain);
      float age=max(.0,dy)/lengthY;
      float sweep=wet*smoothstep(-radius,1.6*radius,dy)*(1.-smoothstep(.53,1.,age));
      float band=abs(dx)/radius;
      w.swept=max(w.swept,sweep*(1.-smoothstep(.77,1.76+aa/radius,band)));
      // A fresh ribbon narrows into separate rivulets. The edge picks up
      // a dark and a bright side rather than painting a white trail.
      float pool=softNoise(axis*vec2(3.,62.)+18.);
      float neck=exp(-max(dy,0.)/(radius*3.3));
      float width=radius*(.117+.61*pool+.19*kink+.35*neck)*(.96-.46*min(age,1.));
      float x=dx/max(width,.0001);
      float ribbon=sweep*(1.-smoothstep(width-aa,width+aa,abs(dx)));
      ribbon*=smoothstep(.20,.66,.71+pool*.58+tooth*.41-age)*min(1.,1.64*width/aa);
      float flank=clamp(x,-1.,1.);
      w.slope-=vec2(flank,flank*(kink+.31*tooth))*ribbon*.57;
      float gleam=1.-smoothstep(.0,.28+min(.54,aa/width),abs(x-.56));
      w.glint+=ribbon*(.17*flank+.086*tooth+.18*gleam*(.58+pool)-.035*abs(flank));
      w.film=max(w.film,ribbon);
      // Residual pearls remain pinned to the trickle as its neck breaks.
      float segment=p.y*(longRun?52.:83.)+seed*13.;
      float drop=grain(vec2(floor(segment),col+17.3));
      float bead=radius*(.163+.39*drop);
      vec2 rest=vec2(dx+radius*(drop-.5)*1.36,(fract(segment)-.5)/(longRun?52.:83.));
      cap(w,rest,bead*vec2(1.,1.31),sweep*smoothstep(.20,.64,drop)*smoothstep(.018,.24,age),pixel);
      // Rounded leading edge, narrower neck and variable elongation on release.
      float ry=radius*(1.10+.71*speed);
      float taper=1.+.43*clamp(dy/ry,-.42,1.32);
      cap(w,vec2(dx*taper,dy),vec2(radius,ry),wet,pixel);
    }
    vec4 glaze(vec2 uv,vec4 reflectionColour){
      float rain=weather.y,snow=weather.z,fog=weather.w;
      float t=air.x,night=air.z;
      bool side=abs(normal.x)>.5;
      vec2 pane=vec2(side?-world.z:world.x,world.y);
      vec2 stepX=dFdx(pane),stepY=dFdy(pane);
      float pixel=max(.00001,max(length(stepX),length(stepY)));
      // Frame distances match the three west walls and the return wall.
      float spacing=side?1.8:(pane.x>.25?1.75:(pane.x<-2.47?1.715:1.36));
      float offset=side?-.6:(pane.x>.25?.25:(pane.x<-2.47?-5.9:-2.47));
      float jamb=abs(fract((pane.x-offset)/spacing+.5)-.5)*spacing-.03;
      float sill=pane.y-.187;
      float rim=max(.0,min(jamb,min(sill,2.66-pane.y)));
      float grainy=softNoise(pane*112.);
      float field=.66*softNoise(pane*9.2)+.34*softNoise(pane*37.);
      float fringe=1.-smoothstep(.0,.046+.152*field,rim);
      float damp=clamp((.047+fringe*.31)*(rain+snow)+(.18+.33*fringe)*max(.0,fog-.19),0.,.62);
      Water water=Water(vec2(0.),0.,0.,0.,0.);
      if(rain>.008){
        // Keep the two perpendicular facades independent even at the corner.
        vec2 surface=pane+vec2(side?23.71:0.,0.);
        runnel(water,surface,t,rain,pixel,true);
        runnel(water,surface+3.461,t,rain,pixel,false);
        float clear=1.-.98*water.swept;
        float wet=rain*clear*(.51+1.23*field);
        Water specks=Water(vec2(0.),0.,0.,0.,0.);
        pinned(specks,surface+1.915,30.5,t,.76*wet,pixel);
        pinned(specks,surface+2.37,61.,t,.84*wet,pixel);
        if(pixel<.004) pinned(specks,surface+19.2,126.,t,.94*wet*(1.-smoothstep(.0016,.004,pixel)),pixel);
        water.slope+=specks.slope*(1.-water.cap);
        water.glint+=specks.glint*(1.-water.cap);
        water.cap=max(water.cap,specks.cap);
        // A transparent uneven film in driving rain. Small ridges gather
        // droplets along its sides and break up the defocused highlights.
        float film=smoothstep(.32,.99,rain);
        if(film>0.){
          float channel=softNoise(surface*vec2(44.,3.6)+vec2(field,t*.51));
          float sheet=softNoise(surface*vec2(9.,1.8)+vec2(0.,t*.26));
          float depth=film*clear*smoothstep(.33,.76,.46*sheet+.54*channel);
          water.slope+=depth*vec2((channel-.55)*.29,(sheet-.48)*.15);
          damp+=depth*.094;
        }
        damp*=1.-.28*water.swept;
        // Meniscus against the seal. New arrivals briefly thicken the lip,
        // with breaks where the pane has only caught a few scattered drops.
        if(sill<.024){
          float pool=softNoise(vec2(surface.x*38.,3.5));
          float supply=rain*(.44+.66*pool+.27*field)+.24*water.swept;
          float line=.002+(.0021+.004*pool+.0014*grainy)*supply;
          float spread=max(.00048,pixel*.55);
          float edge=(sill-line)/spread;
          float lip=smoothstep(.15,.65,supply)*min(1.,.0022/spread);
          water.glint+=lip*((.11+.15*field)*exp(-edge*edge)-.14*exp(-.55*(edge-1.85)*(edge-1.85)));
          water.film=max(water.film,lip*(1.-smoothstep(-1.,1.,edge)));
        }
      }
      float frost=0.,coat=0.;
      if(snow>.008){
        // Soft, irregular build-up across the sill, thinner on vertical seals.
        float ice=field*.68+grainy*.32;
        float lip=.026+.087*softNoise(vec2(pane.x*4.9,31.))+.061*ice;
        float thickness=pow(snow,1.32)*(lip+.047*fringe)-sill;
        coat=smoothstep(-.016,.007,thickness);
        float crystal=softNoise(vec2(pane.x+pane.y*.49,pane.y)*vec2(218.,63.));
        frost=snow*smoothstep(.41,.81,ice+fringe*.19+(crystal-.5)*.29)*fringe;
        damp+=frost*.39;
        pinned(water,pane,25.4,0.,snow*(.16+.58*fringe),pixel);
      }
      // Transform pane slopes into screen space. In particular the return
      // wall reverses horizontal orientation. Bound the footprint near seals.
      vec2 slope=vec2(dot(water.slope,stepX),dot(water.slope,stepY))/pixel;
      float reach=min(.029,.012/(pixel*size.y))*smoothstep(.0,.024,rim);
      vec2 bend=(slope*reach+vec2(grainy-.5,field-.5)*frost*.021)*vec2(size.y/size.x,1.);
      vec2 coord=clamp(uv+bend,vec2(.001),vec2(.999));
      vec3 outside=texture(exterior,coord).rgb;
      vec3 through=texture(exterior,uv).rgb;
      outside=mix(outside,through,.22*water.film);
      // Defocus city lights selectively inside wet patches and on cold edges.
      float diffusion=clamp(damp*1.34+frost*.39+water.cap*.16+water.film*.1,.0,.89);
      if(diffusion>.025){
        vec2 d=vec2(.0034*size.y/size.x,.0028)*(.77+diffusion);
        vec3 spread=.25*(textureLod(exterior,coord+d,0.).rgb+textureLod(exterior,coord-d,0.).rgb
          +textureLod(exterior,coord+vec2(d.x,-d.y),0.).rgb+textureLod(exterior,coord+vec2(-d.x,d.y),0.).rgb);
        outside=mix(outside,spread,diffusion);
      }
      vec3 mist=mix(vec3(.804,.865,.926),vec3(.396,.501,.674),night);
      vec3 ice=mix(vec3(.973,.988,1.),vec3(.781,.855,.984),night);
      vec3 glimmer=mix(vec3(.939,.973,1.),vec3(.791,.862,.964),night);
      outside=mix(outside,mist,clamp(damp,0.,.8));
      float gloss=clamp(water.glint,-.49,.71);
      // Very small highlights still catch the pale sky on a dark night.
      vec3 transmitted=mix(glimmer,vec3(1.,.896,.749),.22*night);
      outside+=min(gloss,0.)*outside*.91+max(gloss,0.)*transmitted*(.90-.19*night);
      vec3 crust=ice*(.827+.115*grainy+.079*field);
      crust*=.81+.19*smoothstep(.0,.056,sill);
      outside=mix(outside,crust,clamp(.43*frost+coat*.99,0.,1.));
      outside=mix(outside,reflectionColour.rgb,reflectionColour.a*(1.-.34*rain));
      return vec4(outside,1.);
    }
  `
};
