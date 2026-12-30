'use strict';
// Short status updates and her parting words share a single, quiet slot.
// A superseded animation can never hide the message that replaced it.
Apt.homeNotices=node=>{
  const label=node.querySelector('span');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  let pending,last;
  function show(message,duration=1450,note=false){
    pending?.();
    label.textContent=message;
    node.toggleAttribute('data-note',note);
    node.hidden=false;
    let fade,timer;
    function hide(){
      if(pending!==hide)return;
      pending=null;clearTimeout(timer);
      fade?.cancel();node.hidden=true;label.textContent='';
    }
    pending=hide;
    if(note&&!reduced.matches){
      fade=node.animate([{opacity:0,easing:'ease-out'},{opacity:1,offset:.065},{opacity:1,offset:.52,easing:'ease-in-out'},{opacity:0}],
        {duration,fill:'forwards'});
      fade.onfinish=hide;
    }else timer=setTimeout(hide,duration);
    return hide;
  }
  function departure(record,seconds){
    if(last===record)return;
    last=record;
    // A focus session can catch up an entire walk while the tab is hidden.
    if(!record||document.hidden||seconds-record.at>1){
      if(node.hasAttribute('data-note'))pending?.();
      return;
    }
    show(record.line,7200,true);
  }
  return {show,departure};
};

// The panel is independent of the settings drawer. Closing a panel or
// changing the proposed duration never starts or cancels a session.
Apt.focusPanel=({el,home,notice,beforeOpen,awaken})=>{
  const {life,focus}=home;
  const panel=el('focus-panel'),clock=el('focus-clock'),form=el('focus-ready');
  const minutes=form.elements.namedItem('minutes');
  const notes={
    sleep:'她还在休息，睡醒后就来陪你。',
    out:'她在外面，回家后就来陪你。',
    meal:'等她吃完这顿饭，就来陪你。',
    private:'她忙完就来陪你。',
    coming:'她在收尾，马上就来。',
    together:'她在餐桌旁陪你，房间里的时间也和你走得一样快。',
    debug:'计时照常继续，回到日常模式后她会再来陪你。'
  };
  const pad=n=>String(n).padStart(2,'0');
  let previous='',completed=0;
  function update(){
    const {active,rest,paused,reason,completed:count,minutes:length}=life.focus;
    const n=Math.ceil(rest),stamp=[n,active,paused,reason,life.debug,count,length].join('/');
    if(previous===stamp)return;
    previous=stamp;
    if(count!==completed){
      completed=count;
      if(panel.open)panel.close();
      notice('这一段专注结束了，休息一下吧。',3800);
    }
    clock.hidden=life.debug&&!active;
    clock.toggleAttribute('data-active',active);
    clock.toggleAttribute('data-paused',paused);
    form.hidden=el('focus-start').hidden=active;
    el('focus-status').hidden=el('focus-active').hidden=!active;
    const label=pad(Math.floor(n/60))+':'+pad(n%60);
    el('focus-left').textContent=active?label:'专注';
    el('focus-arc').setAttribute('stroke-dasharray',100*rest/(60*length)+' 100');
    clock.title=active?(paused?'专注已暂停':'查看专注状态'):'一起专注';
    clock.setAttribute('aria-label',active?clock.title+'，剩余 '+label:clock.title);
    el('focus-remain').textContent=label;
    el('focus-phase').textContent=paused?'已暂停':'专注中';
    el('focus-pause').textContent=paused?'继续':'暂停';
    el('focus-note').textContent=!active?'按现实时间计时，结束时只显示提示。她若在外出或休息，回家或睡醒后会来陪你。':
      paused?'倒计时和房间时钟已暂停，她会照常活动。':notes[reason]||notes.coming;
  }
  clock.onclick=()=>{
    beforeOpen();update();
    panel.showModal();clock.setAttribute('aria-expanded','true');
    (life.focus.active?el('focus-pause'):form.querySelector(':checked')).focus({preventScroll:true});
  };
  el('focus-close').onclick=()=>panel.close();
  panel.addEventListener('close',()=>{
    if(!panel.open){clock.setAttribute('aria-expanded','false');awaken()}
  });
  panel.addEventListener('click',event=>{
    if(event.target!==panel)return;
    const {left,right,top,bottom}=panel.getBoundingClientRect();
    if(event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom)panel.close();
  });
  form.onsubmit=event=>{
    event.preventDefault();
    if(!panel.open||!focus.start(+minutes.value))return;
    panel.close();home.advance(0);update();
  };
  el('focus-pause').onclick=()=>{focus.pause();update()};
  el('focus-end').onclick=()=>{focus.end();panel.close();update()};
  update();
  return {update,get open(){return panel.open}};
};
