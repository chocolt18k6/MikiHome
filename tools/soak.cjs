'use strict';
// A bounded renderer soak, switching activities, MSAA/size, weather and
// souvenir geometry in a private desktop session. Does not accelerate time.
const {launch,profile,buildInfo}=require('./windows.cjs');
const {root}=require('./project.cjs');
const {setTimeout:delay}=require('node:timers/promises');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const script=[
  ['dine','sun','ultra','12:00','kitchen'],
  ['sofaBook','heavyRain','standard','20:45','living'],
  ['sillView','heavySnow','eco','14:00','studio'],
  ['travelBoard','cloud','high','11:00','cut'],
  ['sofaDrape','sun','standard','16:45','cut'],
  ['window','heavyRain','ultra','21:00','kitchen']
];
const source=process.argv.includes('--source');
const args=process.argv.slice(2).filter(arg=>arg!=='--source');
const loops=Number(args[0]||3),seconds=Number(args[1]||20);
assert(Number.isInteger(loops)&&loops>=1&&loops<=60&&seconds>=5&&seconds<=600);
async function run(){
  const file=path.join(root,'reports',source?'source':'','soak.json');
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const build=buildInfo(source);
  const {app,page,errors}=await launch(profile(),false,{sample:true,source});
  const samples=[];
  const summary={build,loops,seconds,samples};
  try{
    await page.evaluate(()=>{
      const el=id=>document.getElementById(id);
      el('debug').click();el('frame-monitor').click();
      const set=(id,v)=>{const s=el(id);s.value=v;s.dispatchEvent(new Event('change'))};
      set('angles','daily');set('frame-rate','30');el('approach').checked=false;
      window.qaScene=([activity,weather,quality,at,view],loop)=>{
        set('quality-profile',quality);set('sky',weather);
        el('seek').value=at;el('go').click();
        if(view==='cut'){
          if(activity==='travelBoard')set('destination',['shiba','gate','crossing'][loop%3]);
          document.querySelector('.cuts button[value="'+activity+'"]').click();
        }else{
          document.querySelector('#catalog button[value="'+activity+'"]').click();
          document.querySelector('[data-view="'+view+'"]').click();
        }
      };
    });
    const start=Date.now();
    for(let i=0;i<loops;i++){
      for(const scene of script){
        await page.evaluate(([scene,i])=>window.qaScene(scene,i),[scene,i]);
        await delay(seconds*1000);
        const stats=await page.evaluate(()=>{
          const gl=document.getElementById('scene').getContext('webgl2');
          return {...Apt.frameStats(),contextLost:gl.isContextLost(),glError:gl.getError(),
            heapMiB:Math.round((performance.memory?.usedJSHeapSize||0)/1048576)};
        });
        const workingSetMiB=await app.evaluate(({app})=>Math.round(app.getAppMetrics()
          .reduce((a,item)=>a+item.memory.workingSetSize,0)/1024));
        const elapsed=(Date.now()-start)/1000;
        samples.push({elapsed,loop:i+1,scene:scene[0],workingSetMiB,...stats});
        fs.writeFileSync(file,JSON.stringify(summary,null,2)+'\n');
        assert(!stats.contextLost&&stats.glError===0,'Unexpected WebGL status '+stats.glError);
        assert(!stats.hidden&&stats.n>=5&&stats.fps>1.5,'Frame loop stalled');
        assert.equal(stats.level,scene[2]);
        assert.deepEqual(errors,[]);
        console.log(i+1,scene[0],Math.round(elapsed)+'s',stats.fps.toFixed(1)+' FPS',workingSetMiB+' MiB');
      }
    }
  }finally{await app.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
