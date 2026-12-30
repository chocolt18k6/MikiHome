'use strict';
// Zip only the generated runtime or the tracked source files. Read model bytes
// from the checkout, never Git LFS pointer text. Verify every extracted file.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const asarTools=require('@electron/asar');
const {root,modelRoot,publicFiles}=require('./project.cjs');
const {verifyReleaseMetadata,noticeFiles,windowsDocuments}=require('./release.cjs');
const verify=require('./assets.cjs');
const pkg=require('../package.json');
const output=path.join(root,'dist'),base=pkg.productName,name=base+'-win32-x64';
assert.equal(base,'MikiHome');
const tar=process.platform==='win32'?'tar.exe':'bsdtar';
const call=(file,args,cwd=root)=>execFileSync(file,args,{cwd,windowsHide:true,encoding:'utf8'});
async function hash(file){
  const h=crypto.createHash('sha256');
  for await(const chunk of fs.createReadStream(file))h.update(chunk);
  return h.digest('hex');
}
function accept(file){
  return !!file&&!file.includes('\\')&&!file.includes(':')&&!file.startsWith('/')&&
    !file.split('/').some(s=>s==='.'||s==='..'||s==='.git');
}
function verifyApplication(asar){
  const inputs=[...publicFiles,...noticeFiles,'desktop/main.cjs','desktop/preload.cjs'];
  const actual=asarTools.listPackage(asar).map(entry=>entry.slice(1))
    .filter(entry=>!asarTools.statFile(asar,entry).files).map(entry=>entry.split(path.sep).join('/'));
  const expected=[...inputs,'desktop/public.json','package.json'];
  assert.deepEqual(actual.sort(),expected.sort(),'Rebuild the Windows app before bundling');
  const read=file=>asarTools.extractFile(asar,path.normalize(file));
  for(const file of inputs){
    assert(read(file).equals(fs.readFileSync(path.join(root,file))),'Stale application file: '+file);
  }
  assert.deepEqual(JSON.parse(read('desktop/public.json')),[...publicFiles]);
  const bundled=JSON.parse(read('package.json'));
  for(const key of ['name','productName','version','description','main','license'])assert.equal(bundled[key],pkg[key]);
  for(const [file,expectedBytes] of windowsDocuments()){
    assert(expectedBytes.equals(fs.readFileSync(path.join(output,name,file))),'Stale distribution document: '+file);
  }
  console.log('Verified',actual.length,'packaged application files against this checkout.');
}
async function run(){
  verifyReleaseMetadata();
  require('./entries.cjs')();
  verify(modelRoot);verify('art/miki/');
  const build=JSON.parse(fs.readFileSync(path.join(output,name,'build-info.json')));
  const asar=path.join(output,name,'resources','app.asar');
  assert.equal(build.version,pkg.version);
  assert.equal(build.electron,pkg.devDependencies.electron);
  assert.equal(await hash(asar),build.appAsarSHA256);
  verifyApplication(asar);
  const checkout=fs.realpathSync(call('git',['rev-parse','--show-toplevel']).trim());
  assert.equal(checkout,fs.realpathSync(root));
  assert.equal(call('git',['status','--porcelain']).trim(),'','Commit project changes before archiving');
  const tracked=call('git',['ls-files','-z']).split('\0').filter(Boolean);
  for(const file of noticeFiles)assert(tracked.includes(file),'Missing source distribution document: '+file);
  assert(tracked.includes('art/miki/Miki.blend')&&tracked.includes('assets/miki/Miki-LOD2.glb'));
  assert(tracked.every(f=>accept(f)&&!/^(\.build|reports|dist|node_modules)\//.test(f)));
  const temp=path.join(root,'.build');
  fs.mkdirSync(temp,{recursive:true});
  for(const folder of [temp,output])assert.equal(fs.realpathSync(folder),path.join(checkout,path.basename(folder)));
  const staging=fs.mkdtempSync(path.join(temp,'archive-'));
  try{
    // Windows' bundled tar builds do not all support prefix substitution.
    // Stage just the tracked files under the product name, independently
    // of the original working folder or a collaborator's checkout name.
    const sourceRoot=path.join(staging,'tracked');
    for(const file of tracked){
      const out=path.join(sourceRoot,base,file);
      fs.mkdirSync(path.dirname(out),{recursive:true});
      fs.copyFileSync(path.join(root,file),out);
    }
    const hashes=[];
    for(const source of [false,true]){
      const filename=base+'-'+pkg.version+'-'+(source?'source':'win32-x64')+'.zip';
      const archive=path.join(staging,filename);
      const cwd=source?sourceRoot:output;
      const folder=source?base:name;
      call(tar,['--format','zip','-cf',archive,folder],cwd);
      const listed=call(tar,['-tf',archive]).trim().split(/\r?\n/);
      assert(listed.every(f=>accept(f)&&f.startsWith(folder+'/')),'Unexpected archive entry');
      const files=listed.filter(f=>!f.endsWith('/'));
      if(source)assert.deepEqual(files.slice().sort(),tracked.map(f=>base+'/'+f).sort());
      else {
        assert(files.includes(folder+'/'+base+'.exe'));
        assert(files.includes(folder+'/resources/app.asar'));
      }
      call(tar,['-xf',archive],staging);
      for(const file of files){
        const original=source?path.join(root,file.slice(folder.length+1)):path.join(cwd,file);
        assert.equal(await hash(path.join(staging,file)),await hash(original),file);
      }
      if(source){
        const isolated=path.join(staging,folder);
        call(process.execPath,['tools/assets.cjs'],isolated);
        call(process.execPath,['tools/test.cjs','project','archive','pacing'],isolated);
      }
      const digest=await hash(archive),dest=path.join(output,filename);
      fs.copyFileSync(archive,dest);
      assert.equal(await hash(dest),digest);
      hashes.push(digest+'  '+filename);
      console.log(filename,files.length,'verified files,',fs.statSync(dest).size,'bytes');
    }
    fs.writeFileSync(path.join(output,'SHA256SUMS.txt'),hashes.join('\n')+'\n');
  }finally{
    if(path.dirname(staging)===temp&&path.basename(staging).startsWith('archive-')&&
       fs.realpathSync(staging)===path.join(fs.realpathSync(temp),path.basename(staging))){
      fs.rmSync(staging,{recursive:true,force:false});
    }
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
