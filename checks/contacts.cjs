'use strict';
// Regression checks for fixed scenery and for contacts on the actual GLB.
// Skin in actor space first, then measure in the moving object's coordinates.
const assert=require('node:assert/strict'),vm=require('node:vm');
const {Apt:A,room,walk,time,model,attribute,order,slot,poseFrame}=require('./companion.cjs');
const {source}=require('../tools/project.cjs');
vm.runInNewContext(source('home-items'),{Apt:A});
const {times,transform,sub}=A;
const inverse=m=>{
  const [a,b,c,,d,e,f,,g,h,i,,x,y,z]=m;
  return [a,d,g,0,b,e,h,0,c,f,i,0,-x*a-y*b-z*c,-x*d-y*e-z*f,-x*g-y*h-z*i,1];
};
function surface(x,z){
  // Intersect below one metre to skip upper cupboards, lights and taps.
  const {data:v,indices:f}=room;
  let y=-Infinity;
  for(let i=0;i<f.length;i+=3){
    const a=10*f[i],b=10*f[i+1],c=10*f[i+2];
    const u=v[b]-v[a],w=v[b+2]-v[a+2],p=v[c]-v[a],q=v[c+2]-v[a+2];
    const det=u*q-p*w;
    if(Math.abs(det)<1e-10)continue;
    const r=((x-v[a])*q-(z-v[a+2])*p)/det,s=((z-v[a+2])*u-(x-v[a])*w)/det;
    if(r<0||s<0||r+s>1)continue;
    const height=v[a+1]+r*(v[b+1]-v[a+1])+s*(v[c+1]-v[a+1]);
    if(height<1)y=Math.max(y,height);
  }
  return y;
}
const depth=surface(1.01,4.37)-surface(1.62,4.37);
assert.ok(depth>.17&&depth<.21,'counter or cabinet fills the basin: '+depth);
const tub=surface(-4.959,3.93)-surface(-4.959,4.34);
assert.ok(tub>.47&&tub<.51,'tub cavity or rim: '+tub);
assert.ok(Math.abs(surface(-1.726,2.935)-.475)<.0005,'WC lid no longer matches seated pose');
// New bouquets must not reseed a branch into a daily camera.
const sofaEye=A.dailyViews.find(v=>v.id==='sofa').eye;
for(let i=0,v=room.data;i<v.length;i+=10)if(v[i+9]===A.material.leaf){
  assert.ok(Math.hypot(v[i]-sofaEye[0],v[i+1]-sofaEye[1],v[i+2]-sofaEye[2])>.115,'foliage in sofa view');
}
const spoon=new A.Batch();
A.spoonMesh(spoon);
const vertices=[];
for(let i=0;i<spoon.data.length;i+=10)vertices.push(spoon.data.slice(i,i+3));
const radius=axis=>Math.max(...vertices.filter(p=>Math.abs(p[2]+.018)<1e-5).map(p=>p[axis]));
const width=radius(0),thickness=radius(1);
assert.ok(width>.005&&width<.006&&thickness>.0025&&thickness<.003);
const tip=Math.max(...vertices.map(p=>p[2]));
const bottom=Math.max(...vertices.filter(([x,,z])=>Math.hypot(x,z-.085)<.001).map(p=>p[1]));
assert.ok(Math.abs(tip-.117)<.0001&&bottom<-.005&&bottom>-.007,'spoon bowl shape');

const points={L:[],R:[],leg:[],sleeves:[]};
for(const id of ['Leather','Porcelain','Nylon','Tailoring']){
  const a=model.meshes.find(m=>m.name===id).primitives[0].attributes;
  const xyz=attribute(a.POSITION),joints=attribute(a.JOINTS_0),weights=attribute(a.WEIGHTS_0);
  for(let k=0;k<joints.length;k+=4){
    const label=model.nodes[model.skins[0].joints[joints[k]]].name;
    const group=/^(Elbow|Forearm)\./.test(label)?'sleeves':id==='Tailoring'?'':
      /^(Thigh|Shin)\./.test(label)?'leg':
      /^(Hand|Thumb|Index|Middle|Ring|Little)\d?\./.test(label)?label.slice(-1):'';
    if(group)points[group].push({label:label.split(/[.\d]/)[0],p:xyz.subarray(k*.75,k*.75+3),k,joints,weights});
  }
}
function skin(frame,group,space){
  return points[group].map(({p,k,joints,weights,label})=>{
    let v=[0,0,0];
    for(let i=k;i<k+4&&weights[i];i++){
      const q=transform(frame.subarray(16*joints[i]),p);
      for(let j=0;j<3;j++)v[j]+=q[j]*weights[i];
    }
    return {label,v:space?transform(space,v):v};
  });
}
const gap=(vertices,fn,name)=>vertices.reduce((d,{v,label})=>!name||name===label?Math.min(d,fn(v)):d,Infinity);
const home=A.household(room,walk,time,1066),{life}=home,dt=1/30;
time.setWeather('sun');time.paused=true;life.debug=true;
function settled(id,t){
  home.jump(id);life.age=life.seconds=t;home.advance(0);
  return poseFrame(0).frame;
}
let lap=0;
for(const id of ['sofaFilm','sofaListen','sofaCurl','sillView','floor']){
  const frame=settled(id,8),leg=skin(frame,'leg');
  for(const hand of ['L','R']){
    let d=.01;
    for(const {v:p} of skin(frame,hand))for(const {v:q} of leg){
      if(Math.abs(p[1]-q[1])>d||Math.abs(p[0]-q[0])>d)continue;
      d=Math.min(d,Math.hypot(...sub(p,q)));
    }
    assert.ok(d<.005,id+' floating hand '+hand+': '+d);
    lap=Math.max(lap,d);
  }
}
// A line of sight fixed relative to the face must give the same lip
// outline at either end of a roll, even when the head is almost horizontal.
const lens=(x,y,z)=>A.view([x,1.412+y,.052+z],A.unit([x,y,z]));
const oblique=lens(.62,.04,1),front=lens(0,0,1);
const offset=A.profileTurn(oblique,A.rotation(0));
assert.ok(Math.abs(offset)>.28&&Math.abs(offset)<.35);
assert.ok(Math.abs(A.profileTurn(lens(-.62,.04,1),A.rotation(0))+offset)<1e-5);
assert.ok(Math.abs(A.profileTurn(lens(.62,1.4,1),A.rotation(0)))<.001);
// Conservative face volume in the head bind frame. It follows the roll,
// unlike checking that the wrist pivot is outside a fixed world box.
for(const id of ['napSide','sillSide','sofaFilmSide','sofaSide','sofaPadSide']){
  home.jump(id);
  for(let i=0;i<=45;i++){
    life.age=life.seconds=i/15;home.advance(0);
    const head=poseFrame(dt).frame.subarray(slot('Head')*16),space=inverse(head);
    assert.ok(Math.abs(A.profileTurn(times(front,space),head))<1e-4,id+' frontal lip drift');
    assert.ok(Math.abs(A.profileTurn(times(oblique,space),head)-offset)<1e-4,id+' mouth on roll');
    assert.equal(life.jawDrop,0);
  }
  for(const t of [2.5,8,19]){
    const frame=settled(id,t),space=inverse(frame.subarray(slot('Head')*16));
    for(const hand of ['L','R']){
      const d=gap(skin(frame,hand,space),([x,y,z])=>Math.hypot(x,.98*(y-1.411),.95*(z-.015)));
      assert.ok(d>.091,id+' hand in face '+hand+' at '+t);
    }
  }
}
// Outer envelope of the soft pads, rigid drums, bridge and hinges.
function earDistance([x,y,z],rim){
  x=Math.abs(x)-rim;
  const r=Math.hypot(y,z);
  const width=.128/(rim-.015),ux=(x+rim)*width;
  return Math.min(Math.max(-.03-x,x+.017,r-.0448),Math.max(-.017-x,x+.007,r-.0439),
    Math.max(-.007-x,x+.003,r-.041),Math.max(-.003-x,x+.0016,r-.0397),Math.max(-.0016-x,x,r-.0387),
    .0178*(Math.hypot((x+.029)/.0178,y/.052,z/.044)-1),
    Math.max(Math.abs(z)-.016,Math.abs(x+.015)-.0075,Math.abs(y-.063)-.0115),
    Math.max(Math.abs(z)-.0145,Math.abs(Math.hypot(ux,(y-.066)*.956)-.125)-.008,.066-y),
    Math.max(Math.abs(x-.0002)-.00112,Math.abs(y)-.008,Math.abs(z)-.0101));
}
let contacts=0;
home.jump('sofaListen');
for(const [start,end] of [[.58,4.48],[10.01,14.38]]){
  for(let t=start;t<end;t+=dt){
    life.age=life.seconds=t;home.advance(0);
    const {actor,frame}=poseFrame(dt);
    const m=life.props.find(p=>p.id==='headset').model.slice();
    const scale=Math.hypot(...m.slice(0,3));
    for(let i=0;i<12;i++)m[i]/=scale;
    const space=times(inverse(m),actor),{hold,adjust,wear,rim}=A.headsetAt(life);
    assert.ok(rim<=.1591&&rim>0&&(wear>0||rim<=.104)&&(wear<1||rim<=.144),'headphone width');
    for(const side of ['L','R']){
      const hand=skin(frame,side,space);
      const surface=p=>earDistance(A.mul(p,1/scale),rim)*scale;
      const d=gap(hand,surface);
      assert.ok(d>-.0015,'hand inside headset '+side+' at '+t);
      if(hold>.999||(side==='L'&&adjust>.999)){
        for(const finger of ['Thumb','Index','Middle','Ring','Little']){
          assert.ok(gap(hand,surface,finger)<.0006,finger+' lost ear cup '+side+' at '+t);
        }
        contacts++;
      }
    }
  }
}
assert.ok(contacts>=185);
// Test the raised seam of the satchel in its own rotated bind frame.
const bagRig=A.satchelRig(order,slot);
function bag([x,y,z]){
  x+=.0724;y-=.9645;z-=.1465;
  return Math.max(Math.abs(.84186*x-.25746*y+.47433*z)-.073,
    Math.abs(.49076*x+.73086*y-.47434*z-.003)-.049,
    Math.abs(-.22454*x+.63211*y+.74163*z+.013)-.031);
}
const passes=[['text','stay',0,1.31],['soda','take',0,6.91],['soda','stay',0,1.41],
  ['sofaListen','stay',0,5.4],['sofaPad','stay',.2,.96],['deskPad','stay',.2,.96],
  ['sofaPillow','stay',.1,.84],['sillView','seat',2.89,5.94],['sofaCurl','seat',2.89,5.94],
  ['sofaSide','seat',3.5,6.1],['sillSide','seat',6.17,8.18],['sofaBack','stay',.1,1.12]];
for(const [id,phase,start,end] of passes){
  home.preview(id,true);
  let frames=0;
  for(let i=0;i<1100;i++){
    home.advance(dt/2);home.advance(dt/2);
    if(life.phase!==phase){if(frames)break;continue}
    if(life.age<start)continue;
    if(life.age>end)break;
    const {frame}=poseFrame(dt);
    const matrix=frame.subarray(slot('Satchel')*16,slot('Satchel')*16+16);
    const before=matrix.slice();
    bagRig(frame,life,walk.hero.seat);
    if(id==='text'||id==='soda')assert.deepEqual(matrix,before,id+' moved a clear bag at '+life.age);
    const space=inverse(matrix);
    for(const group of ['sleeves','L','R',...(phase==='seat'?['leg']:[])]){
      const d=gap(skin(frame,group,space),bag);
      assert.ok(d>-.0005,id+' '+group+' caught on bag at '+life.age+' gap '+d);
    }
    frames++;
  }
  assert.ok(frames>10,'missing bag pass '+id);
}
for(const id of ['dine','sofaCookie','sofaChips']){
  home.jump(id);
  let peak=0,chews=0,down=false;
  for(let i=0;i<9*30;i++){
    life.age=life.seconds=i*dt;home.advance(0);poseFrame(dt);
    peak=Math.max(peak,life.mouth);
    if(life.jawDrop>.41&&!down)chews++;
    down=life.jawDrop>.41;
    if(down)assert.ok(life.mouth<.08,'chewing with lips apart '+id);
  }
  assert.ok(peak>.29&&peak<.42&&chews>=3&&chews<=5,id+' missed a bite or chew');
}
settled('sofaSide',3);
assert.equal(life.lipPress+life.lipEase+life.jawDrop+life.jawShift,0,'mouth retained a previous meal');
function held(id,stage,item,until,visit){
  home.preview(id,true);
  let samples=0;
  for(let i=0;i<1200;i++){
    home.advance(dt);
    const {actor,frame}=poseFrame(dt);
    if(life.phase!==stage){if(samples)break;continue}
    if(life.age>until)break;
    const m=life.props.find(p=>p.id===item)?.model;
    if(!m)continue;
    visit(skin(frame,'R',times(inverse(m),actor)),life.age);
    samples++;
  }
  assert.ok(samples>30,'missing '+id+' '+item);
}
const button=([x,y,z])=>Math.max(Math.abs(y-.009)-.001,Math.hypot(x+.008,z-.038)-.008);
const remote=([x,y,z])=>Math.hypot(Math.max(0,Math.abs(x)-.0125),Math.max(0,Math.abs(y)-.0015),
  Math.max(0,Math.abs(z)-.0655))-.007;
let presses=0;
for(const scene of Object.values(A.activities))if(scene.pose==='watch'){
  let contact=1,released=0;
  held(scene.id,'remote','remote',2.1,(hand,t)=>{
    if(life.remote<.90)return;
    assert.ok(gap(hand,remote)>-.002,scene.id+' fingers inside case');
    for(const name of ['Hand','Index','Middle','Little'])assert.ok(gap(hand,remote,name)<.003,scene.id+' grip lost '+name);
    const d=gap(hand,button,'Thumb');
    if(t>.85&&t<1.13)contact=Math.min(d,contact);
    if(t>1.2)released=Math.max(d,released);
  });
  assert.ok(contact>-.0015&&contact<.001&&released>.004,scene.id+' missing thumb press');
  presses++;
}
assert.ok(presses>=4);
let bites=0;
held('dine','stay','spoon',8,(hand,t)=>{
  if(t<1.35)return;
  // A narrow ellipse through the handle, restricted to the gripping area.
  const stem=([x,y,z])=>Math.max((Math.hypot(x/width,y/thickness)-1)*thickness,Math.abs(z+.008)-.049);
  assert.ok(gap(hand,stem)>-.0018,'spoon passes through hand at '+t);
  for(const name of ['Thumb','Index'])assert.ok(gap(hand,stem,name)<.002, name+' lost spoon at '+t);
  bites++;
});
assert.ok(bites>150);
// Include the approach and release. Both can cut the fingertips into the
// wood even when all the held frames match the centre of the handle.
for(const file of ['home-state','home-dressing','home-visits','home-continuity','home-continuity-items',
  'chores','home-housework','home-tidy-rig','home-tidy-items'])
  vm.runInNewContext(source(file),{Apt:A},{filename:file+'.js'});
const gallery=A.household(room,walk,time,1066);
gallery.life.debug=true;gallery.setTracePreview(true);
// Keeping the bag still is only correct for a clear pose. When reaching
// into a parcel the right sleeve really would touch it. Test both sides
// of the trigger on the unmodified skin, including the release.
gallery.preview('unpack',true);
let avoids=0,returned=false;
for(let i=0;i<1100;i++){
  gallery.advance(dt/2);gallery.advance(dt/2);
  if(gallery.life.phase!=='handling')continue;
  if(gallery.life.age>2.85)break;
  const {frame}=poseFrame(dt);
  const m=frame.subarray(slot('Satchel')*16);
  const center=()=>transform(m,[-.0724,.9645,.1465]);
  const before=center(),sleeve=skin(frame,'sleeves');
  const test=()=>{
    const space=inverse(m);
    return gap(sleeve,p=>bag(transform(space,p)));
  };
  const blocked=test();
  bagRig(frame,gallery.life,walk.hero.seat);
  const move=Math.hypot(...sub(center(),before));
  assert.ok(move<.044,'overshot the sleeve at '+gallery.life.age);
  if(blocked<-.01){
    assert.ok(test()>.001,'failed to clear parcel hand');
    avoids++;
  }else if(blocked>.016){
    assert.ok(move<.0001,'bag moving without contact at '+gallery.life.age);
    if(avoids)returned=true;
  }
}
assert.ok(avoids>16&&returned,'missing parcel reach and release');
gallery.preview('changePoster',false,'blue');
let pulls=0;
for(let i=0;i<310;i++){
  gallery.advance(dt);
  if(gallery.life.phase!=='handling'){if(pulls)break;continue}
  const {frame,actor}=poseFrame(dt);
  const t=gallery.life.age,yGrip=1.238-A.paperRoll(gallery.life).drop;
  const right=gap(skin(frame,'R',actor),([x,y,z])=>Math.max(Math.hypot(x-.494,z+1.354)-.028,Math.abs(y-yGrip)-.044));
  assert.ok(right>-.001,'finger through roller handle at '+t+' s');
  if(t<1.65||t>5.58)continue;
  const left=gap(skin(frame,'L',actor),([x,y,z])=>Math.max(Math.abs(x-.402)-.0245,
    Math.abs(y-1.072)-.022,Math.abs(z+.91)-.4685));
  assert.ok(right<.001&&Math.abs(left)<.001,'lost grip or rail at '+t+' s');
  pulls++;
}
assert.ok(pulls>110,'missing roller contact');
console.log('Sink '+Math.round(depth*1000)+' mm, tub '+Math.round(tub*1000)+' mm, max lap gap '+
  (lap*1000).toFixed(2)+' mm, 5 rolls, '+passes.length+' bag passes, '+contacts+' ear contacts, 3 foods, '+
  presses+' remote presses, '+bites+' utensil frames, '+pulls+' roller frames passed.');

// Check the skin, including the bottom of the cuffs. The wrist joint can
// be clear even when the little finger or the hem crosses the table.
function dinnerContacts(controller){
  const {life,paths}=controller;
  const table=([x,y,z])=>Math.min(
    Math.max(Math.hypot(x-3.69,z-.65)-.596,y-.772,.698-y),
    Math.max(Math.hypot(x-3.387,z-.4)-.152,y-.787,.772-y));
  const plate=([x,y,z])=>{
    const r=Math.hypot(x,z);
    return Math.min(Math.max(y-.008,-y,r-.082),
      Math.max(.007-y,y-.0212,r-.123,.007+.286*(r-.08)-y));
  };
  const mug=([x,y,z])=>Math.max(Math.hypot(x,z)-.04-y*.043,Math.abs(y)-.067);
  let count=0,carried=0,placed=false,closest=1,rackGap=1;
  function samples(stage){
    const {actor,frame}=poseFrame(dt);
    const tag=[life.scene.id,life.dish,life.phase,life.age.toFixed(3)].join(' ');
    const items=Object.fromEntries(life.props.map(p=>[p.id,p.model]));
    const load=items.usedDish||items.cleanPlate;
    if(stage===2){
      assert.ok(load&&items.emptyCup&&items.spoon,tag+' incomplete load');
      const [x,y,z]=load.slice(12,15);
      // The leading edge passes over the drying rack during the last
      // pivot. Include the rods, end caps and full plate radius.
      if(x>1.59-.123&&x<1.837+.123&&z>4.078-.123&&z<4.318+.123){
        rackGap=Math.min(rackGap,y-.9962);
        assert.ok(y>.9962,tag+' plate through rack');
      }
      const cup=transform(inverse(load),items.emptyCup.slice(12,15));
      assert.ok(Math.abs(cup[1]-.089)<.001&&Math.hypot(cup[0],cup[2])<.078,tag+' cup off the plate');
      const utensil=times(inverse(load),items.spoon);
      for(const p of [[0,-.00696,.085],[0,-.00285,-.057]]){
        const [u,v,w]=transform(utensil,p);
        assert.ok(Math.abs(v-.0211)<.001&&Math.hypot(u,w)<.117,tag+' spoon off the plate');
      }
    }
    const inPlate=load&&times(inverse(load),actor);
    const inCup=load&&times(inverse(items.emptyCup),actor);
    for(const part of ['L','R','sleeves']){
      if(stage===0){
        const d=gap(skin(frame,part,actor),table);
        closest=Math.min(closest,d);
        assert.ok(d>0,tag+' '+part+' in table or mat by '+(-d*1000)+' mm');
      }
      if(!load)continue;
      const palm=skin(frame,part,inPlate);
      assert.ok(gap(palm,plate)>-.0014,tag+' '+part+' through plate');
      assert.ok(gap(skin(frame,part,inCup),mug)>-.0017,tag+' '+part+' through cup');
      if(stage===2&&part!=='sleeves'){
        for(const digit of ['Thumb','Index','Middle','Ring']){
          assert.ok(gap(palm,plate,digit)<.002,tag+' lost rim on '+part+' '+digit);
        }
        carried++;
      }
    }
    if(load&&stage===1){
      const [x,y,z]=items.emptyCup.slice(12,15);
      assert.ok(y+.067<1.206||Math.hypot(x-1.49,z-4.343)>.064,tag+' mug hits tap');
    }
    count++;
  }
  const choose=paths.diningExit,visit=A.routine(21000,1066,time).find(e=>e.id!=='dine'&&e.id!=='sleep');
  time.set(visit.at+1);
  for(const [i,dish] of Object.keys(A.dishes).entries()){
    paths.diningExit=p=>[p.yaw,p.face+1.32,p.face+1.85][i%3];
    controller.preview('dine',true,dish);
    let leaving=false,rose=false;
    for(let j=0;j<1150;j++){
      controller.advance(dt/2);controller.advance(dt/2);
      if(life.scene.id!=='dine')break;
      const t=life.age,phase=life.phase;
      if(phase==='stay'&&t>13&&!leaving){controller.resume();leaving=true}
      if(phase==='rise')rose=true;
      if(phase==='stay'&&t>.52&&t<1.39||phase==='finish'&&t<1.31||
        phase==='rise'&&i<3&&j%3===0)samples(0);
    }
    assert.ok(rose,'missing chair exit for '+dish);
  }
  paths.diningExit=choose;
  controller.preview('cleanDishes',true);
  for(let j=0;j<1200;j++){
    controller.advance(dt/2);controller.advance(dt/2);
    const job=life.task;
    if(!job){placed=true;break}
    if(job.arrived)samples(job.stage);
    else if(job.stage)samples(2);
  }
  assert.ok(placed&&carried>10&&rackGap<1,'missing table to sink hand-off');
  console.log(Object.keys(A.dishes).length+' meals, three exits and wash-up, '+count+
    ' frames, nearest table / mat clearance '+(closest*1000).toFixed(2)+
    ' mm, plate above rack on arrival '+(rackGap*1000).toFixed(2)+' mm.');
}
dinnerContacts(gallery);

// Check the actual screen and back planes against the rig, including the
// instant when the shutter is pressed. Do this after the other fixtures so a
// registered photo cannot replace a scheduled phone activity in their days.
{
  for(const id of ['home-phone','home-snapshot'])vm.runInNewContext(source(id),{Apt:A});
  const phone=new A.Batch();
  A.phoneMesh(phone);
  assert.ok(phone.data.every(Number.isFinite)&&phone.indices.every(i=>i>=0&&i<phone.data.length/10));
  const glass=[],body=[];
  for(let i=0;i<phone.data.length;i+=10){
    const p=phone.data.slice(i,i+3);
    if(phone.data[i+9]===22)glass.push(p);
    if(Math.abs(p[1])<.012)body.push(p);
  }
  const extent=(set,axis)=>Math.max(...set.map(v=>Math.abs(v[axis])));
  assert.ok(Math.abs(extent(glass,0)-.0365)<1e-6&&Math.abs(extent(glass,1)-.0745)<1e-6);
  const cover=Math.max(...body.map(p=>p[2])),screen=Math.min(...glass.map(p=>p[2]));
  assert.ok(Math.abs(cover-.007)<1e-6&&Math.abs(screen+.008)<1e-6);
  const phoneHome=A.household(room,walk,time,1066),state=phoneHome.life;
  time.paused=true;state.debug=true;
  const scenes=Object.keys(A.activities).filter(id=>A.activities[id].prop==='phone');
  assert.ok(scenes.includes('photo')&&scenes.length>=7);
  for(const id of scenes){
    phoneHome.jump(id);
    const touches={L:1,R:1};
    for(const t of id==='photo'?[3.2,6.86,11.3]:[3,3.44,5.23,7.42,8.32,9.15,11.5]){
      state.age=state.seconds=t;phoneHome.advance(0);
      const {frame,actor}=poseFrame(dt);
      const space=times(inverse(state.props.find(p=>p.id==='phone').model),actor);
      for(const hand of ['L','R']){
        const vertices=skin(frame,hand,space);
        // The enlarged camera and key bounds include all their bevels.
        const hardware=gap(vertices,([x,y,z])=>Math.min(
          Math.max(Math.abs(x-.0171)-.0181,Math.abs(y-.0552)-.0182,Math.abs(z-.01035)-.00365),
          Math.max(Math.abs(Math.abs(x)-.03995)-.0005,Math.abs(y-(x>0?.0375:.031))-(x>0?.013:.0095),Math.abs(z)-.0024)));
        assert.ok(hardware>.002,id+' clips phone hardware '+hand+' '+hardware);
        const d=gap(vertices,([x,y,z])=>Math.max(Math.abs(x)-.0395,Math.abs(y)-.078,screen-z,z-cover));
        assert.ok(d>-.00025&&d<.001,id+' incorrect phone grip '+hand+' '+d);
        touches[hand]=Math.min(touches[hand],gap(vertices,([x,y,z])=>
          Math.max(Math.abs(x)-.0365,Math.abs(y)-.0745,Math.abs(z-screen)),'Thumb'));
      }
    }
    assert.ok(touches.R<.00055&&(id==='photo'||touches.L<.00055),id+' thumb did not touch glass');
  }
  console.log(scenes.length+' phone poses preserved the grip, taps and lens clearance.');
}
