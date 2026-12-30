// Dependency-free check of the authored routes, obstacle response and the source files.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const crypto=require('node:crypto'),path=require('node:path');
const root=path.resolve(__dirname,'..'),release=path.resolve(root,'assets/miki');
const source=['geometry','form','fittings','garden','workstation','game-room','apartment','arcade','walk','gait','buildings','district','city-detail','minato','transit','daylight'].map(n=>require('../tools/project.cjs').source(n)).join('\n');
const Apt=vm.runInNewContext(source+'\nApt');
const home=Apt.apartment(),walk=Apt.walk(home);
const {hero,orbit,places}=walk;
// Clock controls must never gate the actor's simulation.
{
  const clock=Apt.clock();
  const start=clock.minutes;
  assert.equal(clock.dayMinutes,12);
  for(const [duration,perMinute] of [[12,120],[30,48],[60,24]]){
    clock.set(start);
    clock.paused=true;
    const sun=clock.sun.slice();
    clock.setDayMinutes(duration);
    clock.advance(60);
    assert.equal(clock.dayMinutes,duration);
    assert.ok(clock.paused);
    assert.deepEqual(clock.sun,sun);
    assert.equal(clock.minutes,start);
    clock.paused=false;
    clock.advance(60);
    assert.equal(clock.minutes,start+perMinute);
    clock.advance((duration-1)*60);
    assert.equal(clock.minutes,start);
  }
  clock.set(1439);
  clock.setDayMinutes(60);clock.advance(1);
  clock.setDayMinutes(30);clock.advance(1);
  assert.ok(Math.abs(clock.minutes-.2)<1e-8,'duration switch must retain the fractional minute');
  clock.setDayMinutes(0);
  assert.equal(clock.dayMinutes,30);
  clock.setDayMinutes(12);
  clock.set(1320);
  assert.equal(clock.tower,1,'tower lit at 22:00');
  clock.set(1439);clock.advance(.5);
  assert.equal(clock.minutes,0);
  assert.equal(clock.tower,0,'tower off at midnight');
  assert.equal(clock.sky[3],1,'apartment still lit');
  for(let minute=0;minute<1440;minute++){
    clock.set(minute);
    if(minute<=1080)assert.equal(clock.tower,0);
    assert.ok(Math.abs(Math.hypot(...clock.sun)-1)<1e-6);
    assert.ok(clock.sky.every(x=>x>=0&&x<=1));
    if(minute<240||minute>=1200){
      assert.equal(clock.sky[0],0);
      assert.equal(clock.sky[3],1);
    }
    if(minute>=420&&minute<1020){
      assert.equal(clock.sky[0],1);
      assert.equal(clock.sky[3],0);
    }
  }
  clock.set(1320);clock.paused=true;
  const {x,z}=hero,night=clock.sun.slice();
  for(let k=0;k<115;k++){
    clock.advance(1/60);walk.move(1/60,0,-1,false);
  }
  assert.equal(clock.minutes,1320);
  assert.deepEqual(clock.sun,night);
  assert.ok(Math.hypot(hero.x-x,hero.z-z)>.3);
  walk.reset(5);assert.ok(walk.interact()!==false);
  for(let k=0;k<600&&hero.action!=='seated';k++){
    clock.advance(1/60);walk.move(1/60,0,0,false);
  }
  assert.equal(hero.action,'seated');
  assert.equal(clock.minutes,1320);
  clock.paused=false;clock.advance(1);
  assert.equal(clock.minutes,1322);
  walk.reset();
  const lamps=Apt.lampVolume(home);
  for(const {x,y,z} of home.lamps){
    const i=Math.floor((x+6)*8),j=Math.floor(y*8),k=Math.floor((z+5)*8);
    const energy=lamps.data[4*(i+lamps.width*(j+k*lamps.height))+3];
    assert.ok(energy>0,'unlit lamp at '+[x,y,z]);
  }
  console.log('12/30/60 minute days, rollover, paused movement and seating, '+home.lamps.length+' indoor light sources passed.');
}
function validate(){
  assert.ok(hero.x>-5.9&&hero.x<5.5&&hero.z>-4.8&&hero.z<4.9);
  for(const b of home.solids){
    const d=Math.hypot(Math.max(0,Math.abs(hero.x-b.x)-b.w),Math.max(0,Math.abs(hero.z-b.z)-b.d));
    assert.ok(d>.288,'collision '+JSON.stringify({hero,b,d}));
  }
}
// The orbit may cross a partition. The character must remain visible,
// and the camera's elevation must still match the requested pitch.
function checkOrbit(dt,aspect=1.6){
  const c=walk.camera(dt,aspect);
  assert.equal(c.first,false,walk.locate()+' automatic first person');
  const head=Apt.transform(c.view,[hero.x,1.4,hero.z]);
  assert.ok(head[2]<-.3&&Math.abs(head[1])<-head[2]*c.lens[1],'head in frame');
  assert.ok(Math.abs(c.view[6]-Math.sin(orbit.pitch))<1e-5,'orbit pitch changed');
  const arm=Math.hypot(c.eye[0]-hero.x,c.eye[2]-hero.z);
  if(c.eye[1]>.181&&c.eye[1]<2.749)
    assert.ok(Math.abs(arm-orbit.zoom*Math.cos(orbit.pitch))<1e-5,'unexpected zoom');
  for(const w of home.walls)if(Math.abs(c.eye[0]-w.x)<w.w&&Math.abs(c.eye[2]-w.z)<w.d)
    assert.ok(c.cut?.planes.length,'opaque wall at camera');
}
for(let i=0;i<places.length;i++){
  walk.reset(i);validate();
  assert.equal(walk.locate(),places[i][0]);
  checkOrbit(.016);
  const {pitch,zoom}=orbit;
  for(const [a,r] of [[pitch,zoom],[-.58,.85],[.98,4.55]]){
    orbit.pitch=a;orbit.zoom=r;
    for(let k=0;k<80;k++){
      orbit.yaw=k*Math.PI/40;
      checkOrbit(.08,r===.85?.46:1.6);
    }
  }
  orbit.first=true;
  assert.ok(walk.camera(.016,1.6).first,'manual first person');
  orbit.first=false;
  checkOrbit(.016);
}
for(const [place,yaw] of [[7,Math.PI],[8,Math.PI],[10,0]]){
  walk.reset(place);
  Object.assign(orbit,{pitch:.14,yaw,zoom:2.4});
  checkOrbit(1/60);
  const {cut}=walk.camera(0,16/9);
  assert.ok(cut?.planes.some(({plane})=>plane[3]>.99),'partition must fade');
  orbit.first=true;
  assert.equal(walk.camera(0,16/9).cut,null,'manual first-person view is opaque');
}
walk.reset(10);orbit.yaw=Math.PI/2;
assert.equal(walk.camera(1/60,16/9).cut,null,'clear hallway should be opaque');
assert.equal(home.glass.length,2,'two independent reflection planes');
for(const p of home.glass){
  assert.ok(p.corners.length>=4&&p.corners.every(q=>Math.abs(q[p.axis]-p.at)<1e-5));
}
orbit.mode='auto';
for(const [index,yaw] of [[10,0],[7,2.544],[8,0]]){
  walk.reset(index);
  orbit.yaw=yaw;
  const cam=walk.camera(.016,16/9);
  assert.ok(cam.first&&!cam.cut,'tight space should trigger first person');
  assert.equal(orbit.first,false,'auto must not latch the manual toggle');
  assert.equal(orbit.mode,'auto','room change must keep the mode');
  orbit.mode='fade';
  checkOrbit(.016);
  orbit.mode='auto';
}
walk.reset(10);
orbit.yaw=0;
assert.ok(walk.camera(.016,16/9).first);
orbit.yaw=Math.PI/2;
assert.ok(!walk.camera(.016,16/9).first,'return to third person in open space');
for(let i=0;i<places.length;i++){
  walk.reset(i);
  for(let j=0;j<80;j++){
    orbit.yaw=j*Math.PI/40;
    const {eye,first,cut}=walk.camera(1/30,16/9);
    assert.ok(eye.every(Number.isFinite)&&!cut,'solid walls in auto mode');
    if(!first)for(const b of home.walls)
      assert.ok(Math.abs(eye[0]-b.x)>b.w||Math.abs(eye[2]-b.z)>b.d,'lens in a solid wall');
  }
}
orbit.mode='fade';
walk.reset();orbit.yaw=0;
function go(x,z,name){
  for(let frame=0;frame<420;frame++){
    const a=x-hero.x,b=z-hero.z,d=Math.hypot(a,b);
    if(d<.021)break;
    const size=Math.max(d,.224);
    walk.move(1/60,a/size,b/size,false);validate();checkOrbit(1/60);
  }
  assert.ok(Math.hypot(hero.x-x,hero.z-z)<.03,'blocked '+JSON.stringify({x,z,hero}));
  if(name)assert.equal(walk.locate(),name);
}
// No teleports between rooms. Exercise the cross hall, both bedroom
// doors and the two separate routes from the entrance to the WC and bath.
go(1.31,-3.815,'落地窗');go(1.31,.66);go(-3.22,.66,'走廊');
go(-3.22,-3.08,'主卧');go(-3.22,.66);go(-.56,.66);go(-.56,-2.426,'游戏房');go(-.56,-3.21,'窗边榻');
go(-.56,.66);go(-3.07,.66);go(-3.07,3.021,'洗面室');go(-4.967,3.021,'浴室');
go(-3.07,3.021);go(-3.07,.66);go(-.43,.66);go(-.43,2.087);
go(-1.742,2.087,'厕所');go(-.43,2.087);go(-.43,3.944,'玄关');
go(-.43,.66);go(.873,.66);go(.873,3.62,'厨房');go(2.83,3.62,'厨房');
go(.873,3.62);go(.873,.538);go(2.155,.538,'餐厅');go(1.51,-1.83,'客厅');
// The vanity and toilet cannot be crossed directly. The wet room
// is only accessible from the dressing room, never via the hall.
for(const [i,dx,dz] of [[6,1,0],[7,0,-1],[8,-1,0]]){
  walk.reset(i);orbit.yaw=0;
  for(let j=0;j<160;j++){walk.move(1/60,dx,dz,true);validate()}
  assert.equal(walk.locate(),places[i][0]);
}
for(const fps of [15,30,60]){
  walk.reset();orbit.yaw=0;
  for(let i=0;i<fps*5;i++){walk.move(1/fps,0,-1,true);validate()}
  assert.ok(Math.abs(hero.z+4.439)<.001);
  for(let i=0;i<fps*5;i++){walk.move(1/fps,1,0,true);validate()}
}
walk.reset();
const heading=orbit.yaw;
for(let j=0;j<136;j++){
  walk.move(1/60,0,-1,false);validate();
  assert.ok(!walk.camera(1/60,1.6).first);
  assert.ok(Math.abs((hero.x-places[0][1])*Math.cos(heading)-(hero.z-places[0][2])*Math.sin(heading))<.001);
}
console.log('All '+places.length+' locations, continuous routes, wall and camera checks passed.');
// Check the same bind hierarchy and palette samples used in the browser.
const raw=fs.readFileSync(path.join(release,'Miki-LOD2.glb'));
const length=raw.readUInt32LE(12),model=JSON.parse(raw.toString('utf8',20,20+length));
const skin=model.skins[0],names=skin.joints.map(i=>model.nodes[i].name);
const order=[],stride=names.length*16,slot=name=>names.indexOf(name);
function visit(id,parent,origin){
  const i=skin.joints.indexOf(id);
  if(i<0)return;
  const node=model.nodes[id],p=Apt.add(origin,node.translation||[0,0,0]);
  order.push([16*i,parent,...p]);
  for(const child of node.children||[])visit(child,i*16,p);
}
visit(skin.skeleton??skin.joints[0],-1,[0,0,0]);
const clips={};
for(const key of ['tide','walk']){
  const {frames,view}=model.animations.find(a=>a.extras?.[key]).extras[key];
  const data=model.bufferViews[view];
  const matrices=new Float32Array(raw.buffer,raw.byteOffset+28+length+data.byteOffset,frames*stride);
  clips[key]={frames,matrices,original:matrices};
}
Apt.relaxMotion(clips,order,slot);
const pivot=new Map(order.map(([i,parent,...p])=>[i,p]));
const bends={L:[],R:[]};
const flex=(a,b,c)=>Math.acos(Apt.dot(Apt.unit(Apt.sub(b,a)),Apt.unit(Apt.sub(c,b))))*180/Math.PI;
for(const [key,clip] of Object.entries(clips)){
  for(let f=0;f<clip.frames;f++){
    const frame=clip.matrices.subarray(f*stride,(f+1)*stride);
    const at=(i,p)=>Apt.transform(frame.subarray(i),p);
    for(const [i,j,...p] of order){
      if(j>=0)assert.ok(Math.hypot(...Apt.sub(at(i,p),at(j,p)))<.00001,'disconnected joint '+names[i/16]);
    }
    for(const [side,shift] of [['R',15],['L',0]]){
      const i=16*slot('Hand.'+side),k=16*slot('Foot.'+side);
      const wrist=at(i,pivot.get(i));
      assert.ok(wrist[1]<.89&&wrist[1]>.75,'hand outside rest/swing range');
      const phase=(f+shift)%30;
      const original=clip.original.subarray(f*stride+k,f*stride+k+16);
      if(key==='tide')assert.deepEqual(frame.subarray(k,k+16),original);
      if(key!=='tide'){
        // A different part of the sole carries the weight as the heel
        // comes up. Test its world position, including actor travel.
        if(phase>=1&&phase<=17){
          const x=pivot.get(k)[0];
          const pin=phase<=4?[x,0,-.052]:phase<=10?[x,0,.02]:
            phase<=14?[x,0,.091]:phase<=15?[x,.001,.1003]:[x,.00765,.1336];
          const prev=(f+clip.frames-1)%clip.frames;
          const old=Apt.transform(clip.matrices.subarray(prev*stride+k),pin);
          const diff=Apt.sub(at(k,pin),old);
          diff[2]+=Apt.stride.length/Apt.stride.frames;
          // At frame 16 the tip takes over partway through the sample.
          assert.ok(Math.hypot(...diff)<(phase===16?.001:.0003),'moving contact '+side+' '+phase);
          assert.ok(Math.abs(at(k,pin)[1])<.0003,'off floor '+side+' '+phase);
        }
        const joint=name=>{const j=16*slot(name+'.'+side);return at(j,pivot.get(j))};
        const knee=flex(joint('Thigh'),joint('Shin'),joint('Foot'));
        if(phase===3)assert.ok(knee>15&&knee<22,'knee at loading');
        if(phase>=8&&phase<=11)assert.ok(knee>6&&knee<15,'stance knee');
        if(phase>=21&&phase<=23)assert.ok(knee>43&&knee<60,'swing knee');
        bends[side].push(flex(joint('UpperArm'),joint('Forearm'),wrist));
      }
      if(key!=='tide'&&(phase===0||phase===15)){
        assert.ok(wrist[2]*at(k,pivot.get(k))[2]<0,'arm and same-side foot should oppose');
      }
    }
  }
}
for(const angles of Object.values(bends))
  assert.ok(Math.max(...angles)-Math.min(...angles)>7,'elbows should bend during swing');
// Compare the head in character space over all four cycles, excluding
// forward travel. Also check the toe lift through the passing phase.
function headRange(data,axis){
  const i=slot('Head')*16;
  const track=Array.from({length:clips.walk.frames},(_,f)=>
    Apt.transform(data.subarray(f*stride+i),pivot.get(i))[axis]);
  return 1000*(Math.max(...track)-Math.min(...track));
}
for(const [axis,max] of [[2,5],[1,18],[0,39]]){
  const before=headRange(clips.walk.original,axis),after=headRange(clips.walk.matrices,axis);
  assert.ok(after<max&&after<before);
  console.log('Head '+('XYZ'[axis])+' range in mm: '+before.toFixed(1)+' -> '+after.toFixed(1));
}
for(let f=0;f<clips.walk.frames;f++){
  const offsets=[-1,1].map(side=>{
    const i=16*slot(side<0?'Foot.R':'Foot.L');
    const mat=clips.walk.matrices.subarray(f*stride+i);
    const phase=(f+(side>0?15:0))%30;
    if(phase>=5&&phase<=11)
      assert.ok(Apt.transform(mat,[side*.058,0,.119])[1]>.01,'low swinging toe');
    return Apt.transform(mat,pivot.get(i));
  });
  if(Math.abs(offsets[0][2]-offsets[1][2])<.14)
    assert.ok(offsets[1][0]-offsets[0][0]>.08,'insufficient ankle clearance');
}
console.log('Idle and gait pass all 360 samples, including support feet and opposing arms.');
// Shoulders and pelvis turn in opposite directions over a stride.
const spans={Thigh:[],UpperArm:[]};
for(let f=0;f<clips.walk.frames;f++){
  const frame=clips.walk.matrices.subarray(f*stride,(f+1)*stride);
  for(const [name,range] of Object.entries(spans)){
    const endpoint=side=>{
      const i=16*slot(name+'.'+side);
      return Apt.transform(frame.subarray(i),pivot.get(i));
    };
    const [x,,z]=Apt.sub(endpoint('L'),endpoint('R'));
    range.push(Math.atan2(-z,x));
  }
}
const {Thigh,UpperArm}=spans;
const corr=Apt.dot(Thigh,UpperArm)/(Math.hypot(...Thigh)*Math.hypot(...UpperArm));
assert.ok(corr<-.92&&Math.max(...UpperArm)<Math.max(...Thigh),'shoulder counter-rotation');
console.log('Shoulder / hip turning correlation: '+corr.toFixed(3));
// Exercise the same quaternion crossfade used in the running player.
{
  const rig=Apt.stepRig(order,slot,clips.tide.matrices);
  const frame=new Float32Array(stride);
  const player=fs.readFileSync(path.join(release,'source/web_motion.js'),'utf8');
  const shoes=[slot('Foot.R'),slot('Foot.L')];
  const mix=vm.runInNewContext(player.slice(player.indexOf('function quat('),player.indexOf('function samplePlay('))+
    '\nmixPose',{skinOrder:order,upload:frame,shoes});
  const idle=clips.tide.matrices.subarray(0,stride);
  const sample=f=>clips.walk.matrices.subarray(f*stride,(f+1)*stride);
  const check=()=>{
    let floor=Infinity;
    for(const foot of shoes){
      const x=pivot.get(16*foot)[0];
      for(const [y,z] of [[0,-.052],[0,.091],[.001,.1003],[.00765,.1336]])
        floor=Math.min(floor,Apt.transform(frame.subarray(16*foot),[x,y,z])[1]);
    }
    assert.ok(Math.abs(floor)<.0005,'shoe contact through transition');
    for(const [i,j,...p] of order)if(j>=0)
      assert.ok(Math.hypot(...Apt.sub(Apt.transform(frame.subarray(i),p),
        Apt.transform(frame.subarray(j),p)))<.00001,'transition joint '+names[i/16]);
    const h=16*slot('Hips'),height=Apt.transform(frame.subarray(h),pivot.get(h))[1];
    assert.ok(height>.81&&height<.853,'unnatural root shift');
  };
  const smooth=t=>t*t*t*(10+t*(-15+6*t));
  for(let f=Math.ceil(rig.start);f<rig.start+rig.release*Apt.stride.frames/Apt.stride.length;f++){
    const elapsed=(f-rig.start)*Apt.stride.length/Apt.stride.frames;
    frame.set(sample(f));
    if(elapsed<rig.landing)mix(idle,smooth(elapsed/rig.landing));
    rig.apply(frame,{pose:idle,elapsed,duration:rig.landing},true);
    rig.steer(frame,.19);
    check();
  }
  for(let phase=0;phase<30;phase++){
    for(let i=1;i<16;i++){
      const pose=sample(phase),t=i/16;
      frame.set(idle);mix(pose,smooth(t));
      rig.apply(frame,{pose,phase,elapsed:.48*t,duration:.48},false);
      check();
      if(i%4===0){
        const partial=frame.slice();
        frame.set(sample(phase+2));mix(partial,.5);
        rig.apply(frame,{pose:partial,elapsed:.08,duration:.16,resume:true},true);
        check();
      }
    }
  }
  console.log('Start, steering, all 30 stop phases and interrupted stops passed.');
}
// The map can place the actor within reach of a seat in these rooms.
const nearby={2:'diningWN',4:'master',5:'desk',8:'wc',11:'guest'};
for(let i=0;i<places.length;i++){
  walk.reset(i);
  assert.equal(walk.nearest()?.place.id,nearby[i],places[i][0]);
  if(nearby[i])continue;
  const before={...hero};
  assert.ok(!walk.canSit());
  walk.interact();assert.deepEqual({...hero},before,places[i][0]);
}
function beside(gap=.67,dz=0){
  walk.reset();
  Object.assign(hero,{x:home.sofa.front-gap,z:home.sofa.z+dz,yaw:Math.PI/2});
}
for(const [gap,z] of [[.952,0],[.32,.71],[-.73,0],[.8,.6],[.32,-1.1]]){
  beside(gap,z);assert.ok(!walk.canSit());walk.interact();assert.equal(hero.action,'free');
}
for(const [gap,z,fps] of [[.95,0,60],[.31,.65,30],[.58,-.19,15],[.348,0,30]]){
  beside(gap,z);validate();
  assert.ok(walk.canSit());walk.interact();
  assert.equal(hero.action,'approach');
  for(let f=0;f<fps*6&&hero.action!=='seated';f++){
    walk.move(1/fps,0,0,false);
    if(hero.action==='approach')validate();
    const cam=walk.camera(1/fps,1.6);
    assert.ok(!cam.first&&Math.abs(cam.view[6]-Math.sin(orbit.pitch))<1e-5,'approach orbit');
  }
  assert.equal(hero.action,'seated');
  assert.ok(Math.abs(hero.x-home.sofa.anchor)<1e-5&&Math.abs(hero.z-home.sofa.z)<1e-5);
  assert.ok(Math.abs(Math.cos(hero.yaw-home.sofa.yaw)-1)<.0001);
  walk.interact();
  for(let f=0;f<fps*2.3;f++)walk.move(1/fps,0,0,false);
  assert.equal(hero.action,'free');validate();
}
beside();walk.interact();walk.move(.016,1,0,false);
assert.equal(hero.action,'free','manual movement cancels navigation');
walk.interact();walk.interact();assert.equal(hero.action,'free');
const seatRig=Apt.seatRig(order,slot);
beside();walk.interact();
let seated=0,previousHead;
for(let f=0;f<600;f++){
  walk.move(1/60,0,0,false);
  const state=hero.seat;
  if(!state)continue;
  const o=(f%clips.tide.frames)*stride,frame=clips.tide.matrices.slice(o,o+stride);
  seatRig(frame,state,f/60);
  const at=(i,p)=>Apt.transform(frame.subarray(i),p);
  const joint=name=>at(16*slot(name),pivot.get(16*slot(name)));
  for(const [i,j,...p] of order)if(j>=0)
    assert.ok(Math.hypot(...Apt.sub(at(i,p),at(j,p)))<.00001,'seat joint '+names[i/16]);
  const head=joint('Head');
  if(previousHead)assert.ok(Math.hypot(...Apt.sub(previousHead,head))<.03,'abrupt seat motion');
  previousHead=head;
  const feet=['Foot.L','Foot.R'].map(joint);
  const support=['Foot.L','Foot.R'].map(name=>{
    const i=16*slot(name);
    return at(i,[pivot.get(i)[0],0,.091])[1];
  });
  assert.ok(Math.abs(Math.min(...support))<.0005,'at least one support foot');
  if(state.down>0){
    for(const y of support)assert.ok(Math.abs(y)<.0001,'ground contact during transfer');
  }
  if(hero.action==='seated'){
    assert.ok(Math.abs(joint('Hips')[1]-home.sofa.seat-.098)<.001);
    assert.ok(joint('Hips')[2]<-.38);
    assert.ok(feet[1][2]-feet[0][2]>.07,'staggered feet');
    // A fixed wrist height above the floor let raised fingers pass.
    // Measure against the corresponding thigh and require a relaxed palm.
    for(const side of ['.L','.R']){
      const hand=joint('Hand'+side),tip=joint('Middle3'+side);
      const hip=joint('Thigh'+side),knee=joint('Shin'+side);
      const axis=Apt.unit(Apt.sub(knee,hip)),v=Apt.sub(hand,hip);
      const along=Apt.dot(axis,v),offset=Math.hypot(...Apt.sub(v,Apt.mul(axis,along)));
      assert.ok(along>.205&&along<.25&&offset>.070&&offset<.086,'wrist above thigh');
      assert.ok(tip[1]<hand[1]-.021&&tip[1]>hand[1]-.055&&tip[2]>hand[2]+.06,'fingers on lap');
    }
    if(++seated===48)walk.move(.016,1,0,false);
  }
}
assert.equal(seated,48);assert.equal(hero.action,'free');
console.log('Sofa proximity, cancellation, pivot, sitting, foot contact and standing passed.');
// Clear aisles on both sides of the table, including the route round
// the sofa. The desk can also be approached from behind its backrest.
walk.reset(2);orbit.yaw=0;
go(2,-.615);go(5.08,-.615);go(5.08,.35);
go(5.08,.94);assert.equal(walk.nearest().place.id,'diningES');
walk.reset(5);orbit.yaw=0;go(-.68,-1.89);
assert.equal(walk.nearest().place.id,'desk');
walk.interact();
for(let f=0;f<600&&hero.action!=='seated';f++){
  walk.move(1/60,0,0,false);
  if(hero.action==='approach')validate();
}
assert.equal(hero.action,'seated');assert.equal(hero.seat.place.id,'desk');
assert.equal(home.seats.filter(s=>s.kind==='chair').length,3);
assert.equal(home.seats.filter(s=>s.id.startsWith('dining')).length,2);
assert.equal(home.seats.filter(s=>s.kind==='bed').length,2);
assert.equal(home.seats.filter(s=>s.kind==='daybed').length,1);
walk.play();
assert.ok(hero.game.active);
assert.ok(walk.camera(.016,1.6).first,'arcade screen close-up');
orbit.first=true;
assert.ok(!walk.camera(.016,1.6).first,'arcade orbit');
orbit.first=false;
for(let i=0;i<180;i++)walk.move(1/60,0,0,false);
assert.ok(hero.game.over);
walk.play();
for(let i=0;i<180;i++){
  if(i===120)walk.play();
  walk.move(1/60,0,0,false);
}
assert.equal(hero.game.score,1);assert.ok(!hero.game.over);
walk.interact();assert.ok(!hero.game.active);assert.equal(hero.action,'seated');
walk.reset(11);walk.play();assert.ok(!hero.game.active);
console.log('Two dining places, game desk, jump, retry and exit passed.');
for(const place of home.seats)for(const fps of [30,60]){
  walk.reset();
  Object.assign(hero,{x:place.standX,z:place.standZ,yaw:place.yaw+Math.PI});
  validate();
  assert.equal(walk.nearest(place.solid)?.place,place,place.id+' approach');
  walk.interact(place.solid);
  let sat=false,slept=false,last;
  for(let f=0;f<fps*18&&hero.action!=='free';f++){
    walk.move(1/fps,0,0,false);
    const s=hero.seat,cam=walk.camera(1/fps,16/9);
    assert.ok(!cam.first,place.id+' during '+hero.action);
    if(!s)continue;
    const o=(f%clips.tide.frames)*stride,frame=clips.tide.matrices.slice(o,o+stride);
    seatRig(frame,s,f/fps);
    const world=Apt.rotation(hero.yaw,hero.x,hero.z);
    const joint=(n,v)=>{
      const i=slot(n)*16;
      return Apt.transform(Apt.times(world,frame.subarray(i)),v||pivot.get(i));
    };
    const points=['Head','Hips','Hand.L','Hand.R','Foot.L','Foot.R','Shin.L','Shin.R'].map(n=>joint(n));
    if(last)for(const [j,p] of points.entries())
      assert.ok(Math.hypot(...Apt.sub(p,last[j]))*fps<3.2,place.id+' discontinuity '+s.stage);
    last=points;
    const sill=place.kind==='daybed';
    const heels=['L','R'].map(side=>joint('Foot.'+side,[side==='L'?.05:-.05,0,-.052]));
    if(sill&&s.tuck){
      for(const [x,y,z] of heels){
        if(z< -3.82)assert.ok(y>.43,'heel catches window seat edge');
        assert.ok(z> -4.41,'heel hits window shelf');
      }
      for(const p of points.slice(2,4))assert.ok(p[2]>-4.382,'hand hits window shelf');
    }
    if(!s.rest&&s.tuck<.085&&s.slide%1===0){
      const y=['Foot.L','Foot.R'].map(n=>joint(n,[pivot.get(slot(n)*16)[0],0,.091])[1]);
      assert.ok(Math.abs(Math.min(...y))<.0005,place.id+' missing support '+s.stage);
    }
    if(hero.action==='seated'){
      assert.ok(!cam.first,place.id+' seated view');
      const hip=sill?[place.cushionX,place.seat+.098,place.cushionZ]:[place.x,place.seat+.098,place.z];
      assert.ok(Math.hypot(...Apt.sub(points[1],hip))<.001);
      if(sill){
        assert.equal(s.tuck,1);
        assert.ok(points[0][0]<hip[0]-.07&&points[0][0]>-1.86,'head near the wall cushion');
        const face=joint('Head',Apt.add(pivot.get(16*slot('Head')),[0,0,.1]));
        assert.ok(face[2]<points[0][2]-.085,'gaze out the window');
        for(const [x,y,z] of heels){
          assert.ok(Math.abs(y-.435)<.004&&x>hip[0]+.33&&z< -3.85,'heels rest on the cushion');
        }
        for(const knee of points.slice(6,8))assert.ok(knee[1]>hip[1]+.20,'knees drawn up');
      }
      if(place.id==='desk')for(const hand of points.slice(2,4)){
        assert.ok(hand[0]<-1.77&&hand[1]>.79&&hand[1]<.88,'hands reach desktop');
      }
      assert.ok(Math.cos(hero.yaw-(sill?Math.PI/2:place.face??place.yaw))>.9999);
      if(!sat){
        walk.recline();sat=true;
        if(place.restView){assert.equal(hero.action,'lie');continue}
        assert.equal(hero.action,'seated');
      }
      walk.interact();
    }
    if(hero.action==='lying'){
      assert.ok(!cam.first);
      const head=points[0];
      assert.ok(Math.abs(head[0]-place.bedX+.63)<.04&&Math.abs(head[2]-place.bedZ)<.04);
      for(const foot of points.slice(4,6)){
        assert.ok(Math.abs(foot[1]-place.seat-(sill?.109:.089))<.005);
        assert.ok(Math.abs(foot[2]-place.bedZ)<.14);
      }
      slept=true;
      if(fps===30)walk.move(1/fps,1,0,false);
      else walk.interact();
      assert.equal(hero.action,'sitUp');
    }
  }
  assert.ok(sat);assert.equal(slept,!!place.restView);
  assert.equal(hero.action,'free');assert.equal(hero.seat,null);validate();
}
console.log('All seats, bed transitions, approach routes, foot support and release passed.');
// Keep the chosen walking style and its full weight transfer.
{
  const i=16*slot('Hips');
  const x=Array.from({length:clips.walk.frames},(_,f)=>
    Apt.transform(clips.walk.matrices.subarray(f*stride+i),pivot.get(i))[0]);
  assert.ok(Math.abs(Math.max(...x)-Math.min(...x)-.0706)<.001);
  const rig=Apt.stepRig(order,slot,clips.tide.matrices);
  // During a turn the ball of the supporting foot stays put even when
  // the heel lifts. A fully planted sole must not turn or slide.
  const footprints=frame=>['L','R'].map(side=>{
    const i=16*slot('Foot.'+side);
    const m=Apt.times(Apt.rotation(hero.yaw,hero.x,hero.z),frame.subarray(i));
    return [-.052,.091].map(z=>Apt.transform(m,[pivot.get(i)[0],0,z]));
  });
  for(const seating of [false,true])for(const fps of [15,30,60]){
    const angles=[Math.PI/2,-Math.PI/2,2,-2,Math.PI,-Math.PI];
    if(seating)angles.push(0,1.25,-1.25);
    for(const angle of angles){
      walk.reset();
      if(seating){
        beside(.348);hero.yaw=home.sofa.yaw-angle;
        walk.interact();walk.move(1/fps,0,0,false);
      }else{
        orbit.yaw=angle;hero.yaw=0;
      }
      const start=[hero.x,hero.z];
      let last,swings=[],raised=-1;
      for(let f=0;f<2*fps;f++){
        // Release early on half-turns. A tap must finish the turn in place.
        const tap=Math.abs(angle)===Math.PI;
        walk.move(1/fps,0,seating||(tap&&f>0)?0:1,false);
        const frame=clips.tide.matrices.slice(f*stride,(f+1)*stride);
        if(seating){
          if(hero.seat.stage!=='turn')break;
          seatRig(frame,hero.seat,f/fps);
        }else{
          assert.deepEqual([hero.x,hero.z],start,'standing turn travelled');
          if(!hero.pivot)break;
          if(f===0&&fps===60){
            assert.ok(hero.look*angle>0,'gaze leads the turn');
            assert.equal(hero.yaw,0,'hips wait for the weight shift');
          }
          rig.pivot(frame,hero.pivot);rig.steer(frame,hero.look);
        }
        const feet=footprints(frame);
        const gaps=feet.map(points=>Math.min(...points.map(p=>p[1])));
        assert.ok(Math.abs(Math.min(...gaps))<.0005,'turn lost floor contact');
        const lifted=gaps.findIndex(v=>v>.008);
        if(lifted>=0&&lifted!==raised){
          assert.notEqual(lifted,swings.at(-1),'successive steps alternate');
          swings.push(lifted);
        }
        raised=lifted;
        if(last){
          const drift=feet.map((points,i)=>Math.max(...points.map((p,j)=>Math.hypot(...Apt.sub(p,last[i][j])))));
          // A 15 Hz interval can straddle the exchange of support. Test
          // each foot on intervals when it is planted at both ends.
          for(const i of [0,1]){
            const onBall=points=>Math.abs(points[1][1])<.0001;
            if(onBall(feet[i])&&onBall(last[i]))
              assert.ok(Math.hypot(...Apt.sub(feet[i][1],last[i][1]))<.0005,'support point slid during turn');
            const grounded=points=>points.every(p=>Math.abs(p[1])<.0001);
            if(grounded(feet[i])&&grounded(last[i]))
              assert.ok(drift[i]<.0003,'planted heel or toe moved during turn');
          }
        }
        last=feet;
      }
      const count=seating?3:2;
      assert.equal(swings.length,count,'alternating swing feet');
      assert.ok(Math.cos(hero.yaw-(seating?home.sofa.yaw:angle))>.9999,'final heading');
    }
  }
  console.log('Step counts, heel and toe locks in both turning directions passed.');
}
// Reverse mid-stride at all 30 phases, retaining the gait clock and a
// planted heel/ball. A stationary two-step pivot is tested separately.
{
  const player=fs.readFileSync(path.join(release,'source/web_motion.js'),'utf8');
  const sample=vm.runInNewContext(player.slice(player.indexOf('function resample('),player.indexOf('const jointList='))+'\nresample');
  const rig=Apt.stepRig(order,slot,clips.tide.matrices);
  const frame=new Float32Array(stride);
  const soles=['L','R'].map(s=>16*slot('Foot.'+s));
  const joint=n=>Apt.transform(frame.subarray(slot(n)*16),pivot.get(slot(n)*16));
  for(const fps of [15,30,60])for(let phase=0;phase<30;phase++){
    walk.reset();
    Object.assign(hero,{x:1.48,z:-3.42,yaw:0});
    orbit.yaw=0;
    for(let j=0;j<fps*.6;j++)walk.move(1/fps,0,1,false);
    hero.walkPhase=phase;
    let last,steps=0;
    for(let f=0;f<2*fps;f++){
      const d=walk.move(1/fps,0,-1,false);
      validate();
      assert.ok(!hero.pivot&&d*fps>.41,'reversal interrupted the walk');
      const p=hero.bend;
      if(!p)break;
      hero.walkPhase=(p.base+p.at+120)%120;
      sample(clips.walk.matrices,120,hero.walkPhase,frame);
      rig.corner(frame,p);rig.steer(frame,hero.look);
      const world=Apt.rotation(hero.yaw,hero.x,hero.z);
      const feet=soles.map(i=>{
        const mat=Apt.times(world,frame.subarray(i)),x=pivot.get(i)[0];
        return [-.052,.091].map(z=>Apt.transform(mat,[x,0,z]));
      });
      assert.ok(Math.hypot(...Apt.sub(joint('Shin.L'),joint('Shin.R')))>.088,'knees crossed');
      assert.ok(joint('Hips')[1]>.81,'hips dropped during turn');
      if(last)for(let i=0;i<2;i++){
        const planted=points=>points.every(pt=>Math.abs(pt[1])<.0001);
        if(planted(feet[i])&&planted(last[i]))for(const j of [0,1])
          assert.ok(Math.hypot(...Apt.sub(feet[i][j],last[i][j]))<.0003,'turning foot slid');
      }
      last=feet;
      steps++;
    }
    assert.ok(steps>fps*.7&&Math.cos(hero.yaw)<-.999,'uncompleted walking reversal');
  }
  console.log('Moving half turns at 30 entry phases and 15/30/60 Hz passed.');
}
const tower=Apt.cityPosition(0,0);
assert.ok(Math.abs(Math.hypot(...tower)-1283.6)<1);
const az=([x,z])=>Math.atan2(x,-z);
assert.ok(az(tower)<az(Apt.cityPosition(-444,259)));
assert.ok(az(Apt.cityPosition(-444,259))<az(Apt.cityPosition(133,998)));
assert.ok(Apt.buildings.length>3000);
console.log('Tower distance and skyline order verified.');
// The nearby profiles replace blocks in place. Every face indexes a
// complete surveyed ENU vertex, and the skyline includes the side window.
const city=Apt.district;
assert.ok(city.profiles.size>60&&city.blocks.length>Apt.buildings.length);
for(const [i,{v,f}] of city.profiles){
  assert.equal(v.length%3,0);
  const height=city.blocks[i][5];
  for(let k=2;k<v.length;k+=3)assert.ok(v[k]>=0&&v[k]<=height*8);
  for(const row of f){
    assert.equal(row.length%3,1);
    assert.ok(row.slice(1).every(j=>j>=0&&3*j<v.length));
  }
}
for(const [,rings] of city.plan)for(const points of rings){
  assert.ok(points.length>=6&&points.length%2===0&&points.every(Number.isFinite));
}
const geo=Apt.minato(),ranges=Apt.cityRanges(geo);
assert.ok(geo.data.every(Number.isFinite)&&geo.indices.every(i=>i*10<geo.data.length));
const heightMap=Apt.cityHeights();
assert.equal(heightMap.heights.length,heightMap.size**2);
const poses=new Float32Array(16*16);
assert.equal(Apt.trainPoses(15,120,poses),0);
// Index fixed objects at rail height once. Check points in each car's
// local frame, including the sweep through curves and under the canopies.
const rails=new Map();
for(let i=0;i<geo.data.length;i+=10){
  const x=geo.data[i],y=geo.data[i+1]+Apt.observer.height,z=geo.data[i+2];
  if(y<5.9||y>10.3)continue;
  const key=4096*Math.floor(x/13)+Math.floor(z/13);
  if(!rails.has(key))rails.set(key,[]);
  rails.get(key).push([x,z,geo.data[i+9]]);
}
function railClear(k){
  const X=poses[k+12],Z=poses[k+14],co=poses[k],si=poses[k+2];
  const key=4096*Math.floor(X/13)+Math.floor(Z/13);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const cell=rails.get(key+i*4096+j);
    if(cell)for(const [x,z,m] of cell){
      const w=(x-X)*co+(z-Z)*si,d=(z-Z)*co-(x-X)*si;
      assert.ok(Math.abs(w)>1.67||Math.abs(d)>10.04,'rail clearance, material '+m);
    }
  }
}
const services=new Set();
// Five minutes cover a gap, a single consist, and a passing pair.
for(let i=0;i<30*300;i++){
  const n=Apt.trainPoses(i/30,830,poses);
  services.add(n);
  assert.ok(poses.every(Number.isFinite));
  for(let j=0;j<n;j++){
    const k=j*16;
    if(i%10===0)railClear(k);
    assert.ok(Math.abs(Math.hypot(poses[k],poses[k+2])-1)<.00001);
    if(j%8){
      const gap=Math.hypot(poses[k+12]-poses[k-4],poses[k+14]-poses[k-2]);
      assert.ok(gap>19.65&&gap<20.32,'railcar separation on bend');
    }
  }
}
assert.deepEqual([...services].sort((a,b)=>a-b),[0,8,16]);
// Frustum rejection is conservative across both the long glass and
// its short return. Compare every skipped triangle against the same
// homogeneous clip planes used by WebGL, at different aspect ratios.
for(const [yaw,aspect] of [[-1.2,.6],[-.122,16/9],[.94,1.3],[1.78,16/9],[2.7,.58]]){
  const vp=Apt.times(Apt.perspective(.86,aspect,6,4800),
    Apt.view([2.68,1.49,-4.64],Apt.unit([-Math.sin(yaw),.12,Math.cos(yaw)])));
  const flags=new Uint8Array(geo.data.length/10);
  for(let j=0;j<flags.length;j++){
    const i=j*10,x=geo.data[i],y=geo.data[i+1],z=geo.data[i+2];
    const w=x*vp[3]+y*vp[7]+z*vp[11]+vp[15];
    for(let k=0;k<3;k++){
      const a=x*vp[k]+y*vp[k+4]+z*vp[k+8]+vp[k+12];
      if(a< -w)flags[j]|=1<<(2*k);
      if(a>w)flags[j]|=2<<(2*k);
    }
  }
  let after=0;
  const check=end=>{
    for(let i=after;i<end;i+=3){
      const a=geo.indices[i],b=geo.indices[i+1],c=geo.indices[i+2];
      assert.ok(flags[a]&flags[b]&flags[c],'visible sector omitted');
    }
  };
  ranges(vp,(start,length)=>{check(start);after=start+length});
  check(geo.indices.length);
}
console.log('Survey meshes, street boundaries, view clipping and both train directions passed.');
const records=fs.readFileSync(path.join(release,'SHA256SUMS.txt'),'utf8').trim().split(/\r?\n/);
for(const entry of records){
  const [expected,file]=entry.split('  ');
  const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(release,file))).digest('hex');
  assert.equal(actual,expected,file);
}
console.log(records.length+' source checksums match assets/miki/SHA256SUMS.txt.');
