// Offline, dependency-free checks on the real model and final household poses.
'use strict';
const assert=require('node:assert/strict');
const {Apt,room,walk,hero,time,raw,length,model,order,slot,bind,poseFrame}=require('./companion.cjs');
const {sub,dot,cross,mul,transform,clamp,rotation}=Apt;
const home=Apt.household(room,walk,time,1066),{life}=home;
const rig=Apt.clothRig(order,slot),p=rig.pattern,x=rig.positions;
assert.equal(p.count,2*p.tailRows*p.tracks+p.columns*(p.edge+p.hem-p.join+2));

function attribute(i){
  const a=model.accessors[i],v=model.bufferViews[a.bufferView];
  const Type={5126:Float32Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array}[a.componentType];
  const size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
  assert.ok(Type&&size&&!v.byteStride);
  return new Type(raw.buffer,raw.byteOffset+28+length+(v.byteOffset||0)+(a.byteOffset||0),a.count*size);
}

function attach(name){
  const m=model.meshes.find(m=>m.name===name).primitives[0],a=m.attributes;
  const v=attribute(a.POSITION),n=attribute(a.NORMAL),j=attribute(a.JOINTS_0),f=attribute(m.indices);
  const garment=name==='Tailoring',ids=Apt.clothPanels(v,j,f,garment,slot);
  for(const id of [1,2,4,5])assert.ok(ids.includes(id),name+' panel '+id);
  for(const [k,side] of ['L','R'].entries()){
    const bone=slot('StreamerTip.'+side);
    for(let i=0;i<ids.length;i++)if(j[4*i]===bone)assert.equal(ids[i],4+k);
  }
  if(!garment)return rig.attach(ids,v,n,true);
  const cut=Apt.refineFabric(f,ids,v,n,attribute(a.COLOR_0),attribute(a.TEXCOORD_0));
  assert.ok(cut.triangles.length+cut.other.length>f.length);
  assert.ok(cut.ids.length<65536&&!cut.ids.includes(0));
  assert.ok(cut.ids.includes(1)&&cut.ids.includes(2)&&!cut.ids.includes(3),"only the two visible skirt tiers");
  for(let i=0;i<cut.triangles.length;i+=3){
    const a=cut.ids[cut.triangles[i]];
    assert.ok(a&&a===cut.ids[cut.triangles[i+1]]&&a===cut.ids[cut.triangles[i+2]]);
  }
  return {cut,index:rig.attach(cut.ids,cut.pos,cut.norm,false)};
}
// Upload the piping first, just like the source model. A waistband
// index is an address in the shared pose texture, not a mesh vertex ID.
attach('Linework');
const {cut,index}=attach('Tailoring');
const stream=rig.finish();
const pos=i=>stream.subarray(8*index[2*i+1],8*index[2*i+1]+3);
const {samples,sheets}=Apt.skirtDraft;
const band=cut.waistband(index);
const stride=samples+1,binding=sheets[0].rows*stride,opening=(sheets[0].rows+1+sheets[1].rows)*stride;

// Compare the edges themselves. Identical radii on meshes of different
// densities still leave cracks when the two polygons rotate.
function seamEdges(triangles,address){
  const edges=[];
  for(let i=0;i<triangles.length;i+=3)for(let k=0;k<3;k++){
    const a=address(triangles[i+k]),b=address(triangles[i+(k+1)%3]);
    if(a>=0&&b>=0)edges.push(Math.min(a,b)+'/'+Math.max(a,b));
  }
  return edges.sort();
}
const sash=seamEdges(cut.other,i=>-band[i]-1);
assert.equal(sash.length,25);
assert.equal(new Set(sash).size,sash.length);
assert.ok(index[1]>0);
assert.deepEqual(sash,seamEdges(cut.triangles,i=>i<=samples?index[2*(i%samples)+1]:-1));
const dist=(v,a,b)=>Math.hypot(v[a*3]-v[b*3],v[a*3+1]-v[b*3+1],v[a*3+2]-v[b*3+2]);
function warp(v,k){
  let top=0,connect=0,lower=0;
  for(let j=0;j<Math.floor(sheets[0].last);j++){
    const a=j*p.columns+k;
    top+=dist(v,a,a+p.columns);
    if(j<p.join)connect=top;
  }
  for(let i=p.second+k;i<p.tails-p.columns;i+=p.columns)lower+=dist(v,i,i+p.columns);
  return [top,lower,connect+lower];
}
const cutLengths=Array.from({length:p.columns},(_,k)=>warp(p.rest,k));
function verifyCut(scene){
  for(let k=0;k<p.columns;k++){
    const actual=warp(x,k);
    for(let j=0;j<3;j++)assert.ok(actual[j]<=cutLengths[k][j]+.00001,scene+' stretched warp '+k+'/'+j);
  }
  for(let i=0;i<=samples;i++){
    const a=pos(binding+i),b=pos(binding+stride+i);
    for(let j=0;j<3;j++)assert.equal(a[j],b[j],scene+' unsewn flounce '+i);
  }
}

// On a raised thigh the front edge must stay at the unmodified drop
// of the pattern, allowing a small amount for the scallops and drape.
function verifyLap(scene,frame){
  const joint=name=>transform(frame.subarray(slot(name)*16),bind.get(slot(name)*16));
  const hip=joint('Hips'),axis=Apt.unit(Apt.add(...['L','R'].map(side=>
    sub(joint('Shin.'+side),joint('Thigh.'+side)))));
  const drop=bind.get(slot('Hips')*16)[1]-p.rest[(p.tails-p.columns)*3+1];
  for(let i=0;i<samples;i++){
    const reach=dot(sub(pos(opening+i),hip),axis);
    assert.ok(reach<drop+.026,scene+' hem pulled towards knee at '+i);
    if(i===0)assert.ok(reach>drop-.036,scene+' collapsed front');
  }
}
// There is a UV split at centre front. Both copies must keep the same
// physical position, normal, pressure and fold depth in every pose.
function verifySeam(scene){
  verifyCut(scene);
  const {samples,sheets}=Apt.skirtDraft;
  let start=0;
  for(const {rows,id} of sheets){
    for(let row=0;row<=rows;row++){
      const a=start+row*(samples+1),b=a+samples;
      assert.equal(cut.ids[a],id);assert.equal(cut.ids[b],id);
      assert.equal(cut.uv[2*a],0);assert.equal(cut.uv[2*b],1);
      assert.equal(cut.uv[2*a+1],cut.uv[2*b+1]);
      const first=8*index[a*2+1],last=8*index[b*2+1];
      for(let i=0;i<8;i++){
        assert.ok(Math.abs(stream[first+i]-stream[last+i])<1e-6,scene+' seam '+id+' row '+row);
      }
    }
    start+=(rows+1)*(samples+1);
  }
}

function jump(id){
  home.jump(id);life.age=life.seconds=7;home.advance(0);
  const state=poseFrame(0);
  assert.ok(rig.update(0,state.frame,hero,state.actor,life.pressure));
  return state;
}

// Segment against triangle, both directions. The broad phase is a sweep
// along the dress axis with two further bounding-box rejection tests.
function crosses(from,to){
  const [v,a,b]=to,d=sub(a,v),e=sub(b,v);
  for(let i=0;i<3;i++){
    const n=sub(from[(i+1)%3],from[i]),r=cross(n,e),det=dot(d,r);
    if(Math.abs(det)<1e-12)continue;
    const q=sub(from[i],v),u=dot(q,r)/det;
    if(u<0||u>1)continue;
    const t=cross(q,d),w=dot(n,t)/det;
    if(w<0||w+u>1)continue;
    const f=dot(e,t)/det;
    if(f>.0001&&f<.9999)return true;
  }
  return false;
}
function panels(scene){
  verifySeam(scene);
  const items=[];
  for(let j=0;j<cut.triangles.length;j+=3){
    const a=cut.triangles[j],v=[pos(a),pos(cut.triangles[j+1]),pos(cut.triangles[j+2])];
    const min=[],max=[];
    for(let i=0;i<3;i++){
      min.push(Math.min(v[0][i],v[1][i],v[2][i]));
      max.push(Math.max(v[0][i],v[1][i],v[2][i]));
    }
    items.push({id:cut.ids[a],v,min,max});
  }
  items.sort((a,b)=>a.min[2]-b.min[2]);
  for(let i=0;i<items.length;i++){
    const a=items[i];
    for(let j=i+1;j<items.length;j++){
      const b=items[j];
      if(b.min[2]>a.max[2])break;
      if(a.id===b.id||b.min[0]>a.max[0]||a.min[0]>b.max[0]||b.min[1]>a.max[1]||a.min[1]>b.max[1])continue;
      assert.ok(!(crosses(a.v,b.v)||crosses(b.v,a.v)),scene+' crossing '+a.id+'/'+b.id);
    }
  }
}

function legs(scene,frame){
  const joint=name=>transform(frame.subarray(slot(name)*16),bind.get(slot(name)*16));
  for(const side of ['.R','.L']){
    const hip=joint('Thigh'+side),knee=joint('Shin'+side),foot=joint('Foot'+side);
    // A lower leg is never weight bearing on a seat. Under a loaded
    // thigh the vertex shader compresses the tissue against the pad,
    // particularly while the knee passes over a raised chair bolster.
    for(const [a,b,space] of [[hip,knee,.036],[knee,foot,.059]]){
      const dir=sub(b,a),l2=dot(dir,dir);
      for(let i=0;i<cut.ids.length;i++){
        if(cut.ids[i]>3)continue;
        const v=pos(i),q=sub(v,a),d=sub(q,mul(dir,clamp(dot(dir,q)/l2)));
        const seat=hero.seat?.place;
        const loaded=a===hip&&seat&&d[1]<0&&hero.seat.down>.95&&
          ((seat.id==='desk'&&v[1]<seat.seat+.041)||(hero.seat.rest>.8&&v[1]<seat.seat+.018));
        const limit=loaded?space*.66:space;
        assert.ok(dot(d,d)>limit*limit,scene+' leg clearance '+i);
      }
    }
  }
}
// Both the mesh and the shader use the pad in the actor's frame.
function chairProfile(scene,frame){
  const [ux,uz,cx,cz]=rig.form.chairFrame;
  const [width,depth,rim]=rig.form.chairPad;
  const point=(name,side)=>transform(frame.subarray(slot(name+side)*16),bind.get(slot(name+side)*16));
  const inset=([x,,z])=>Math.min(width-Math.abs(ux*x+uz*z+cx),depth-Math.abs(ux*z-uz*x+cz));
  assert.ok(Math.abs(ux*ux+uz*uz-1)<1e-5&&rim>0);
  for(const side of ['.L','.R']){
    const a=point('Thigh',side),b=point('Shin',side);
    assert.ok(inset(a)>.115,scene+' hip must be supported');
    const mid=Apt.add(a,mul(sub(b,a),.65));
    assert.ok(inset(mid)<-.073,scene+' unweighted thigh beyond the rounded pad');
    assert.ok(inset(b)<-.169,scene+' free knee');
  }
}
function sideProfile(scene,frame){
  const hip=transform(frame.subarray(slot('Hips')*16),bind.get(slot('Hips')*16));
  let crest=-1,high=-1,low=1;
  for(let i=0;i<p.tails;i++){
    const y=x[3*i+1]-hip[1];
    crest=Math.max(crest,y);
    if(i>=p.tails-p.columns){high=Math.max(high,y);low=Math.min(low,y)}
  }
  assert.ok(crest>.14&&crest<.16,scene+' yoke must follow the hip');
  assert.ok(high<crest-.009&&high>.112&&low<-.118,scene+' drape from raised leg to cushion');
}
const scenes=['window','dine','sofaBook','floor','sillRead','sofaCurl','deskPC','nap','napSide','sofaSide','sofaProne','sleep'];
for(const scene of scenes){
  const {frame,actor}=jump(scene);
  assert.ok(x.every(Number.isFinite)&&stream.every(Number.isFinite));
  panels(scene);legs(scene,frame);
  if(scene!=='window')verifyLap(scene,frame);
  if(scene==='dine'||scene==='deskPC')chairProfile(scene,frame);
  if(scene==='napSide'||scene==='sofaSide')sideProfile(scene,frame);
  assert.equal(rig.update(0,frame,hero,actor,life.pressure),false);
}
console.log(scenes.length+' dress poses, '+cut.ids.length+' garment vertices, sealed seams, layer separation and leg clearance passed.');

{
  const {frame,actor}=jump('napSide'),first=x.slice();
  for(let i=0;i<65;i++)rig.update(1/30,frame,hero,actor,life.pressure);
  assert.ok(rig.sleeping);
  const n=rig.steps;
  assert.equal(rig.update(1/30,frame,hero,actor,life.pressure),false);
  assert.equal(rig.steps,n);
  panels('settled napSide');
  hero.x+=.008;
  assert.ok(rig.update(1/30,frame,hero,rotation(hero.yaw,hero.x,hero.z),life.pressure));
  assert.ok(!rig.sleeping&&rig.steps>n);
  rig.enabled=false;
  assert.equal(rig.update(.2,frame,hero,actor,life.pressure),false);
  rig.enabled=true;hero.x-=.008;
  assert.ok(rig.update(0,frame,hero,actor,life.pressure));
  assert.deepEqual(x,first);
  life.hidden=true;
  assert.equal(rig.update(1,frame,hero,actor,life.pressure),false);
  life.hidden=false;
  assert.ok(rig.update(1,frame,hero,actor,life.pressure));
  assert.deepEqual(x,first);
}
console.log('Sleep, wake, redraw, original mode, hidden actor and long-frame resets passed.');

// The near tape should follow the rounded crown, then hang below the
// edge of the daybed. Compare to the actual pillow dimensions in the room.
{
  const {actor}=jump('sillRead'),loads=life.pressure;
  let onEdge=0,free=0;
  for(let j=0;j<cut.ids.length;j++){
    if(cut.ids[j]<4)continue;
    const [x,y,z]=transform(actor,pos(j));
    if(z>-3.86&&y<.364)free++;
    if(z< -3.902)continue;
    let u=x;
    for(let n=0;n<8;n++){
      const t=clamp((u+1.924)/.212);
      u=x+loads[2]*4.48*t*t*(3-2*t);
    }
    const radius=Math.hypot(Math.max(0,Math.abs(u+1.883)-.1315),z+3.908);
    if(radius>=.05)continue;
    let surface=.4785+Math.sqrt(.05**2-radius**2);
    for(let i=0;i<loads.length;i+=4){
      const d=(x-loads[i])**2+(z-loads[i+1])**2;
      surface-=Math.max(0,1-d*loads[i+3])**3*loads[i+2]*(i===8?1:.72);
    }
    assert.ok(y>=surface-.001,'tape inside pillow at '+j);
    if(y<surface+.016)onEdge++;
  }
  assert.ok(onEdge&&free,'tape must bend over the edge and hang free');
}

// Check intermediate poses where an end-pose test misses the contact.
// Resolve a short lead-in so that each sample includes cloth momentum.
function transition(id,begin,sample,fps=30){
  const dt=1/fps;
  home.preview(id,true);
  let tracking=false;
  for(let i=0;i<20*fps;i++){
    home.advance(dt);
    const s=hero.seat;
    if(!s)continue;
    const {frame,actor}=poseFrame(dt);
    if(!tracking&&!begin(s))continue;
    rig.update(tracking?dt:0,frame,hero,actor,life.pressure);
    tracking=true;
    verifyCut(id+' transition');
    if(sample(s)){
      panels(id+' transition');legs(id+' transition',frame);
      return;
    }
  }
  assert.fail('did not reach '+id+' transition');
}
transition('floor',s=>s.down>.57,s=>s.tuck>.05);
transition('sillView',s=>s.tuck>.09,s=>s.tuck>.48);
transition('sofaCurl',s=>s.tuck>.25,s=>s.tuck>.66);
transition('deskPC',s=>s.down>.90,()=>hero.yaw<-.22);
transition('napSide',s=>s.rest>.13,s=>s.rest>.49);
transition('sofaSide',s=>s.rest>.29,s=>s.rest>.51);
transition('sofaSide',()=>life.phase==='stay'&&life.age>1.4,()=>life.age>2.04);
transition('sofaProne',()=>life.phase==='stay'&&life.age>1.4,()=>life.age>1.82);
// At the higher rate the near tape sweeps across a crease between
// two frames of the 30 Hz roll.
transition('sofaProne',()=>life.phase==='stay'&&life.age>1.4,()=>life.age>2.345,60);
console.log('Pillow edge, raised knees, chair swivel, recline and mid-roll passed.');


// The swivel is time dependent. Check both the descent and the return
// with the body still moving, including the point where the feet replant.
{
  const dt=1/30;
  home.preview('deskPC',true);
  let down=false,turned=false,returning=false,up=false;
  for(let i=0;i<30*30;i++){
    home.advance(dt);
    const seat=hero.seat;
    if(!seat||(!down&&!seat.down))continue;
    const {actor,frame}=poseFrame(dt);
    rig.update(down?dt:0,frame,hero,actor,life.pressure);
    down=true;
    verifySeam('deskPC swivel');
    if(seat.down===1){
      verifyLap('deskPC swivel',frame);
      if(hero.yaw< -1.3)turned=true;
    }
    if(!returning&&life.phase==='stay'&&life.age>.5){
      home.resume();returning=true;
    }
    if(returning&&seat.down<.03){up=true;break}
  }
  assert.ok(down&&turned&&returning&&up,'complete gaming chair sit, swivel and rise');
  console.log('Waistband and flounces stitched, warp limits and gaming chair cycle passed.');
}

// Identical one-second half-turn at three presentation rates, sampled
// every tenth of a second. Compare the whole cage, not a selected tip.
const idle=jump('window').frame;
function turn(fps){
  const result=[];
  function step(t){
    const a=Math.PI*t*t*(3-2*t);
    hero.yaw=a;hero.x=.135*(1-Math.cos(a));hero.z=.16*Math.sin(a);
    rig.update(t===0?0:1/fps,idle,hero,rotation(a,hero.x,hero.z),life.pressure);
  }
  life.cutId++;step(0);
  const n=rig.steps;let swing=0;
  for(let i=1;i<=fps;i++){
    step(i/fps);
    if(i%(fps/10)===0)result.push(x.slice());
    for(let k=p.tails*3;k<x.length;k++)swing=Math.max(swing,Math.abs(x[k]-rig.form.goal[k]));
  }
  assert.equal(rig.steps-n,90);
  assert.ok(swing>.043&&swing<.18,'responsive, bounded ribbon movement');
  // After the turn, observe the free edge and both ribbons for a
  // second. Measure their 3-D distance to rest, including any rebound.
  const decay=[];
  for(let i=1;i<=fps;i++){
    step(1);
    if(i%(fps/10)===0)decay.push(x.slice());
  }
  const drift=(sample,start,end)=>{
    let far=0;
    for(let i=3*start;i<3*end;i+=3){
      far=Math.max(far,Math.hypot(sample[i]-x[i],sample[i+1]-x[i+1],sample[i+2]-x[i+2]));
    }
    return far;
  };
  const skirt=v=>drift(v,p.tails-p.columns,p.tails),tape=v=>drift(v,p.tails,p.count);
  const afterTurn=skirt(result.at(-1));
  assert.ok(afterTurn>.005&&afterTurn<.035,'supple hem follows the turn');
  assert.ok(decay.slice(2).every(v=>skirt(v)<.003&&tape(v)<.014),'settled after 300 ms');
  assert.ok(decay.every((v,i)=>!i||skirt(v)<skirt(decay[i-1])+.0004),'hem rebounds after stopping');
  if(fps===60)console.log('After 300 ms, maximum hem drift '+(1000*skirt(decay[2])).toFixed(2)+
    ' mm, maximum ribbon drift '+(1000*tape(decay[2])).toFixed(2)+' mm.');
  return result;
}
const ref=turn(30);
let error=0;
for(const fps of [60,120]){
  const actual=turn(fps);
  for(let i=0;i<actual.length;i++){
    const sum=actual[i].reduce((s,v,j)=>s+(v-ref[i][j])**2,0);
    error=Math.max(error,Math.sqrt(sum/x.length));
  }
}
assert.ok(error<.001);
console.log('30/60/120 Hz turns, peak coordinate RMS difference '+(error*1000).toFixed(3)+' mm.');

