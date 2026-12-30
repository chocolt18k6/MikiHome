'use strict';
// The TV lives on a 640×360 texture. Shot time is local to the programme,
// so a replay starts on the first cut even after hours in the apartment.
(()=>{
  const {PI,cos,sin,clamp,mix}=Apt;
  Apt.programmes={
    plane:{label:'纸飞机上的猫',length:42},
    lantern:{label:'星灯渡口',length:54},
    orbit:{label:'双轨突围',length:48},
    quintet:{label:'第五拍，开场！',length:44},
    pond:{label:'笑翻一片荷叶',length:38},
    azure:{label:'早安，晴蓝',length:52},
    rink:{label:'冰上的小星星',length:44},
    crossing:{label:'新宿零点一分',length:48},
    wool:{label:'风把羊铃吹远了',length:46},
    rewind:{label:'倒回七秒',length:50}
  };
  const channels=Object.keys(Apt.programmes);
  const reel=channels.reduce((n,id)=>n+Apt.programmes[id].length,0);
  Apt.startTV=(life,event,salt)=>{
    const day=Math.floor(event.at/1440),late=event.at-day*1440>1290;
    life.repeatTV=channels.includes(event.variant);
    life.programme=life.repeatTV?event.variant:channels[(day+(salt>>>0)+(late?1:0))%channels.length];
    life.airTime=0;
  };
  Apt.airTV=(life,dt)=>{
    life.airTime+=dt;
    if(life.repeatTV){
      life.airTime%=Apt.programmes[life.programme].length;
      return;
    }
    if(life.airTime>=reel)life.airTime%=reel;
    while(life.airTime>=Apt.programmes[life.programme].length){
      life.airTime-=Apt.programmes[life.programme].length;
      life.programme=channels[(channels.indexOf(life.programme)+1)%channels.length];
    }
  };
  function ease(t){t=clamp(t);return t*t*(3-2*t)}
  // Keys in screen space follow the most important movement in each shot.
  // The head trails the eyes. Interpolating over cuts avoids a mechanical snap.
  const gaze={
    quintet:[[0,300,176],[4,402,110],[6,238,164],[9,374,122],[12,230,150],[15,420,204],
      [19,324,145],[22,213,144],[25,370,185],[28,385,161],[32,261,136],[36,333,112],[40,316,173],[44,320,176]],
    pond:[[0,220,133],[4,400,185],[7,393,120],[10,236,127],[13,309,209],[17,390,162],
      [19,291,105],[22,370,147],[25,241,170],[28,387,188],[32,318,212],[35,411,164],[38,298,171]],
    azure:[[0,176,165],[4,390,132],[7,271,183],[11,387,140],[15,337,211],[19,237,204],[23,389,187],
      [26,292,134],[30,399,175],[35,368,146],[39,221,120],[42,374,151],[46,326,175],[52,307,141]],
    rink:[[0,207,155],[4,401,156],[7,271,211],[11,367,132],[14,355,239],[17,268,167],[20,344,125],
      [23,206,181],[26,433,144],[29,283,100],[31,417,173],[35,307,137],[39,344,154],[44,314,157]],
    crossing:[[0,311,131],[4,195,232],[7,438,129],[11,266,182],[14,384,174],[17,175,227],[20,346,152],
      [24,382,143],[27,248,181],[30,356,166],[33,310,114],[37,367,165],[41,309,146],[45,248,188],[48,313,168]],
    wool:[[0,306,115],[4,196,174],[8,413,181],[12,245,132],[15,344,206],[18,438,178],[21,238,141],
      [24,301,216],[27,404,169],[31,261,158],[34,321,156],[37,394,178],[41,212,164],[46,323,146]],
    rewind:[[0,294,176],[5,202,136],[9,400,205],[13,316,242],[16,221,120],[19,317,177],[23,263,148],
      [27,413,202],[31,216,187],[34,407,151],[37,336,126],[40,389,207],[44,282,150],[50,341,164]],
    lantern:[[0,210,150],[2,430,135],[4,306,226],[6,313,196],[9,354,169],
      [12,430,143],[15,297,200],[18,323,132],[22,217,168],[24,408,132],
      [27,335,169],[30,383,147],[32,236,206],[35,399,81],[37,407,105],
      [39,191,160],[42,344,153],[46,411,93],[49,255,162],[52,402,84],[54,320,130]],
    orbit:[[0,330,174],[2,208,152],[4,411,131],[6,329,182],[8,184,158],
      [10,302,167],[12,415,138],[14,212,164],[16,329,142],[18,304,199],
      [20,395,183],[22,266,132],[24,326,121],[27,215,149],[30,417,149],
      [32,238,119],[34,246,211],[36,341,145],[39,318,143],[42,305,219],
      [45,414,128],[48,317,181]]
  };
  Apt.tvFocus=(life,delay,cue)=>{
    const channel=life.programme;
    const length=Apt.programmes[channel].length;
    const t=Math.max(0,life.airTime-delay)%length;
    // A short recentring during the dissolve prevents a sudden head jerk
    // when the next story starts on the opposite side of the television.
    const attention=ease(t/.55)*ease((length-life.airTime)/.57);
    const point=(x,y)=>[mix(284,x,attention),mix(177,y,attention)];
    if(!gaze[channel])return point(...Apt.paperPlane(t,cue-delay));
    const keys=gaze[channel],i=keys.findIndex(k=>k[0]>t);
    const [a,x,y]=keys[i-1],[b,n,m]=keys[i],f=ease((t-a)/(b-a));
    return point(mix(x,n,f)-36,mix(y,m,f)-3);
  };
  // Shared drawing tools for the shorts. Only
  // cache fixed outlines. The flexible paths depend on the current frame.
  function studio(c){
    const {canvas}=c,shapes=new Map();
    function draw(fill,line,width=2,p){
      if(fill){c.fillStyle=fill;if(p)c.fill(p);else c.fill()}
      if(line&&width>0){c.lineWidth=width;c.strokeStyle=line;if(p)c.stroke(p);else c.stroke()}
    }
    function path(s,fill,line,width){
      let p=shapes.get(s);
      if(!p){
        p=new Path2D(s);
        if(shapes.size<400)shapes.set(s,p);
      }
      draw(fill,line,width,p);
    }
    function poly(points,fill,line,width){
      c.beginPath();c.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      if(fill)c.closePath();
      draw(fill,line,width);
    }
    function oval(x,y,w,h,fill,line,width,a=0){
      c.beginPath();c.ellipse(x,y,w,h,a,0,2*PI);draw(fill,line,width);
    }
    function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
    function fade(y1,y2,...stops){
      const g=c.createLinearGradient(0,y1,0,y2);
      stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;
    }
    function glow(x,y,r,col){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
      rect(x-r,y-r,2*r,2*r,g);
    }
    function at(x,y,s,a,run,flip=1){
      c.save();c.translate(x,y);c.rotate(a);c.scale(s*flip,s);run();c.restore();
    }
    function alpha(k,run){
      if(k<=0)return;
      c.save();c.globalAlpha*=clamp(k);run();c.restore();
    }
    function star(x,y,r,t,color='#fff5b5'){
      const d=r*.21;
      poly([x-r,y,x-d,y-d,x,y-r*1.34,x+d,y-d,x+r,y,x+d,y+d,x,y+r*1.34,x-d,y+d],color);
      oval(x,y,r*.28,r*.28,'#ffffee');
    }
    function sky(t,n,dy=0){
      for(let i=0;i<n;i++){
        const x=(i*178.379)%680-20,y=(i*87.913+dy)%378-12;
        const r=.95+.63*sin(i*9.2+t*2.8);
        if(i%15===3)star(x,y,r*2.7,t,'#fafffd');
        else oval(x,y,r*.88,r*.88,i%4?'#f3ffe7be':'#abd9ff99');
      }
    }
    const step=(x,a,b)=>ease((x-a)/(b-a));
    const pulse=(x,a,b,d,e)=>step(x,a,b)*(1-step(x,d,e));
    return {c,canvas,path,poly,oval,rect,fade,glow,at,alpha,star,sky,step,pulse};
  }
  Apt.television=()=>{
    const screen=document.createElement('canvas');
    screen.width=640;screen.height=360;
    const c=screen.getContext('2d',{alpha:false});
    c.lineCap='round';c.lineJoin='round';
    // Instantiate artwork only on a tune-in. A single surface is uploaded
    // to the GPU, no matter how long the playlist is.
    const pen=studio(c),shows=new Map();
    let last='',frame=-1,plane;
    return life=>{
      const {programme:id,airTime}=life;
      const n=Math.floor(airTime*20);
      if(id==='plane'){
        plane??=Apt.cartoon();
        const next=plane(airTime,life.moment,last!==id);
        last=id;frame=-1;return next;
      }
      if(last===id&&n===frame)return null;
      frame=n;last=id;
      if(!shows.has(id))shows.set(id,Apt[id+'Film'](pen));
      const film=shows.get(id);
      c.save();
      film((n/20)%Apt.programmes[id].length);
      c.restore();
      return screen;
    };
  };
})();
