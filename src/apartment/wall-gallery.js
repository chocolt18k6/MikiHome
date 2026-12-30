'use strict';
// A framed paper roll beside the TV. The image, pull and hands all use
// one clock. Only the id of the print is saved when the action finishes.
(()=>{
  const {clamp,material:M}=Apt;
  const ids=Object.keys(Apt.posters),base='landscape';
  const step=(t,a,b)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
  const pulse=(t,a,b,c,d)=>step(t,a,b)*(1-step(t,c,d));
  Apt.choosePoster=(life,event,salt)=>{
    const saved=life.traces?.poster;
    let from=saved?.where||base;
    const pick=Apt.seed(Math.imul(salt^event.at,0x9be124af));
    const last=Math.round((saved?.value||0)*ids.length)-1;
    const options=ids.filter((id,i)=>i!==last&&id!==from);
    const wanted=event.variant;
    const to=wanted===base||ids.includes(wanted)?wanted:
      !life.preview&&from!==base&&pick()<.76?base:options[Math.floor(pick()*options.length)];
    if(to===from)from=to===base?ids[0]:base;
    return {from,to,last:(ids.indexOf(to===base?from:to)+1)/ids.length,
      hold:Math.round((to===base?1.56+.81*pick():.69+.67*pick())*1440)};
  };
  Apt.paperRoll=life=>{
    const job=life.task;
    if(!job?.roll)return {from:life.traces?.poster?.where||base,to:base,travel:0,drop:0};
    const t=job.arrived?life.age:0;
    const first=pulse(t,1.72,2.58,2.77,3.58),second=pulse(t,3.81,4.74,4.96,5.79);
    const travel=.458*step(t,1.766,2.71)+.542*step(t,3.857,4.936);
    return {...job.roll,travel,drop:.191*first+.226*second};
  };
  const eye=[.494,1.631,-1.354],topY=1.238;
  const gripAt=d=>[eye[0],topY-d,eye[2]];
  Apt.rollerFrame=b=>{
    for(const s of [-1,1]){
      b.box(0,1.6+s*.528,.051,.937,.044,.049,0x825032,M.wood,.007);
      b.box(0,1.6+s*.508,.068,.91,.004,.01,0xc2955f,M.metal);
      b.box(s*.432,1.6,.039,.005,1.006,.016,0xd5ba89,M.metal);
    }
    b.rod([.444,eye[1],.027],[.444,eye[1],.143],.013,0xbd8a4a,M.metal,16);
    b.ball(.444,eye[1],.143,.017,.017,.017,0xd8ac71,M.metal,12);
  };
  Apt.buildRoller=build=>{
    build('pullCord',b=>b.rod([0,0,0],[0,1,0],.0024,0xb18852,M.linen,8));
    build('pullGrip',b=>{
      b.cyl(0,0,0,.028,.079,0xaa6e47,M.wood,24);
      for(const s of [-1,1]){
        b.cyl(0,.041*s,0,.0285,.006,0xe4ab62,M.metal,24);
        b.ball(0,.043*s,0,.028,.01,.028,0x785238,M.wood,14);
      }
      b.cyl(0,.055,0,.007,.009,0xd9a04e,M.metal,12);
    });
  };
  Apt.showRoller=(life,show,located)=>{
    const p=gripAt(Apt.paperRoll(life).drop),m=located(p);
    show('pullGrip',m);
    m[13]+=.051;m[5]=eye[1]-m[13];show('pullCord',m);
  };
  Apt.turnRoller=ctx=>{
    const {life,arm,arms,balance,localPoint,upper,headFrame,angles,spine,chest,top,neck,head}=ctx;
    const {add,sub,mul,mix,rotation}=Apt;
    const {drop}=Apt.paperRoll(life),t=life.age,job=life.task;
    const raise=pulse(t,.018,1.43,6.05,7.49);
    const closed=pulse(t,1.075,1.619,5.864,6.41);
    const steady=pulse(t,.282,1.582,5.68,6.91);
    const dip=drop/.226,lean=pulse(t,0,1.64,5.52,7.19);
    const admire=pulse(t,5.322,6.85,7.55,8.316);
    // Her eyes check the first half-turn. Keep her chin mostly steady
    // until she has finished the pull, then take in the complete picture.
    const check=.41*pulse(t,2.11,3.05,3.31,4.159)+step(t,4.23,5.737);
    const focus=pulse(t,.036,1.458,7.53,8.29);
    job.lean=lean;
    balance([-.022*lean-.008*dip,-.009*lean-.021*dip,.018*lean+.016*dip-.026*admire]);
    const twist=.07*lean+.093*check-.08*(1-check),bend=.063*lean+.096*dip-.06*admire;
    for(const [i,q] of [[spine,.45],[chest,.76],[top,1]])upper(i,angles(twist*q,bend*q,-.031*q*dip),focus);
    const p=localPoint(...gripAt(drop)),image=localPoint(.398,1.555+.181*admire,-.921);
    const gaze=job.gaze=p.map((x,i)=>mix(x,image[i],check));
    const [dx,dy,dz]=sub(gaze,headFrame().point([0,1.413,.064]));
    const yaw=clamp(Math.atan2(dx,Math.max(.161,dz))*.69,-.493,.48);
    const pitch=clamp(Math.atan2(-dy,Math.hypot(dx,dz))*.614,-.46,.439);
    upper(neck,angles(yaw*.54,pitch*.53,.019*admire),focus);
    upper(head,angles(yaw,pitch,.073*admire),focus);
    if(raise>0){
      const dir=[.305,.423,.78],across=[0,.79,-.42],wrist=[-.062,-.005,-.029];
      // Round the outside of the knob until the fingers can close behind it.
      const reach=add(wrist,mul([-.061,-.014,-.04],1-closed));
      arm(-1,add(p,reach),dir,[-1,-.95,-.574],0,.13,raise);
      const hand=arms.get(-1);
      hand.across=across;
      hand.approach=[-.024,.037,-.112];
      hand.cup={r:rotation(0),wrist,dir,across,close:closed,input:{kind:'mug',radius:.028},cup:true};
    }
    if(steady>0){
      // Lightly brace the lower rail with the other fingertips.
      const point=localPoint(.4807,1.032,-.919);
      arm(1,point,[.118,.753,.645],[1,-.9,-.34],0,.08,steady);
      const hand=arms.get(1);
      hand.across=[-.98,.206,.021];
      hand.approach=[.026,.01,-.091];
      hand.support={weight:step(steady,.41,.98),joint:(i,j)=>i===4?
        [[-.72,.476,.53],[-.664,.662,.309],[-.55,.772,.2]][j]:
        [.131+(i-1)*.071,1,[.481,.202,.047][j]]};
    }
  };
  // Two small textures cover every change, including poster to poster.
  // Idle frames only rebind them. Reflections see the same sheet.
  Apt.posterBinding=(gl,program,bind)=>{
    const uniform=loc(program,'roll');
    let paper;
    function slot(){
      const texture=tex();
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      return {texture,id:base};
    }
    let front=slot(),back=slot();
    function expose(name,index,part,id){
      bind(program,name,index,part.texture);
      if(id===base||part.id===id)return;
      paper??=document.createElement('canvas');
      Apt.drawPoster(paper,id);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,paper);
      gl.generateMipmap(gl.TEXTURE_2D);
      part.id=id;
    }
    return life=>{
      const {from,to,travel}=Apt.paperRoll(life);
      if(from!==base&&back.id===from||from===base&&to!==base&&front.id===to)[front,back]=[back,front];
      expose('printA',11,front,from);
      expose('printB',12,back,to);
      gl.uniform3f(uniform,travel,from!==base?1:0,to!==base?1:0);
    };
  };
})();
