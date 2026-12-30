'use strict';
// The user owns the stopwatch. It is independent of the room's calendar,
// the animation time step, the GPU frame rate and the selected day length.
(()=>{
  const {max,min}=Math;
  Apt.focusSession=(life,time)=>{
    const state=life.focus={active:false,run:0,minutes:25,rest:0,joined:false,paused:false,reason:'',completed:0};
    let last=0,invite=null;
    function end(finished=false){
      if(!state.active)return;
      if(finished)state.completed++;
      state.joined=state.active=state.paused=false;
      state.reason='';state.rest=0;invite=null;
    }
    function start(minutes,now=Date.now()){
      if(![25,45,60].includes(minutes)||state.active||life.debug)return false;
      state.active=true;state.run++;state.minutes=minutes;state.rest=minutes*60;
      last=now;
      invite={id:'work',at:Math.floor(time.time),together:true};
      return true;
    }
    function choose(normal,active){
      if(!state.active||life.debug)return normal;
      // Never reverse a door crossing or cut a sleep short. An ordinary
      // meal is allowed to finish too. The next free transition is hers.
      const pose=life.scene?.pose;
      // A morning wake-up includes the short bathroom visit. This
      // is also the one private opportunity to change for the day.
      if(!state.joined&&active?.id==='sleep'&&['wash','wc'].includes(normal.id)){
        state.reason='private';return normal;
      }
      if(!state.joined&&active?.id===normal.id&&active.at===normal.at&&
         ['out','sleep','private','meal'].includes(pose)){
        state.reason=pose;return normal;
      }
      state.reason='coming';
      if(life.scene?.id==='work'&&life.phase==='stay'&&life.weight>.93){
        state.joined=true;state.reason='together';life.atTableTogether=true;
      }
      if(state.joined)state.reason='together';
      if(life.scene?.id==='work'&&active)return active;
      return invite;
    }
    // Run only on a rendered frame, including the first one after a hidden
    // tab. Catch up the civil clock without replaying a whole unseen hour.
    // For a pending return, integrate just the short doorway / rise / seating
    // transition so bags, travel photos and lifted props are handed off once.
    function tick(now,elapsed,step){
      if(!state.active){time.advance(Math.min(3,elapsed));return}
      const seconds=max(0,(now-last)/1000);last=now;
      const dt=state.paused?0:min(seconds,state.rest);
      if(life.debug){
        state.joined=false;state.reason='debug';
        time.advance(Math.min(3,elapsed));
      }else if(dt>0){
        let left=dt;
        if(left>3&&!state.joined&&step){
          // Keep the intervening walk, wash and change even when both
          // wake-up and the end of a wash occurred in the same hidden tab.
          // Only skip an already settled activity with a known endpoint.
          let frames=0;
          step(0);
          while(left>.19&&frames<2160&&!state.joined){
            const waiting=['out','sleep','private','meal'].includes(state.reason);
            if(waiting&&life.next&&['outside','private','stay'].includes(life.phase)){
              const span=min(left,max(0,life.next.at-time.time)*time.duration/24);
              if(span>.1&&!time.paused){
                time.advance(span);left-=span;step(0);frames++;continue;
              }
            }
            time.advance(1/30);step(1/30);left-=1/30;frames++;
          }
        }
        if(left>0)time.advance(left,state.joined?1:undefined);
      }
      state.rest=max(0,state.rest-dt);
      if(state.rest<.00001)end(true);
    }
    function pause(now=Date.now()){
      if(!state.active)return;
      tick(now,0);
      if(state.active)state.paused=!state.paused;
    }
    return {start,end,pause,tick,choose,state};
  };

  // Occasionally she brings a laptop to the table on her own as well.
  // Do not consume a meal, a passenger trip, or time set aside for sleep.
  Apt.tableAgenda=(list,salt)=>{
    const r=Apt.seed(Math.imul(list[0].at^salt,0x1f73be37));
    if(r()>.39)return list;
    const slots=list.filter((e,i)=>e.at%1440<1110&&['study','deskPC','sillPhone','sofaPhone','deskPad','sofaBook'].includes(e.id)&&
      list[i+1]?.at-e.at>=38&&!e.reason&&list[i-1]?.id!=='dine'&&list[i+1]?.id!=='dine');
    if(!slots.length)return list;
    const event=slots[Math.floor(r()*slots.length)];
    return list.map(e=>e===event?{...e,id:'work'}:e);
  };
})();
