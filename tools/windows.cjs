'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {_electron}=require('playwright-core');
const {root}=require('./project.cjs');
const product=require('../package.json').productName;
const location=path.join(root,'dist',product+'-win32-x64');
function profile(){
  const reports=path.join(root,'reports');
  fs.mkdirSync(reports,{recursive:true});
  assert.equal(fs.realpathSync(reports),path.join(fs.realpathSync(root),'reports'));
  const dir=fs.mkdtempSync(path.join(reports,'miki-qa-'));
  const created=fs.statSync(dir,{bigint:true});
  process.once('beforeExit',()=>{
    if(!fs.existsSync(dir))return;
    const actual=fs.realpathSync(dir);
    if(path.dirname(actual)!==fs.realpathSync(reports)||path.basename(actual)!==path.basename(dir)||
       fs.statSync(actual,{bigint:true}).ino!==created.ino)return;
    try {fs.rmSync(actual,{recursive:true,maxRetries:2})}
    catch{console.warn('Temporary profile still in use:',path.basename(dir))}
  });
  return dir;
}
async function launch(userData,walk=false,options={}){
  const source=!!options.source;
  const executablePath=source?require('electron'):path.join(options.location||location,product+'.exe');
  const args=[...(source?[root]:[]),'--user-data-dir='+userData,'--miki-test'];
  if(!options.online)args.push('--offline');
  if(walk)args.push('--walk');
  const app=await _electron.launch({executablePath,args,cwd:userData,chromiumSandbox:true,timeout:45000});
  try{
    const page=await app.firstWindow({timeout:30000});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
    page.on('console',m=>{
      if(m.type()!=='error'||m.location().url==='miki://home/desktop/main.cjs')return;
      console.warn(m.text().slice(0,220));
    });
    page.setDefaultTimeout(20000);
    const info=await app.evaluate(({app})=>({packaged:app.isPackaged,home:app.getPath('userData'),name:app.getName()}));
    assert.equal(info.packaged,!source);
    assert.equal(info.home,userData);
    // A never-shown Electron window is throttled to 1 Hz even though its DOM
    // is "visible". Test the real compositor without stealing focus or input.
    await app.evaluate(({BrowserWindow},sample)=>{
      const win=BrowserWindow.getAllWindows()[0];
      win.setSkipTaskbar(true);
      win.setIgnoreMouseEvents(true);
      win.setOpacity(0);
      if(win.getOpacity()!==0)throw Error('Expected a transparent test window');
      win.showInactive();
      if(sample)win.webContents.setBackgroundThrottling(false);
    },!!options.sample);
    await page.waitForFunction(()=>document.getElementById('loading')?.hidden,null,{timeout:60000,polling:100});
    assert.equal(new URL(page.url()).pathname,walk?'/index.html':'/companion.html');
    return {app,page,info,errors};
  }catch(e){await app.close();throw e}
}
function buildInfo(source){
  return source?{version:require('../package.json').version,source:true}:
    JSON.parse(fs.readFileSync(path.join(location,'build-info.json'),'utf8'));
}
module.exports={profile,launch,location,buildInfo};
