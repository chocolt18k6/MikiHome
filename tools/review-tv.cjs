'use strict';
// Exercise the real Canvas renderer in an offline, isolated browser. Optionally
// pipe an unlabelled, silent reel to FFmpeg without writing thousands of files.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const assert=require('node:assert/strict'),{once}=require('node:events');
const {chromium}=require('playwright-core');
const {root,source,entries,read}=require('./project.cjs');
const ids=process.argv.slice(2);
const video=process.env.REVIEW_TV,ffmpeg=process.env.FFMPEG||'ffmpeg';

async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  let encoder,done;
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    const shows=entries['companion.html'].filter(f=>f.startsWith('src/activities/tv/'));
    const code=[source('geometry'),source('home-moments'),source('home-items'),...shows.map(read)];
    await page.addScriptTag({content:code.join('\n')});
    const lineup=await page.evaluate(()=>{
      window.tune=Apt.television();
      return Object.keys(Apt.programmes);
    });
    assert.deepEqual(errors,[]);
    for(const id of ids)assert.ok(lineup.includes(id),'Unknown programme '+id);
    if(video){
      const dest=path.resolve(root,video);
      if(path.extname(dest)!=='.mp4')throw Error('REVIEW_TV should name a new .mp4 file');
      if(fs.existsSync(dest))throw Error(dest+' already exists');
      fs.mkdirSync(path.dirname(dest),{recursive:true});
      encoder=spawn(ffmpeg,['-nostdin','-hide_banner','-loglevel','error','-n','-f','image2pipe',
        '-framerate','20','-c:v','png','-i','pipe:0','-vf','scale=out_range=tv:out_color_matrix=bt709',
        '-an','-c:v','libx264','-preset','fast','-threads','3','-crf','15','-pix_fmt','yuv420p',
        '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',dest],
        {windowsHide:true,stdio:['pipe','ignore','inherit']});
      await once(encoder,'spawn');
      done=once(encoder,'exit');
      encoder.stdin.on('error',e=>errors.push(e.message));
      await page.exposeFunction('record',async data=>{
        if(encoder.stdin.destroyed)throw Error('FFmpeg closed the stream');
        if(!encoder.stdin.write(Buffer.from(data,'base64')))await once(encoder.stdin,'drain');
      });
    }
    for(const name of ids.length?ids:lineup){
      const stats=await page.evaluate(async name=>{
        const life={programme:name,repeatTV:true,airTime:0};
        const start=performance.now(),length=Apt.programmes[name].length;
        const probe=document.createElement('canvas');
        probe.width=48;probe.height=27;
        const ctx=probe.getContext('2d',{willReadFrequently:true});
        const frames=new Set();let last=null,draws=0;
        for(let i=0;i<length*20;i++){
          life.airTime=(i+.001)/20;
          const sheet=window.tune(life);
          if(sheet){
            if(sheet.width!==640||sheet.height!==360)throw Error(name+' changed TV size');
            if(window.tune(life))throw Error(name+' uploaded a duplicate frame');
            draws++;last=sheet;
          }else if(name!=='plane')throw Error(name+' missed frame '+i);
          if(window.record)await window.record(last.toDataURL().split(',')[1]);
          ctx.drawImage(last,0,0,48,27);
          const pixels=ctx.getImageData(0,0,48,27).data;
          let signature=0,light=0;
          for(let j=0;j<pixels.length;j+=4){
            signature=Math.imul(31,signature)+pixels[j]+pixels[j+1]*11+pixels[j+2]*91;
            light+=pixels[j]+pixels[j+1]+pixels[j+2];
          }
          if(light<48*27*6)throw Error(name+' blank frame '+i);
          frames.add(signature);
        }
        return {duration:length,draws,distinct:frames.size,ms:Math.round(performance.now()-start)};
      },name);
      assert.deepEqual(errors,[]);
      assert.equal(stats.draws,(name==='plane'?15:20)*stats.duration,name+' cadence');
      assert.ok(stats.distinct>stats.draws*.6,name+' frozen picture');
      console.log(name,stats);
    }
    if(encoder){
      encoder.stdin.end();const [status]=await done;assert.equal(status,0,'FFmpeg failed');
    }
  }finally{
    if(encoder&&encoder.exitCode===null)encoder.kill();
    await browser.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
