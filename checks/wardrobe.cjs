// Offline checks with the actual GLB hierarchy, room, household and final IK.
// No image comparison, network connection or browser installation required.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {Apt,room,walk,hero,time,raw,length,model,order,slot,bind,poseFrame}=require('./companion.cjs');
for(const file of ['coats','home-outerwear','home-wardrobe','home-wardrobe-hair']){
  const src=require('../tools/project.cjs').source(file);
  vm.runInNewContext(src,{Apt,Math,Float32Array,Uint16Array,Uint32Array},{filename:file+'.js'});
}
const home=Apt.household(room,walk,time,1066),{life}=home;
const wardrobe=Apt.homeWardrobe(null,order,slot);
const outfits=['classic','lounge','pajamas','winter',...Object.keys(Apt.coatCuts)],styles=['classic','bun','loose'];
const names=['Tailoring','Porcelain','Graphite silk','Metalwork','Linework','Leather','Amethyst','Ivory','Nylon','Iris'];
const originals=[],packed=new Map();
function attribute(key){
  const a=model.accessors[key],v=model.bufferViews[a.bufferView];
  const T={5121:Uint8Array,5123:Uint16Array,5126:Float32Array}[a.componentType];
  assert.ok(T&&!v.byteStride);
  return new T(raw.buffer,raw.byteOffset+28+length+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='SCALAR'?1:+a.type[3]));
}
// Simulated and analytic skirts share a VAO with two index ranges. The
// alternative hair selection must preserve both ranges and their offsets.
for(const mesh of model.meshes){
  const primitive=mesh.primitives[0],a=primitive.attributes,base=attribute(primitive.indices);
  const pos=attribute(a.POSITION),joints=attribute(a.JOINTS_0),material=model.materials[primitive.material].name;
  const id=names.indexOf(material),piece={id,vao:mesh.name,index:{count:base.length,componentType:5123}};
  let src=base;
  if(id===0||id===4){
    const labels=Apt.clothPanels(pos,joints,base,id===0,slot);
    const other=id===0?Apt.refineFabric(base,labels,pos,attribute(a.NORMAL),attribute(a.COLOR_0),attribute(a.TEXCOORD_0)).other:
      base.filter(i=>labels[i]!==1&&labels[i]!==2);
    piece.fabric={bodyCount:other.length};
    src=new Uint16Array(base.length+other.length);src.set(base);src.set(other,base.length);
  }
  const before=src.slice(),all=wardrobe.register(piece,mesh,src,()=>[pos,joints]);
  assert.deepEqual(src,before);
  assert.deepEqual(all.subarray(0,before.length),before);
  originals.push(piece);packed.set(mesh.name,{all,pos,joints});
}
function select(outfit,hair){
  life.outfit=outfit;life.hair=hair;
  assert.equal(wardrobe.select(life),outfit==='classic');
}
function masks(outfit,hair){
  const dressed=outfit==='classic',plait=hair!=='bun';
  const parts=wardrobe.pieces;
  assert.equal(parts.some(p=>p.id===5),dressed,'bag, loafers or gloves');
  assert.equal(parts.some(p=>p.id===3),dressed,'metal fixtures');
  assert.equal(parts.some(p=>p.id===8),dressed,'stockings');
  assert.equal(!!wardrobe.suit,!dressed);
  assert.equal(!!wardrobe.hair,!plait);
  assert.equal(parts.filter(p=>[6,7,9].includes(p.id)).length,20,'face parts');
  let handCount=0,clipCount=0,braidCount=0;
  for(const piece of parts){
    const {id,index,fabric,offset=0}=piece;
    const {all,pos,joints}=packed.get(piece.vao);
    assert.ok(index.count>0&&index.count%3===0);
    const end=offset/2+index.count+(fabric?.bodyCount||0);
    assert.ok(end<=all.length);
    if(id===0||id===4)assert.equal(!!fabric,dressed);
    const visible=all.subarray(offset/2,end);
    for(const i of visible){
      const j=joints[i*4];
      if(id===1&&!dressed){
        assert.ok(Math.abs(pos[3*i])>.235&&pos[3*i+1]<.904,'uncovered body or leg');
        handCount++;
      }
      if(id===0||id===4){
        if(j===slot('Head')||j===slot('Plait.4'))clipCount++;
        else assert.ok(dressed,'old jacket or hem');
      }
      if(id===2&&j>=slot('Plait.1')&&j<=slot('PlaitTip'))braidCount++;
    }
  }
  assert.equal(clipCount>0,plait);
  assert.equal(braidCount>0,plait);
  if(!dressed)assert.ok(handCount>17000,'missing fingers');
}
for(const life of [undefined,{}, {outfit:'missing',hair:'missing'}]){
  assert.equal(wardrobe.select(life),true);
  assert.equal(wardrobe.pieces.length,originals.length);
  for(let i=0;i<originals.length;i++)assert.equal(wardrobe.pieces[i],originals[i]);
}
function geometry(mesh){
  const {xyz,links,weights,paint,faces,frames}=mesh,n=xyz.length/3;
  assert.ok(n>1000&&n<65536&&faces.length%3===0&&faces.every(i=>i<n));
  assert.ok(xyz.every(Number.isFinite)&&paint.every(Number.isFinite));
  assert.equal(links.length,n*4);
  for(let i=0;i<links.length;i+=4){
    let sum=0;
    for(let j=i;j<i+4;j++){
      assert.ok(links[j]%16===0&&links[j]+15<frames.length);
      assert.ok(weights[j]>=0&&weights[j]<=1);
      sum+=weights[j];
    }
    assert.ok(Math.abs(sum-1)<1e-6);
  }
}
const cuts=new Map();
for(const id of outfits)for(const hair of styles){
  select(id,hair);masks(id,hair);
  for(const [key,mesh] of [[id,wardrobe.suit],[hair,wardrobe.hair]]){
    if(!mesh)continue;
    if(!cuts.has(key)){geometry(mesh);cuts.set(key,mesh)}
    assert.equal(cuts.get(key),mesh,'regenerated garment or hair');
  }
}
assert.equal(cuts.size,8);
assert.notDeepEqual(cuts.get('pajamas').xyz,cuts.get('lounge').xyz);
assert.notDeepEqual(cuts.get('winter').xyz,cuts.get('lounge').xyz);
console.log('24 outfit and hair combinations preserve the face, hands, both skirt ranges and fallback look.');

const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function joint(frame,key){
  const j=slot(key)*16;
  return Apt.transform(frame.subarray(j),bind.get(j));
}
function continuity(mesh,label){
  const {surface:p,edges,faces}=mesh;
  assert.ok(p.every(Number.isFinite),label+' non-finite vertex');
  for(let i=0;i<edges.length;i+=2){
    for(let k=0;k<6;k++)assert.ok(Math.abs(p[edges[i]+k]-p[edges[i+1]+k])<.000002,label+' open UV seam');
  }
  for(let i=0;i<faces.length;i++){
    const a=6*faces[i],b=6*faces[i%3===2?i-2:i+1];
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
    if(x*x+y*y+z*z>=.078**2)assert.fail(label+' stretched triangle '+a/6);
  }
}
// Locate a sewn ring in the bind mesh and verify its centre and diameter
// against the solved pivot, without assuming a particular camera angle.
function ring(mesh,part,point,bindRadius){
  const [first,last]=mesh.zones[part];
  let best=Infinity,result;
  const {edges,xyz}=mesh;
  for(let j=0;j<edges.length;j+=2){
    const a=edges[j]/6,b=edges[j+1]/6;
    if(a<first||b>=last||b-a<20)continue;
    const sample=i=>xyz.subarray(i*3,i*3+3);
    const radius=dist(sample(a),sample((a+b)/2))*.5;
    const c=Apt.mul(Apt.add(sample(a),sample((a+b)/2)),.5);
    const score=dist(point,c)+Math.abs(radius-bindRadius);
    if(score<best){best=score;result=[a,b]}
  }
  assert.ok(best<.032,'no ring for '+part);
  return result;
}
const guides=new Map();
for(const id of outfits.slice(1)){
  const mesh=cuts.get(id),joints=[];
  for(const s of ['.R','.L']){
    const g=(zone,key,r,min,max,error)=>{
      const pair=ring(mesh,zone+s,bind.get(slot(key+s)*16),r);
      joints.push({key:key+s,pair,min,max,error});
    };
    g('sleeve','Hand',.027,.025,.077,.047);
    g('sleeve','Forearm',.041,.043,.126,.064);
    g('leg','Shin',.06,.07,.155,.057);
    g('sock','Foot',.031,.031,.097,.067);
  }
  guides.set(id,joints);
}
function checkPose(frame,id,label){
  const {surface:p,xyz,edges,zones}=cuts.get(id);
  for(const {key,pair:[a,b],min,max,error} of guides.get(id)){
    const c=[0,0,0];
    for(let i=a;i<b;i++)for(let k=0;k<3;k++)c[k]+=p[i*6+k]/(b-a);
    assert.ok(dist(c,joint(frame,key))<error,label+' detached '+key);
    const h=(b-a)/2;
    let diameter=0;
    for(let j=a;j<a+h;j++){
      const r=dist(p.subarray(6*j),p.subarray(6*(j+h)));
      diameter=Math.max(diameter,r);
    }
    assert.ok(diameter>min&&diameter<max,label+' collapsed or stretched '+key+' '+diameter);
  }
  const [first,last]=zones['leg.R'],diff=zones['leg.L'][0]-first;
  let joined=0;
  for(let i=0;i<edges.length;i+=2){
    const a=edges[i]/6,b=edges[i+1]/6;
    if(a<first||b>=last||xyz[a*3+1]<.812)continue;
    for(const j of [a,(a+b)/2]){
      const gap=dist(p.subarray(6*j),p.subarray(6*(j+diff)));
      assert.ok(gap<1e-5,label+' split centre seam '+gap);
      joined++;
    }
  }
  assert.ok(joined>=22);
}
function support(mesh,actor,label){
  const {place:seat}=hero.seat,{surface:p,zones}=mesh;
  const angle=seat.face??seat.yaw,X=Math.sin(angle),Z=Math.cos(angle);
  const rug=seat.kind==='floor',desk=seat.id==='desk';
  const surface=seat.seat+(rug?0:desk?.011:.003);
  for(const side of ['.L','.R']){
    const [first,last]=zones['leg'+side];
    let low=Infinity;
    for(let i=6*first;i<6*last;i+=6){
      const [u,y,v]=Apt.transform(actor,p.subarray(i,i+3));
      const x=u-seat.x,z=v-seat.z;
      if(Math.abs(x*Z-z*X)<.135&&Math.abs(x*X+z*Z+(desk?.081:.069))<.153)low=Math.min(low,y);
    }
    assert.ok(low>=surface-.0001&&low<surface+.006,label+' seat '+side+' '+low);
    const [start,end]=zones['sock'+side];
    let heel=Infinity,contact=0;
    for(let i=6*start;i<6*end;i+=6){
      const above=p[i+1]-(rug?seat.seat:desk?.012:0);
      heel=Math.min(heel,above);
      if(above<.002)contact++;
    }
    assert.ok(heel>=-.0001&&heel<.002&&contact>3,label+' heel '+side+' '+heel);
    const base=side==='.R'?0:3;
    assert.ok(mesh.feet.every(Number.isFinite));
    assert.ok(Math.abs(mesh.feet[base+1]-(rug?seat.seat:desk?.012:0)-heel)<.00001,label+' shadow height');
    let nearest=Infinity;
    for(let i=6*start;i<6*end;i+=6){
      if(p[i+1]-mesh.feet[base+1]>.004)continue;
      const [x,,z]=Apt.transform(actor,p.subarray(i,i+3));
      nearest=Math.min(nearest,Math.hypot(x-mesh.feet[base],z-mesh.feet[base+2]));
    }
    assert.ok(nearest<.019,label+' shadow detached from heel');
  }
}
let samples=0;
for(const key of Object.keys(Apt.activities)){
  home.jump(key);life.age=life.seconds=key==='reach'?5:3.71;home.advance(0);
  if(life.hidden)continue;
  for(const outfit of outfits.slice(1)){
    select(outfit,outfit==='pajamas'?'loose':'bun');
    const {frame,actor}=poseFrame(0),copy=frame.slice();
    wardrobe.update(frame,hero,actor,0);
    const label=key+'/'+outfit;
    continuity(wardrobe.suit,label);
    if(wardrobe.hair)continuity(wardrobe.hair,label);
    if(['floor','dine','deskPC'].includes(key))support(wardrobe.suit,actor,label);
    checkPose(frame,outfit,label);samples++;
    assert.deepEqual(frame,copy,'changed the motion palette');
  }
}
assert.ok(samples>=245);
console.log(samples+' pose and garment samples passed seam, joint, topology and finite-coordinate checks.');

// Evaluate the scalar portion of the same material-space quilt function
// used by the GPU. Check the real trouser and sock surfaces against it.
function quiltClearance(){
  const body=Apt.foamSurface.match(/vec3 quiltSurface\(vec2 uv\)\{([\s\S]*?)return vec3\(x,y,z\);/)[1];
  const surface=vm.compileFunction(`
    const {sin,cos,pow,abs,exp,sqrt,max,min}=Math;
    const mix=(a,b,k)=>a+(b-a)*k,bell=x=>exp(-x*x);
    function smoothstep(a,b,v){const t=max(0,min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
    ${body.replace(/\bfloat\b/g,'let')}
    return [x,y,z];
  `,['uv','clothPull','quiltFold']);
  home.jump('sleep');life.seconds=life.age=6.2;home.advance(0);
  let gap=1,total=0;
  for(const outfit of outfits.slice(1)){
    select(outfit,outfit==='pajamas'?'loose':'bun');
    const {frame,actor}=poseFrame(0);
    wardrobe.update(frame,hero,actor);
    const {surface:p,zones}=wardrobe.suit;
    for(const key of ['leg.L','leg.R','sock.L','sock.R']){
      let checked=0;
      const [a,b]=zones[key];
      for(let i=a*6;i<b*6;i+=6){
        const [x,h,z]=Apt.transform(actor,p.subarray(i,i+3));
        if(h<.545)continue;
        const uv={x:.6,y:(z+3.589)/1.751};
        const pull={x:1,y:-.0033,z:0};
        // Invert the almost affine interior of the cloth, including the
        // small lip at the two sides of the mattress.
        for(let j=0;j<3;j++){
          const [px,,pz]=surface(uv,pull,0);
          uv.y+=(z-pz)/1.751;uv.x+=(px-x)/1.515;
        }
        const [px,py,pz]=surface(uv,pull,0);
        assert.ok(Math.abs(px-x)+Math.abs(pz-z)<.0002);
        gap=Math.min(gap,py-h);
        if(key.startsWith('sock')){
          // The far corner remains loose after waking. The near edge,
          // including its rolled return, must stay beyond both feet.
          const [edge]=surface({x:1.031,y:uv.y},{x:0,y:0,z:0},1);
          assert.ok(edge>x+.012,'quilt dragged across a sock');
        }
        checked++;
      }
      assert.ok(checked>30);total+=checked;
    }
  }
  assert.ok(gap>.008&&gap<.04,'quilt gap at the knees '+gap);
  console.log(total+' garment points under the quilt, closest at '+(gap*1000).toFixed(1)+' mm. Folded hem clears both feet.');
}
quiltClearance();

// The same straight step should move a free hem equally at every frame
// rate. Pausing, hiding or changing clothes must never replay a stale lag.
home.jump('window');
life.age=life.seconds=3.2;home.advance(0);
const {frame,actor}=poseFrame(0);
// Existing saves and photos use the "loose" key. This is the very same
// braid, right down to the pins. Check link lengths independently of pose.
const plait=['Plait.1','Plait.2','Plait.3','Plait.4','Plait.5','PlaitTip'];
function checkBraid(frame){
  const posed=frame.slice();
  assert.equal(wardrobe.poseBraid(posed,hero),true);
  for(const [i,parent,...p] of order){
    if(i>=slot('Plait.1')*16&&i<=slot('Tie.Fly')*16){
      const m=posed.subarray(i);
      assert.ok(dist(Apt.transform(m,p),Apt.transform(posed.subarray(parent),p))<1e-5);
      for(let k=0;k<3;k++)assert.ok(Math.abs(Math.hypot(...m.subarray(4*k,4*k+3))-1)<1e-5);
    }else assert.deepEqual(posed.subarray(i,i+16),frame.subarray(i,i+16));
  }
  for(let j=1;j<plait.length;j++){
    const [a,b]=plait.slice(j-1,j+1);
    const len=dist(bind.get(slot(a)*16),bind.get(slot(b)*16));
    assert.ok(Math.abs(dist(joint(posed,a),joint(posed,b))-len)<1e-5,'stretched plait');
  }
  return posed;
}
for(const outfit of outfits){
  select(outfit,'classic');
  const original=wardrobe.pieces.slice();
  assert.equal(wardrobe.poseBraid(frame,hero),false);
  select(outfit,'loose');
  assert.equal(wardrobe.pieces.length,original.length);
  wardrobe.pieces.forEach((part,i)=>assert.equal(part,original[i],'replaced hair or pin mesh'));
  const posed=checkBraid(frame),tip=joint(posed,'PlaitTip');
  assert.ok(joint(posed,'Plait.1')[2]<-.05&&tip[0]>.035&&tip[0]<.126);
  assert.ok(tip[2]>.103&&tip[1]>1.10&&tip[1]<1.23,outfit+' braid on shoulder');
}
function drift(fps){
  select('classic','classic');select('lounge','classic');
  const {surface:p,zones}=wardrobe.suit,first=zones.shirt[0]*6;
  wardrobe.update(frame,hero,actor);
  const initial=p.slice(first,first+3),next=actor.slice();
  for(let j=1;j<=fps/2;j++){
    next[12]=actor[12]+.47*j/fps;
    wardrobe.update(frame,hero,next,1/fps);
  }
  const delta=dist(initial,p.subarray(first));
  assert.ok(delta>.001&&delta<.008);
  wardrobe.update(frame,hero,next,0);
  assert.ok(Math.abs(delta-dist(initial,p.subarray(first)))<1e-6);
  life.hidden=true;wardrobe.update(frame,hero,next,1/fps);
  life.hidden=false;wardrobe.update(frame,hero,next,1/fps);
  assert.ok(dist(initial,p.subarray(first))<1e-6);
  return delta;
}
const lag=[30,60,120].map(drift);
assert.ok(Math.max(...lag)-Math.min(...lag)<1e-6);
// Move a planted pose across the living-room rug. At 3 mm increments
// the sole can neither pop up the 12 mm lip nor disappear below it.
let previous;
for(let j=0;j<=120;j++){
  const step=Apt.rotation(0,1.125+.003*j,-2.35);
  wardrobe.update(frame,hero,step,1/60);
  const {feet}=wardrobe.suit;
  for(const i of [1,4]){
    if(!j)assert.ok(Math.abs(feet[i]-.001)<.0001);
    if(j===120)assert.ok(Math.abs(feet[i]-.013)<.0001);
    if(previous)assert.ok(Math.abs(feet[i]-previous[i])<.0014,'rug edge discontinuity');
  }
  previous=feet.slice();
}
console.log('Chair, rug, sock soles and hem response at 30/60/120 Hz passed.');

// Drive the ordinary approach and rise state machine, including a full
// change of support between the thighs, torso and side of the head.
let transitions=0;
for(const [key,outfit,hair] of [
  ['deskPC','winter','bun'],['floor','lounge','bun'],
  ['napSide','pajamas','loose'],['sofaProne','pajamas','loose']
]){
  home.preview(key,true);
  let seated=false,returned=false;
  for(let j=0;j<30*35;j++){
    home.advance(1/30);
    if(life.scene.id!==key||!hero.seat&&seated){returned=true;break}
    select(outfit,hair);
    if(life.phase==='stay'&&life.age>.65&&life.preview){seated=true;home.resume()}
    if(!hero.seat||j%3)continue;
    const {frame,actor}=poseFrame(.1,Math.floor(life.seconds*24)%240);
    wardrobe.update(frame,hero,actor,.1);
    const label=key+'/'+life.phase+' @ '+(j/30).toFixed(2);
    continuity(wardrobe.suit,label);
    if(wardrobe.hair)continuity(wardrobe.hair,label);
    if(hair==='loose')checkBraid(frame);
    checkPose(frame,outfit,label);
    transitions++;
  }
  assert.ok(seated&&returned,key+' approach did not finish');
}
assert.ok(transitions>75);
console.log(transitions+' seat, curl, lie and rise samples passed.');
