'use strict';
const {app, BrowserWindow, dialog, Menu, protocol, session} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname,'..');
const scheme = 'miki';
const qa = process.argv.includes('--miki-test');
const offline = process.argv.includes('--offline');
const entry = args => args.includes('--walk') ? 'index.html' : 'companion.html';
const windows = new Map();
const allowed = app.isPackaged
  ? new Set(require('./public.json'))
  : require('../tools/project.cjs').publicFiles;
const types = {html:'text/html; charset=utf-8',ico:'image/x-icon',png:'image/png',js:'text/javascript; charset=utf-8',
  css:'text/css; charset=utf-8',json:'application/json',glb:'model/gltf-binary',glsl:'text/plain',md:'text/plain'};
const csp = [
  "default-src 'none'", "script-src 'self'", "worker-src 'self'", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", "media-src 'self' blob:", "font-src 'self'",
  "connect-src 'self'" + (offline?'':' https://api.open-meteo.com https://www.jma.go.jp'),
  "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'"
].join('; ');
protocol.registerSchemesAsPrivileged([{scheme, privileges:{
  standard:true, secure:true, supportFetchAPI:true, corsEnabled:true
}}]);
app.setAppUserModelId('MikiHome');
app.enableSandbox();
if(qa){
  // Automated launch always has a separate profile and no audible output.
  const testRoot=app.commandLine.getSwitchValue('user-data-dir');
  if(!testRoot||!path.basename(testRoot).startsWith('miki-qa-'))throw Error('Missing isolated QA profile');
  app.setPath('userData',testRoot);
  app.commandLine.appendSwitch('mute-audio');
}else if(!app.commandLine.hasSwitch('user-data-dir')){
  // Keep the original storage partition and miki://home origin for upgrades.
  // Fresh installations use MikiHome. Never merge two existing households.
  const legacy=path.join(app.getPath('appData'),app.isPackaged?'Miki Apartment':'miki-apartment');
  const hasData=dir=>fs.existsSync(path.join(dir,'Local Storage','leveldb','CURRENT'));
  if(hasData(legacy)&&!hasData(app.getPath('userData'))){
    app.setPath('userData',legacy);
    app.setPath('sessionData',legacy);
  }
}

async function local(request){
  const url = new URL(request.url);
  const name = url.pathname.slice(1);
  if(url.host!=='home'||url.username||url.password||!allowed.has(name))return new Response(null,{status:404});
  if(request.method!=='GET'&&request.method!=='HEAD')return new Response(null,{status:405});
  const headers = {
    'Content-Type':types[path.extname(name).slice(1)]||'application/octet-stream',
    'Content-Security-Policy':csp, 'X-Content-Type-Options':'nosniff', 'Cache-Control':'no-store'
  };
  try {
    const data = request.method==='HEAD'?null:await fs.promises.readFile(path.join(root,name));
    return new Response(data,{headers});
  } catch { return new Response(null,{status:404}) }
}
function open(page){
  const existing=windows.get(page);
  if(existing){
    if(existing.isMinimized())existing.restore();
    existing.focus();return;
  }
  const win=new BrowserWindow({
    width:1366,height:768,minWidth:700,minHeight:460,useContentSize:true,show:false,
    backgroundColor:'#25233a',autoHideMenuBar:true,icon:path.join(__dirname,'mark.ico'),
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),
      nodeIntegration:false,contextIsolation:true,sandbox:true,webviewTag:false,
      backgroundThrottling:true,webSecurity:true,allowRunningInsecureContent:false}
  });
  windows.set(page,win);
  const content=win.webContents,url='miki://home/'+page+(offline?'?offline':'');
  // Browser visibility can lag native minimisation on Windows. Keep focus
  // loss independent: a visible window is still useful beside another app.
  let suspended=false;
  function background(value){
    suspended=value;
    if(!content.isDestroyed())content.send('miki:background',value);
  }
  for(const event of ['minimize','hide'])win.on(event,()=>background(true));
  for(const event of ['restore','show'])win.on(event,()=>background(win.isMinimized()));
  content.on('did-finish-load',()=>background(suspended||win.isMinimized()));
  content.setWindowOpenHandler(()=>({action:'deny'}));
  content.on('will-navigate',(event,target)=>{if(target!==url)event.preventDefault()});
  content.on('will-attach-webview',event=>event.preventDefault());
  win.once('ready-to-show',()=>{if(!qa)win.show()});
  win.on('closed',()=>windows.delete(page));
  win.loadURL(url).catch(error=>{
    if(!qa)dialog.showErrorBox('MikiHome 打开失败',error.message);
    if(!win.isDestroyed())win.close();
  });
}
if(!app.requestSingleInstanceLock())app.quit();
else {
  app.on('second-instance',(_,argv)=>app.whenReady().then(()=>open(entry(argv))));
  app.on('window-all-closed',()=>app.quit());
  app.whenReady().then(()=>{
    Menu.setApplicationMenu(null);
    const current=session.defaultSession;
    current.setPermissionCheckHandler((_wc,p)=>p==='fullscreen');
    current.setPermissionRequestHandler((_wc,p,reply)=>reply(p==='fullscreen'));
    current.on('will-download',(event,item,owner)=>{
      if(owner?.getURL().split('?')[0]!=='miki://home/companion.html' || !item.getURL().startsWith('blob:') ||
        !/^MikiHome-[0-9T-]+\.json$/.test(item.getFilename()))event.preventDefault();
      else item.setSaveDialogOptions({title:'导出 MikiHome 存档',filters:[{name:'JSON 存档',extensions:['json']}]});
    });
    protocol.handle(scheme,local);
    open(entry(process.argv));
  });
}
