'use strict';
Apt.renderer=(canvas,apartment)=>{
  const {unit,view,times,mat3,seed,clamp}=Apt;
  gl=canvas.getContext('webgl2',{antialias:false,alpha:false});
  if(!gl)throw Error('需要支持 WebGL 2 的浏览器，请启用硬件加速。');
  function program(vs,fs,deferLink=false){
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const s=gl.createShader(type);
      gl.shaderSource(s,src);gl.compileShader(s);
      if(!deferLink&&!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if(!deferLink&&!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    return p;
  }
  function bind(p,name,i,t,type=gl.TEXTURE_2D){
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(type,t);gl.uniform1i(loc(p,name),i);
  }
  function target(w,h,depth=false){
    const f=gl.createFramebuffer(),texture=tex();
    gl.bindFramebuffer(gl.FRAMEBUFFER,f);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    if(depth){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
      gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    }else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,depth?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('帧缓存不受支持');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    return {f,w,h,texture,begin(){
      gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,w,h);
      if(depth){gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT)}
    },dispose(){gl.deleteFramebuffer(f);gl.deleteTexture(texture)}};
  }
  const shadowMap=n=>target(n,n,true);
  const companion=!!apartment.companion;
  const s=Apt.light(companion),room=program(s.vertex,s.room),city=program(Apt.scenery.vertex,s.city),sky=program(s.quad,s.sky);
  const cast=program(s.vertex,'#version 300 es\nprecision highp float; void main(){}');
  const finish=program(s.quad,s.finish),blur=program(s.quad,s.blur);
  const total=apartment.indices.length;
  const batches=Apt.roomBatches(apartment),mainView={};
  const mesh=companion&&Apt.festiveApartment?Apt.festiveApartment(gl,apartment):apartment.upload(gl,'ranges');
  function home(ranges){
    // Seasonal layout cuts replace sections of the original index buffer.
    if(!ranges||mesh.decorated)return mesh(0,total);
    for(let i=0;i<ranges.length;i+=2)mesh(ranges[i],ranges[i+1]-ranges[i]);
  }
  const prepass=Apt.opaqueDepth({gl,program,home}),path=Apt.renderPath();
  let revision=0,viewKey,lastView,scissored=0,occluded=0;
  const town=Apt.uploadCity(Apt.minato(),gl);
  const commuter=Apt.commuter(gl,city);
  const rooftops=tex();
  {
    const {heights,size}=Apt.cityHeights();
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,size,size,0,gl.RED,gl.UNSIGNED_BYTE,heights);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
  }
  const streets=tex();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,Apt.streetMap());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  const glass=program(s.vertex,s.glass);
  const precipitation=companion?Apt.precipitation(program):null;
  const panes=apartment.glass.map(({axis,at,corners,mesh})=>{
    const mirror=Apt.rotation(0);
    mirror[5*axis]=-1;mirror[12+axis]=2*at;
    function visible(cam){
      if((cam.eye[axis]-at)*(axis===2?1:-1)<.025)return false;
      // Reject the plane if all its corners are beyond any frustum edge.
      const m=cam.vp;
      for(let row=0;row<3;row++)for(const k of [-1,1]){
        if(corners.every(([x,y,z])=>x*(m[3]+k*m[row])+y*(m[7]+k*m[row+4])+
          z*(m[11]+k*m[row+8])+m[15]+k*m[row+12]<0))return false;
      }
      return true;
    }
    const cache={};
    function reflected(cam,buffer,trim){
      if(!Apt.sameMatrix(cache.camera,cam.vp)||cache.buffer!==buffer){
        cache.camera=Array.from(cam.vp);cache.buffer=buffer;
        cache.pose={eye:Apt.transform(mirror,cam.eye),view:times(cam.view,mirror),vp:times(cam.vp,mirror)};
        cache.full={pose:cache.pose,clip:null,spans:null};
        cache.cropped=null;
      }
      if(!trim)return cache.full;
      if(!cache.cropped){
        const clip=Apt.glassRect(corners,cam.vp,buffer.w,buffer.h);
        cache.cropped={pose:cache.pose,clip,spans:batches(cache.pose.vp,cache,clip)};
      }
      return cache.cropped;
    }
    return {visible,reflected,draw:mesh.upload(gl),occlusion:Apt.paneOcclusion(gl),covered:false};
  });
  // One shared low-resolution colour/depth target, composited immediately
  // after each reflection. The second pane cannot sample the first.
  function mirrorTarget(w,h){
    const image=target(w,h),depth=gl.createRenderbuffer();
    image.begin();
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('无法创建玻璃反射缓存');
    return {...image,dispose(){image.dispose();gl.deleteRenderbuffer(depth)}};
  }
  const doors=apartment.doors.map(d=>({...d,draw:d.panel.upload(gl)}));
  const slide=loc(room,'slide');
  const props=companion?Apt.homeItems(gl,room,bind):null;
  const wallPrint=companion?Apt.posterBinding(gl,room,bind):null;
  const steam=companion?Apt.teaSteam(gl,program):null;
  const standby=companion?Apt.arcade():null;
  const photoCache=[];
  const travel=companion&&Apt.travelCamera?.({gl,room,program,bind,target,mirrorTarget});
  const monitor=tex(),display=Apt.monitor();
  const study=companion?Apt.studyScreen():null;
  let studying=false;
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  function drawDoors(hero,eye){
    // Open for the approaching body and keep the camera sightline clear
    // while it follows through. A smooth distance ramp also works on reset.
    const vx=eye[0]-hero.x,vz=eye[2]-hero.z;
    for(const [i,{x,z,w,dx,dz,draw}] of doors.entries()){
      const ax=x-hero.x,az=z-hero.z;
      const t=clamp((ax*vx+az*vz)/Math.max(.0001,vx*vx+vz*vz));
      const d=Math.hypot(ax-t*vx,az-t*vz);
      const k=clamp((.72-d)/.395),travel=w*(hero.life?.doors[i]??k*k*(3-2*k));
      gl.uniform3f(slide,dx*travel,0,dz*travel);draw();
    }
    gl.uniform3f(slide,0,0,0);
  }
  // Mip levels store occupancy over increasing distances from a surface.
  // This gives stable corner/contact shading when a wall leaves the frame.
  const density=gl.createTexture();
  {
    const size=[192,64,192],offset=[6,.5,6],data=new Uint8Array(192*64*192);
    for(const v of apartment.volumes){
      const bound=sign=>offset.map((o,i)=>clamp(Math.round((v[i]+o+sign*v[i+3]*.5)*16),0,size[i]));
      const [x,y,z]=bound(-1),[X,Y,Z]=bound(1);
      for(let k=z;k<Z;k++)for(let j=y;j<Y;j++){
        const start=192*(j+64*k);
        data.fill(255,start+x,start+X);
      }
    }
    gl.bindTexture(gl.TEXTURE_3D,density);
    gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,...size,0,gl.RED,gl.UNSIGNED_BYTE,data);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,k,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_3D);
  }
  const lamps=gl.createTexture();
  {
    const {width,height,depth,data}=Apt.lampVolume(apartment);
    gl.bindTexture(gl.TEXTURE_3D,lamps);
    gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,width,height,depth,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,k,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  }
  const noise=tex(),rand=seed(31415);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:65536},()=>rand()*256));
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.REPEAT);
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
  const clock=Apt.clock(),{sun}=clock;
  const fireworks=companion&&Apt.fireworkDisplay?.(gl,program);
  const sunProjection=(center,d,depth=14)=>times([1/d,0,0,0,0,1/d,0,0,0,0,-1/depth,0,0,0,0,1],view(center,sun));
  const architecture=shadowMap(2048),moving=shadowMap(768);
  const district=shadowMap(2048);
  let staticSun,movingSun,lastSun,citySun,cityDir;
  const castLoads=new Float32Array(36),noLoad=new Float32Array(36);
  function shadows(hero,miki){
    // The static apartment only needs a fresh map when the sun moves.
    // At night we keep valid bindings but skip both solar passes.
    const arranged=mesh.arrange?.(hero.life?.memory);
    if(arranged)revision++;
    const loads=hero.life?.pressure||noLoad;
    const contactMoved=companion&&loads.some((v,i)=>i%4===2?
      Math.abs(v-castLoads[i])>.004:i%4<2&&loads[i-i%4+2]>.002&&Math.abs(v-castLoads[i])>.032);
    if(!staticSun||arranged||clock.sky[0]>0&&(contactMoved||sun.some((x,i)=>Math.abs(x-lastSun[i])>.00048))){
      lastSun=sun.slice();
      staticSun=sunProjection([0,1.4,0],8.1);
      architecture.begin();gl.useProgram(cast);
      if(companion){
        castLoads.set(loads);gl.uniform4fv(loc(cast,'loads[0]'),castLoads);
      }
      gl.uniformMatrix4fv(loc(cast,'vp'),false,staticSun);home();
    }
    // The window sees a kilometre-scale shadow map. Cache it
    // independently of the sofa, character and their small motions.
    if(!citySun||clock.sky[0]>.005&&sun.some((x,i)=>Math.abs(x-cityDir[i])>.0038)){
      cityDir=sun.slice();
      citySun=sunProjection([0,-63,-339],1190,2310);
      district.begin();gl.useProgram(cast);
      gl.uniformMatrix4fv(loc(cast,'vp'),false,citySun);town();
    }
    if(!movingSun||clock.sky[0]>0){
      movingSun=sunProjection([hero.x,.82,hero.z],1.28);
      moving.begin();miki?.cast(movingSun);
    }
  }
  let W,H,frame,half,blurred,reflection;
  const scene=gl.createFramebuffer();
  const buffers=[gl.createRenderbuffer(),gl.createRenderbuffer()];
  // Drivers may expose 4x only. Never request a sample count unsupported
  // by either attachment. Zero is the single-sample path on all devices.
  const counts=format=>Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES)||[]);
  const depthCounts=counts(gl.DEPTH_COMPONENT24);
  const shared=counts(gl.RGBA8).filter(n=>depthCounts.includes(n)&&n>0).sort((a,b)=>a-b);
  let samples=0,mirror=3;
  function resize(scale=1,profile={samples:4,mirror:3}){
    const ratio=Math.min(devicePixelRatio,1.75,2020/Math.max(innerWidth,innerHeight))*scale;
    const w=Math.max(4,Math.round(innerWidth*ratio)),h=Math.max(4,Math.round(innerHeight*ratio));
    const msaa=profile.samples?(shared.find(n=>n>=profile.samples)??shared.at(-1)??0):0;
    if(W===w&&H===h&&samples===msaa&&mirror===profile.mirror)return;
    samples=msaa;mirror=profile.mirror;
    revision++;path.reset();viewKey=null;
    for(const pane of panes)pane.occlusion.reset();
    canvas.width=W=w;canvas.height=H=h;
    for(const t of [frame,half,blurred,reflection])t?.dispose();reflection=null;
    frame=target(W,H);half=target(W>>2,H>>2);blurred=target(W>>2,H>>2);
    gl.bindFramebuffer(gl.FRAMEBUFFER,scene);
    buffers.forEach((rb,i)=>{
      gl.bindRenderbuffer(gl.RENDERBUFFER,rb);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,i?gl.DEPTH_COMPONENT24:gl.RGBA8,W,H);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,i?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,rb);
    });
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('无法创建场景缓存');
  }
  function resolveScene(){
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,frame.f);
    gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  }
  function post(){
    resolveScene();
    gl.disable(gl.DEPTH_TEST);gl.useProgram(blur);
    for(const [dst,src,x,y] of [[half,frame,1,0],[blurred,half,0,1]]){
      dst.begin();bind(blur,'image',0,src.texture);
      gl.uniform2f(loc(blur,'stepSize'),x/half.w,y/half.h);
      gl.uniform1i(loc(blur,'threshold'),x);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);
    gl.useProgram(finish);
    bind(finish,'frame',0,frame.texture);bind(finish,'bloom',1,blurred.texture);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function render(cam,hero,miki,feet){
    const amount=clock.sky[2]*clock.sky[3];
    const env=clock.environment?.previewSky||clock.environment,life=hero.life,w=env?.weather;
    if(life?.hidden){miki=null;feet=null}
    if(travel)travel.update(life?.travel,cam);
    const wet=w&&(w.rain+w.snow>.008||w.mist>.28);
    const visible=amount>.001||wet?panes.filter(p=>p.visible(cam)):[];
    scissored=occluded=0;
    function weather(p,at=env){
      const w=at.weather;
      if(p===sky||p===city)gl.uniform1f(loc(p,'windTravel'),at.windTravel);
      gl.uniform4f(loc(p,'weather'),w.cloud,w.rain,w.snow,w.mist);
      gl.uniform4f(loc(p,'air'),at.seconds,w.wind,p===glass?clock.sky[2]:+at.winter,life.blackout);
    }
    if(amount>.001&&visible.length&&!reflection)reflection=mirrorTarget(Math.ceil(W/mirror),Math.ceil(H/mirror));
    if(miki&&(!cam.first||visible.length))miki.selfShadow();
    shadows(hero,miki);
    gl.enable(gl.DEPTH_TEST);
    function base(p,eye=cam.eye,light=clock){
      gl.useProgram(p);gl.uniform3fv(loc(p,'eye'),eye);gl.uniform3fv(loc(p,'sun'),light.sun);
      gl.uniform4fv(loc(p,'day'),light.sky);
      if(light.environment)weather(p,light.environment.previewSky||light.environment);
      bind(p,'randomMap',0,noise);
      if(p===room)bind(p,'lamps',6,lamps,gl.TEXTURE_3D);
      else gl.uniform1f(loc(p,'towerLight'),light.tower);
    }
    function exterior(pose,light,height=H){
      const env=light.environment?.previewSky||light.environment;
      gl.depthRange(.92,1);
      base(city,pose.eye,light);
      bind(city,'district',1,district.texture);
      bind(city,'rooftops',2,rooftops);bind(city,'streets',3,streets);
      gl.uniformMatrix4fv(loc(city,'citySun'),false,citySun);
      const streetTime=light===clock?(life?.seconds??performance.now()*.001):env.seconds;
      gl.uniform1f(loc(city,'streetTime'),streetTime);
      gl.uniformMatrix4fv(loc(city,'vp'),false,pose.far);
      town(pose.far);commuter(streetTime,light.minutes);
      gl.bindVertexArray(null);
      base(sky,pose.eye,light);
      gl.uniform1f(loc(sky,'phase'),light.minutes*Math.PI/720);
      if(env){
        gl.uniform4f(loc(sky,'lunar'),...env.astro.moon,env.astro.lit);
        gl.uniform3fv(loc(sky,'moonlight'),env.astro.moonlight);
        gl.uniform1f(loc(sky,'sunbow'),env.events?.bow||0);
      }
      gl.uniform3fv(loc(sky,'lens'),pose.lens);
      const m=mat3(pose.view);
      gl.uniformMatrix3fv(loc(sky,'basis'),false,[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]);
      gl.depthFunc(gl.LEQUAL);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
      if(fireworks)fireworks(pose,env,height);
      gl.depthRange(0,1);
    }
    // Only render a new exposure when she raises the phone and when the
    // shutter closes. No readback, per-frame extra camera or image files.
    const album=life?.album;
    function thumbnail(photo){
      if(!photo)return noise;
      let buffer=photoCache.find(slot=>slot.photo===photo);
      if(buffer)return buffer.texture;
      buffer=photoCache.find(slot=>slot.photo!==album.print&&slot.photo!==album.finder);
      if(!buffer){buffer=mirrorTarget(360,432);photoCache.push(buffer)}
      buffer.photo=photo;
      const cam=Apt.snapshotCamera(photo),light=Apt.snapshotLight(photo);
      buffer.begin();gl.clear(gl.DEPTH_BUFFER_BIT);
      exterior(cam,light,buffer.h);
      const w=light.environment.weather;
      if(w.rain+w.snow>.008)precipitation(cam,light.environment,buffer.w,buffer.h,light.sky[2]);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,buffer.texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      return buffer.texture;
    }
    const print=album&&thumbnail(album.print),finder=album&&thumbnail(album.finder);
    gl.bindFramebuffer(gl.FRAMEBUFFER,scene);gl.viewport(0,0,W,H);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    // Room uniforms shared by opaque, reflected and cutaway geometry.
    gl.useProgram(room);
    gl.uniformMatrix4fv(loc(room,'staticSun'),false,staticSun);
    gl.uniformMatrix4fv(loc(room,'movingSun'),false,movingSun);
    gl.uniform3fv(loc(room,'feet[0]'),feet||[20,0,20,20,0,20]);
    const s=hero.seat;
    gl.uniform4f(loc(room,'cushion'),s?.x||0,s?.place.seat||0,s?.z||0,(s?.down||0)**4);
    gl.uniform1f(loc(room,'rest'),s?.rest||0);
    if(props){
      gl.uniform4fv(loc(room,'loads[0]'),life.pressure||noLoad);
      gl.uniform1f(loc(room,'fridgeLight'),life.fridge);
      gl.uniform1i(loc(room,'festival'),life.memory?.lunarAccent?10:Apt.linenPattern?.[life.memory?.season]||0);
      const can=life.fridge&&life.props.find(o=>o.id==='can')?.model;
      gl.uniform1f(loc(room,'canShade'),can?clamp(1-13*Math.hypot(can[13]-Apt.coldCan[1],can[14]-Apt.coldCan[2])):1);
      gl.uniform1f(loc(room,'sofaRest'),s?.place.kind==='sofa'?1:0);
      gl.uniform1f(loc(room,'television'),life.screen&&life.scene.spot==='sofa'?1:0);
      props.update(hero);
    }
    const writing=life?.screen==='study';
    const wallpaper=life?Apt.wallpaper?.(hero):undefined;
    // The wallpaper returns null while its texture is still current.
    const next=wallpaper!==undefined?wallpaper:writing?study(life.controls,!studying):
      display(!life||life.scene.spot==='desk'?hero.game:standby,studying);
    studying=writing;
    if(next){
      bind(room,'monitor',4,monitor);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,next);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    const cut=cam.first?null:cam.cut;
    if(cut){
      gl.uniform2f(loc(room,'subject'),cut.x,cut.z);
      gl.uniform4fv(loc(room,'cutPlanes[0]'),cut.planes.flatMap(p=>p.plane));
      gl.uniform1fv(loc(room,'cutStart[0]'),cut.planes.map(p=>p.start));
    }
    // Cache the exact projection for visibility. The coarser key below
    // shares only a performance decision, never the result of a clip test.
    const stationary=Apt.sameMatrix(lastView,cam.vp);
    if(!stationary||!viewKey){
      lastView=Array.from(cam.vp);
      revision++;
      const direction=[cam.view[2],cam.view[6],cam.view[10]];
      viewKey=[W,H,samples,...cam.eye.map(x=>Math.round(x*3)),...direction.map(x=>Math.round(x*2))].join('/');
    }
    gl.depthRange(0,.92);
    // Measure the complete alternative. A fast GPU may lose more on the
    // extra range draws and scissor changes than it saves on shaded pixels.
    const useDepth=path.select(cut?null:viewKey,stationary);
    const main=useDepth?batches(cam.vp,mainView):null;
    if(useDepth){
      prepass(cam.vp,main,stationary?visible:[],revision);
    }
    function interior(pose,foreground=false,ranges=null){
      base(room,pose.eye);
      gl.uniformMatrix4fv(loc(room,'vp'),false,pose.vp);
      gl.uniform2f(loc(room,'aperture'),pose===cam&&cut?cut.planes.length:0,cam.lens[2]);
      gl.uniform1i(loc(room,'foreground'),foreground?1:0);
      bind(room,'architecture',1,architecture.texture);bind(room,'moving',2,moving.texture);
      bind(room,'density',3,density,gl.TEXTURE_3D);
      bind(room,'monitor',4,monitor);bind(room,'behind',5,frame.texture);
      props?.bindScreen();
      wallPrint?.(life);
      if(travel)travel.use();
      if(album){
        bind(room,'keepsake',8,print);bind(room,'finder',9,finder);
        gl.uniform4f(loc(room,'cameraMode'),album.print?1:0,album.finder?1:0,album.focus,album.dim);
        gl.uniform2f(loc(room,'review'),album.review,album.zoom);
      }
      home(ranges);
      // Keep the physical door positions identical in all passes.
      drawDoors(hero,cam.eye);
      props?.draw(hero);
      if(miki&&!pose.first&&!foreground)miki.portrait(pose);
    }
    interior(cam,false,main);
    exterior(cam,clock);
    const glazing=useDepth&&stationary&&visible.length?visible.filter(p=>!p.covered):visible;
    occluded=visible.length-glazing.length;
    if(wet&&visible.length){
      if(w.rain+w.snow>.008)precipitation(cam,env,W,H,clock.sky[2]);
      // Only the water shader reads the resolved scene. Keep the scene
      // framebuffer bound for steam when no pane will be composited.
      if(glazing.length)resolveScene();
    }
    for(const pane of glazing){
      if(amount>.001){
        const {pose,clip,spans}=pane.reflected(cam,reflection,useDepth);
        reflection.begin();
        if(clip){
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(clip.x,clip.y,clip.w,clip.h);
          scissored++;
        }
        gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        interior(pose,false,spans);
        if(clip)gl.disable(gl.SCISSOR_TEST);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,scene);gl.viewport(0,0,W,H);
      gl.depthRange(0,.92);gl.depthMask(false);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(glass);
      gl.uniformMatrix4fv(loc(glass,'vp'),false,cam.vp);
      gl.uniform2f(loc(glass,'size'),W,H);
      gl.uniform3fv(loc(glass,'eye'),cam.eye);
      gl.uniform1f(loc(glass,'amount'),amount);
      if(env){
        weather(glass);
        bind(glass,'exterior',1,frame.texture);
        bind(glass,'randomMap',2,noise);
      }
      bind(glass,'reflection',0,amount>.001?reflection.texture:frame.texture);
      pane.draw();
      gl.disable(gl.BLEND);gl.depthMask(true);gl.depthRange(0,1);
    }
    if(steam)steam(hero,cam);
    if(cut){
      // Resolve the view through the obstruction, including the glazing.
      resolveScene();
      gl.bindFramebuffer(gl.FRAMEBUFFER,scene);
      gl.depthRange(0,.92);
      interior(cam,true);
      gl.depthRange(0,1);
    }
    post();
  }
  return {render,resize,program,sun,clock,shadowMap,bind,travel,path,
    get samples(){return samples},
    get stats(){return {prepass:path.depth,testing:path.testing,scissored,occluded}}};
};
