'use strict';
const {launch,profile}=require('./windows.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {root}=require('./project.cjs');
const source=process.argv.includes('--source');
const reports=path.join(root,'reports',source?'source':'');
fs.mkdirSync(reports,{recursive:true});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function checkSettings(app,page){
  const waitUntil=fn=>page.waitForFunction(fn,null,{polling:80,timeout:15000});
  await page.locator('#open').click();
  await page.locator('#duration button[value="120"]').click();
  const entries=await page.locator('#quality-profile option').evaluateAll(list=>list.map(o=>o.value));
  assert.deepEqual(entries,['auto','eco','standard','high','ultra']);
  await page.locator('#quality-profile').selectOption('eco');
  await page.locator('#frame-rate').selectOption('24');
  await waitUntil(()=>Apt.frameStats().level==='eco'&&Apt.frameStats().limit===24);
  assert.equal(await page.evaluate(()=>Apt.frameStats().samples),0);
  await page.screenshot({path:path.join(reports,'win-settings.png'),scale:'css'});
  await page.keyboard.press('F3');
  await waitUntil(()=>Apt.frameStats().n>=16);
  assert(await page.locator('#frame-report').isVisible());
  await page.keyboard.press('F3');
  await waitUntil(()=>!Apt.frameStats().monitoring);
  await page.locator('#dismiss').click();
  await page.locator('#focus-clock').click();
  await page.locator('#focus-start').click();
  await page.locator('#focus-clock').waitFor({state:'visible'});
  await waitUntil(()=>!!Apt.soundBank);
  const remain=()=>page.evaluate(()=>document.getElementById('focus-left').textContent.split(':')
    .reduce((s,x)=>60*s+Number(x),0));
  const before=await remain();
  await page.keyboard.press('F3');
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].minimize());
  await waitUntil(()=>Apt.windowState.hidden);
  await wait(2250);
  assert.equal(await page.evaluate(()=>Apt.frameStats().n),0,'No new frames while minimized');
  await app.evaluate(({BrowserWindow})=>{
    const w=BrowserWindow.getAllWindows()[0];
    w.restore();w.showInactive();
  });
  await waitUntil(()=>!Apt.windowState.hidden&&Apt.frameStats().n>1);
  assert(before-await remain()>=2,'Real focus timer must include hidden time');
  await page.keyboard.press('F3');
  await page.locator('#focus-clock').click();
  await page.locator('#focus-pause').click();
  await page.locator('#focus-end').click();
  await page.locator('#focus-panel').waitFor({state:'hidden'});
  const previous=await page.evaluate(()=>Apt.frameStats().resolution[0]);
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(880,550));
  await page.waitForFunction(n=>Apt.frameStats().resolution[0]!==n,previous);
  await page.keyboard.press('F11');
  // The native size can settle a frame before fullscreenchange updates the label.
  await waitUntil(()=>document.fullscreenElement&&innerWidth>884&&
    document.getElementById('fullscreen').getAttribute('aria-label')==='退出全屏');
  await page.keyboard.press('F11');
  await waitUntil(()=>!document.fullscreenElement&&innerWidth<=884&&
    document.getElementById('fullscreen').getAttribute('aria-label')==='进入全屏');
  console.log('Audio bank, quality, F3, focus catch-up, resize and fullscreen passed.');
}
async function smoke(){
  const data=profile();
  for(const phase of ['companion','restart','walk']){
    const {app,page,info,errors}=await launch(data,phase==='walk',{source});
    try{
      const status=await page.evaluate(async()=>{
        const c=document.getElementById('scene');
        const ctx=c.getContext('webgl2');
        const denied=await fetch('desktop/main.cjs');
        return {title:document.title,url:location.href,size:[c.width,c.height],gl:!!ctx&&!ctx.isContextLost(),
          node:typeof require,denied:denied.status,hidden:document.hidden};
      });
      console.log(phase,info.name,status);
      assert.equal(info.name,'MikiHome');
      assert.equal(status.title,phase==='walk'?'MikiHome · 公寓漫游':'MikiHome');
      assert(await page.evaluate(async()=>{
        const icon=await fetch(document.querySelector('link[rel="icon"]').href);
        const portrait=document.querySelector('#loading .home-icon');
        await portrait.decode();
        return icon.ok && icon.headers.get('content-type')==='image/x-icon' && portrait.naturalWidth===256;
      }));
      assert.equal(status.node,'undefined');
      assert(status.gl&&!status.hidden);assert.equal(status.denied,404);
      const shot=await page.screenshot({path:path.join(reports,'win-'+phase+'.png'),timeout:20000});
      assert(shot.length>48000);
      if(phase==='companion'){
        await checkSettings(app,page);
      }else if(phase==='restart'){
        assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('miki.home.v1')).duration),120);
        const state=await page.evaluate(()=>Apt.frameStats());
        assert.equal(state.level,'eco');assert.equal(state.limit,24);
        assert(!state.monitoring);
      }else{
        await page.locator('#timePicker').click();
        assert.equal(await page.locator('#frame-rate').inputValue(),'24');
        await page.locator('#frame-rate').selectOption('60');
        await page.locator('#quality-profile').selectOption('high');
        await page.waitForFunction(()=>Apt.frameStats().level==='high'&&Apt.frameStats().limit===60);
        const high=await page.evaluate(()=>Apt.frameStats());
        await page.locator('#quality-profile').selectOption('ultra');
        await page.waitForFunction(()=>Apt.frameStats().level==='ultra'&&Apt.frameStats().limit===60);
        const ultra=await page.evaluate(()=>Apt.frameStats());
        assert.deepEqual(ultra.resolution,high.resolution);
        assert(ultra.samples>=high.samples);
        await page.locator('#pauseTime').click();
        await page.screenshot({path:path.join(reports,'win-walk-settings.png'),scale:'css'});
      }
      assert.deepEqual(errors,[]);
    }finally{await app.close()}
  }
}
smoke().catch(e=>{console.error(e);process.exitCode=1});
