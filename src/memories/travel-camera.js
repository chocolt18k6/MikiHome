'use strict';
// A separate still-life pass in the apartment's WebGL context. Both the
// paper prints and the enlarged album use the same lens, mesh and light.
Apt.travelCamera=({gl,program,bind,target,mirrorTarget,room})=>{
  const {view,unit,sub,times,perspective,rotation,sin,cos,PI,transform}=Apt;
  const vertex=`#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 n;
    layout(location=2) in vec3 c;
    layout(location=3) in float m;
    uniform mat4 vp;
    out vec3 p,normal,tint;
    flat out int mat;
    void main(){
      p=position;normal=n;tint=c;mat=int(m);
      gl_Position=vp*vec4(p,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    precision highp sampler2DShadow;
    in vec3 p,normal,tint;
    flat in int mat;
    uniform mat4 litVP;
    uniform vec3 eye,sun;
    uniform vec4 air; // overcast, evening, indoor, distance scale
    uniform vec4 paper; // water level, mirror pass, base tint, rain/snow
    uniform vec3 inside;
    uniform vec4 glow[12];
    uniform vec3 lamps[12];
    uniform int lampCount;
    uniform float size;
    uniform sampler2DShadow shadow;
    uniform sampler2D lettering,reflection;
    out vec4 ink;
    float hash(vec2 t){
      vec3 q=fract(vec3(t.xyx)*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 t){
      vec2 a=floor(t),f=fract(t);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),
                 mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
    }
    float cloud(vec2 q){
      vec2 j=vec2(.74,.67);
      mat2 rot=mat2(j,-j.y,j.x);
      return noise(q)*.51+noise(rot*q*2.17)*.265+noise(q*4.73)*.143+noise(rot*q*9.86)*.08;
    }
    vec3 sky(vec3 ray){
      float h=max(ray.y,0.);
      vec3 haze=mix(vec3(.946,.909,.837),vec3(1.03,.703,.502),air.y);
      vec3 blue=mix(vec3(.174,.47,.762),vec3(.302,.321,.589),air.y);
      vec3 c=mix(haze,blue,pow(clamp(h*1.43,0.,1.),.545));
      vec2 q=ray.xz/(.093+h)*vec2(1.327,2.11)+paper.z;
      float m=cloud(q);
      float cover=smoothstep(.594-.318*air.x,.758-.286*air.x,m)*smoothstep(0.,.161,h);
      c=mix(c,mix(vec3(.96,.972,1.),vec3(1.,.833,.699),air.y),cover);
      return mix(c,vec3(.794,.817,.866)*(.775+.341*m),air.x*.86);
    }
    float shade(vec3 n){
      vec3 q=(litVP*vec4(p+n*(.011+.003*air.w),1.)).xyz*.5+.5;
      if(max(abs(q.x-.5),abs(q.y-.5))>.497)return 1.;
      q.z-=.00057+.00057*(1.-max(0.,dot(sun,n)));
      vec2 u=vec2(.00047,.000285);
      vec2 v=vec2(-u.y,u.x);
      return .25*(texture(shadow,q+vec3(u,0.))+texture(shadow,q-vec3(u,0.))+
                   texture(shadow,q+vec3(v,0.))+texture(shadow,q-vec3(v,0.)));
    }
    // The shutter catches a few flakes or short silver streaks. Place
    // these in picture space so a print and its enlargement always match.
    float flecks(vec2 pos,float scale,float strength){
      vec2 q=pos*scale+paper.z;
      vec2 id=floor(q);
      vec2 f=fract(q)-.146-.708*vec2(hash(id+6.),hash(id+45.));
      float k=hash(id+33.);
      float r=.025+.059*k*k;
      float aa=min(.058,scale/size);
      return strength*step(.493,k)*(1.-smoothstep(.011,r+aa,length(f)))*k;
    }
    float drops(vec2 pos){
      vec2 q=vec2(pos.x-.137*pos.y,pos.y)*vec2(137.,45.)+paper.z;
      vec2 id=floor(q),f=fract(q)-.234-.532*vec2(hash(id+2.),hash(id+19.));
      float a=1.-smoothstep(0.,.137+38./size,abs(f.x));
      return step(.683,hash(id))*a*(1.-smoothstep(.037,.239,abs(f.y)));
    }
    vec3 surface(vec2 uv,vec3 n,vec3 v){
      vec3 c=tint;
      float d=length(eye-p);
      float detail=noise(uv*36.)-.5;
      if(mat==1||mat==9||mat==12||mat==19){
        vec2 tile=mat==9?vec2(3.3,5.):mat==12?vec2(3.22,9.29):mat==19?vec2(.243,4.74):vec2(1.07,1.61);
        vec2 a=uv*tile;
        if(mat==12||mat==1)a.x+=.5*mod(floor(a.y),2.);
        float k=hash(floor(a))-.5;
        vec2 gap=abs(fract(a)-.5);
        vec2 w=clamp(fwidth(uv*tile),.001,.53);
        vec2 seam=smoothstep(vec2(.489)-w*.49,vec2(.504)+w*.61,gap);
        c*=1.+.112*k+.087*detail-.245*max(seam.x,seam.y);
        if(mat==12)c.r+=.078*k;
        if(mat==19)c*=.944+.066*noise(uv*vec2(1.5,85.));
      }
      if(mat==2)c*=.884+.111*noise(uv*vec2(1.467,48.13))+.097*noise(uv*vec2(3.,131.));
      if(mat==3||mat==4||mat==11)c*=.944+.119*noise(uv*2.3)+.122*detail;
      if(mat==8||mat==16){
        float fleck=noise(uv*11.)-.5;
        c*=.91+.195*fleck+.222*noise(uv*5.7);
        c+=vec3(.067,.041,.003)*max(0.,n.y);
      }
      vec3 r=reflect(-v,n);
      if(mat==10||mat==5){
        vec2 grid=uv*vec2(.408,.305);
        vec2 cell=floor(grid);
        vec2 f=abs(fract(grid)-.5);
        float pane=(1.-smoothstep(.427,.476,f.x))*(1.-smoothstep(.353,.417,f.y));
        vec3 paneColor=mix(c,sky(r),.51)*(.69+.305*hash(cell));
        if(mat==10){
          paneColor=mix(paneColor,vec3(1.,.782,.526),air.y*step(.762,hash(cell+13.)));
          c=mix(c*.837,paneColor,pane);
        }else c=mix(c,sky(r),.423+.13*noise(uv*.744));
      }
      if(mat==18)c=texture(lettering,tint.xy).rgb;
      if(mat==25){
        c=texture(lettering,tint.xy).rgb;
        if(c.r>.81)discard;
      }
      float grip=abs(dot(n,v));
      float spec=mat==7?.321:mat==14?.188:mat==10||mat==5?.237:.039;
      float sh=shade(n);
      if(mat==8||mat==16)sh=mix(sh,1.,.32);
      vec3 ambient=mix(vec3(.708,.771,.861),vec3(.689,.716,.883),air.y);
      ambient=mix(ambient,inside,air.z);
      float up=.797+.221*n.y;
      vec3 diff=mix(vec3(1.,.888,.727),vec3(1.,.605,.309),air.y);
      float strength=(1.-.703*air.x)*(1.-.32*air.y);
      vec3 light=ambient*(.928+.125*air.x)*up+
        diff*(.47+.272*max(0.,dot(n,sun)))*strength*sh*(1.-.797*air.z);
      float rim=pow(1.-clamp(grip,0.,1.),2.);
      float gleam=pow(max(0.,dot(r,sun)),25.);
      vec3 col=c*light+spec*(vec3(.69,.81,1.)*rim*.59+gleam*sh*diff);
      if(mat==6||mat==17)col=c*(mat==6?1.268:1.047);
      if(mat==20){
        vec2 q=uv*5.;
        float star=hash(floor(q));
        float dotSize=length(fract(q)-.5);
        col=c+step(.93,star)*(1.-smoothstep(.024,.13,dotSize))*vec3(1.,.83,.65);
      }
      if(mat==21){
        float wave=.5+.5*sin(p.y*3.48+sin(p.x*.56)*1.4);
        col=tint*(.87+wave*.325)+vec3(.1,.07,.18)*(.4+noise(uv*.6));
      }
      if(mat==22){
        vec3 rimLight=vec3(.48,.55,.704)*pow(.65+.35*sin(p.x*12.7+p.y*6.01),3.);
        col=tint*(.72+.198*noise(uv*3.487))+rimLight*.28+vec3(.37,.47,.64)*pow(1.-grip,1.481);
      }
      if(mat==23){
        vec3 aim=normalize(p);
        vec2 q=aim.xy*4.03+aim.z*1.54;
        float band=abs(dot(aim,vec3(-.442,.885,.228)));
        float trail=exp(-6.68*band)*(.45+cloud(q*2.07)*1.74);
        vec3 dust=mix(vec3(.181,.224,.527),vec3(.579,.404,.603),noise(q));
        col=c+trail*dust*cloud(q*3.)+vec3(.11,.076,.183)*noise(q*1.7);
        for(int j=0;j<3;j++){
          vec2 uv=q*(22.+float(j)*32.);
          float f=hash(floor(uv)),size=length(fract(uv)-.5);
          vec3 s=mix(vec3(.51,.741,1.),vec3(1.,.795,.622),hash(floor(uv)+.733));
          col+=s*step(.881,f)*(1.-smoothstep(.003,.049+.08*f,size))*(1.33-.412*float(j));
        }
      }
      if(mat==13){
        vec2 point=gl_FragCoord.xy/size;
        vec2 sw=vec2(noise(p.xz*vec2(1.723,4.217)),noise(uv*vec2(.64,6.414)))-.5;
        vec2 ripple=sw*vec2(.009,.023);
        vec3 mirror=texture(reflection,clamp(point+ripple,.002,.998)).rgb;
        float wave=.047*sw.y+.073*sw.x;
        float glitter=smoothstep(.315,.439,sw.y)*(.4+.54*sw.x);
        return mix(tint,mirror,.42+.33*rim)+wave+vec3(.217,.203,.155)*glitter;
      }
      if(paper.w>.5&&mat!=6&&mat!=17&&n.y>.5&&p.y>paper.x+.01){
        float wet=noise(p.xz*.877)*.62+noise(p.xz*5.071)*.245+.135*(detail+.5);
        if(paper.w>1.5){
          // Packed snow is broken up where people and cars have passed.
          // Avoid erasing lane markings and the entire zebra crossing.
          float layer=mat==11?.072+wet*.467:mat==1?.251+wet*.542:
                      mat==3||mat==14?.109:mat==2?.387+wet*.37:.892;
          float crust=smoothstep(.414,.942,n.y+.413*detail);
          col=mix(col,vec3(.91,.947,.98)*(.928+.107*wet+.042*detail),layer*crust);
        }else if(mat==1||mat==11){
          float puddle=smoothstep(.296,.729,wet);
          col=mix(col*.767,sky(r),(.114+.414*rim)*(.37+.783*puddle));
        }
      }
      float mist=1.-exp(-max(d-7.,0.)*(.0034+.0022*air.x)/air.w);
      vec3 farTone=mix(sky(vec3(-v.x,.021,-v.z)),inside*.36,air.z);
      return mix(col,farTone,mist);
    }
    void main(){
      if(paper.y>.5&&p.y<paper.x+.007&&mat!=15)discard;
      vec3 v=normalize(eye-p),n=normalize(normal);
      if(dot(v,n)<0.)n=-n;
      vec2 uv=abs(n.y)>.63?p.xz:(abs(n.x)>.66?p.zy:p.xy);
      vec3 c=mat==15?sky(-v):surface(uv,n,v);
      if(paper.y<.5){
        for(int i=0;i<lampCount;i++){
          vec3 a=glow[i].xyz-eye;
          float d=-dot(v,a);
          if(d<0.||d>length(eye-p)+glow[i].w)continue;
          vec3 h=(a+v*d)/glow[i].w;
          float q=dot(h,h);
          c+=lamps[i]*(.43*exp(-2.8*q)+.083/(.18+q));
        }
        vec2 pos=gl_FragCoord.xy/size-.5;
        c*=1.018-.241*dot(pos,pos);
        vec3 hot=max(c-.796,0.);
        c-=hot*hot/(hot+.354);
        c=mix(c*.997,vec3(.979,.789,.633),.037);
        if(paper.w>.5){
          float particles=paper.w>1.5?flecks(pos,42.,.714)+flecks(pos.yx,16.,.48):
            drops(pos)*.197;
          c=mix(c,vec3(.958,.978,1.),particles*smoothstep(.33,3.5,length(eye-p)));
        }
        c+=.023*(hash(gl_FragCoord.xy)-.5);
      }
      ink=vec4(c,1.);
    }`;
  const edge=960,tile=240,capacity=16;
  const cells=new Int32Array(capacity),slots=new Array(capacity).fill('');
  const names=loc(room,'tripCells[0]');
  let pipeline,atlas,shadow,negative,water,script,draw,model,revision=-1;
  let requested=[],waiting=[],pressed=0;
  const stamp=(p,key)=>loc(p,key);
  function lettering(ctx,[word,bg,color,vertical,outline]){
    const css=n=>typeof n==='string'?n:'#'+n.toString(16).padStart(6,'0');
    ctx.fillStyle=css(bg);ctx.fillRect(0,0,256,256);ctx.fillStyle=css(color);
    if(outline){ctx.lineWidth=4;ctx.strokeStyle=css(color);ctx.strokeRect(9,10,238,236)}
    ctx.textAlign='center';ctx.textBaseline='middle';
    const k=' "Yu Gothic","Meiryo","Microsoft YaHei",sans-serif';
    ctx.font=word==='雷門'?'900 188px "Yu Mincho","MS Mincho","SimSun",serif':'bold 183px'+k;
    if(vertical){
      const letters=Array.from(word);
      const height=212/letters.length;
      for(let j=0;j<letters.length;j++){
        ctx.save();ctx.translate(128,22+(j+.55)*height);ctx.scale(1,height/208);
        if(word==='雷門'){ctx.strokeStyle=css(color);ctx.lineWidth=5;ctx.strokeText(letters[j],0,0,190)}
        ctx.fillText(letters[j],0,0,190);ctx.restore();
      }
    }else{
      const lines=word.split('|'),height=211/lines.length;
      for(const [j,token] of lines.entries()){
        ctx.save();ctx.translate(128,22+(j+.54)*height);
        const wide=ctx.measureText(token).width;
        ctx.scale(Math.min(214/Math.max(1,wide),height/187),height/209);
        ctx.fillText(token,0,0);ctx.restore();
      }
    }
  }
  // Start the optional shader link alongside the first background build.
  // Checking LINK_STATUS too soon stalls the apartment on slower drivers.
  let parallel;
  function ready(){
    if(atlas)return true;
    if(!pipeline){
      parallel=gl.getExtension('KHR_parallel_shader_compile');
      script=program(vertex,`#version 300 es
        precision highp float;
        void main(){}`,!!parallel);
      pipeline=program(vertex,fragment,!!parallel);
    }
    if(parallel){
      const done=parallel.COMPLETION_STATUS_KHR;
      if(!gl.getProgramParameter(script,done)||!gl.getProgramParameter(pipeline,done))return false;
      for(const p of [script,pipeline])
        if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    }
    gl.activeTexture(gl.TEXTURE10);
    shadow=target(1280,1280,true);
    negative=mirrorTarget(edge,edge);
    atlas=target(4*tile,4*tile);
    gl.bindTexture(gl.TEXTURE_2D,atlas.texture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const t=gl.createTexture(),canvas=document.createElement('canvas');
    canvas.width=canvas.height=1024;
    const ctx=canvas.getContext('2d',{alpha:false});
    pipeline.letters={t,ctx,canvas};
    gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    return true;
  }
  // Only the current location is resident. Two views of a stop share its
  // drawing batch, sign sheet and daylight shadow map.
  const subject=s=>[s.at,s.id,s.sky,s.span,s.seed].join('/');
  let worker,working,prepared,stopAt;
  let background=typeof Worker==='function'&&location.protocol!=='file:';
  function retire(){
    clearTimeout(stopAt);
    worker?.terminate();worker=null;working=prepared=null;
  }
  function fallback(){
    retire();background=false;
  }
  function prepare(shot){
    const key=subject(shot),linked=ready();
    if(model?.key===key||prepared?.key===key||!background)return linked;
    if(working)return false;
    try{
      if(!worker){
        worker=new Worker('src/memories/travel-worker.js');
        worker.onerror=worker.onmessageerror=e=>{e.preventDefault();fallback()};
        worker.onmessage=({data})=>{prepared=data;working=null};
      }
      clearTimeout(stopAt);
      stopAt=setTimeout(()=>working?fallback():retire(),15000);
      working=key;
      worker.postMessage({key,shot});
      return false;
    }catch{fallback();return linked}
  }
  function compose(shot){
    const key=subject(shot);
    if(model?.key===key)return;
    if(prepared?.key===key){
      model=prepared;prepared=null;
      model.mesh=Object.assign(new Apt.Batch(),model.mesh);
    }else model=Apt.tripScene(shot);
    model.key=key;
    const {mesh,text,extent,origin,sun}=model;
    if(draw)draw.replace(mesh);else draw=mesh.upload(gl,'replaceable');
    const {t,ctx,canvas}=pipeline.letters;
    if(text.length){
      paintSigns(t,ctx,canvas,text);
    }
    const scale=rotation(0);
    scale[0]=scale[5]=1/extent;scale[10]=-.324/extent;
    model.litVP=times(scale,view(origin,sun));
    shadow.begin();gl.useProgram(script);
    gl.uniformMatrix4fv(stamp(script,'vp'),false,model.litVP);draw();
  }
  function paintSigns(t,ctx,canvas,text){
    ctx.fillStyle='#fff7df';ctx.fillRect(0,0,1024,1024);
    for(const [index,label] of text.entries()){
      ctx.save();ctx.translate(index%4*256,Math.floor(index/4)*256);
      ctx.beginPath();ctx.rect(0,0,256,256);ctx.clip();lettering(ctx,label);ctx.restore();
    }
    gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  const focus=new Map();
  function shoot(shot,resolution){
    gl.activeTexture(gl.TEXTURE10);
    gl.enable(gl.DEPTH_TEST);gl.depthRange(0,1);gl.depthMask(true);gl.disable(gl.BLEND);
    compose(shot);
    const {sun,views,waterLevel,litVP,reach,overcast,evening,inside}=model;
    // Keep the landmark in the unoccupied side of a portrait. For indoor
    // shows she takes her picture after entering, facing the auditorium.
    const portrait=shot.look&&camera.figure;
    const lens=views[portrait?(shot.site.lens??(shot.id==='dome'?1:0)):Math.min(shot.frame,1)],{eye,aim}=lens;
    const dir=unit(sub(eye,aim));
    const focal=lens.fov*(1+.04*sin(shot.seed*.318+shot.frame));
    const roll=.013*cos(shot.seed*.513+shot.frame*.91),tilt=rotation(0);
    tilt[0]=tilt[5]=cos(roll);tilt[1]=sin(roll);tilt[4]=-sin(roll);
    const optics=perspective(focal*PI/180*(portrait?1.067:1),1,lens.near||.087,12000);
    const angle=view(eye,dir);
    if(portrait){
      const {id:style,selfie}=shot.look.pose;
      // A V sits closer to the face than a wave. Move a central tower
      // or arch into the open space between the face and the fingertips.
      const gap=style==='peace'?.513:style==='hello'?.285:selfie?.429:style==='cheers'?.392:.305;
      const [shift,rise=0,offset=0]=shot.site.portraitOffset||[shot.site.centered?gap:.146];
      optics[8]=shot.side*shift+offset;
      optics[9]=rise;
      // Keep a small subject (for example the panda's face) clear of
      // her raised fingers on either side, without mirroring the scene.
      if(lens.highlight){
        const [x,y,z]=transform(times(tilt,angle),lens.highlight);
        optics[8]=optics[0]*x/-z+shot.side*(style==='hello'?.345:selfie?.516:.384);
        optics[9]=optics[5]*y/-z-(selfie?.552:.284);
      }
    }
    const vp=times(optics,times(tilt,angle));
    const p=pipeline;
    gl.useProgram(p);
    gl.uniform3fv(stamp(p,'sun'),sun);
    const emitters=lens.glow||[];
    gl.uniform1i(stamp(p,'lampCount'),emitters.length);
    if(emitters.length){
      gl.uniform4fv(stamp(p,'glow[0]'),emitters.flatMap(l=>l.slice(0,4)));
      gl.uniform3fv(stamp(p,'lamps[0]'),emitters.flatMap(l=>Apt.rgb(l[4])));
    }
    gl.uniformMatrix4fv(stamp(p,'litVP'),false,litVP);
    gl.uniform1f(stamp(p,'size'),resolution);
    gl.uniform4f(stamp(p,'air'),overcast,evening,lens.inside||inside?1:0,reach);
    gl.uniform3fv(stamp(p,'inside'),lens.inside||inside||[.891,.818,.725]);
    if(waterLevel!=null&&lens.water!==false)water??=mirrorTarget(edge/2,edge/2);
    bind(p,'shadow',1,shadow.texture);
    bind(p,'lettering',2,p.letters.t);
    function pass(buffer,mirror=false){
      buffer.begin();
      if(!mirror)gl.viewport(0,0,resolution,resolution);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(stamp(p,'paper'),waterLevel??-500,mirror?1:0,shot.seed%981*.017,
        !inside&&!lens.inside?Math.max(0,shot.sky-2):0);
      const pose=rotation(0);
      if(mirror){pose[5]=-1;pose[13]=2*waterLevel}
      gl.uniform3fv(stamp(p,'eye'),mirror?Apt.transform(pose,eye):eye);
      gl.uniformMatrix4fv(stamp(p,'vp'),false,mirror?times(vp,pose):vp);
      bind(p,'reflection',3,mirror?null:water?.texture||null);
      draw();
    }
    if(waterLevel!=null&&lens.water!==false){
      pass(water,true);
    }
    pass(negative);
    if(portrait){
      // Focus at arm's length softens the city more than a longer shot.
      // Downsample only the background before drawing the posed mesh.
      // Linear magnification samples half a texel beyond the rectangle.
      // Each lens needs its own exact edge to clamp, or a previous image
      // can bleed into the last column or row of the next one.
      const size=shot.look.pose.selfie?338:499;
      if(!focus.has(size)){focus.set(size,target(size,size));negative.begin()}
      const layer=focus.get(size);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,layer.f);
      gl.blitFramebuffer(0,0,resolution,resolution,0,0,size,size,gl.COLOR_BUFFER_BIT,gl.LINEAR);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,layer.f);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,negative.f);
      gl.blitFramebuffer(0,0,size,size,0,0,resolution,resolution,gl.COLOR_BUFFER_BIT,gl.LINEAR);
      camera.figure(shot,{sun:transform(angle,sun,0),overcast,evening,inside:lens.inside||inside},negative,resolution);
    }
  }
  // Keep CPU reads out of the real-time render path. The only readback
  // is the user's requested enlargement, once the GPU fence signals.
  let readback,pixels,pending;
  function photograph(request){
    const {canvas}=request;
    if(canvas.width!==edge||canvas.height!==edge)canvas.width=canvas.height=edge;
    const ctx=canvas.getContext('2d',{alpha:false});
    pixels??=ctx.createImageData(edge,edge);
    readback??=gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,readback);
    gl.bufferData(gl.PIXEL_PACK_BUFFER,pixels.data.byteLength,gl.STREAM_READ);
    gl.readPixels(0,0,edge,edge,gl.RGBA,gl.UNSIGNED_BYTE,0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
    pending={request,ctx,fence:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)};
    gl.flush();
  }
  function develop(collection){
    const {request,ctx,fence}=pending;
    if(collection.enlarge===request){
      if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,readback);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,new Uint8Array(pixels.data.buffer));
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
      ctx.putImageData(pixels,0,0);
      collection.enlarge=null;request.ready?.(request.shot);
    }
    gl.deleteSync(fence);pending=null;
  }
  function publish(shot,request){
    const resolution=request?edge:tile*2;
    shoot(shot,resolution);
    const index=requested.indexOf(shot.key);
    if(index>=0){
      let cell=slots.indexOf(shot.key);
      if(cell<0)cell=slots.findIndex(key=>!requested.includes(key));
      if(cell>=0){
        slots[cell]=shot.key;cells[index]=cell+1;
        const x=(cell%4)*tile,y=Math.floor(cell/4)*tile;
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,atlas.f);
        gl.blitFramebuffer(0,0,resolution,resolution,x,y,x+tile,y+tile,gl.COLOR_BUFFER_BIT,gl.LINEAR);
        gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,atlas.texture);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
    }
    if(request)photograph(request);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  function update(collection,cam){
    if(!collection)return;
    if(collection.revision!==revision){
      revision=collection.revision;
      const board=collection.shots.slice(0,capacity);
      requested=board.map(s=>s.key);
      cells.fill(0);
      for(const [index,k] of requested.entries())cells[index]=slots.indexOf(k)+1;
      waiting=board.filter((s,i)=>!cells[i]);
    }
    if(pending){develop(collection);return}
    const job=collection.enlarge;
    if(job){
      if(prepare(job.shot))publish(job.shot,job);
    }else if(waiting.length&&!collection.browsing&&performance.now()>=pressed){
      const [x,,z]=cam.eye;
      if(x< -2.43||x>.36||z>-.033)return;
      while(waiting.length&&slots.includes(waiting[0].key))waiting.shift();
      if(!waiting.length||!prepare(waiting[0]))return;
      publish(waiting.shift());
      pressed=performance.now()+54;
    }
  }
  function use(){
    bind(room,'travelPhotos',10,atlas?.texture||null);
    gl.uniform1iv(names,cells);
  }
  const camera={update,use};
  return camera;
};
