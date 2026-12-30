'use strict';
// Record the actual skin palette *after* stepping, contact, IK and blending.
// Measurements are local bone orientation and room-space position. A quick
// movement may be intentional. Use review.cjs clips to inspect each peak.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {read}=require('./project.cjs');
function measure(id){
  const {home,time,hero,miki,dress,choices,canvas}=window.checkMotion;
  const {life}=home,{slotOf,skinOrder,reset}=miki.inspect;
  const dt=1/30,stages={};
  const view=Apt.fixedView(Apt.views[0],canvas.width/canvas.height);
  const joints=['Hips','UpperChest','Head',...['L','R'].flatMap(s=>
    ['UpperArm','Forearm','Hand','Thumb2','Index3','Middle3','Thigh','Shin','Foot'].map(name=>name+'.'+s))];
  const bones=joints.map(name=>{
    const index=slotOf(name)*16,[,,...bind]=skinOrder.find(([i])=>i===index)||[];
    if(index<0||bind.length!==3)throw Error('Missing joint '+name);
    return {name,index,bind};
  });
  time.set(21000*1440+802);time.setWeather('sun');time.paused=true;
  life.seconds=0;life.debug=true;home.setTracePreview(true);
  reset();home.preview(id,true);
  const round=x=>Math.round(x*100)/100;
  const magnitude=v=>Math.hypot(...v)*1000;
  const angle=(a,b)=>{
    let trace=0;
    for(const i of [0,4,8])trace+=a[i]*b[i]+a[i+1]*b[i+1]+a[i+2]*b[i+2];
    return Math.acos(Apt.clamp((trace-1)/2,-1,1))*180/Math.PI;
  };
  let prev={},leaving=false,frames=0;
  for(let f=0;f<1800;f++){
    const travel=home.advance(dt/2)+home.advance(dt/2);
    if(life.scene.id!==id)break;
    dress(choices);
    miki.update(dt,travel,hero,view);
    const {upload,actor}=miki.inspect;
    if(life.hidden){prev={};continue}
    const stage=['seat','rise'].includes(life.phase)?hero.action:life.phase;
    const sample=stages[stage]??={};
    const now={};
    function track(key,p,m){
      const last=prev[key],d=last&&Apt.sub(p,last.p);
      now[key]={p,m,d};
      if(!last)return;
      const record=(k,v)=>{
        if(!Number.isFinite(v))throw Error([id,stage,key,k,f].join('/'));
        if(v>(sample[k]?.[0]||0))sample[k]=[round(v),key,round(life.age),round(life.weight),round(f*dt)];
      };
      record('speed',magnitude(d));
      if(last.d)record('shock',magnitude(Apt.sub(d,last.d)));
      if(m)record('angle',angle(m,last.m));
    }
    for(const {name,index,bind} of bones){
      const m=upload.slice(index,index+16);
      track(name,Apt.transform(actor,Apt.transform(m,bind)),m);
    }
    // Folded fabric ends and bag handles occur in pairs. Keep the two
    // instances distinct instead of measuring the gap between them.
    const counts=new Map();
    for(const {id:prop,model} of life.props){
      const i=counts.get(prop)||0;
      counts.set(prop,i+1);
      track('@'+prop+(i?'#'+i:''),[model[12],model[13],model[14]]);
    }
    frames++;prev=now;
    if(stage==='placed'||leaving&&stage==='walk')break;
    if(!leaving&&stage==='stay'&&life.age>=18){
      time.set(21001*1440+(id==='sleep'?710:370));home.resume();leaving=true;
    }
  }
  return {frames,stages};
}
module.exports=async (page,url,out,ids)=>{
  const src=read('src/character/miki.js').replace('return {cloth,update,portrait,',
    'return {inspect:{slotOf,skinOrder,reset(){elapsed=idleTime=0},get upload(){return upload},get actor(){return actor}},cloth,update,portrait,');
  await page.route('**/src/character/miki.js',route=>route.fulfill({contentType:'text/javascript',body:src}));
  await page.goto(url+'companion.html?offline');
  await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:120,timeout:45000});
  const log={},coverage={};
  const catalog=await page.evaluate(()=>Object.keys(Apt.activities));
  if(!ids.length)ids=catalog;
  assert(ids.length&&new Set(ids).size===ids.length,'Expected distinct activity IDs');
  for(const id of ids)assert(catalog.includes(id),'Unknown activity '+id);
  let total=0;
  for(const id of ids){
    const {frames,stages}=await page.evaluate(measure,id);
    assert(frames>1&&Object.values(stages).some(t=>t.angle?.[0]>0),'No visible motion in '+id);
    total+=frames;
    coverage[id]=frames;
    log[id]=stages;
    fs.writeFileSync(path.join(out,'motion.json'),JSON.stringify(log,null,2)+'\n');
    console.log(id,frames);
  }
  fs.writeFileSync(path.join(out,'coverage.json'),JSON.stringify({fps:30,total,frames:coverage},null,2)+'\n');
  console.log(ids.length,'scenes,',total,'visible frames at 30 fps');
};
