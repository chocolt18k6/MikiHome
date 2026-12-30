'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {spawn} = require('node:child_process');
const {root, entries, worker, publicFiles, moduleFile, read, source} = require('../tools/project.cjs');
require('../tools/entries.cjs')();
const product=require('../package.json').productName;
assert.equal(product,'MikiHome');
const {verifyReleaseMetadata,noticeFiles,windowsDocuments}=require('../tools/release.cjs');
verifyReleaseMetadata();
const documents=windowsDocuments();
assert.deepEqual(noticeFiles,['LICENSE-MikiHome.md','NOTICE.md']);
for(const name of noticeFiles){
  assert(!publicFiles.has(name),name);
  assert(documents.get(name).equals(fs.readFileSync(path.join(root,name))),name);
  for(const guide of [read('README.md'),documents.get('README.md').toString('utf8')]){
    assert(guide.includes(']('+name+')'),'Missing distribution link to '+name);
  }
}
const notice=read('NOTICE.md');
assert.match(notice,/^## Copyright and Disclaimer\s+This project is an unofficial fan-made work/m);
assert.match(notice,/^## 版权与免责声明\s+本项目.*非官方同人作品/m);
assert.match(notice,/^## 素材与来源$/m);
for(const credit of ['vroid-attribution.json','Open-Meteo','AMeDAS','Project PLATEAU','国土数値情報']){
  assert(notice.includes(credit),'Missing source credit: '+credit);
}
assert.equal(notice.match(/\]\(LICENSE-MikiHome\.md\)/g)?.length,2);
const license=read('LICENSE-MikiHome.md');
assert.match(license,/仅为非商业目的/);
assert.match(license,/for non-commercial purposes only/);
for(const file of Object.keys(entries)){
  assert(read(file).includes('<title>'+product));
  assert(read(file).includes('href="desktop/mark.ico"'));
  assert(read(file).includes('src="assets/MikiHome.png"'));
}
const icon=fs.readFileSync(path.join(root,'desktop/mark.ico'));
const sizes=[16,20,24,32,40,48,64,96,128,256];
assert.equal(icon.readUInt16LE(4),sizes.length);
for(const [index,size] of sizes.entries()){
  const off=6+16*index,base=icon.readUInt32LE(off+12);
  assert.equal(icon[off]||256,size);
  assert.equal(icon.readUInt32BE(base+16),size);
  assert.equal(icon.readUInt32BE(base+20),size);
}
// Simulate an upgrade without ever opening a personal profile or creating
// a browser window. Chromium opens its storage partition before navigation.
for(const [old,current] of [[true,false],[true,true],[false,false],[false,true]]){
  const paths={appData:'profiles',userData:'profiles/MikiHome',sessionData:'profiles/MikiHome'};
  const app={isPackaged:true,commandLine:{hasSwitch:()=>false},setAppUserModelId(){},enableSandbox(){},
    getPath:k=>paths[k],setPath:(k,v)=>paths[k]=v,requestSingleInstanceLock:()=>false,quit(){}};
  const modules={electron:{app,protocol:{registerSchemesAsPrivileged(){}}},
    'node:path':path.posix,'node:fs':{existsSync:p=>p.includes('Miki Apartment')?old:current},
    './public.json':[...publicFiles]};
  vm.runInNewContext(read('desktop/main.cjs'),{
    __dirname:'desktop',require:name=>modules[name],process:{argv:[]}
  });
  assert.equal(paths.userData,old&&!current?'profiles/Miki Apartment':'profiles/MikiHome');
  assert.equal(paths.sessionData,paths.userData);
}
// Check this again from the extracted source ZIP, where the development
// machine's historical captures and the original model project don't exist.
const guides = ['README.md','desktop/README.md','COMPANION.md',...noticeFiles,
  ...fs.readdirSync(path.join(root,'docs')).filter(f=>f.endsWith('.md')).map(f=>'docs/'+f)];
for(const guide of guides){
  for(const [,link] of read(guide).matchAll(/\]\(([^)\s]+)\)/g)){
    if(link.includes('://')||link.startsWith('#'))continue;
    const target=path.resolve(root,path.dirname(guide),link.split('#')[0]);
    assert(target.startsWith(root+path.sep)&&fs.existsSync(target),guide+' missing local link '+link);
  }
}
for(const directory of ['checks','tools','desktop']){
  for(const file of fs.readdirSync(path.join(root,directory))){
    if(file.endsWith('.cjs'))new vm.Script(read(directory+'/'+file),{filename:file});
  }
}
for (const dir of ['src','content']) {
  for (const f of fs.readdirSync(path.join(root,dir),{recursive:true})) {
    if (f.endsWith('.js')) assert(publicFiles.has(dir+'/'+f.replaceAll('\\','/')),f+' absent from manifest');
  }
}
for (const file of publicFiles) {
  assert.ok(fs.statSync(path.join(root,file)).isFile(),file);
  assert.ok(!file.startsWith('art/')&&!file.includes('..')&&!file.endsWith('.cjs'),file);
}
for (const [page, files] of Object.entries(entries)) {
  assert.equal(new Set(files).size,files.length);
  const ctx = vm.createContext({setTimeout,clearTimeout});
  for (const file of files.slice(0,-1)) new vm.Script(read(file),{filename:file}).runInContext(ctx);
  const A = vm.runInContext('Apt',ctx);
  for (const method of ['apartment','renderer','loadMiki','walk','openCharacter']) assert.equal(typeof A[method],'function');
  if (page==='index.html') {
    assert.equal(A.household,undefined);
    continue;
  }
  const room=A.apartment(true),t=A.homeTime(A.clock(),null,new Date(2026,4,4),1066);
  A.homeStore=A.createHomeStore(null,{});
  const home=A.household(room,A.walk(room),t,1066);
  for(const [id,item] of Object.entries(A.activities)){
    assert.equal(item.id,id);
    assert.ok(item.label&&item.room&&item.pose,id);
    assert.ok(home.spots[item.spot]||['wander','mobile'].includes(item.spot),item.spot);
  }
  assert.throws(()=>A.registerActivity('work','Duplicate','kitchen','diningWN','work'),/duplicate/);
  assert.equal(Object.keys(A.tripPlaces).length,50);
  assert.equal(Object.keys(A.dishes).length,9);
  assert.equal(Object.keys(A.chores).length,12);
  assert.equal(Object.keys(A.posters).length,12);
  assert.equal(A.dailyViews.length,6);
}
for(const file of worker) assert(publicFiles.has(file),file);
assert(source('home-audio').includes(moduleFile('home-soundbank')));
assert(source('travel-camera').includes(moduleFile('travel-worker')));
async function smoke(){
  const proc=spawn(process.execPath,[path.join(root,'serve.cjs'),'0'],{cwd:root,windowsHide:true});
  try{
    const base=await new Promise((resolve,reject)=>{
      proc.on('error',reject);
      proc.once('exit',n=>reject(Error('Local server exited '+n)));
      proc.stdout.once('data',b=>resolve(new URL(b.toString().match(/http:\/\/[^\s]+/)[0])));
    });
    for(const file of publicFiles){
      const res=await fetch(new URL(file,base),{method:'HEAD'});
      assert.equal(res.status,200,file);
      assert.equal(+res.headers.get('content-length'),fs.statSync(path.join(root,file)).size);
    }
    for(const file of ['../release-preview-01/Miki-LOD2.glb','art/miki/Miki.blend','.git/config','tools/project.cjs','package.json','%2e%2e/README.md']){
      assert.equal((await fetch(new URL(file,base),{method:'HEAD'})).status,404,file);
    }
    assert.equal((await fetch(base,{method:'POST'})).status,405);
    console.log(publicFiles.size+' public files, activity registry, entry separation and local serving passed.');
  }finally{proc.kill()}
}
smoke().catch(e=>{console.error(e);process.exitCode=1});
