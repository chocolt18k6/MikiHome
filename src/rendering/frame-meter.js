'use strict';
// One asynchronous timer for F3 and the render-path probe. A tag belongs to
// the frame that issued the query, not the one that happens to read it back.
Apt.gpuTimer = (gl,receive) => {
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const pending=[];
  let active=null;
  function clear(){
    if(active){gl.endQuery(ext.TIME_ELAPSED_EXT);gl.deleteQuery(active);active=null}
    for(const q of pending)gl.deleteQuery(q.handle);
    pending.length=0;
  }
  function begin(){
    if(!ext||gl.isContextLost())return;
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
      clear();receive(null);return;
    }
    while(pending.length&&gl.getQueryParameter(pending[0].handle,gl.QUERY_RESULT_AVAILABLE)){
      const {handle,tag}=pending.shift(),ns=gl.getQueryParameter(handle,gl.QUERY_RESULT);
      if(ns>0&&Number.isFinite(ns))receive(ns/1e6,tag);
      gl.deleteQuery(handle);
    }
    if(pending.length>=4)return;
    active=gl.createQuery();
    if(active)gl.beginQuery(ext.TIME_ELAPSED_EXT,active);
  }
  function end(tag){
    if(!active)return;
    gl.endQuery(ext.TIME_ELAPSED_EXT);
    pending.push({handle:active,tag});active=null;
  }
  return {begin,end,clear,supported:!!ext,get pending(){return pending.length}};
};

// Detailed frame rows are opt-in. CPU durations include JS + driver calls.
Apt.frameMeter = (gl, now=()=>performance.now(),shared=null) => {
  const frames=[],gpu=[];
  const capacity=180;
  let row,start,last,index=0;
  const push=(list,value,n)=>{list.push(value);if(list.length>n)list.shift()};
  function receive(ms){
    if(ms===null)gpu.length=0;
    else push(gpu,ms,45);
  }
  const timer=shared||Apt.gpuTimer(gl,receive);
  function clear(){
    timer.clear();
    frames.length=gpu.length=0;index=0;row=null;
  }
  function begin(dt){
    if(!shared&&(index++%4)===0)timer.begin();
    row={frame:dt*1000,life:0,character:0,render:0};
    start=last=now();
  }
  function mark(stage){
    const t=now();
    row[stage]=t-last;
    last=t;
  }
  function end(){
    row.cpu=now()-start;
    if(!shared)timer.end();
    if(row.frame>0)push(frames,row,capacity);
    row=null;
  }
  const mean=a=>a.length?a.reduce((t,n)=>t+n,0)/a.length:null;
  function report(){
    const values=name=>frames.map(f=>f[name]);
    const avg=name=>mean(values(name));
    const p95=name=>values(name).sort((a,b)=>a-b)[Math.ceil(frames.length*.95)-1]??null;
    return {n:frames.length,fps:frames.length?1000/avg('frame'):0,frameP95:p95('frame'),
      cpu:avg('cpu'),cpuP95:p95('cpu'),life:avg('life'),character:avg('character'),render:avg('render'),
      gpu:mean(gpu),gpuSamples:gpu.length,gpuSupported:timer.supported};
  }
  return {begin,mark,end,clear,receive,report};
};
