'use strict';
// Developer-only motion dailies. A private, offline page advances the actual
// controller, skinning, garment and render passes in 1/30 s increments.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {root,read}=require('./project.cjs');
const nook={eye:[-.915,1.27,-2.05],aim:[-1.27,.872,-3.94],fov:54};
const typing=[[-.612,1.574,.069],[0,.89,-.017],49];
const sofa={eye:[2.702,1.257,-1.535],aim:[3.98,.811,-1.793],fov:48};
const view=(eye,aim,fov=43)=>({eye,aim,fov});
const basin=view([2.292,1.63,3.706],[1.483,1.039,4.119],54);
const tray=view([3.167,1.053,-1.197],[3.861,.78,-.933],51);
const table=view([2.803,1.598,2.57],[3.521,1.092,2.122],49);
const pillow=view([-1.273,.894,-3.206],[-1.515,.621,-3.962],39);
const curl=view([2.93,1.04,-1.135],[3.95,.625,-1.965],43);
const mouthSofa=view([3.642,.912,-1.723],[3.927,.634,-1.674],32);
const mouthSill=view([-1.524,.903,-3.738],[-1.619,.66,-4.022],32);
const headphones=view([3.117,1.156,-1.782],[3.808,.977,-1.923],54);
const objects={
  nightstand:view([-4.47,1.018,-1.023],[-5.515,.557,-1.546],54),
  lamp:view([2.24,1.236,-2.844],[3.545,.898,-4.013],57),
  deskTower:view([-1.48,1.305,-2.209],[-2.102,1.006,-2.621],42),
  stereo:view([-1.805,1.008,-1.534],[-2.159,.912,-1.31],46),
  swivel:view([-.629,1.16,-3.035],[-1.324,.62,-1.87],51),
  chairFront:view([-1.884,1.109,-1.054],[-1.331,.806,-1.863],53),
  chairWide:view([-1.914,1.361,-3.228],[-1.325,.69,-1.872],52),
  chairNear:view([-.643,1.18,-1.861],[-1.142,.94,-1.873],59),
  chairRear:view([-.175,1.348,-1.034],[-1.324,.66,-1.868],54),
  wc:view([-1.367,1.176,1.888],[-1.721,.519,3.063],51),
  tub:view([-4.291,1.49,2.97],[-4.952,.542,4.335],46),
  slippers:view([-.982,.459,3.72],[-1.391,.055,4.137],31),
  ikebana:view([3.081,1.47,-.13],[3.701,1.037,.642],40),
  arrangement:view([2.055,1.212,-.218],[3.657,.985,.659],25),
  coffeeTable:view([2.49,1.177,-2.19],[3.049,.684,-3.016],37),
  garden:view([-1.577,.891,-.921],[-1.781,.717,-.362],35),
  pot:view([-1.21,1.141,-3.586],[-2.102,.539,-3.11],57),
  fruits:view([2.003,1.61,2.074],[2.325,1.077,2.61],33),
  wall:view([2.661,1.378,-.716],[.361,1.496,-.938],48),
  farWall:view([2.811,1.29,1.015],[5.35,1.489,1.477],46)
};
const scenarios={
  tuck:['sillView','sit',1.23,3.23,view([-.747,1.073,-2.817],[-1.316,.578,-4.001],40)],
  lower:['sillView','rise',.01,2.78,view([-.746,.847,-2.758],[-1.276,.563,-3.976],38),8],
  curl:['sofaCurl','sit',1.23,3.27,curl],
  uncurl:['sofaCurl','rise',0,2.82,curl,7],
  knees:['sofaFilm','stay',.38,4.39,view([3.018,.941,-1.523],[3.649,.586,-1.913],34)],
  hugLegs:['sofaCurl','stay',0,4.88,view([3.4,1.059,-1.433],[3.922,.837,-1.887],37)],
  remote:['sofaFilm','remote',0,2.1,view([3.105,1.087,-2.415],[3.652,.728,-2.108],42)],
  zap:['sofaCurl','remote',0,2.1,view([3.258,1.48,-2.097],[3.794,.815,-2.094],41)],
  ear:['napSide','stay',1.77,3.77,pillow],
  profile:['sofaSide','stay',-.14,2.96,mouthSofa],
  profileTV:['sofaFilmSide','stay',-.14,3,mouthSofa],
  profileGame:['sofaPadSide','stay',-.14,3,mouthSofa],
  profileNap:['napSide','stay',-.14,3,mouthSill],
  profileSill:['sillSide','stay',-.14,2.96,mouthSill],
  profileUp:['sofaSide','finish',0,2.96,mouthSofa,6],
  profileBack:['sofaBack','stay',0,2.8,mouthSofa],
  listen:['sofaListen','stay',0,4.66,headphones],
  listenSide:['sofaListen','stay',.06,4.55,view([3.485,1.197,-2.443],[3.754,.982,-1.953],58)],
  tune:['sofaListen','stay',10,4.33,headphones],
  lapMusic:['sofaListen','stay',3.38,5.69,view([3.174,.961,-2.005],[3.695,.59,-1.938],34)],
  lapTune:['sofaListen','stay',9.78,4.68,view([3.251,1.182,-1.667],[3.699,.747,-1.896],52)],
  earpad:['sofaListen','stay',1.7,2.79,view([3.731,1.072,-1.281],[3.853,1.008,-1.803],42)],
  cans:['sofaListen','stay',0,2.28,view([3.188,1.057,-2.12],[3.594,.686,-1.933],50)],
  unwear:['sofaListen','finish',0,4.49,headphones,7],
  bag:['sofaSide','stay',-.42,4.02,view([3.351,1.005,-1.875],[3.967,.556,-2.036],38)],
  bagSill:['sillSide','stay',-.42,4.02,view([-1.124,1.022,-3.577],[-1.245,.57,-4.041],39)],
  nibble:['sofaCookie','stay',4.95,4.82,[[-.317,1.183,.074],[.015,1.017,-.318],35]],
  crisp:['sofaChips','stay',5.1,4.54,[[-.317,1.183,.074],[.015,1.017,-.318],35]],
  bite:['dine','stay',3.34,3.46,view([3.404,1.031,.353],[3.132,1.043,.26],32)],
  breakfast:['dine','stay',3.68,1.2,'@table'],
  restPhone:['sillSide','stay',1.38,3.2,pillow],
  pillowTV:['sofaFilmSide','stay',1.15,4.1,view([3.363,.813,-1.365],[3.984,.571,-1.69],39)],
  washDishes:['cleanDishes','handling',.1,9.23,basin,0,2],
  washCup:['clearTea','handling',.12,6.1,basin,0,2],
  pickBook:['shelveSofa','handling',0,3.18,tray],
  railBook:['shelveNook','handling',0,3.32,view([-.705,1.575,-3.78],[-1.513,.806,-4.293],37)],
  fileBook:['shelveSofa','handling',0,3.43,view([.63,1.31,-3.139],[.956,.802,-3.919],52),0,2],
  crumbs:['clearSnack','handling',0,4.64,tray],
  tin:['clearSnack','handling',0,3.11,view([2.921,1.355,4.001],[2.146,1.104,4.041],53),0,2],
  wipe:['recycle','handling',0,4.44,view([1.048,1.53,2.373],[1.827,1.029,2.129],47)],
  recycle:['recycle','handling',0,2.84,view([1.662,1.475,4.058],[.963,1.101,4.062],55),0,2],
  unpack:['unpack','handling',0,7.36,table,0,2],
  laundry:['foldLinen','handling',0,9.23,table],
  silver:['dine','stay',.34,5.88,view([2.933,1.194,.811],[3.181,.899,.297],43)],
  bowl:['dine','stay',.49,2.47,view([3.475,1.119,.612],[3.286,.891,.416],32)],
  sipSpoon:['dine','stay',3.68,2.01,view([3.362,1.154,.385],[3.103,1.034,.252],33)],
  setSpoon:['dine','finish',-.68,2.93,view([2.591,.998,.893],[3.214,.801,.377],36),13,1,'bath','shrimp'],
  leaveMeal:['dine','finish',-.75,5.71,view([1.676,1.289,1.46],[3.118,.831,.297],47),13,1,'bath','shrimp'],
  liftDishes:['cleanDishes','handling',-.28,5.23,view([4.217,1.435,.69],[3.467,.955,.168],49)],
  rimGrip:['cleanDishes','handling',1.88,2.66,view([2.682,1.008,.059],[3.439,.881,.221],42)],
  carryPlate:['cleanDishes','walk',-.37,9.93,[[-.43,1.181,.701],[0,.965,.302],47],0,2],
  drainDishes:['cleanDishes','handling',-.27,9.93,view([.633,1.412,4.184],[1.424,1.06,4.211],48),0,2],
  homeTheatre:['sofaPillow','stay',.15,5.75,view([4.7,1.22,-1.36],[1.21,1.027,-3.088],40),0,1,'','quintet'],
  diningExit:['dine','rise',1.12,6.25,view([2.578,2.184,-1.824],[2.63,.727,.181],67),13,1,'sillView'],
  diningSofa:['dine','rise',0,6.2,view([1.46,2.72,-1.236],[3.36,.48,-.444],62),13,1,'sofaBook'],
  braid:['window','stay',1.08,4.11,[[.418,1.371,.928],[0,1.266,.029],39]],
  braidSide:['window','stay',1.08,3.29,[[.712,1.375,.169],[.045,1.264,.047],51]],
  snack:['sofaCookie','finish',-.40,3.45,[[-.59,1.16,.582],[.054,.833,-.114],43],15],
  snackIn:['sofaChips','stay',-.84,2.57,'cookie'],
  study:['study','finish',-1.4,3.28,typing,11],
  message:['text','stay',.002,2.24,[[-.495,1.073,.558],[-.024,1.081,.062],47]],
  takeCan:['soda','take',4.98,2.409,[[-.474,1.427,.385],[-.106,1.034,.12],55]],
  chat:['deskChat','stay',9.65,8.16,'chat'],
  poster:['changePoster','handling',-.47,8.96,'poster'],
  pull:['changePoster','handling',.35,6.62,view([.921,1.461,-1.729],[.466,1.119,-1.157],47)],
  pullLeft:['changePoster','handling',.31,6.69,view([.948,1.388,-.558],[.487,1.136,-1.135],43)],
  rollFace:['changePoster','handling',0,8.25,view([.457,1.467,-.45],[.791,1.31,-1.141],46)],
  rollRight:['changePoster','handling',-.32,8.59,view([2.014,1.524,-2.012],[.479,1.428,-.986],54)],
  rollFollow:['changePoster','handling',-.72,8.75,{eye:[4.598,1.322,-3.515],aim:[1.34,.686,-1.344],fov:62.5}],
  rollGrip:['changePoster','handling',.83,5.6,view([.436,1.243,-1.681],[.538,1.157,-1.352],57)],
  deskFront:['deskChat','sit',.28,4.65,view([-1.912,1.289,-2.885],[-1.344,.769,-1.862],50)],
  usingChat:['deskChat','stay',11.3,6.6,view([-.895,1.491,-1.263],[-1.904,1.001,-1.905],49)],
  chatRead:['deskChat','stay',26.2,5.97,view([-1.642,1.219,-1.864],[-2.165,1.122,-1.869],49)],
  book:['sofaBook','finish',-.52,3.54,[[.635,1.256,.67],[.212,.892,-.18],47],18],
  tea:['clearTea','standWithItem',-1.12,6.98,nook],
  shelf:['shelveNook','standWithItem',-1.12,6.36,nook],
  evening:['sofaBook','finish',-.66,9.15,sofa,18,1,'sofaCurl'],
  rest:['sillTea','finish',-.55,9.53,{eye:[-1.067,1.125,-2.792],aim:[-1.14,.75,-4.23],fov:46},27.56,1,'napSide'],
  aisle:['deskPC','walk',0,4.13,{eye:[-.741,1.656,-3.424],aim:[-1.064,.745,-1.465],fov:53}],
  tidy:['shelveSofa','walk',-1.17,4.27,{eye:[2.987,1.53,1.64],aim:[3.174,.881,-.89],fov:52},0,2],
  putCan:['fridge','finish',-.455,3.94,{eye:[5.24,1.51,3.005],aim:[4.688,1.13,3.916],fov:48},18],
  spoon:['dine','stay',-.18,2.22,[[-.482,1.249,.48],[-.116,.799,.159],47]],
  seat:['sillView','sit',-.4,4.95,nook],
  edge:['sillView','rise',-.4,5.01,nook,6],
  recline:['napSide','lie',-.33,5.84,'sideRoll'],
  turn:['sofaProne','collect',-.55,5.70,'proneRoll'],
  side:['sofaSide','stay',-.35,3.17,'proneRoll'],
  eat:['dine','stay',.08,6.39,[[-.64,1.231,.57],[0,.951,.044],46]],
  stretch:['reach','stay',0,6.2,[[.505,1.28,1.59],[0,1.092,.069],57]],
  fold:['sofaCurl','sit',-.25,4.72,'@sofa'],
  desk:['deskPC','turn',-.36,4.85,'@desk'],
  mat:['floor','turn',-.25,5.47,'@view'],
  walk:['soda','walk',-.51,3.25,{eye:[3.54,1.65,2.318],aim:[4.01,1.11,3.55],fov:58},0,2],
  carry:['clearTea','walk',-.86,2.33,{eye:[-.462,1.434,-1.887],aim:[-1.143,.927,-3.051],fov:57},0,2],
  sip:['soda','stay',.05,7.26,[[.527,1.24,.808],[0,1.226,.024],44]],
  phone:['sillPhone','stay',-.55,3.72,[[.456,1.19,.471],[-.034,.916,.062],49]],
  page:['sofaBook','stay',11.57,4.0,'pages'],
  pillow:['sofaPillow','stay',0,5.61,'cuddle'],
  teaSit:['sillTea','stay',-.87,4.1,'tea'],
  cook:['fridge','stay',-.26,4.33,'@fridge'],
  controller:['deskPad','stay',-.19,3.72,[[-.352,1.318,.02],[0,.76,-.086],34]],
  handheld:['sofaNS','stay',-.23,4.18,[[-.296,1.254,-.179],[0,.787,.048],36]],
  keys:['deskPC','stay',-.25,4.04,typing],
  curlUp:['sofaSide','finish',-.35,5.21,'proneRoll',8],
};
const args=process.argv.slice(2);
const tag=process.env.REVIEW_NAME||'review';
if(!/^[A-Za-z0-9_-]+$/.test(tag))throw Error('Invalid report name');
const out=path.join(root,'reports',tag);
const frames=process.env.REVIEW_FRAMES==='1';
const size=frames?[1280,720]:[512,288];
const fixture=()=>{
  let seed=1066;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  localStorage.setItem('miki.home.life.v1',JSON.stringify({v:1,seed,traces:{},memories:{}}));
  const SystemDate=Date,start=Date.parse('2026-06-18T05:30:00Z');
  window.Date=class extends SystemDate{
    constructor(...args){super(...(args.length?args:[start]))}
    static now(){return start}
  };
  Object.defineProperty(navigator,'onLine',{value:false});
  window.requestAnimationFrame=()=>1;
};
async function run(){
  fs.mkdirSync(out,{recursive:true});
  const server=spawn(process.execPath,[path.join(root,'serve.cjs'),'0','--companion'],{cwd:root,windowsHide:true});
  let browser;
  try{
    const url=await new Promise((resolve,reject)=>{
      server.once('error',reject);
      server.once('exit',n=>reject(Error('Server exited '+n)));
      server.stdout.once('data',b=>resolve(b.toString().match(/http:\/\/127\.0\.0\.1:\d+\/demo-apartment\//)[0]));
    });
    browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
    const page=await browser.newPage({viewport:{width:size[0],height:size[1]},timezoneId:'Asia/Tokyo'});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    await page.addInitScript(fixture);
    // These handles only exist in this local test page, never in the app.
    await page.route('**/companion.js',route=>route.fulfill({contentType:'text/javascript',
      body:read('companion.js').replace('const resident=Apt.residentFrame',
        'window.checkMotion={home,time,hero,miki,renderer,dress,choices,canvas,memories};const resident=Apt.residentFrame')}));
    if(args[0]==='--scan'){
      await require('./motion-scan.cjs')(page,url,out,args.slice(1));
      assert.deepEqual(errors,[]);
      return;
    }
    if(args[0]==='--prints'){
      await page.goto(url+'companion.html?offline');
      await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:120,timeout:45000});
      const keys=await page.evaluate(()=>Object.keys(Apt.posters));
      if(args.length===1){
        const url=await page.evaluate(keys=>{
          const sheet=document.createElement('canvas'),page=document.createElement('canvas');
          const w=336,h=Math.round(w*99/70),gap=18,cols=4,rows=Math.ceil(keys.length/cols);
          sheet.width=cols*(w+gap)+gap;sheet.height=rows*(h+gap)+gap;
          const c=sheet.getContext('2d');
          c.fillStyle='#f3ecdf';c.fillRect(0,0,sheet.width,sheet.height);
          c.imageSmoothingQuality='high';
          keys.forEach((id,i)=>c.drawImage(Apt.drawPoster(page,id,840),gap+(i%cols)*(w+gap),
            gap+Math.floor(i/cols)*(h+gap),w,h));
          return sheet.toDataURL('image/jpeg',.967);
        },keys);
        fs.writeFileSync(path.join(out,'gallery.jpg'),Buffer.from(url.split(',')[1],'base64'));
      }
      for(const id of args.length>1?args.slice(1):keys){
        const data=await page.evaluate(id=>{
          const canvas=Apt.drawPoster(document.createElement('canvas'),id,1120);
          return canvas.toDataURL('image/png');
        },id);
        fs.writeFileSync(path.join(out,id+'.png'),Buffer.from(data.split(',')[1],'base64'));
      }
      assert.deepEqual(errors,[]);
      return;
    }
    if(args[0]==='--gallery'){
      await page.goto(url+'companion.html?offline');
      await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:120,timeout:45000});
      const keys=await page.evaluate(minute=>{
        const {home,time}=window.checkMotion;
        time.set(21000*1440+minute);time.setWeather('sun');time.paused=true;
        home.life.debug=true;home.setTracePreview(true);
        return [...Object.keys(Apt.posters),'landscape'];
      },Number(process.env.REVIEW_MINUTE||802));
      const signatures=new Set();
      for(const id of keys){
        const [image,signature]=await page.evaluate(({id,view})=>{
          const {home,hero,miki,renderer,dress,choices,canvas}=window.checkMotion;
          const gl=canvas.getContext('webgl2'),cam=Apt.fixedView(view,canvas.width/canvas.height);
          function draw(){
            dress(choices);
            renderer.render(cam,hero,miki,miki.update(1/30,0,hero,cam));
            if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL error '+id);
          }
          home.preview('changePoster',false,id);
          for(let n=0;n<270&&home.life.phase!=='placed';n++){
            home.advance(1/30);
            if(n===90||n===171)draw();
          }
          home.jump('wash');home.advance(1/60);
          if(Apt.paperRoll(home.life).from!==id)throw Error('Lost print '+id);
          draw();
          // Compare a grid on the panel, outside the avatar and the cord.
          const sample=document.createElement('canvas');
          sample.width=12;sample.height=16;
          const context=sample.getContext('2d');
          context.drawImage(canvas,canvas.width*.43,canvas.height*.31,canvas.width*.14,
            canvas.height*.34,0,0,12,16);
          const signature=Array.from(context.getImageData(0,0,12,16).data,x=>x>>4).join(',');
          return [canvas.toDataURL('image/jpeg',.97),signature];
        },{id,view:objects.wall});
        assert.ok(!signatures.has(signature),'duplicate framed print '+id);
        signatures.add(signature);
        fs.writeFileSync(path.join(out,id+'.jpg'),Buffer.from(image.split(',')[1],'base64'));
      }
      assert.deepEqual(errors,[]);
      console.log(signatures.size+' distinct framed images, including landscape');
      return;
    }
    if(args[0]==='--objects'){
      await page.goto(url+'companion.html?offline');
      await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:120,timeout:45000});
      for(const name of args.length>1?args.slice(1):Object.keys(objects)){
        const data=await page.evaluate(({view,minute})=>{
          const {home,time,hero,miki,renderer,dress,choices,canvas}=window.checkMotion;
          time.set(21000*1440+minute);time.setWeather('sun');time.paused=true;
          home.life.debug=true;home.setTracePreview(true);home.jump('wash');
          const cam=Apt.fixedView(view,canvas.width/canvas.height);
          home.advance(1/60);dress(choices);
          renderer.render(cam,hero,miki,miki.update(1/60,0,hero,cam));
          return canvas.toDataURL('image/jpeg',.974);
        },{view:objects[name],minute:Number(process.env.REVIEW_MINUTE||802)});
        fs.writeFileSync(path.join(out,name+'.jpg'),Buffer.from(data.split(',')[1],'base64'));
      }
      assert.deepEqual(errors,[]);
      return;
    }
    if(args[0]==='--portraits'){
      await page.goto(url+'companion.html?offline');
      await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:120,timeout:45000});
      const photos=await page.evaluate(async ({outfit,hair,only})=>{
        const {home,time,renderer}=window.checkMotion,{life}=home;
        const collection=life.travel,ids=Object.keys(Apt.tripPlaces);
        life.debug=true;home.setTracePreview(true);
        time.set(21000*1440+810);time.setWeather('sun');
        const canvas=document.createElement('canvas'),sheet=document.createElement('canvas');
        const print=document.createElement('canvas');
        const w=328;
        const poses=Apt.tripStances.filter(p=>!only.length||only.includes(p.id));
        if(!poses.length)throw Error('Unknown poses '+only);
        sheet.width=w*Math.min(4,poses.length);sheet.height=w*Math.ceil(poses.length/4);
        const ctx=sheet.getContext('2d'),photos=[];
        for(const [i,pose] of poses.entries()){
          const look=Apt.wardrobeLook({outfit,hair});
          if(look.outfit!==outfit)throw Error('Unknown outfit '+outfit);
          collection.fitting=look;collection.choice=pose.id;
          home.inspect('travelBoard','*'+ids[(Apt.tripStances.indexOf(pose)*13)%ids.length]);
          const shot=collection.shots.find(s=>s.look?.pose.id===pose.id);
          if(!shot||shot.look.outfit!==look.outfit||shot.look.hair!==look.hair)throw Error('Portrait mismatch '+pose.id);
          collection.enlarge={shot,canvas};
          for(let n=0;collection.enlarge&&n<1200;n++){
            renderer.travel.update(collection,Apt.views[0]);
            await new Promise(resolve=>setTimeout(resolve,16));
          }
          if(collection.enlarge)throw Error('Portrait timed out '+pose.id);
          // Match the album's scaleY(-1) presentation of WebGL readback.
          print.width=canvas.width;print.height=canvas.height;
          const paper=print.getContext('2d');
          paper.setTransform(1,0,0,-1,0,canvas.height);
          paper.drawImage(canvas,0,0);
          ctx.drawImage(print,i%4*w,Math.floor(i/4)*w,w,w);
          photos.push([pose.id,print.toDataURL('image/jpeg',.97)]);
        }
        return [...photos,['portraits',sheet.toDataURL('image/jpeg',.96)]];
      },{outfit:args[1]||'classic',hair:process.env.REVIEW_HAIR,only:args.slice(2)});
      for(const [id,url] of photos)fs.writeFileSync(path.join(out,id+'.jpg'),Buffer.from(url.split(',')[1],'base64'));
      assert.deepEqual(errors,[]);
      console.log(photos.length-1,'album portraits');
      return;
    }
    const which=args.length?args:Object.keys(scenarios);
    for(const key of which){
      assert(Object.hasOwn(scenarios,key),'Unknown motion '+key);
      const scenario=scenarios[key];
      await page.goto(url+'companion.html?offline');
      await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:120,timeout:45000});
      const length=await page.evaluate(({scenario,frames,hair,poster})=>{
        const {home,time,hero,miki,renderer,dress,choices,canvas}=window.checkMotion;
        if(hair)choices.hair=hair;
        const {life}=home;
        const [id,phase,lead,duration,view,leave=0,wanted=1,follow,variant='']=scenario;
        const dt=1/30,steps=Math.round(duration/dt);
        // Resume into a different room or seat without a lighting cut.
        let stamp=21000*1440+802;
        time.set(stamp);time.setWeather('sun');time.paused=true;
        life.debug=true;life.seconds=0;home.setTracePreview(true);
        if(follow){
          let next;
          for(let day=21000;day<21100&&!next;day++)
            next=Apt.routine(day,1066,time).find(e=>e.id===follow);
          if(!next)throw Error('Missing agenda slot '+follow);
          time.set(stamp=next.at+1);
          if(home.scheduled().id!==follow)throw Error('Unexpected agenda for '+follow);
        }else if(leave){
          for(let i=0;i<36;i++){
            const next=Apt.activities[home.scheduled().id];
            if(next.spot!==Apt.activities[id].spot&&next.id!==id)break;
            time.set(stamp+=15);
          }
        }
        home.preview(id,true,id==='changePoster'?poster:variant);
        let prev='',seen=0,released=false;
        const camera=()=>{
          let def;
          if(Array.isArray(view)){
            const [eye,aim,fov]=view,m=Apt.rotation(hero.yaw,hero.x,hero.z);
            def={eye:Apt.transform(m,eye),aim:Apt.transform(m,aim),fov};
          }else if(typeof view==='object')def=view;
          else if(view.startsWith('@'))def=Apt.views.find(v=>v.id===view.slice(1));
          else def=Apt.closeUpView(view,hero);
          return Apt.fixedView(def,canvas.width/canvas.height);
        };
        function tick(draw=false){
          const travel=home.advance(dt/2)+home.advance(dt/2);
          dress(choices);
          const cam=camera(),feet=miki.update(dt,travel,hero,cam);
          if(draw)renderer.render(cam,hero,miki,feet);
          const now=life.phase===phase||hero.action===phase;
          if(now&&prev!==phase)seen++;
          prev=now?phase:'';
          if(leave&&!released&&life.phase==='stay'&&life.age>leave){
            home.resume();released=true;
          }
          return now&&seen===wanted;
        }
        // Locate the requested event, then replay from an identical cut to
        // include its run-up. No debug seeks in between the actual poses.
        const offset=Math.round(lead/dt);
        let start=0;
        for(;start<1500;start++)if(tick())break;
        if(start===1500)throw Error(id+' did not enter '+phase+' ('+life.scene.id+'/'+life.phase+', next '+home.scheduled().id+')');
        if(offset<0){
          time.set(stamp);
          life.seconds=0;home.preview(id,true,id==='changePoster'?poster:variant);released=false;seen=0;prev='';
          for(let i=0;i<start+offset;i++)tick();
        }else for(let i=0;i<offset-1;i++)tick();
        const cols=4,w=352,h=198;
        const sheet=document.createElement('canvas');
        sheet.width=cols*w;sheet.height=2*h;
        const ctx=sheet.getContext('2d');
        const sample=Array.from({length:8},(_,i)=>Math.round((steps-1)*i/7));
        window.motionSample=i=>{
          const index=sample.indexOf(i);
          tick(frames||index!==-1);
          if(index!==-1)ctx.drawImage(canvas,w*(index%cols),h*(index>=cols?1:0),w,h);
          if(frames)return canvas.toDataURL('image/jpeg',.965).slice(23);
        };
        window.finishSheet=()=>{
          const gl=canvas.getContext('webgl2');
          if(!gl||gl.isContextLost())throw Error('Lost WebGL context for '+id);
          return sheet.toDataURL('image/jpeg',.945).slice(23);
        };
        return steps;
      },{scenario,frames,hair:process.env.REVIEW_HAIR,poster:process.env.REVIEW_POSTER});
      if(frames){
        fs.mkdirSync(path.join(out,key),{recursive:true});
        for(let i=0;i<length;i+=6){
          const batch=await page.evaluate(([i,n])=>Array.from({length:n},(_,j)=>window.motionSample(i+j)),[i,Math.min(6,length-i)]);
          batch.forEach((b,j)=>fs.writeFileSync(path.join(out,key,String(i+j).padStart(4,'0')+'.jpg'),Buffer.from(b,'base64')));
        }
      }else await page.evaluate(n=>{for(let i=0;i<n;i++)window.motionSample(i)},length);
      const data=await page.evaluate(()=>window.finishSheet());
      fs.writeFileSync(path.join(out,key+'.jpg'),Buffer.from(data,'base64'));
      assert.deepEqual(errors,[]);
      console.log(key,length,'frames');
    }
  }finally{await browser?.close();server.kill()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
