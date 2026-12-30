'use strict';
(async()=>{
  const el=id=>document.getElementById(id);
  const canvas=el('scene'),plan=el('plan'),hud=el('hud'),tips=el('tips'),stick=el('stick');
  function error(e){
    console.error(e);el('message').textContent=e.message;el('loading').hidden=false;
  }
  try{
    const room=Apt.apartment(),walk=Apt.walk(room),renderer=Apt.renderer(canvas,room);
    const {hero,orbit}=walk;
    let quiet,drag=null,joystick=null,sx=0,sz=0;
    const keys=new Set();
    const display=Apt.installGraphics(el,canvas,renderer);
    function camera(dt){return walk.camera(dt,canvas.width/canvas.height)}
    renderer.render(camera(0),hero);
    const miki=await Apt.openCharacter(renderer,el);
    const {clock}=renderer;
    const picker=el('timePicker'),panel=el('dayPanel'),range=el('dayRange'),pause=el('pauseTime');
    let lastMinute=-1,scrubbing=false;
    function showTime(){
      const minute=Math.floor(clock.minutes);
      if(minute===lastMinute)return;
      lastMinute=minute;
      const pad=n=>String(n).padStart(2,'0');
      const stamp=pad(Math.floor(minute/60))+':'+pad(minute%60);
      el('time').textContent=stamp;
      picker.setAttribute('aria-label','调整时间，当前 '+stamp);
      range.value=minute;
      range.setAttribute('aria-valuetext',stamp);
      el('location').dataset.sky=clock.sky[2]>.46?'night':clock.sky[1]>.16?'day':'dusk';
    }
    function toggleTime(){
      clock.paused=!clock.paused;
      const label=clock.paused?'恢复时间':'暂停时间';
      pause.title=label+' (P)';pause.setAttribute('aria-label',label);
      el('pauseIcon').setAttribute('d',clock.paused?'M5 3l12 7-12 7z':'M5 4h3.6v12H5zm6.4 0H15v12h-3.6z');
      el('clock').classList.toggle('paused',clock.paused);
      el('timeState').textContent=clock.paused?'时间已暂停':'时间流动中';
    }
    const durations=el('dayLength').querySelectorAll('button');
    function changeDuration(value){
      clock.setDayMinutes(value);
      for(const button of durations)
        button.setAttribute('aria-pressed',String(Number(button.dataset.duration)===clock.dayMinutes));
    }
    try{changeDuration(Number(localStorage.getItem('apartment.dayMinutes')))}catch{}
    for(const button of durations)button.onclick=()=>{
      changeDuration(Number(button.dataset.duration));
      try{localStorage.setItem('apartment.dayMinutes',String(clock.dayMinutes))}catch{}
    };
    const modePicker=el('modePicker'),modes=el('viewModes'),notice=el('viewNote');
    const options=modes.querySelectorAll('button');
    let noteTimer;
    function modePanel(open){
      if(open)timePanel(false);
      modes.hidden=!open;notice.hidden=true;
      modePicker.setAttribute('aria-expanded',String(open));
    }
    function chooseMode(mode,announce=true){
      orbit.mode=mode;
      modePanel(false);
      const selected=modes.querySelector('[data-mode="'+mode+'"]');
      for(const option of options)option.setAttribute('aria-pressed',String(option===selected));
      modePicker.title='视线被挡时 · '+selected.textContent+' (C)';
      modePicker.classList.toggle('auto',mode==='auto');
      if(!announce)return;
      if(!hero.game.active){
        orbit.first=false;
        el('camera').setAttribute('aria-pressed','false');
      }
      notice.textContent=selected.textContent;notice.hidden=false;
      clearTimeout(noteTimer);noteTimer=setTimeout(()=>notice.hidden=true,1650);
      try{localStorage.setItem('apartment.cameraMode',mode)}catch{}
    }
    try{if(localStorage.getItem('apartment.cameraMode')==='auto')orbit.mode='auto'}catch{}
    chooseMode(orbit.mode,false);
    modePicker.onclick=()=>modePanel(modes.hidden);
    for(const option of options)option.onclick=()=>chooseMode(option.dataset.mode);
    function timePanel(open){
      if(open)modePanel(false);
      panel.hidden=!open;
      picker.setAttribute('aria-expanded',String(open));
      if(!open)scrubbing=false;
    }
    picker.onclick=()=>timePanel(panel.hidden);
    pause.onclick=toggleTime;
    range.oninput=()=>{clock.set(Number(range.value));showTime()};
    range.onpointerdown=()=>{scrubbing=true};
    function releaseTime(){
      if(!scrubbing)return;
      scrubbing=false;range.blur();
    }
    addEventListener('pointerup',releaseTime);
    addEventListener('pointercancel',releaseTime);
    addEventListener('blur',releaseTime);
    for(const button of el('presets').children)button.onclick=()=>{
      clock.set(Number(button.dataset.minute));showTime();
    };
    document.addEventListener('pointerdown',e=>{
      if(!panel.hidden&&!el('clock').contains(e.target))timePanel(false);
      if(!modes.hidden&&!el('viewTools').contains(e.target))modePanel(false);
    });
    showTime();
    function hint(){
      tips.classList.remove('quiet');clearTimeout(quiet);
      quiet=setTimeout(()=>tips.classList.add('quiet'),7500);
    }
    function cancel(){
      keys.clear();drag=joystick=null;sx=sz=0;stick.firstChild.style.transform='';
    }
    function reset(i=0){
      cancel();walk.reset(i);plan.close();timePanel(false);modePanel(false);
      el('camera').setAttribute('aria-pressed','false');
      hud.hidden=false;
      if(!i)hint();
    }
    function switchView(){
      modePanel(false);
      orbit.first=!orbit.first;
      el('camera').setAttribute('aria-pressed',String(orbit.first));
    }
    const ctx=el('mapCanvas').getContext('2d');
    const px=x=>420+(x+.2)*68,pz=z=>366+(z-.05)*68;
    walk.places.forEach(([title,,,,,,,x,z],i)=>{
      const btn=document.createElement('button');
      btn.textContent=title;btn.style.left=(px(x)/8.4)+'%';btn.style.top=(pz(z)/7.32)+'%';
      btn.onclick=()=>reset(i);el('blueprint').appendChild(btn);
    });
    function drawFurniture(solid){
      const {x,z,w,d,symbol}=solid;
      ctx.save();ctx.translate(px(x),pz(z));ctx.scale(68,68);
      ctx.lineWidth=.026;ctx.strokeStyle='#99795e';
      const cream='#fff8eb',wood='#dbbd9b',fabric='#c2c8b3';
      function shape(x,z,w,d,fill,r=0){
        ctx.fillStyle=fill;ctx.beginPath();
        ctx.roundRect(x-w/2,z-d/2,w,d,r);ctx.fill();ctx.stroke();
      }
      if(symbol==='round')shape(0,0,2*w,2*w,wood,w);
      else if(symbol==='bed'){
        shape(0,0,2*w,2*d,cream,.063);
        shape(.215,0,2*w-.43,2*d,fabric,.045);
        for(let i=0,n=d>.7?2:1;i<n;i++)
          shape(-w+.24,d*((2*i+1)/n-1),.36,2*d/n-.16,cream,.07);
      }else if(symbol==='daybed'){
        shape(0,0,2*w,2*d,wood,.064);
        shape(0,.044,2*w-.04,2*d-.11,'#b1a3c6',.08);
        shape(-.777,.095,.453,.458,cream,.06);
        shape(.706,.046,.469,.72,'#81629a',.03);
        shape(0,-.3,2*w-.16,.22,'#655474',.02);
        shape(.182,.955,1.68,.78,'#e6d9bd',.02);
      }else if(symbol==='sofa'){
        shape(0,0,2*w,2*d,wood,.09);
        for(const k of [-1,1])shape(-.11,k*.596,.729,1.166,cream,.06);
      }else if(symbol==='chair'){
        const seat=room.seats.find(s=>s.solid===solid);
        ctx.rotate(-seat.face);
        shape(0,0,.47,.446,fabric,.056);
        shape(0,-.221,.488,.067,wood,.028);
      }else if(symbol==='wc'){
        shape(0,-.057,2*w,.542,cream,.21);
        shape(0,d-.081,2*w,.185,cream,.038);
      }else if(['tub','basin','washer'].includes(symbol)){
        shape(0,0,2*w,2*d,cream,.062);
        shape(0,0,2*w-.218,2*d-.172,'#accacb',symbol==='washer'?.25:.104);
      }else{
        shape(0,0,2*w,2*d,wood,.02);
        if(symbol==='closet'){
          ctx.beginPath();ctx.moveTo(-w,-d);ctx.lineTo(w,d);
          ctx.moveTo(-w,d);ctx.lineTo(w,-d);ctx.stroke();
        }
      }
      ctx.restore();
    }
    function map(){
      timePanel(false);modePanel(false);
      if(plan.open){plan.close();return}
      cancel();
      ctx.clearRect(0,0,840,732);
      ctx.fillStyle='#efe0c9';ctx.fillRect(px(-5.9),pz(-4.8),11.4*68,9.7*68);
      for(const [l,t,r,bottom,,color] of room.tiles){
        ctx.fillStyle=color;ctx.fillRect(px(l),pz(t),(r-l)*68,(bottom-t)*68);
      }
      for(const b of room.solids)if(!room.walls.includes(b))drawFurniture(b);
      for(const b of room.walls){
        ctx.fillStyle=b.symbol==='window'?'#60979b':'#655447';
        ctx.fillRect(px(b.x-b.w),pz(b.z-b.d),136*b.w,136*b.d);
      }
      // Mark the front door separately from the interior sliding tracks.
      ctx.fillStyle='#d3c8ba';ctx.fillRect(px(-.948),pz(4.815),70,12);
      ctx.strokeStyle='#805c40';ctx.lineWidth=4;
      ctx.beginPath();ctx.moveTo(px(-.948),pz(4.9));ctx.lineTo(px(.08),pz(4.9));ctx.stroke();
      ctx.fillStyle='#805c40';ctx.beginPath();ctx.moveTo(px(-.434),pz(5.04));
      ctx.lineTo(px(-.575),pz(5.22));ctx.lineTo(px(-.293),pz(5.22));ctx.fill();
      const current=walk.locate();
      for(const btn of el('blueprint').querySelectorAll('button'))
        btn.setAttribute('aria-current',btn.textContent===current?'location':'false');
      for(const {x,z,dx,dz,w} of room.doors){
        ctx.strokeStyle='#a67b57';ctx.lineWidth=3;
        ctx.beginPath();ctx.moveTo(px(x-.5*dx*w),pz(z-.5*dz*w));
        ctx.lineTo(px(x+.5*dx*w),pz(z+.5*dz*w));ctx.stroke();
      }
      ctx.save();ctx.translate(px(hero.x),pz(hero.z));ctx.rotate(-orbit.yaw);
      ctx.fillStyle='#b7462d';ctx.beginPath();ctx.moveTo(0,-21);ctx.lineTo(13,14);ctx.lineTo(0,8);ctx.lineTo(-13,14);ctx.closePath();
      ctx.lineWidth=4;ctx.strokeStyle='white';ctx.stroke();ctx.fill();ctx.restore();
      el('now').textContent='当前位置 · '+current;plan.showModal();
    }
    const fullscreen=Apt.installFullscreen(el('full'));
    el('map').onclick=map;el('close').onclick=()=>plan.close();
    plan.onclick=e=>{
      if(e.target!==plan)return;
      const r=plan.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)plan.close();
    };
    el('camera').onclick=switchView;
    const action=el('sofa'),rest=el('rest');
    const labels={approach:'取消坐下',turn:'转身中',sit:'落座中',seated:'起身',
      rise:'起身中',lie:'躺下中',lying:'坐起',sitUp:'坐起中'};
    function interact(solid){
      if(!walk.canSit()&&!['seated','approach','lying'].includes(hero.action))return;
      cancel();walk.interact(solid);
      el('camera').setAttribute('aria-pressed',String(orbit.first));
      tips.classList.add('quiet');
    }
    function secondary(){
      if(!['seated','lying'].includes(hero.action))return;
      const desk=hero.seat?.place.id==='desk';
      if(!desk&&!hero.seat?.place.restView)return;
      cancel();
      if(desk)walk.play();else walk.recline();
      el('camera').setAttribute('aria-pressed',String(orbit.first));
    }
    action.onclick=()=>interact();
    rest.onclick=secondary;
    function updateAction(){
      const stage=hero.action,near=walk.nearest()?.place;
      action.hidden=stage==='free'&&!near;
      const seat=hero.seat?.place,desk=seat?.id==='desk',game=hero.game;
      rest.hidden=stage!=='seated'||(!seat?.restView&&!desk);
      const option=!desk?'躺下':!game.active?'开始游戏':game.over?'再来一局':'跳跃';
      if(!rest.hidden&&rest.dataset.label!==option){
        rest.dataset.label=option;
        rest.querySelector('span').textContent=option;
        rest.querySelector('path').setAttribute('d',desk?
          'M5 6h14l3 12-3 1-4-4H9l-4 4-3-1L5 6Zm1 5h5m-2.5-2.5v5m7-2.5h.5m1-2h.5':
          'M2 19V6m0 10h20v3M3 13h19v3m-12-3V8h8a4 4 0 0 1 4 4v1');
        rest.querySelector('circle').style.display=desk?'none':'';
      }
      const label=game.active?'结束游戏':near?near.label+' · 坐下':labels[stage];
      if(action.hidden||action.dataset.label===label)return;
      action.dataset.label=label;
      action.querySelector('span').textContent=label;
      action.disabled=['turn','sit','rise','lie','sitUp'].includes(stage);
    }
    const hotkeys={KeyC:()=>chooseMode(orbit.mode==='auto'?'fade':'auto'),KeyP:toggleTime,KeyE:()=>interact(),KeyQ:secondary,KeyM:map,KeyV:switchView,KeyR:()=>reset(),KeyF:fullscreen,KeyH:()=>{timePanel(false);modePanel(false);hud.hidden=!hud.hidden;if(!hud.hidden)hint()}};
    addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
      if(plan.open&&e.code!=='KeyM')return;
      if(e.code==='Escape'&&!modes.hidden){modePanel(false);modePicker.focus();return}
      if(e.code==='Escape'&&!panel.hidden){timePanel(false);picker.focus();return}
      if(e.target.closest('select'))return;
      if(e.target===range&&e.code.startsWith('Arrow'))return;
      if(e.code==='Space'&&hero.game.active){
        e.preventDefault();if(!e.repeat)walk.play();return;
      }
      if(e.code.startsWith('Arrow'))e.preventDefault();
      if(!e.repeat){keys.add(e.code);hotkeys[e.code]?.()}
    });
    addEventListener('keyup',e=>keys.delete(e.code));
    addEventListener('blur',cancel);
    Apt.windowState.subscribe(cancel);
    function hitFurniture(clientX,clientY){
      const {view,lens,eye,cut}=camera(0),[tx,ty,offset]=lens;
      const h=(2*clientX/innerWidth-1-offset)*tx,v=(1-2*clientY/innerHeight)*ty;
      const ray=[0,1,2].map(i=>view[4*i]*h+view[4*i+1]*v-view[4*i+2]);
      let closest=20,hit;
      for(const box of room.solids){
        let near=0,far=closest;
        const center=[box.x,box.top/2,box.z],size=[box.w,box.top/2,box.d];
        for(let i=0;i<3;i++){
          const d=center[i]-eye[i],u=ray[i]||1e-9;
          near=Math.max(near,d/u-size[i]/Math.abs(u));far=Math.min(far,d/u+size[i]/Math.abs(u));
        }
        if(far<near)continue;
        // Pick through the transparent centre, but retain the normal
        // interaction range and the character's clear approach path.
        if(cut&&Math.hypot(h/tx,.59*v/ty)<.83){
          const x=eye[0]+near*ray[0],z=eye[2]+near*ray[2];
          const depth=(x-cut.x)*Math.sin(orbit.yaw)+(z-cut.z)*Math.cos(orbit.yaw);
          if(cut.planes.some(({plane:[nx,nz,d,amount],start})=>
            amount>.5&&nx*x+nz*z>d-.11&&depth>Math.max(.169,start-.46)))continue;
        }
        closest=near;hit=box;
      }
      return hit;
    }
    canvas.onpointerdown=e=>{
      if(drag)return;
      canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};
    };
    canvas.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      drag.travel+=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);
      orbit.yaw-=(e.clientX-drag.x)*.0052;
      orbit.pitch=Apt.clamp(orbit.pitch+(e.clientY-drag.y)*.0043,-.58,.98);
      drag.x=e.clientX;drag.y=e.clientY;
    };
    canvas.onpointerup=e=>{
      if(e.button!==0||drag?.id!==e.pointerId||drag.travel>=6)return;
      const hit=hitFurniture(e.clientX,e.clientY);
      if(!hit)return;
      if(hero.action==='free'?walk.nearest(hit):hit===hero.seat?.place.solid)interact(hit);
    };
    canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
    canvas.onwheel=e=>{
      e.preventDefault();
      orbit.zoom=Apt.clamp(orbit.zoom*Math.exp(e.deltaY*(e.deltaMode===1?.038:.001)),.85,4.55);
    };
    stick.onpointerdown=e=>{
      stick.setPointerCapture(e.pointerId);joystick=e.pointerId;stick.onpointermove(e);
    };
    stick.onpointermove=e=>{
      if(e.pointerId!==joystick)return;
      const rect=stick.getBoundingClientRect(),x=e.clientX-rect.left-rect.width*.5,z=e.clientY-rect.top-rect.height*.5;
      const d=Math.max(34,Math.hypot(x,z));sx=x/d;sz=z/d;
      stick.firstChild.style.transform='translate('+sx*34+'px,'+sz*34+'px)';
    };
    stick.onlostpointercapture=()=>{sx=sz=0;joystick=null;stick.firstChild.style.transform=''};
    const down=(a,b)=>Number(keys.has(a)||keys.has(b));
    function frame(now){
      const elapsed=display.begin(now,plan.open?20:60);
      if(elapsed===null){requestAnimationFrame(frame);return}
      const dt=elapsed?Math.min(elapsed,.085):.016;
      // Only the simulated day follows the clock controls. Keep movement,
      // character animation, furniture and the arcade on their own timestep.
      if(!scrubbing&&!Apt.windowState.hidden)clock.advance(elapsed);
      showTime();
      if(!plan.open){
        const x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+sx;
        const z=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+sz;
        const travel=walk.move(dt,x,z,down('ShiftLeft','ShiftRight'));
        if(travel>.001)tips.classList.add('quiet');
        updateAction();
        const cam=camera(dt);
        display.meter?.mark('life');
        const feet=miki.update(dt,travel,hero,cam);
        display.meter?.mark('character');
        renderer.render(cam,hero,miki,feet);
        display.meter?.mark('render');
        const title=walk.locate();
        if(el('roomName').textContent!==title)el('roomName').textContent=title;
      }
      display.finish(now);
      requestAnimationFrame(frame);
    }
    frame(performance.now());
    el('loading').hidden=true;hud.hidden=false;hint();
  }catch(e){error(e)}
})();
