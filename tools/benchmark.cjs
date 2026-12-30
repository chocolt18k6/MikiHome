'use strict';
// Real WebGL frames from the packaged app or --source. Script settings through normal UI events in a
// temporary profile. Keep this separate from the deterministic screenshot test.
const {profile,launch,buildInfo}=require('./windows.cjs');
const {root}=require('./project.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {setTimeout:delay}=require('node:timers/promises');
const args=process.argv.slice(2),source=args.includes('--source');
const fullHD=args.includes('--1080p');
const selection=args.filter(arg=>arg!=='--source'&&arg!=='--1080p');
const reports=path.join(root,'reports',source?'source':'');
const scenes=[
  ['sun','ultra','60','12:00','sun','dine','kitchen'],
  ['rain','ultra','60','20:30','heavyRain','window','kitchen'],
  ['rain-high','high','60','20:30','heavyRain','window','kitchen'],
  ['rain-standard','standard','60','20:30','heavyRain','window','kitchen'],
  ['rain-eco','eco','60','20:30','heavyRain','window','kitchen'],
  ['snow','ultra','60','17:30','heavySnow','sillRead','studio'],
  ['close','ultra','60','13:30','sun','sofaDrape','cut'],
  ['fireworks','ultra','60','20:15','sun','fire-test','sky'],
  ['desk','ultra','60','14:00','sun','deskPC','sill'],
  ['tv','ultra','60','21:10','sun','sofaFilmSide','sofa'],
  ['night','ultra','60','20:30','sun','window','kitchen'],
  ['walk','ultra','60','12:15','sun','stroll','living'],
  ['limit30','standard','30','13:30','sun','setTea','cut'],
  ['limit24','eco','24','13:30','sun','setTea','cut'],
  ['idle','auto','auto','01:30','sun','sleep','bed']
];
const seconds=Number(process.env.MIKI_SAMPLE_SECONDS||7);
async function run(){
  for(const name of selection)assert(scenes.some(([id])=>name===id),'Unknown benchmark scene '+name);
  const build=buildInfo(source);
  fs.mkdirSync(reports,{recursive:true});
  const {app,page,errors}=await launch(profile(),false,{sample:true,source});
  try{
    const info=await app.evaluate(({app})=>({gpu:app.getGPUFeatureStatus().webgl,chrome:process.versions.chrome}));
    if(fullHD){
      // Electron sizes the content in device-independent pixels.
      const dpr=await page.evaluate(()=>devicePixelRatio);
      await app.evaluate(({BrowserWindow},ratio)=>{
        BrowserWindow.getAllWindows()[0].setContentSize(Math.round(1920/ratio),Math.round(1080/ratio));
      },dpr);
      await delay(450);
    }
    Object.assign(info,await page.evaluate(()=>{
      const gl=document.getElementById('scene').getContext('webgl2');
      const debug=gl.getExtension('WEBGL_debug_renderer_info');
      return {renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,
        dpr:devicePixelRatio,windowPixels:[innerWidth,innerHeight].map(x=>Math.round(x*devicePixelRatio))};
    }));
    if(fullHD)assert(info.windowPixels.every((x,i)=>Math.abs(x-[1920,1080][i])<=2),
      'Window size was constrained by the display: '+info.windowPixels.join('x'));
    const summary={build,info,seconds,results:{}};
    console.log(info);
    await page.evaluate(()=>{
      const el=id=>document.getElementById(id);
      el('debug').click();
      el('angles').value='daily';el('angles').dispatchEvent(new Event('change'));
      el('pause').click();
      el('approach').checked=false;
      el('frame-monitor').click();
    });
    for(const scene of scenes){
      const [name,profile,fps]=scene;
      if(selection.length&&!selection.includes(name))continue;
      await page.evaluate(([,quality,fps,at,weather,id,camera])=>{
        const el=id=>document.getElementById(id);
        const set=(id,v)=>{const field=el(id);field.value=v;field.dispatchEvent(new Event('change'))};
        set('quality-profile',quality);set('frame-rate',fps);set('sky',weather);
        el('seek').value=at;el('go').click();
        if(camera==='cut')document.querySelector('.cuts button[value="'+id+'"]').click();
        else if(camera==='sky')el(id).click();
        else {
          document.querySelector('[data-pane="clips"] button[value="'+id+'"]').click();
          document.querySelector('[data-view="'+camera+'"]').click();
        }
      },scene);
      await delay(name==='idle'?7600:3550);
      await page.evaluate(()=>{const b=document.getElementById('frame-monitor');b.click();b.click()});
      await delay(seconds*1000);
      const stats=await page.evaluate(()=>Apt.frameStats());
      assert.equal(stats.quality,profile);
      if(fps!=='auto')assert.equal(stats.limit,+fps);
      assert(stats.n>=3&&stats.fps>1.5&&stats.frameP95>0,'Insufficient frames. Check compositor throttling.');
      if(name==='idle')assert.equal(stats.limit,20);
      stats.workingSetMiB=await app.evaluate(({app})=>Math.round(app.getAppMetrics().reduce((a,v)=>a+v.memory.workingSetSize,0)/1024));
      summary.results[name]=stats;
      console.log(name,stats.resolution.join('x'),'FPS',stats.fps.toFixed(1),'p95',stats.frameP95.toFixed(1),
        'CPU',stats.cpu.toFixed(2),'GPU',stats.gpu?.toFixed(2)??'n/a','WS',stats.workingSetMiB,'MiB');
      fs.writeFileSync(path.join(reports,'performance.json'),JSON.stringify(summary,null,2)+'\n');
      if(['sun','snow','rain','limit24','fireworks'].includes(name))
        await page.screenshot({path:path.join(reports,'metrics-'+name+'.png'),scale:'css'});
    }
    assert.deepEqual(errors,[]);
  }finally{await app.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
