'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const assert=require('node:assert/strict');
const {packager}=require('@electron/packager');
const {root,publicFiles,modelRoot}=require('./project.cjs');
const {verifyReleaseMetadata,noticeFiles,windowsDocuments}=require('./release.cjs');
const pkg=require('../package.json');
const product=pkg.productName,folder=product+'-win32-x64';
assert.equal(product,'MikiHome');
const version=require('electron/package.json').version;
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
async function build(){
  verifyReleaseMetadata();
  const documents=windowsDocuments();
  require('./entries.cjs')();
  require('./assets.cjs')(modelRoot);
  const out=path.join(root,'dist'),temp=path.join(root,'.build');
  for(const folder of [temp,out]){
    fs.mkdirSync(folder,{recursive:true});
    assert.equal(fs.realpathSync(folder),path.join(fs.realpathSync(root),path.basename(folder)));
  }
  const output=path.join(out,folder);
  if(fs.existsSync(output)){
    assert.equal(fs.realpathSync(output),path.join(fs.realpathSync(out),folder));
    assert.equal(JSON.parse(fs.readFileSync(path.join(output,'build-info.json'),'utf8')).application,pkg.name,
      'Refusing to overwrite a directory that was not generated here');
  }
  const zip='electron-v'+version+'-win32-x64.zip';
  const checksums=require('electron/checksums.json');
  const cached=fs.existsSync(path.join(temp,zip));
  if(cached)assert.equal(sha(path.join(temp,zip)),checksums[zip],'Electron checksum mismatch');
  const stage=fs.mkdtempSync(path.join(temp,'stage-'));
  function copy(name){
    const target=path.join(stage,name);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.copyFileSync(path.join(root,name),target);
  }
  const json=(file,v)=>fs.writeFileSync(file,JSON.stringify(v,null,2)+'\n');
  try{
    for(const file of [...publicFiles,...noticeFiles,'desktop/main.cjs','desktop/preload.cjs'])copy(file);
    json(path.join(stage,'desktop/public.json'),[...publicFiles]);
    json(path.join(stage,'package.json'),{name:pkg.name,productName:product,
      main:pkg.main,version:pkg.version,license:pkg.license,private:true,description:pkg.description});
    const [location]=await packager({
      name:product,executableName:product,dir:stage,out,platform:'win32',arch:'x64',
      icon:path.join(stage,'desktop/mark.ico'),win32metadata:{ProductName:product,FileDescription:pkg.description},
      asar:true,prune:false,overwrite:fs.existsSync(output),electronVersion:version,
      electronZipDir:cached?temp:undefined,download:{checksums},tmpdir:temp
    });
    assert.equal(path.resolve(location),output);
    for(const [file,bytes] of documents){
      const dest=path.join(output,file);
      fs.mkdirSync(path.dirname(dest),{recursive:true});
      fs.writeFileSync(dest,bytes);
    }
    fs.writeFileSync(path.join(output,'Walk.cmd'),'@echo off\r\nstart "" "%~dp0'+product+'.exe" --walk\r\n');
    const hash=sha(path.join(output,'resources/app.asar'));
    json(path.join(output,'build-info.json'),{application:pkg.name,version:pkg.version,electron:version,appAsarSHA256:hash});
    console.log('Built',path.join(output,product+'.exe'),'·',publicFiles.size,'runtime files. ASAR',hash);
  }finally{
    // Only this invocation's private staging directory, never the source tree.
    if(path.dirname(stage)===temp&&path.basename(stage).startsWith('stage-')&&
       fs.realpathSync(stage)===path.join(fs.realpathSync(temp),path.basename(stage))){
      fs.rmSync(stage,{recursive:true,force:false});
    }
  }
}
build().catch(e=>{console.error(e);process.exitCode=1});
