'use strict';
// No audio request, running context or permission dialog at startup. A
// first click or key wakes one local bank. Blur alone keeps a visible
// companion audible; hiding the entire tab fades and suspends the graph.
Apt.homeAudio=(room,settings,notify)=>{
  const Audio=window.AudioContext||window.webkitAudioContext;
  let ctx,mix,loading,timer,failed=false,unlocked=false,restart=false;
  const audible=()=>settings.enabled&&settings.volume>0&&
    (settings.ambience||settings.actions||settings.voice);
  function readBank(){
    if(Apt.soundBank)return Promise.resolve(Apt.soundBank);
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='src/audio/home-soundbank.js';
      script.onload=()=>{script.remove();resolve(Apt.soundBank)};
      script.onerror=()=>{script.remove();reject(new Error('声音文件读取失败'))};
      document.head.appendChild(script);
    });
  }
  function unavailable(error){
    if(failed)return;
    failed=true;
    clearTimeout(timer);
    if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
    notify('声音暂时不可用，可刷新页面重试。');
    console.warn('Companion audio',error);
  }
  async function load(){
    const bank=await readBank();
    const raw=atob(bank.mp3),bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    const decoded=await ctx.decodeAudioData(bytes.buffer);
    if(ctx.state==='closed')return;
    if(Math.abs(decoded.duration-bank.length/bank.rate)>.125)throw Error('声音文件不完整');
    mix=Apt.homeMix(ctx,bank,decoded,room);
    mix.configure(settings,!Apt.windowState.hidden);
    notify('');
  }
  function resume(){
    if(!ctx||ctx.state==='running'||ctx.state==='closed'||restart)return;
    restart=true;
    ctx.resume().catch(()=>notify('点一下画面即可开启声音。')).finally(()=>restart=false);
  }
  function activate(){
    if(!Audio||failed||Apt.windowState.hidden||!audible())return;
    clearTimeout(timer);
    try{
      ctx??=new Audio({latencyHint:'interactive'});
      resume();
      if(!loading)loading=load().catch(unavailable);
    }catch(error){unavailable(error)}
  }
  function gesture(e){
    if(!e.isTrusted||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
    unlocked=true;
    if(!ctx||ctx.state!=='running')activate();
  }
  function configure(){
    if(failed)return;
    clearTimeout(timer);
    mix?.configure(settings,!Apt.windowState.hidden);
    if(unlocked&&!Apt.windowState.hidden&&audible())activate();
    else if(ctx&&ctx.state==='running'){
      timer=setTimeout(()=>{
        if((Apt.windowState.hidden||!audible())&&ctx.state==='running')
          ctx.suspend().then(()=>{if(!Apt.windowState.hidden&&audible())resume()}).catch(()=>{});
      },180);
    }
  }
  function update(dt,hero,weather,cam){
    if(mix&&!failed&&ctx.state==='running'&&audible()&&!Apt.windowState.hidden){
      try{mix.update(dt,hero,weather,cam)}catch(error){unavailable(error)}
    }
  }
  if(!Audio)notify('当前浏览器不支持声音。');
  else{
    for(const name of ['pointerdown','pointerup','keydown','click'])
      window.addEventListener(name,gesture,{capture:true,passive:true});
    Apt.windowState.subscribe(configure);
    window.addEventListener('pagehide',e=>{
      if(!e.persisted&&ctx&&ctx.state!=='closed'){
        clearTimeout(timer);ctx.close().catch(()=>{});
      }
    });
  }
  return {configure,update};
};
