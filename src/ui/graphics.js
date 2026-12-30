'use strict';
// The controls are common to the two views. Display preferences stay with the
// local device and are intentionally excluded from household transfer files.
Apt.installGraphics = (el,canvas,renderer) => {
  const key='miki.display.v2';
  let saved;
  try{
    const data=localStorage.getItem(key);
    saved=Apt.graphicsPreferences(JSON.parse(data??localStorage.getItem('miki.display.v1')),data===null);
  }catch{}
  const pace=Apt.framePacing(saved);
  const quality=el('quality-profile'),fps=el('frame-rate'),toggle=el('frame-monitor');
  quality.add(new Option('自动','auto'));
  for(const level of Apt.graphicsLevels)quality.add(new Option(level.label,level.id));
  for(const rate of Apt.graphicsCaps){
    const text=rate==='auto'?'自动':rate==='off'?'不限':rate+' FPS';
    fps.add(new Option(text,rate));
  }
  const hud=document.createElement('aside');
  hud.id='frame-report';hud.hidden=true;hud.setAttribute('aria-label','性能监测');
  document.body.append(hud);
  let applied,meter,nextReport=0,resizeAt=0,index=0;
  const gl=canvas.getContext('webgl2'),path=renderer.path;
  const timer=Apt.gpuTimer(gl,(ms,ticket)=>{
    meter?.receive(ms);
    if(ms!==null)path.sample(ticket,ms);
    pace.observe(ms);
  });
  path.timed=timer.supported;
  function resetSamples(){
    if(meter)meter.clear();else timer.clear();
    nextReport=index=0;
  }
  function fit(){
    const profile=pace.profile;
    renderer.resize(profile.scale,profile);
    applied=profile;
    resetSamples();
  }
  function controls(){
    quality.value=pace.settings.quality;
    fps.value=pace.settings.fps;
    const info=el('graphics-note');
    const hint={auto:'根据负载调整画质。',eco:'降低渲染尺寸，单采样。',standard:'缩小画面，目标 2× 抗锯齿。',
      high:'完整尺寸，目标 2× 抗锯齿。',ultra:'完整尺寸，目标 4× 抗锯齿。'};
    if(info)info.textContent=hint[quality.value]+(fps.value==='auto'?'副屏闲置时降至 30 帧或更低。':'帧率上限单独生效。');
  }
  function configure(value){
    pace.configure(value);controls();
    if(applied!==pace.profile)fit();else resetSamples();
  }
  quality.onchange=fps.onchange=()=>{
    configure({quality:quality.value,fps:fps.value});
    try{localStorage.setItem(key,JSON.stringify(pace.settings))}catch{}
  };
  addEventListener('storage',e=>{
    if(e.key===key){
      try{configure(JSON.parse(e.newValue))}catch{}
    }
  });
  function monitor(on){
    resetSamples();
    meter=on?Apt.frameMeter(gl,undefined,timer):null;
    toggle.checked=on;
    hud.hidden=!on;nextReport=0;
    hud.textContent=on?'正在采样…':'';
  }
  toggle.onchange=()=>monitor(toggle.checked);
  addEventListener('keydown',e=>{
    if(e.code!=='F3'||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
    e.preventDefault();
    if(!e.repeat)monitor(!meter);
  });
  addEventListener('resize',()=>{resizeAt=performance.now()+110});
  Apt.windowState.subscribe(()=>{
    pace.reset();path.reset();resetSamples();
  });
  function begin(stamp,autoRate){
    if(Apt.windowState.hidden)return null;
    const elapsed=pace.allow(stamp,autoRate,path.testing);
    if(elapsed===null)return null;
    if(applied!==pace.profile||(resizeAt&&stamp>=resizeAt)){
      resizeAt=0;fit();
    }
    path.elapsed(elapsed,pace.rate);
    // Share queries with the monitor. A locked profile stops timing after
    // calibration unless the player requests detailed measurements.
    const interval=path.testing?2:meter?4:pace.settings.quality==='auto'?12:0;
    if(interval&&index++%interval===0)timer.begin();
    else if(!interval&&timer.pending)timer.clear();
    meter?.begin(elapsed);
    return elapsed;
  }
  function report(){
    return {...meter?.report(),...renderer.stats,quality:pace.settings.quality,level:applied.id,
      resolution:[canvas.width,canvas.height],samples:renderer.samples,limit:pace.rate,
      monitoring:!!meter,hidden:Apt.windowState.hidden};
  }
  const decimal=v=>v==null?'—':v.toFixed(1);
  function finish(stamp){
    timer.end(path.ticket);
    if(!meter)return;
    meter.end();
    if(stamp<nextReport)return;
    nextReport=stamp+500;
    const s=report();
    const gpu=s.gpuSupported?decimal(s.gpu):'不可用';
    hud.textContent=[
      decimal(s.fps)+' FPS   ·   '+s.resolution.join(' × ')+'   ·   '+applied.label+
        (s.samples?' '+s.samples+'×':' 单采样'),
      '帧间隔 P95   '+decimal(s.frameP95)+' ms    上限 '+(s.limit||'不限'),
      'CPU  '+decimal(s.cpu)+' ms     GPU  '+gpu+(s.gpuSupported?' ms':''),
      '逻辑 '+decimal(s.life)+'   角色 '+decimal(s.character)+'   绘制 '+decimal(s.render)+' ms',
      '室内 '+(s.testing?'测量中':s.prepass?'深度预写':'直接绘制')+'   反射裁剪 '+s.scissored+'   遮挡 '+s.occluded
    ].join('\n');
  }
  controls();fit();
  Apt.frameStats=report;
  return {begin,finish,get meter(){return meter}};
};
