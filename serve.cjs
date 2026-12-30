// Run from any directory with node demo-apartment/serve.cjs [port].
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {spawn}=require('node:child_process');
const {root,publicFiles,moduleFile}=require('./tools/project.cjs');
const prefix='/demo-apartment/';
const companion=process.argv.includes('--companion');
const local='127.0.0.1';
const home=fs.statSync(__dirname,{bigint:true});
const identity='miki-'+home.dev+'-'+home.ino;

const mime={html:'text/html',ico:'image/x-icon',png:'image/png',css:'text/css',md:'text/plain',txt:'text/plain',json:'application/json',js:'text/javascript',glsl:'text/plain',glb:'model/gltf-binary'};
const server=http.createServer((req,res)=>{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
  let url=req.url.split('?')[0];
  if(url==='/'||url==='/demo-apartment'){res.writeHead(302,{Location:'/demo-apartment/'}).end();return}
  if(url==='/demo-apartment/')url+='index.html';
  if(!url.startsWith(prefix)||!publicFiles.has(url.slice(prefix.length))){res.writeHead(404).end();return}
  const file=path.join(root,url.slice(prefix.length));
  fs.stat(file,(error,stat)=>{
    if(error){res.writeHead(404).end();return}
    res.writeHead(200,{'Content-Type':mime[url.split('.').pop()],'Content-Length':stat.size,
      'Cache-Control':'no-cache','X-Miki-Home':identity});
    if(req.method==='HEAD')res.end();
    else fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  });
});
const port=Number(process.argv.slice(2).find(s=>/^\d+$/.test(s))||(companion?4175:4174));
function announce(number,reused=false){
  const url='http://'+local+':'+number+'/demo-apartment/'+(companion?'companion.html':'');
  console.log('MikiHome   /   '+url+(reused?'   (already running)':'   (Ctrl+C to stop)'));
  if(process.argv.includes('--open')&&process.platform==='win32')spawn('explorer.exe',[url],{windowsHide:true});
}
// The port is part of the browser's storage key. A second double-click
// should find the same household, without opening an unrelated local app.
function servingHome(){
  const file=moduleFile('home-state'),expected=fs.readFileSync(path.join(__dirname,file));
  return new Promise(resolve=>{
    const req=http.get({host:local,port,path:'/demo-apartment/'+file,agent:false},res=>{
      const h=res.headers;
      let n=0;
      // Older copies of this launcher have no directory marker. Verify
      // the complete local script in either case. Never execute the reply.
      if(res.statusCode!==200||h['content-type']!=='text/javascript'||
          h['content-length']!==String(expected.length)||
          (h['x-miki-home']&&h['x-miki-home']!==identity)){
        res.destroy();return resolve(false);
      }
      res.on('data',chunk=>{
        if(!chunk.equals(expected.subarray(n,n+chunk.length))){
          res.destroy();return resolve(false);
        }
        n+=chunk.length;
      });
      res.once('end',()=>resolve(n===expected.length));
      res.once('error',()=>resolve(false));
    });
    const limit=setTimeout(()=>req.destroy(),1200);
    req.once('error',()=>resolve(false));
    req.once('close',()=>{clearTimeout(limit);resolve(false)});
  });
}
server.on('error',async e=>{
  if(e.code!=='EADDRINUSE')throw e;
  if(companion&&port&&await servingHome())return announce(port,true);
  server.listen(0,local);
});
server.on('listening',()=>announce(server.address().port));
server.listen(port,local);
