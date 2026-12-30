'use strict';
// Real UI round trip. This script only ever opens a fresh browser profile
// and a fresh Electron profile. The seed, photos and scores below are fixtures.
const {chromium}=require('playwright-core');
const {profile,launch}=require('./windows.cjs');
const {spawn}=require('node:child_process');
const {root}=require('./project.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=path.join(root,'reports');
const source=path.join(out,'from-browser.json'),answer=path.join(out,'from-desktop.json');
const click=(page,id)=>page.locator(id).click({timeout:15000});
async function records(page){
  await click(page,'#open');
  await click(page,'[data-tab="daily"]');
  await page.locator('#export-record').scrollIntoViewIfNeeded();
}
async function ready(page){
  await page.waitForFunction(()=>document.getElementById('loading')?.hidden,null,{timeout:60000});
}
async function accept(page){
  const done=page.waitForEvent('domcontentloaded',{timeout:30000});
  await click(page,'#confirm-import');
  await done;await ready(page);
}
const record=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('miki.home.life.v1')));
async function run(){
  const proc=spawn(process.execPath,[path.join(root,'serve.cjs'),'0','--companion'],{cwd:root,windowsHide:true});
  let app,browser;
  try{
    const url=await new Promise((resolve,reject)=>{
      proc.once('exit',code=>reject(Error('Server exited '+code)));
      proc.stdout.once('data',chunk=>resolve(chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+\/demo-apartment\/companion.html/)[0]));
    });
    const data=profile();
    browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
    const web=await browser.newPage({viewport:{width:960,height:600}});
    await web.addInitScript(()=>{
      if(localStorage.getItem('miki.home.life.v1'))return;
      localStorage.setItem('miki.home.life.v1',JSON.stringify({v:1,seed:3072,traces:{},
        memories:{best:43,volume:1,spread:7,outings:[[29123456,'shiba',90,0,1,901]],pinnedTrips:['shiba']}}));
      localStorage.setItem('miki.home.v1',JSON.stringify({duration:240,daily:{hair:'bun'},sound:{enabled:false}}));
    });
    await web.goto(url+'?offline');await ready(web);
    await records(web);
    const download=web.waitForEvent('download');
    await click(web,'#export-record');
    const saved=await download;
    assert.match(saved.suggestedFilename(),/^MikiHome-[0-9T-]+\.json$/);
    await saved.saveAs(source);
    assert.equal(JSON.parse(fs.readFileSync(source)).life.memories.best,43);
    console.log('Browser export verified.');
    const desktop=await launch(data);app=desktop.app;
    const {page,errors}=desktop;
    const original=await record(page);
    await records(page);
    await page.locator('#import-file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{')});
    await page.waitForFunction(()=>document.querySelector('#archive-status').textContent.includes('无效'));
    assert.equal((await record(page)).seed,original.seed);
    await page.locator('#import-file').setInputFiles(source);
    await page.locator('#confirm-import').waitFor({state:'visible'});
    await page.locator('#confirm-import').scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(out,'win-import.png')});
    await accept(page);
    const restored=await record(page);
    assert.equal(restored.seed,3072);assert.equal(restored.memories.best,43);
    assert.deepEqual(restored.memories.pinnedTrips,['shiba']);
    const prefs=await page.evaluate(()=>JSON.parse(localStorage.getItem('miki.home.v1')));
    assert.equal(prefs.daily.hair,'bun');assert.equal(prefs.duration,240);
    const triangles=await page.evaluate(async()=>new Promise((resolve,reject)=>{
      const w=new Worker('src/memories/travel-worker.js');
      w.onerror=e=>reject(Error(e.message));
      w.onmessage=e=>{resolve(e.data.mesh.indices.length/3);w.terminate()};
      w.postMessage({key:'fixture',shot:Apt.tripPair([29123456,'shiba',90,0,1,901])[0]});
    }));
    assert(triangles>50);
    console.log('Desktop import, rejected invalid input and in-package Worker passed.',triangles,'triangles');
    await records(page);
    await app.evaluate(({app,session},file)=>{
      app.qaDownload=new Promise(resolve=>{
        const timer=setTimeout(()=>resolve('timeout'),15000);
        session.defaultSession.once('will-download',(_,item)=>{
          item.setSavePath(file);
          item.once('done',(_,state)=>{clearTimeout(timer);resolve(state)});
        });
      });
    },answer);
    await click(page,'#export-record');
    assert.equal(await app.evaluate(({app})=>app.qaDownload),'completed');
    assert.equal(JSON.parse(fs.readFileSync(answer)).life.memories.best,43);
    await click(page,'#restore-record');
    await accept(page);
    assert.equal((await record(page)).seed,original.seed);
    assert.deepEqual(errors,[]);
    await app.close();app=null;
    await web.locator('#import-file').setInputFiles(answer);
    await accept(web);
    assert.deepEqual((await record(web)).memories.pinnedTrips,['shiba']);
    console.log('Desktop export, undo and browser reimport passed.');
  }finally{
    await app?.close();await browser?.close();proc.kill();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
