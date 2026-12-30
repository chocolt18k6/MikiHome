'use strict';
// Deterministic, isolated screenshot fixtures. Only the test page gets a fake
// date and controlled RAF. Both entry points render their normal WebGL frames.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright-core');
const {root}=require('./project.cjs');
const args=process.argv.slice(2);
const option=(key,fallback)=>args.includes(key)?args[args.indexOf(key)+1]:fallback;
const project=path.resolve(option('--project',root));
const report=path.resolve(option('--output','reports/visual'));
const reference=option('--compare',null);

function deterministic(){
  const SystemDate=Date;
  const start=Date.parse('2026-06-18T05:30:00Z');
  let now=500,queue=[],seed=1066;
  window.Date=class extends SystemDate{
    constructor(...args){super(...(args.length?args:[start+now]))}
    static now(){return start+now}
  };
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  Object.defineProperty(navigator,'onLine',{value:false});
  performance.now=()=>now;
  window.requestAnimationFrame=fn=>queue.push(fn);
  window.stepFrame=()=>{
    now+=1000/30;
    for(const fn of queue.splice(0))fn(now);
  };
  localStorage.setItem('miki.home.life.v1',JSON.stringify({v:1,seed:1066,traces:{},memories:{}}));
}
async function capture(page,kind,view) {
  const png=await page.evaluate(({kind,view})=>{
    const el=id=>document.getElementById(id);
    if(kind==='view')document.querySelector('[data-view="'+view+'"]').click();
    if(kind==='cut') {
      if(!el('debug').checked)el('debug').click();
      if(view==='poster'){
        el('poster').value='blue';
        if(el('poster').value!=='blue')throw Error('Missing blue poster');
        el('try-poster').click();
      }else document.querySelector('.cuts button[value="'+view+'"]').click();
    }
    if(kind==='sky')el(view).click();
    stepFrame();stepFrame();
    const canvas=el('scene'),gl=canvas.getContext('webgl2');
    if(!gl||gl.isContextLost())throw Error('WebGL context lost');
    return canvas.toDataURL().split(',')[1];
  },{kind,view});
  const data=Buffer.from(png,'base64'),name=kind+'-'+view+'.png';
  assert.ok(data.length>48000,'Unexpected blank frame '+name+' ('+data.length+')');
  fs.writeFileSync(path.join(report,name),data);
  if(reference){
    const existing=fs.readFileSync(path.join(reference,name));
    if(!data.equals(existing)){
      const difference=await page.evaluate(async urls=>{
        const images=await Promise.all(urls.map(async url=>{
          const image=new Image();image.src='data:image/png;base64,'+url;await image.decode();
          const c=document.createElement('canvas'),ctx=c.getContext('2d');
          c.width=image.width;c.height=image.height;ctx.drawImage(image,0,0);
          return ctx.getImageData(0,0,c.width,c.height).data;
        }));
        const [a,b]=images;
        if(a.length!==b.length)return {sizeMismatch:true};
        let changed=0,total=0,exactDifferences=0,peak=0;
        for(let i=0;i<a.length;i+=4){
          const d=Math.max(...[0,1,2].map(j=>Math.abs(a[i+j]-b[i+j])));
          if(d>8)changed++;
          if(d)exactDifferences++;
          peak=Math.max(peak,d);total+=d;
        }
        return {changed:changed*4/a.length,mean:total*4/a.length,exactDifferences,peak};
      },[existing.toString('base64'),png]);
      console.log(name,difference);
      if(!(difference.changed<=.002&&difference.mean<=.3))process.exitCode=1;
    }else console.log(name,'identical');
  }else console.log(name,data.length);
}
async function checkDebugPanel(page){
  const state=await page.evaluate(()=>{
    const el=id=>document.getElementById(id);
    const read=()=>[el('panel').open,el('debug').checked,el('scene').classList.contains('free'),
      el('sections').querySelector('[aria-pressed="true"]').dataset.tab];
    el('open').click();
    const normal=read();
    el('debug').click();
    const entered=read();
    el('sections').querySelector('[data-tab="clips"]').click();
    const clips=read();
    const options=el('poster');
    const menu=[options.options.length,!!el('try-poster'),
      !!el('catalog').querySelector('button[value="deskChat"]'),
      !!el('catalog').querySelector('button[value="changePoster"]')];
    el('dismiss').click();
    const free=read();
    el('debug-badge').click();
    el('debug').click();
    const exited=read();
    el('dismiss').click();
    return {normal,entered,clips,free,exited,menu};
  });
  assert.deepEqual(state,{
    normal:[true,false,false,'general'], entered:[true,true,true,'environment'],
    clips:[true,true,true,'clips'],free:[false,true,true,'clips'],exited:[true,false,false,'general'],
    menu:[Object.keys(await page.evaluate(()=>Apt.posters)).length+2,true,true,true]
  });
}
// The real keyboard and pointer handlers must agree with the selected
// camera. Observe the camera passed to the renderer only in this fixture.
async function checkHomeHud(page){
  const click=id=>page.evaluate(id=>document.getElementById(id).click(),id);
  const press=key=>page.keyboard.press(key);
  await page.evaluate(()=>{
    const fixed=Apt.fixedView;
    Apt.fixedView=(view,aspect)=>{
      window.framing={eye:view.eye,aim:view.aim};
      return fixed(view,aspect);
    };
  });
  const camera=()=>page.evaluate(()=>{stepFrame();stepFrame();return window.framing});
  const drag=async()=>{
    await page.mouse.move(430,250);await page.mouse.down();
    await page.mouse.move(540,212,{steps:3});await page.mouse.up();
  };
  await drag();
  const daily=await camera();
  await click('open');await click('debug');await click('dismiss');
  await press('f');
  assert.equal(await page.locator('#scene[data-look]').count(),1);
  const initial=await camera();
  await drag();const turned=await camera();
  assert.deepEqual(turned.eye,initial.eye);assert.notDeepEqual(turned.aim,initial.aim);
  await press('r');assert.deepEqual(await camera(),initial);
  await press('Shift+ArrowLeft');assert.notDeepEqual((await camera()).aim,initial.aim);
  await page.mouse.dblclick(400,220);assert.deepEqual(await camera(),initial);
  await click('debug-badge');await click('debug');await click('dismiss');
  assert.deepEqual(await camera(),daily,'inspection must preserve the daily angle');

  const state=()=>page.evaluate(()=>{
    const el=id=>document.getElementById(id);
    return [el('panel').open,el('focus-panel').open,el('focus-clock').hasAttribute('data-active'),
      el('focus-left').textContent,el('focus-clock').hasAttribute('data-paused')];
  });
  assert.equal(await page.locator('#panel #focus-ready,#focus-set').count(),0);
  await click('current');await click('focus-clock');
  assert.deepEqual(await state(),[false,true,false,'专注',false]);
  assert.ok(await page.locator('#views').isHidden());
  await press('ArrowRight');
  assert.equal(await page.locator('#focus-length input:checked').getAttribute('value'),'45');
  await press('Escape');assert.deepEqual(await state(),[false,false,false,'专注',false]);
  await click('focus-clock');await click('focus-start');
  assert.deepEqual(await state(),[false,false,true,'45:00',false]);
  await click('focus-clock');await click('focus-pause');
  assert.deepEqual(await state(),[false,true,true,'45:00',true]);
  await click('focus-close');await click('focus-clock');await click('focus-pause');
  await click('focus-end');assert.deepEqual(await state(),[false,false,false,'专注',false]);
  const fade=await page.evaluate(()=>{
    const node=document.getElementById('notice'),notes=Apt.homeNotices(node);
    const first={line:'我去窗边看会儿书。',at:0},second={line:'我去洗把脸。',at:1};
    notes.departure(first,0);
    const previous=node.getAnimations()[0];
    notes.departure(first,.01);
    const same=node.getAnimations()[0]===previous;
    notes.departure(second,1);
    previous.onfinish();
    const active=node.getAnimations()[0];
    active.pause();
    const line=node.textContent.trim(),count=node.getAnimations().length;
    const opacity=[900,3800,5550,7000].map(t=>{
      active.currentTime=t;
      return +getComputedStyle(node).opacity;
    });
    active.onfinish();
    const hidden=node.hidden;
    notes.departure(first,18);
    return {line,count,same,opacity,hidden,stale:!node.hidden};
  });
  assert.equal(fade.line,'我去洗把脸。');
  assert.equal(fade.count,1);
  assert.ok(fade.same&&fade.hidden&&!fade.stale);
  const [a,b,c,d]=fade.opacity;
  assert.ok(a>.99&&b>.98&&c>.27&&c<.63&&d<.02,JSON.stringify(fade));
  console.log('Fixed camera rotation, restore, single fading note and independent focus controls passed.');
}
async function run(){
  fs.mkdirSync(report,{recursive:true});
  if(reference)assert.notEqual(fs.realpathSync(report),fs.realpathSync(reference),'Output would overwrite the reference frames');
  const server=spawn(process.execPath,[path.join(project,'serve.cjs'),'0','--companion'],
    {cwd:project,windowsHide:true,stdio:['ignore','pipe','inherit']});
  let browser;
  try{
    const url=await new Promise((resolve,reject)=>{
      server.once('exit',code=>reject(Error('Server exited '+code)));
      server.stdout.once('data',msg=>resolve(msg.toString().match(/http:\/\/127\.0\.0\.1:\d+\/demo-apartment\//)[0]));
    });
    browser=await chromium.launch({channel:option('--channel','chrome'),headless:true,
      args:['--mute-audio','--enable-unsafe-swiftshader']});
    for(const entry of ['companion','index']){
      const page=await browser.newPage({viewport:{width:960,height:540},timezoneId:'Asia/Tokyo'});
      const errors=[];
      page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
      page.on('console',m=>{if(m.type()==='error')console.error(m.text())});
      await page.addInitScript(deterministic);
      await page.goto(url+entry+'.html');
      await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:120,timeout:60000});
      if(entry==='companion'){
        for(const v of ['kitchen','sofa','living','studio','sill','bed'])await capture(page,'view',v);
        await checkDebugPanel(page);
        for(const v of ['seated','sofaDrape','dress','setTea','chat','poster'])await capture(page,'cut',v);
        for(const v of ['bow-test','fire-test'])await capture(page,'sky',v);
        if(project===root){
          await page.reload();
          await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:120,timeout:60000});
          await checkHomeHud(page);
        }
      }else await capture(page,'walk','start');
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{
    await browser?.close();
    server.kill();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1});
