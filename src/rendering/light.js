'use strict';
Apt.light=(companion=false)=>{
  const extra=companion?Apt.atmosphere:null;
  const [towerX,towerZ]=Apt.cityPosition(0,0);
  const common=`
    uniform vec3 eye;
    uniform vec3 sun;
    uniform float towerLight;
    // x sunlight, y midday, z night sky, w lamp strength
    uniform vec4 day;
    ${extra?.common||''}
    ${extra?'#define COMPANION':''}
    const vec2 towerAxis=vec2(${towerX.toFixed(3)},${towerZ.toFixed(3)});
    float summerWhite(float h){
      #ifdef COMPANION
        if(air.z>.5)return 0.;
      #endif
      return smoothstep(174.,180.,h)*(1.-smoothstep(199.,204.,h))+smoothstep(225.,230.,h);
    }
    // The narrow glow between the braces and the wider pool in the haze
    // are projected onto the real tower axis, behind nearer city geometry.
    vec3 halo(vec3 ray,float distanceToSurface){
      if((day.z<=0.&&towerLight<=0.)||distanceToSurface<1150.)return vec3(0.);
      vec2 delta=towerAxis-eye.xz;
      float t=dot(ray.xz,delta)/max(.001,dot(ray.xz,ray.xz));
      if(t<=0.||t>distanceToSurface+45.)return vec3(0.);
      float side=dot(delta-ray.xz*t,normalize(vec2(ray.z,-ray.x)));
      float x=abs(side);
      if(x>105.)return vec3(0.);
      float h=eye.y+t*ray.y+${(Apt.observer.height-18).toFixed(2)};
      if(h<0.||h>353.)return vec3(0.);
      // Subpixel warning lamps remain visible even when a sample misses
      // the physical lens. The rest of the light spill stops at midnight.
      vec3 beacon=day.z*vec3(1.,.071,.023)*exp(-length(vec2(x,h-333.))*.47);
      if(towerLight<=0.)return beacon;
      float low=exp(-abs(h-39.)*.027);
      float mid=smoothstep(147.,163.,h)*(1.-smoothstep(236.,263.,h));
      float mast=exp(-abs(h-269.)*.102);
      float white=summerWhite(h);
      vec3 base=low*vec3(.281,.128,.033)*exp(-x*.037);
      float footing=exp(-abs(h-28.)*.075)+.61*exp(-abs(h-61.)*.095);
      base+=vec3(.415,.265,.108)*footing*exp(-x*.054);
      vec3 upper=mid*mix(vec3(.345,.149,.028),vec3(.242,.239,.196),white)
        *(.55*exp(-x*.06)+.45*exp(-max(x-7.,0.)*.24));
      vec3 aerial=vec3(.328,.148,.034)*mast*exp(-x*.103);
      vec3 spill=vec3(.082,.053,.021)*exp(-abs(h-142.)*.102-x*.04);
      float glints=exp(-length(vec2(side+13.5,h-176.))*.36)
                  +exp(-length(vec2(side-10.,h-225.))*.35)
                  +exp(-length(vec2(side-12.,h-202.))*.38);
      vec3 lamps=vec3(.627,.62,.493)*glints;
      float surround=exp(-abs(x-15.)*.189-abs(h-135.)*.146);
      return beacon+towerLight*(base+upper+aerial+spill+lamps+vec3(.36,.075,.018)*surround);
    }
    uniform sampler2D randomMap;
    float hash(vec2 p){
      vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float noise(vec2 p){
      vec2 u=fract(p); u=u*u*(3.-2.*u);
      return textureLod(randomMap,(floor(p)+u+.5)/256.,0.).r;
    }
    float fbm(vec2 t){
      float v=0.;
      for(int i=0;i<5;i++){
        v+=noise(t)*exp2(-1.-float(i));t=mat2(1.95,.41,-.41,1.95)*t;
      }
      return v;
    }
    vec3 horizon(vec3 ray){
      float facing=dot(ray,sun);
      vec3 dusk=mix(vec3(.924,.739,.723),vec3(1.,.836,.645),smoothstep(.32,1.,facing));
      dusk=mix(dusk,vec3(.982,.466,.364),.55*(1.-day.x));
      vec3 air=mix(dusk,vec3(.78,.889,.972),day.y);
      return mix(air,vec3(.211,.223,.395),day.z);
    }
  `;
  const quad=`#version 300 es
    out vec2 uv;
    void main(){
      uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(2.*uv-1.,1.,1.);
    }`;
  const sky=`#version 300 es
    precision highp float;
    in vec2 uv;
    uniform mat3 basis;
    uniform vec3 lens;
    uniform float phase;
    out vec4 frag;
    ${common}
    ${extra?Apt.rainbowShader||'':''}
    void main(){
      vec3 dir=normalize(basis*vec3((2.*uv-1.-vec2(lens.z,0.))*lens.xy,-1.));
      vec3 s=sun;
      float radius=length(dir-s);
      float h=dir.y;
      vec3 warm=mix(vec3(.867,.419,.393),vec3(.97,.687,.574),day.x);
      vec3 base=mix(horizon(dir),mix(warm,vec3(.649,.814,.967),day.y),smoothstep(.0,.102,h));
      base=mix(base,mix(vec3(.389,.596,.824),vec3(.304,.608,.897),day.y),smoothstep(.057,.337,h));
      base=mix(base,vec3(.139,.353,.685),smoothstep(.31,.83,h));
      vec3 dark=mix(vec3(.211,.223,.395),vec3(.066,.098,.239),smoothstep(-.011,.231,h));
      dark=mix(dark,vec3(.021,.036,.117),smoothstep(.167,.705,h));
      base=mix(base,dark,day.z);
      if(day.z>0.){
        // Fix the stars to viewing directions and let the moon cross
        // the western windows. All motion is periodic across midnight.
        vec2 field=dir.xz*159./(1.+abs(h));
        float id=hash(floor(field));
        float star=1.-smoothstep(.012,.122,length(fract(field)-.5));
        base+=vec3(.79,.825,1.)*star*step(.987,id)*smoothstep(.05,.27,h)*day.z;
        #ifndef COMPANION
        float angle=.46+1.27*sin(phase);
        vec3 moon=normalize(vec3(sin(angle),.224-.136*sin(phase),-cos(angle)));
        float d=length(dir-moon);
        float disk=1.-smoothstep(.023,.025,d);
        float lit=smoothstep(.019,.022,length(dir-normalize(moon+vec3(-.012,.009,0.))));
        base+=day.z*(vec3(.292,.367,.596)*exp(-20.*d)+vec3(.97,.917,.789)*disk*(.18+.82*lit));
        #endif
      }
      #ifdef COMPANION
        ${extra?.moon||''}
      #endif
      ${Apt.scenery.clouds}
      ${extra&&Apt.rainbowShader?'base=afterRain(base,dir,s,clamp(.24+mass,0.,1.));':''}
      ${Apt.scenery.hills}
      #ifdef COMPANION
        frag=vec4(base+halo(dir,4800.)*(1.-veil(1280.)),1.);
      #else
        frag=vec4(base+halo(dir,4800.),1.);
      #endif
    }`;
  const vertex=`#version 300 es
    uniform vec3 slide;
    ${extra?'uniform mat4 itemMatrix; uniform bool movable; uniform vec4 air; out vec3 itemPos;':''}
    ${extra?Apt.foamField+Apt.foamSurface+Apt.foodSurface:''}
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 n;
    layout(location=2) in vec3 c;
    layout(location=3) in float material;
    uniform mat4 vp;
    out vec3 world,normal,color;
    flat out int kind;
    void main(){
      world=position+slide;normal=n;
      ${extra?`
        itemPos=position;
        if(movable){
          world=(itemMatrix*vec4(position,1.)).xyz;
          normal=transpose(inverse(mat3(itemMatrix)))*n;
        }`:''}
      color=c;kind=int(material);
      ${extra?`if(kind>=50){
        portionAt(world,normal,color);
        kind-=50;
      }else if(kind>=31&&kind<=39){
        soften(world,normal,kind);
        kind=3;
      }else if(kind==46){
        // The flame apex drifts a few millimetres. Keep the wick anchored
        // and the cabinet miniature proportional to the full-size candle.
        float t=air.x*3.17+c.g*8.1;
        float reach=c.r*c.r*c.b;
        world.x+=reach*(.004*sin(t)+.002*sin(1.93*t));
        world.y+=reach*.0022*sin(t*2.37);
        world.z+=reach*.0018*cos(t*1.13);
      }else if(kind==40){
        vec2 uv=position.xz;
        world=quiltSurface(uv);
        normal=normalize(cross(quiltSurface(uv+vec2(.001,0.))-world,
                               quiltSurface(uv+vec2(0.,.001))-world));
        kind=3;
      }`:''}
      gl_Position=vp*vec4(world,1.);
    }`;
  const shared=`#version 300 es
    precision highp float;
    in vec3 world,normal,color;
    flat in int kind;
    out vec4 frag;
    ${common}
  `;
  const city=shared+`
    ${Apt.scenery.buildings}
    vec3 tower(vec3 n,float h,float lit){
      vec3 paint=color*(.81+.23*max(0.,lit));
      vec3 unlit=mix(paint,vec3(.034,.041,.077)+paint*.062,day.z);
      if(towerLight<=0.)return unlit;
      vec2 offset=world.xz-towerAxis;
      float radius=length(offset);
      // Aim the floods up and out from the platforms. On the front posts
      // only the inner faces pick up a highlight, leaving a dark silhouette.
      vec3 lampDir=normalize(vec3(-offset.x,-max(5.,radius*.8),-offset.y));
      float facet=.4+.76*max(0.,dot(n,lampDir))+.21*max(0.,-n.y);
      float variation=hash(floor(vec2(offset.x+offset.y*.49,h)*.67));
      float white=smoothstep(.49,.82,color.b);
      vec3 amber=vec3(1.42,.532,.084),silver=vec3(1.198,1.214,1.12);
      #ifdef COMPANION
        if(air.z>.5)silver=vec3(1.424,.745,.242);
      #endif
      vec3 flood;
      if(kind==6){
        // Two dark floors behind the warm edge strips at the main deck.
        vec2 pane=vec2((offset.x+.8*offset.y)*.48,(h-140.4)*.203);
        float window=step(.12,fract(pane.x))*step(.19,fract(pane.y));
        float level=hash(floor(pane));
        flood=vec3(.055,.063,.077)+vec3(.685,.586,.357)*window*(.073+.38*pow(level,4.));
        if(h>230.)flood+=vec3(.507,.503,.452)*(.36+.59*window);
      }else if(kind==11){
        flood=h<160.?vec3(1.41,1.086,.697):h<250.?silver:vec3(.46,.106,.026);
      }else if(kind==12){
        // Only the foot of the aerial catches the light of the upper deck.
        float line=.49+.69*max(0.,dot(n,normalize(vec3(.72,0.,.69))));
        flood=mix(vec3(1.515,.666,.15),silver,white)*line;
        flood*=mix(.013,1.,1.-smoothstep(280.,302.,h));
        flood*=1.-.34*smoothstep(255.,257.,h)*(1.-smoothstep(259.,266.,h));
      }else if(kind==13){
        flood=h<134.?vec3(1.26,.775,.458):vec3(1.79,1.73,1.51);
      }else if(kind==14){
        flood=vec3(.139,.104,.078)*(.64+variation*.8);
        if(h>152.&&h<244.)flood+=vec3(.252,.184,.092)*facet;
      }else if(kind==10){
        // Central lift shaft, seen through the open faces of the tower.
        float streak=.65+.38*pow(abs(cos((offset.x-offset.y)*2.31)),2.);
        float pool=.074+1.01*exp(-abs(h-28.)*.034)+.37*exp(-abs(h-78.)*.044);
        flood=mix(vec3(1.66,1.453,1.12),vec3(.813,.872,.912),smoothstep(56.,97.,h))*pool*streak;
        flood+=vec3(.653,.566,.453)*exp(-abs(h-64.)*.067)*variation;
        if(h>=150.){
          vec3 lamp=mix(vec3(1.522,.767,.301),silver,summerWhite(h));
          flood=lamp*(.491+.43*variation+.162*summerWhite(h))*streak;
        }
      }else if(h<139.){
        // Light from the base falls off well below the observation deck.
        float wash=.288+.87*exp(-abs(h-43.)*.027)+.32*exp(-abs(h-78.)*.041);
        float stripes=exp(-abs(h-41.)*.38)+exp(-abs(h-63.)*.33)+exp(-abs(h-93.)*.39);
        float under=exp(-abs(h-137.)*.25);
        float centre=1.-smoothstep(5.,33.,radius);
        flood=mix(vec3(1.47,.526,.157),vec3(1.5,.938,.537),.46*centre);
        flood*=wash*facet*(kind==8?1.09:1.23)*(.67+.63*variation);
        flood+=vec3(1.18,.725,.237)*stripes*facet;
        if(radius<12.)flood+=vec3(.671,.457,.264)*wash;
        flood+=vec3(1.17,.205,.049)*under;
      }else{
        // The warm and silver pools are separated by dark maintenance runs.
        float cool=summerWhite(h);
        float wash=.904+.53*exp(-abs(h-160.)*.18)+.52*exp(-abs(h-207.)*.186);
        float beam=wash*(.57+.59*facet)*(.68+.53*variation);
        flood=mix(amber,silver*1.13,cool)*beam;
        if(kind==8)flood*=.58;
      }
      return mix(unlit,flood,towerLight);
    }
    void main(){
      vec3 n=normalize(normal),ray=world-eye;
      float dist=length(ray),y=world.y+${Apt.observer.height.toFixed(1)};
      ray/=dist;
      ${Apt.scenery.surface}
      #ifdef COMPANION
        ${extra?.city||''}
      #else
        frag=vec4(c+halo(ray,dist),1.);
      #endif
    }`;
  const room=shared+`
    precision highp sampler2DShadow;
    precision highp sampler3D;
    uniform sampler2DShadow architecture, moving;
    uniform sampler3D density,lamps;
    uniform mat4 staticSun, movingSun;
    uniform vec3 feet[2];
    uniform vec4 cushion;
    uniform float rest;
    uniform sampler2D monitor;
    #ifdef COMPANION
      in vec3 itemPos;
      uniform sampler2D broadcast,keepsake,finder,travelPhotos;
      uniform sampler2D printA,printB;
      uniform vec3 roll;
      uniform int tripCells[16];
      uniform vec4 cameraMode;
      uniform vec2 review,handset;
      uniform float fridgeLight,canShade;
      uniform float sofaRest,television;
      uniform int festival;
      uniform vec4 loads[9];
      ${extra&&Apt.bedLinen||''}
      ${extra&&Apt.phoneDisplay||''}
    #endif
    // Resolve the opaque room and character once, then composite only
    // the nearest intervening surface. A wall has two faces and often
    // trim or cabinets too. Their opacities must not accumulate.
    uniform sampler2D behind;
    uniform vec4 cutPlanes[6];
    uniform float cutStart[6];
    uniform vec2 subject;
    uniform vec2 aperture;
    uniform bool foreground;
    float cover=0.;
    float fadeAt(vec3 p){
      if(p.y<.02)return 0.;
      float front=dot(p.xz-subject,normalize(eye.xz-subject));
      if(front<=.075)return 0.;
      float fade=0.;
      for(int i=0;i<int(aperture.x);i++){
        vec4 plane=cutPlanes[i];
        float d=dot(p.xz,plane.xy)-plane.z;
        float start=max(.075,cutStart[i]-.554);
        fade=max(fade,plane.w*smoothstep(-.21,-.016,d)*smoothstep(start,start+.188,front));
      }
      if(fade<=0.)return 0.;
      vec2 screen=gl_FragCoord.xy/vec2(textureSize(behind,0))*2.-1.;
      screen.x-=aperture.y;
      float r=length(screen*vec2(1.,.59));
      float strength=.968-.968*smoothstep(.43,1.23,r);
      return fade*strength*smoothstep(.02,.13,p.y);
    }
    vec4 finishRoom(vec3 c){
      if(!foreground)return vec4(c,1.);
      return vec4(mix(c,texelFetch(behind,ivec2(gl_FragCoord.xy),0).rgb,cover),1.);
    }
    float visibility(sampler2DShadow map,mat4 projection, vec3 p,float size){
      vec3 q=(projection*vec4(p,1.)).xyz*.5+.5;
      if(max(abs(q.x-.5),abs(q.y-.5))>.498)return 1.;
      vec2 u=vec2(.41,.867)*size,v=vec2(-u.y,u.x);
      return .25*(texture(map,q+vec3(u,0))+texture(map,q-vec3(u,0))+texture(map,q+vec3(v,0))+texture(map,q-vec3(v,0)));
    }
    float occlusion(vec3 p,vec3 n){
      vec3 unitSize=vec3(1./12.,.25,1./12.);
      vec3 tc=(p+vec3(6.,.5,6.))*unitSize;
      vec3 s=n*unitSize;
      float occ=.38*textureLod(density,tc+.079*s,1.).r
              + .61*textureLod(density,tc+.154*s,2.).r
              + .65*textureLod(density,tc+.289*s,3.).r
              + .72*textureLod(density,tc+.535*s,4.).r;
      return 1.-min(.58,occ);
    }
    float bulb(vec3 x,vec3 n,float decay){
      float d=dot(x,x);
      return (.45+.55*dot(n,normalize(x)))/(1.+decay*d);
    }
    float plank(vec2 t){
      vec2 width=fwidth(t)*5.43;
      t*=vec2(1./.184,1./1.82);
      t.y+=hash(vec2(55.,floor(t.x)));
      vec2 f=fract(t);
      float tint=hash(floor(t));
      vec2 dp=min(f,1.-f);
      float seam=1.-smoothstep(.001,.005+.52*max(width.x,width.y),min(dp.x,dp.y*10.));
      return 1.+(tint-.5)*.137-seam*.177;
    }
    float grain(vec2 p){
      float x=p.x+noise(p*vec2(8.,1.7))*.014+noise(p*vec2(33.,3.5))*.003;
      return .876+.155*noise(vec2(x*78.,p.y*2.))+.105*noise(vec2(x*294.,p.y*13.));
    }
    void main(){
      vec3 p=world,n=normalize(normal),v=normalize(eye-p);
      if(aperture.x>0.){
        cover=fadeAt(p);
        if((cover>.001)!=foreground)discard;
      }
      if(dot(n,v)<0.)n=-n;
      #ifdef COMPANION
      float shut=p.x< -2.466&&p.z<-.066?air.w:0.;
      if((kind>=25&&kind<=28)||(kind>=41&&kind<=43)){
        // Opal strips at the front of the cavity. Attenuate towards
        // the compressor wall and preserve the warm fill on the door.
        float inside=smoothstep(3.95,4.08,p.z);
        float depth=smoothstep(4.14,4.6,p.z);
        float led=smoothstep(.012,.23,fridgeLight);
        vec3 key=normalize(vec3(.54,.78,-.51));
        float side=dot(n,key),fill=max(0.,dot(n,vec3(-.76,.51,-.39)));
        float gloss=max(0.,dot(n,normalize(key+v)));
        float shine=kind==26||kind==43?.247:kind==41||kind==42?.142:.057;
        float base=.634+.39*max(side,0.)+.167*fill+.057*n.y;
        float rim=1.-max(0.,dot(v,n));
        float shelf=p.y>1.78?1.781:p.y>1.577?1.578:p.y>1.386?1.387:
          p.y>1.113?1.114:p.y>.93?.931:.738;
        float contact=exp(-abs(p.y-shelf)*61.)*inside;
        vec3 product=color;
        // Use unswapped tray coordinates so that the markings follow
        // the stock, even when the next meal moves it to another shelf.
        if(kind==41||kind==42){
          vec3 mm=(itemPos-vec3(4.51,1.02,4.176))*1000.;
          if(kind==42)mm.x-=200.;
          float u=mod(mm.x+28.,56.)-28.;
          if(kind==41){
            float f=.104*(mm.y+.59*sqrt(u*u+4.)+.13*mm.z+.97*sin(u*.138+mm.y*.031));
            float w=clamp(fwidth(f),.009,.29);
            float stria=abs(fract(f)-.5);
            float fat=1.-smoothstep(.035,.078+w*.6,stria);
            product=mix(product,vec3(1.,.835,.685),fat*.76);
            product*=.946+.073*noise(mm.xy*.356);
          }else{
            vec2 p=mm.xy+mm.z*vec2(.217,.435);
            p.y+=7.*sin(mm.x*.103)+3.*sin(mm.y*.15);
            float fat=abs(noise(p*vec2(.047,.121))-.52);
            float vein=1.-smoothstep(.013,.083,fat);
            float seam=smoothstep(10.,17.8,mm.y+2.*sin(mm.x*.25));
            product=mix(product,vec3(.998,.771,.706),.425*vein+.467*seam);
          }
        }
        if(kind==43){
          bool orange=itemPos.x<4.745;
          float x=itemPos.x-(orange?4.70:4.796);
          vec2 d=vec2(atan(x,4.229-itemPos.z)*.032,itemPos.y-1.185);
          float aa=clamp(length(fwidth(d)),.00025,.0045);
          float r=length(d);
          if(orange){
            vec2 q=d+vec2(.005,.001);
            float disc=1.-smoothstep(.016,.016+aa,r);
            float crescent=smoothstep(.013,.013+aa,length(q));
            product=mix(product,vec3(1.,.978,.792),disc*crescent);
          }else{
            float ice=length(d*vec2(1.+clamp(40.*d.y,-.1,1.),.78));
            product=mix(product,vec3(.81,.958,.963),1.-smoothstep(.013,.013+aa,ice));
          }
          float dot1=length(d-vec2(-.014,.023)),dot2=length(d-vec2(.011,.031));
          product+=vec3(.64,.412,.27)*(1.-smoothstep(.0025,.0025+aa,min(dot1,dot2)));
          float wave=abs(d.y+.004*sin(d.x*119.));
          product*=.936+.129*smoothstep(.034,.036+aa,wave);
        }
        vec3 lit=product*base*(1.-.298*depth)*mix(vec3(1.,.947,.906),vec3(.97,1.017,1.072),inside);
        lit+=vec3(.86,.928,1.)*(shine*pow(gloss,31.)+.044*rim*rim);
        if(kind==28){
          lit*=.942-.163*depth;
          if(abs(p.y-1.114)<.002){
            vec2 uv=p.xz-vec2(4.706,4.066);
            lit*=1.-.57*canShade*exp(-880.*dot(uv,uv));
          }
        }
        lit*=1.-(kind==28?.095:.216)*contact;
        if(kind==27)lit=color*1.285;
        frag=finishRoom(lit*mix(.28,1.,led)*(.802+.198*inside));
        return;
      }
      if(kind==47){
        int slot=tripCells[clamp(int(color.b+.5),0,15)]-1;
        if(slot<0)discard;
        vec2 cell=vec2(float(slot%4),float(slot/4));
        vec2 uv=clamp(color.rg,.013,.987);
        vec3 shot=texture(travelPhotos,(cell+uv)*.25).rgb;
        float grain=texture(randomMap,uv*1.68).r-.5;
        vec3 paper=mix(vec3(.986,.922,.832),shot,.957);
        frag=finishRoom(paper*(vec3(.965,.986,1.)-.122*day.z)+.027*grain);
        return;
      }
      if(kind==45&&cameraMode.x>.5){
        vec2 uv=vec2((-2.451-p.z)/.155,(p.y-2.009)/.186)+.5;
        vec3 print=texture(keepsake,uv).rgb;
        float grain=texture(randomMap,uv*1.83).r-.5;
        vec2 edge=smoothstep(vec2(.42),vec2(.5),abs(uv-.5));
        vec3 paper=mix(vec3(.987,.931,.856),print,.937)*(.994-.07*(edge.x+edge.y));
        frag=finishRoom(paper*(vec3(.956,.977,1.)-.095*day.z)+.024*grain);
        return;
      }
      if(kind==22){
        vec2 q=vec2(-itemPos.x/.073,itemPos.y/.149)+.5;
        float aa=clamp(.57*length(fwidth(itemPos.xy*1000.)),.084,1.68);
        if(cameraMode.y>.5){
          float halfH=mix(.299,.398,review.x);
          vec2 foto=(q-vec2(.5,.525))/vec2(1.,halfH*2.);
          vec2 source=foto*vec2(.299/halfH,1.)*(1.-.23*review.y)+.5;
          vec3 ink=texture(finder,source).rgb;
          vec2 af=abs(foto);
          float border=1.-smoothstep(.001,.012,abs(max(af.x,af.y*.94)-.134));
          float corners=smoothstep(.067,.109,min(af.x,af.y));
          ink=mix(ink,vec3(1.,.86,.39),cameraMode.z*border*corners);
          if(abs(foto.y)>.5)ink=vec3(.072,.077,.113);
          float radius=length((q-vec2(.64,.25))*vec2(1.,2.04));
          float dotPress=1.-smoothstep(.061,.074,radius);
          float ring=1.-smoothstep(.004,.012,abs(radius-.092));
          ink=mix(ink,vec3(.984,.954,.884),max(dotPress,ring)*(1.-review.x));
          frag=finishRoom(phoneGlass(ink,q,dot(n,v),aa)*(1.-.84*cameraMode.w));
          return;
        }
        frag=finishRoom(phoneGlass(phoneMessages(q,aa),q,dot(n,v),aa));
        return;
      }
      if(kind==48){
        vec2 uv=vec2(-itemPos.x/.34,(.115-itemPos.y)/.201)+.5;
        frag=finishRoom(texture(broadcast,uv).rgb*.97);
        return;
      }
      if(kind==21||kind==23){
        vec2 uv=kind==21?vec2((-3.49-p.z)/1.528,(1.18-p.y)/.849)+.5:
                          vec2(-itemPos.x/.157,-itemPos.y/.084)+.5;
        frag=finishRoom(texture(broadcast,uv).rgb*1.08);
        return;
      }
      #endif
      if(kind==15){
        vec2 uv=vec2((-1.869-p.z)/.995,(1.124-p.y)/.4146)+.5;
        frag=finishRoom(texture(monitor,uv).rgb*1.1);
        return;
      }
      vec2 coord=abs(n.y)>.65?p.xz:(abs(n.x)>.64?p.zy:p.xy);
      vec3 c=color;
      float detail=texture(randomMap,coord*2.4).r-.5;
      float spec=.024;
      if(kind==1){c*=plank(p.xz)*grain(p.xz);spec=.215;}
      if(kind==2){c*=grain(coord);spec=.082;}
      if(kind==3||kind==5){
        ${extra&&Apt.bedLinen?'if(bedding>0)c=embroider(c,itemPos.xz);':''}
        c*=.995+.092*detail+.047*(noise(coord*42.)-.5);spec=.014;
        if(kind==5){
          vec2 t=abs(p.xz-vec2(3.044,-2.36));
          float dist=min(1.745-t.x,1.54-t.y);
          float stripe=abs(fract(dist*26.)-.5);
          c*=1.-.35*step(dist,.18)*step(.15,stripe);
          float l=abs(fract(dot(abs(fract(t*1.94)-.5),vec2(1.))+.5)-.5);
          c*=1.-.146*(1.-smoothstep(.026,.062,l));
        }
      }
      if(kind==4)c*=.921+.122*fbm(coord*23.)+.038*detail;
      if(kind==7||kind==49)spec=.25;
      if(kind==8){c*=1.+detail*.09;spec=.089;}
      if(kind==9){
        vec2 u=fract(coord*vec2(3.,5.));
        vec2 q=min(u,1.-u);
        c*=.82+.18*smoothstep(.0,.026,min(q.x,q.y));spec=.117;
        // The 6 cm occupancy grid cannot resolve a thin sole at floor level.
        if(p.y<.01&&p.z>3.88&&p.z<4.34&&abs(p.x+1.393)<.236){
          vec2 d=p.xz-vec2(-1.393,4.116);
          d=vec2(abs(d.x)-.077-.107*d.y,d.y-.006*sign(d.x));
          float sole=length(max(abs(d)-vec2(.019,.094),0.));
          c*=.58+.42*smoothstep(.021,.068,sole);
        }
      }
      if(kind==10){
        vec3 r=reflect(-v,n);c+=vec3(.087,.102,.132)*smoothstep(.24,.91,-r.z);
        c+=vec3(.097,.066,.047)*smoothstep(.6,1.,r.x);spec=.22;
      }
      if(kind==11)c*=1.+detail*.028;
      if(kind==13||kind==18){
        vec2 t=vec2(coord.x,p.y);
        #ifdef COMPANION
        vec2 uv=vec2((-.91-p.z)/.702,(1.6-p.y)/.99)+.5;
        bool incoming=uv.y<roll.x;
        bool printed=incoming?roll.z>.5:roll.y>.5;
        if(kind==18){
          uv.y+=incoming?1.-roll.x:-roll.x;
          t.y=1.6+(.5-uv.y)*.99;
        }
        #endif
        if(p.x< -5.&&p.z<-.1){
          float offset=t.x< -2.716?-3.151:-2.277;
          vec2 q=t-vec2(offset,1.72);
          float d=length(q+vec2(.014,-.119));
          c=mix(c,vec3(.234,.404,.378),1.-smoothstep(.186,.189,d));
          if(q.x<.09&&q.y<.074&&length(vec2(q.x-.089,q.y-.072))<.355)c=vec3(.797,.44,.235);
          if(length(q-vec2(.066,-.11))<.163)c=vec3(.859,.662,.384);
          if(offset< -2.7)c=c.bgr;
        }else{
          float sunX=p.x>.3&&p.x<.42?p.z+.723:mod(t.x+.28,.74)-.37;
          float d=length(vec2(sunX,t.y-1.82));
          c=mix(c,vec3(.798,.288,.132),1.-smoothstep(.115,.119,d));
          for(int i=0;i<4;i++){
            float f=float(i);
            if(t.y<1.59-f*.124+.089*sin(t.x*7.+f*1.75))
              c=mix(vec3(.535,.616,.60),vec3(.075,.221,.239),f/3.);
          }
        }
        #ifdef COMPANION
        if(kind==18){
          if(printed){
            vec3 printColor=incoming?texture(printB,uv).rgb:texture(printA,uv).rgb;
            c=abs(uv.x-.5)>.5?vec3(.986,.931,.825):printColor;
          }
          if(roll.x>.0001&&roll.x<.9999){
            float edge=min(uv.y,1.-uv.y);
            c=mix(vec3(.96,.91,.825),c,smoothstep(.005,.008,edge));
            c*=.87+.13*smoothstep(.0,.032,edge);
          }
        }
        #endif
        c+=detail*.036;
      }
      if(kind==14)spec=.204;
      #ifdef COMPANION
      if(kind==29){
        // Print a citrus slice and bubbles directly on the can. The label
        // has no extra thickness where the fingers make contact.
        vec2 p=vec2(atan(itemPos.x,abs(itemPos.z))*.033,itemPos.y);
        float w=clamp(fwidth(p.y)+fwidth(p.x),.0007,.008);
        float d=length(p);
        float a=atan(p.y+.00001,p.x);
        float rind=1.-smoothstep(.021,.021+w,d);
        float pulp=smoothstep(.001,.003,d)*(1.-smoothstep(.017,.018+w,d));
        float wedges=smoothstep(.001,.001+w,d*abs(sin(4.*a)));
        vec3 lime=mix(vec3(.99,.962,.806),vec3(1.,.668,.179),wedges*pulp);
        c=mix(c,lime,rind);
        vec2 leaf=mat2(.866,-.5,.5,.866)*(p-vec2(.009,.025));
        c=mix(c,vec3(.414,.762,.317),1.-smoothstep(.008,.008+w,length(leaf*vec2(1.,2.))));
        float dots=min(length(p-vec2(-.018,.027)),length(p-vec2(.019,-.025)));
        c+=vec3(.52,.379,.21)*(1.-smoothstep(.002,.003+w,dots));
        c+=.118*smoothstep(.030,.031+w,abs(p.y+.004*sin(p.x*106.)));
        spec=.274;
      }
        if(kind==24){
          // The low room ambient otherwise flattens tiny pieces of food.
          float fleck=noise(coord*323.)-.5;
          c*=.86+.18*max(0.,n.y)+.061*fleck;
          spec=.104;
        }
      #endif
      float ao=occlusion(p,n);
      float sunDot=dot(n,sun);
      float direct=0.;
      if(day.x>0.&&(sunDot>0.||kind==3||kind==8)){
        direct=visibility(architecture,staticSun,p+sun*.009+n*.009,.00079)
              *visibility(moving,movingSun,p+sun*.004+n*.004,.0021);
      }
      vec3 bounce=vec3(.784,.74,.75)+vec3(.095,.11,.136)*n.y;
      bounce+=vec3(.076,.07,.078)*max(0.,-n.z);
      float daylight=(1.-smoothstep(-4.8,2.15,p.z));
      bounce+=vec3(.092,.091,.125)*daylight;
      bounce*=mix(vec3(1.),vec3(.971,1.025,1.063),day.y);
      bounce=mix(bounce,vec3(.361,.325,.344)+vec3(.033,.076,.147)*daylight
        +vec3(.046,.058,.076)*n.y,day.z);
      vec4 field=texture(lamps,(p+n*.083+vec3(6.,0.,5.))/vec3(12.,3.,10.));
      vec3 direction=(field.rgb*255.-128.)/48.;
      float lamp=max(0.,field.a*1.56+.48*dot(direction,n));
      float power=day.w;
      #ifdef COMPANION
        power*=1.-shut;
        bounce*=1.-.111*weather.x*(1.-day.z);
        bounce=mix(bounce,vec3(.244,.257,.345)+.045*n.y,shut);
        direct*=1.-shut;
        if(p.x>.25&&p.z<0.)bounce+=television*vec3(.079,.166,.302)*bulb(vec3(.56,1.18,-3.49)-p,n,.81);
        // Soft pools from the little lights, confined to the objects and
        // nearby wall. The regular lamps and bedroom blackout stay independent.
        if(festival>=6&&p.x>.25&&p.z<-.36){
          vec3 warm=vec3(1.,.497,.182);
          if(p.x<1.65){
            vec3 d=vec3(.61,1.908+.156*(p.z+3.49)*(p.z+3.49),clamp(p.z,-4.536,-2.45))-p;
            if(festival==10)warm=vec3(1.,.254,.058);
            bounce+=warm*(festival==10?.753:.48)*power*bulb(d,n,18.);
            if(festival==6){
              vec3 light=vec3(.835,clamp(p.y,.313,1.716),-1.828);
              bounce+=warm*.86*power*bulb(light-p,n,8.25);
            }
          }
          if(festival==8&&p.x>2.2&&p.x<3.5){
            float flame=.246+.013*sin(air.x*3.17)+.009*sin(air.x*7.38);
            bounce+=warm*flame*bulb(vec3(2.864,.784,-2.931)-p,n,39.);
          }
        }
      #endif
      // Interior rooms still receive indirect fill, even at midday.
      float service=smoothstep(1.4,1.64,p.z)*(1.-smoothstep(-1.35,-1.13,p.x));
      vec3 tint=mix(vec3(1.,.706,.436),vec3(.866,.879,.876),service);
      bounce+=power*tint*(lamp/(1.+.44*lamp)+.072);
      if(p.x<.18&&p.x> -2.406&&p.z<-.14){
        bounce+=vec3(.124,.396,.594)*bulb(vec3(-2.105,1.146,-1.543)-p,n,4.6)
          +vec3(.39,.146,.69)*bulb(vec3(-2.064,1.537,-2.485)-p,n,5.3);
      }
      bounce+=service*mix(vec3(.123,.157,.191),vec3(.119,.148,.194),day.z);
      direct*=day.x*(1.-.69*service);
      float translucent=(kind==3||kind==8)?.242:0.;
      vec3 rays=mix(vec3(.562,.365,.18),vec3(.439,.451,.47),day.y);
      vec3 diffuse=rays*direct*(max(0.,sunDot)+translucent+.07);
      vec3 result=c*(bounce*ao+diffuse);
      float gleam=max(0.,dot(normalize(v+sun),n));
      result+=mix(vec3(1.,.781,.502),vec3(1.),day.y)*spec*direct*pow(gleam,kind==7?48.:15.);
      vec3 reflected=reflect(-v,n);
      float shine=max(0.,dot(reflected,direction)/max(.035,length(direction)));
      result+=tint*power*spec*min(1.,lamp*1.7)*pow(shine,10.)*ao;
      #ifdef COMPANION
        if(kind==49){
          // The polished metal of the spoon and phone sees broad strips of window, ceiling
          // and table. Smooth their edges over a pixel at room scale.
          float band=dot(reflected,vec3(.38,.56,-.735));
          float blur=min(.38,.052+.65*fwidth(band));
          float windowBand=smoothstep(.27-blur,.27+blur,band)*(1.-smoothstep(.72-blur,.72+blur,band));
          float edge=pow(max(0.,1.-abs(dot(n,v))),3.);
          float sky=.61+.22*reflected.y-.19*smoothstep(.73,.95,band);
          vec3 fill=vec3(.57,.705,.872)*windowBand*(.75-.64*day.z);
          fill+=mix(vec3(.19,.155,.15),vec3(.03,.041,.059),smoothstep(-.5,.32,reflected.y));
          fill+=tint*power*(.11+.81*pow(shine,5.));
          result=result*sky+c*fill*ao+vec3(.28,.291,.32)*edge*(1.-.48*day.z);
        }
      #endif
      if(cushion.w>0. && (kind==3 || kind==14 || (cushion.y<.05&&p.y<.07))){
        vec3 d=p-cushion.xyz;
        float contact=exp(-30.*d.x*d.x-21.*d.z*d.z-9.*abs(d.y));
        if(rest>0.){
          vec2 body=vec2(max(abs(d.x)-.56,0.),d.z);
          #ifdef COMPANION
            if(sofaRest>.5)body=vec2(d.x,max(abs(d.z)-.56,0.));
          #endif
          float shade=exp(-24.*dot(body,body)-5.*abs(d.y));
          contact=mix(contact,shade,smoothstep(.31,.89,rest));
        }
        if(cushion.y<.05&&p.y<.07){
          vec2 thigh=d.xz-vec2(.025,-.127);
          contact=max(contact,.88*exp(-23.*thigh.x*thigh.x-9.*thigh.y*thigh.y));
        }
        #ifdef COMPANION
          if(kind==3&&abs(d.y)<.159){
            float local=0.;
            for(int i=0;i<9;++i){
              vec4 b=loads[i];
              vec2 q=b.xy-p.xz;
              float w=max(0.,1.-1.58*dot(q,q)*b.w);
              local=max(local,w*w*min(1.,b.z*94.));
            }
            contact=max(contact,local*.94);
          }
        #endif
        result*=1.-.52*cushion.w*contact;
      }
      if(p.y<.08){
        vec3 r=reflect(-v,n);
        float sheen=smoothstep(.25,1.,-r.z)*pow(1.-max(0.,n.y*v.y),3.);
        if(kind==1)result+=sheen*.245*mix(vec3(1.,.877,.805),vec3(.28,.416,.73),day.z)*ao;
        for(int i=0;i<2;i++){
          vec3 d=p-feet[i];
          result*=1.-.46*exp(-dot(d.xz,d.xz)*68.-abs(d.y)*12.);
        }
        vec2 d=p.xz-.5*(feet[0].xz+feet[1].xz);
        result*=1.-.17*exp(-dot(d,d)*5.);
        vec2 under=max(abs(p.xz-vec2(4.154,-2.375))-vec2(.372,1.29),0.);
        result*=1.-.46*exp(-dot(under,under)*14.);
        vec2 table=p.xz-vec2(2.863,-2.91);
        result*=1.-.5*exp(-8.*dot(table,table));
      }
      if(kind==16){
        float nap=texture(randomMap,coord*1.62).r-.5;
        float rim=pow(1.-clamp(dot(n,v),0.,1.),2.1);
        result=result*(1.+.15*nap)+c*(.089+.23*rim);
      }
      #ifdef COMPANION
      if(festival>=6&&p.y>.445&&p.y<.929&&length(p.xz-vec2(2.863,-2.91))<.463){
        // A soft shoulder retains piped frosting and thin paper in the sun.
        vec3 hot=max(result-.698,vec3(0.));
        result-=hot*hot/(hot+.36);
      }
      if(kind==46){
        float centre=(1.-smoothstep(.18,.66,c.r))*smoothstep(0.,.92,dot(n,v));
        result=mix(vec3(1.14,.549+.155*(1.-c.r),.103),vec3(1.,1.,.764),centre);
      }
      if(fridgeLight>.001&&p.x>4.17&&p.z>3.45){
        vec3 d=max(abs(p-vec3(4.667,1.416,4.118))-vec3(.202,.68,.084),0.);
        float led=exp(-17.*dot(d,d))*smoothstep(.035,.69,fridgeLight);
        result+=led*c*vec3(.243,.312,.361)*(.73+.27*n.y);
      }
      #endif
      if(kind==17)result=c*1.45;
      if(kind==6)result=mix(result*.76,c*1.46,power);
      if(kind==12){
        float lines=smoothstep(.45,.49,abs(fract(p.y*84.)-.5));
        vec3 diffuser=mix(c,vec3(1.,.974,.917),.58);
        vec3 off=diffuser*min(vec3(1.),bounce*ao+diffuse)*(.946-.102*lines);
        vec3 on=c*(1.192-.145*lines-.26*(1.-max(dot(n,v),0.)));
        result=mix(off,on,power);
      }
      frag=finishRoom(result);
    }`;
  const glass=`#version 300 es
    precision highp float;
    in vec3 world,normal;
    uniform sampler2D reflection;
    uniform vec2 size;
    uniform vec3 eye;
    uniform float amount;
    ${extra?.glass||''}
    out vec4 frag;
    void main(){
      vec2 uv=gl_FragCoord.xy/size;
      vec2 d=.61/vec2(textureSize(reflection,0));
      // Slightly defocus the interior and keep the city legible.
      vec4 mirror=.25*(texture(reflection,uv+d)+texture(reflection,uv-d)
        +texture(reflection,uv+vec2(-d.x,d.y))+texture(reflection,uv+vec2(d.x,-d.y)));
      float angle=clamp(dot(normalize(eye-world),normal),0.,1.);
      float edge=pow(1.-angle,2.);
      float intensity=smoothstep(.22,.96,dot(mirror.rgb,vec3(.32,.56,.12)));
      float alpha=(.078+.085*edge+.061*intensity)*amount*mirror.a;
      frag=vec4(mirror.rgb*vec3(.952,.974,1.),alpha);
      ${extra?'if(weather.y+weather.z>.008||weather.w>.28)frag=glaze(uv,frag);':''}
    }`;
  const finish=`#version 300 es
    precision highp float;
    uniform sampler2D frame;
    uniform sampler2D bloom;
    in vec2 uv;
    out vec4 frag;
    void main(){
      vec3 c=texture(frame,uv).rgb;
      vec3 glow=texture(bloom,uv).rgb;
      c+=glow*.117;
      float vignette=dot(uv-.5,uv-.5);
      c*=1.024-.29*vignette;
      c+=.048*(c-.49);
      c+=vec3(.023,.017,.012)*max(0.,1.-2.*c.r);
      c+=.009*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5);
      frag=vec4(c,1.);
    }`;
  const blur=`#version 300 es
    precision highp float;
    uniform sampler2D image;
    uniform vec2 stepSize;
    uniform bool threshold;
    in vec2 uv;out vec4 frag;
    void main(){
      vec3 c=vec3(0.);
      for(int i=-6;i<=6;i++){
        float k=float(i);
        vec3 s=texture(image,uv+k*stepSize).rgb;
        if(threshold)s*=smoothstep(.709,1.,dot(s,vec3(.38,.47,.15)));
        c+=s*exp(-.05*k*k);
      }
      frag=vec4(c*.1304,1.);
    }`;
  return {vertex,room,city,quad,sky,glass,finish,blur};
};
