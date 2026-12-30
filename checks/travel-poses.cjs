// Run with node checks/travel-poses.cjs. Read the release rig, never write to it.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {source:read}=require('../tools/project.cjs');
const ctx=vm.createContext({});
for(const f of ['geometry.js','gait.js','destinations.js','home-outings.js','travel-poses.js','cloth-pattern.js','cloth-form.js','cloth.js'])
  new vm.Script(read(f),{filename:f}).runInContext(ctx);
const A=vm.runInContext('Apt',ctx);
const bytes=fs.readFileSync(path.resolve(__dirname,'../assets/miki/Miki-LOD2.glb'));
const len=bytes.readUInt32LE(12),model=JSON.parse(bytes.toString('utf8',20,20+len));
const {nodes,skins:[{joints,skeleton}]}=model;
const slot=name=>joints.findIndex(j=>nodes[j].name===name),order=[];
function visit(id,parent,p){
  const n=nodes[id],index=joints.indexOf(id)*16;
  if(index<0)return;
  const v=p.map((x,i)=>x+(n.translation?.[i]||0));
  order.push([index,parent,...v]);
  for(const child of n.children||[])visit(child,index,v);
}
visit(skeleton??joints[0],-1,[0,0,0]);
assert.equal(order.length,joints.length);
const offset=view=>bytes.byteOffset+28+len+(model.bufferViews[view].byteOffset||0);
function take(key,frame){
  const data=model.animations.find(a=>a.extras?.[key]).extras[key];
  const size=joints.length*16;
  return new Float32Array(bytes.buffer,offset(data.view)+frame*size*4,size);
}
const pose=A.tripRig(order,slot,take('tide',9),take('heart',55));
const rest=new Map(order.map(([i,,...p])=>[i,p]));
const degrees=c=>180/Math.PI*Math.acos(A.clamp(c,-1,1));
const angle=(a,b)=>degrees(A.dot(A.unit(a),A.unit(b)));
function relative(a,b){
  // trace of the relative rotation, excluding translations
  let trace=0;
  for(let i=0;i<12;i++)trace+=a[i]*b[i];
  return degrees((trace-1)/2);
}
const at=Date.UTC(2027,3,11)/60000+835;
const shoot=(stance,side,seed=103,outfit='classic')=>pose({side,seed,at,look:{pose:stance,outfit,hair:seed%2?'bun':'loose'}});
const tests=[];
for(const stance of A.tripStances){
  const maxima={wrist:0,palm:0,elbow:0};
  for(const outfit of ['classic','lounge'])for(const side of [-1,1])for(let j=0;j<32;j++){
    const {frame,vp}=shoot(stance,side,1237*j,outfit);
    assert.ok(frame.every(Number.isFinite)&&vp.every(Number.isFinite));
    const matrix=i=>frame.subarray(i,i+16);
    for(const [i,parent] of order)if(parent>=0){
      const point=rest.get(i);
      const a=A.transform(matrix(i),point),b=A.transform(matrix(parent),point);
      assert.ok(Math.hypot(...A.sub(a,b))<1e-5,stance.id+' detached '+nodes[joints[i/16]].name);
    }
    for(const s of [-1,1]){
      const bone=name=>16*slot(name+(s>0?'.L':'.R'));
      const rot=name=>matrix(bone(name));
      const p=name=>A.transform(rot(name),rest.get(bone(name)));
      if(!stance.selfie){
        const knee=angle(A.sub(p('Shin'),p('Thigh')),A.sub(p('Foot'),p('Shin')));
        assert.ok(knee>4&&knee<23,stance.id+' locked or crouching knee');
        const [x]=rest.get(bone('Foot'));
        for(const z of [-.052,.091]){
          assert.ok(Math.abs(A.transform(rot('Foot'),[x,0,z])[1])<.0001,stance.id+' lifted sole');
        }
      }
      const shaft=A.sub(p('Hand'),p('Forearm'));
      if(stance.id==='cheers'||stance.id==='peace'&&s!==side){
        const across=A.sub(p('Index1'),p('Little1'));
        const normal=A.mul(A.unit(A.cross(A.sub(p('Middle1'),p('Hand')),across)),s);
        const camera=A.unit([-vp[3],-vp[7],-vp[11]]);
        assert.ok(A.dot(normal,camera)>.8,stance.id+' palm turned away from the camera');
        const fork=angle(A.sub(p('Middle3'),p('Middle1')),A.sub(p('Index3'),p('Index1')));
        assert.ok(fork>20&&fork<31,stance.id+' V must remain open');
      }
      maxima.wrist=Math.max(maxima.wrist,relative(rot('Hand'),rot('Forearm')));
      maxima.palm=Math.max(maxima.palm,angle(shaft,A.sub(p('Middle1'),p('Hand'))));
      maxima.elbow=Math.max(maxima.elbow,angle(shaft,A.sub(p('Forearm'),p('UpperArm'))));
      if(stance.selfie&&s===side){
        // The arm holding the camera can appear, but not its grip.
        for(const name of ['Hand','Thumb2','Thumb3','Index2','Index3','Middle3','Ring3','Little3']){
          const v=p(name),w=vp[3]*v[0]+vp[7]*v[1]+vp[11]*v[2]+vp[15];
          const [x,y]=A.transform(vp,v);
          assert.ok(w<.093||Math.abs(x)>w||Math.abs(y)>w,stance.id+' visible grip '+name);
        }
      }
    }
  }
  // Bounds lock in this character's solved poses, including the deliberately
  // turned-in wrists of the original two-hand heart animation.
  const heart=stance.id==='heart',turn=stance.id==='turn';
  assert.ok(maxima.wrist<(heart?54:turn?25:35),stance.id+' wrist twist');
  assert.ok(maxima.palm<(heart?53:turn?14:25),stance.id+' palm bend');
  assert.ok(maxima.elbow<147,stance.id+' elbow');
  tests.push({pose:stance.id,...Object.fromEntries(Object.entries(maxima).map(([k,v])=>[k,+v.toFixed(1)]))});
}

// A plausible wrist angle alone does not catch skin pulled across two fingers.
// Measure both hands on the actual triangle mesh under the solved bone matrices.
const mesh=model.meshes.find(m=>m.name==='Porcelain').primitives[0];
function values(id){
  const a=model.accessors[id];
  const ArrayType={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  return new ArrayType(bytes.buffer,offset(a.bufferView)+(a.byteOffset||0),a.count*({SCALAR:1,VEC3:3,VEC4:4}[a.type]));
}
const {POSITION,JOINTS_0,WEIGHTS_0}=mesh.attributes;
const [pos,ids,weights,indices]=[POSITION,JOINTS_0,WEIGHTS_0,mesh.indices].map(values);
const original=weights.slice(),fitted=A.photoWeights(pos,ids,weights,slot);
assert.deepEqual(weights,original,'the house and travel portraits must not share corrected weights');
assert.notDeepEqual(fitted,original);
for(let i=0;i<fitted.length;i+=4){
  const total=fitted[i]+fitted[i+1]+fitted[i+2]+fitted[i+3];
  assert.ok(Math.abs(total-1)<2e-6);
}
assert.ok(fitted.every(w=>w>=0&&w<=1));
const restPoint=i=>pos.subarray(3*i,3*i+3);
const fingers=i=>pos[3*i+1]<.813&&Math.abs(pos[3*i])>.255;
const edges=[];
for(let i=0;i<indices.length;i++){
  const a=indices[i],b=indices[i%3===2?i-2:i+1];
  if(!fingers(a)||!fingers(b))continue;
  const span=Math.hypot(...A.sub(restPoint(a),restPoint(b)));
  if(span>1e-5)edges.push([a,b,span]);
}
assert.ok(edges.length>1000);
function skinned(frame,skin){
  const cache=[];
  return function point(i){
    if(cache[i])return cache[i];
    const p=restPoint(i),sum=[0,0,0];
    for(let k=i*4;k<i*4+4;k++)if(skin[k]){
      const q=A.transform(frame.subarray(16*ids[k]),p);
      for(let c=0;c<3;c++)sum[c]+=skin[k]*q[c];
    }
    return cache[i]=sum;
  };
}
function deviation(frame,skin){
  const point=skinned(frame,skin);
  let peak=0;
  for(const [a,b,span] of edges)
    peak=Math.max(peak,Math.abs(Math.hypot(...A.sub(point(a),point(b)))-span));
  return peak*1000;
}
for(const stance of A.tripStances){
  let before=0,after=0;
  for(const side of [-1,1]){
    const {frame}=shoot(stance,side);
    before=Math.max(before,deviation(frame,original));
    after=Math.max(after,deviation(frame,fitted));
  }
  assert.ok(after<=before+.16,stance.id+' distorted finger mesh');
  if(['peace','cheers'].includes(stance.id))assert.ok(after<6&&after<before*.5);
  if(['wink','hush'].includes(stance.id))assert.ok(after<6);
  if(stance.id==='turn')assert.ok(after<1.7);
  tests.find(item=>item.pose===stance.id).peakMm=+after.toFixed(2);
}
// Check the exact cached mesh drawn in a print, not just the rig. In a
// V the thumb rests diagonally on the ring finger, not past the little
// finger. Use the name from the original palette after the palm rebind.
const handSource={positions:pos,normals:values(mesh.attributes.NORMAL),colors:values(mesh.attributes.COLOR_0),
  joints:ids,weights:fitted,triangles:indices};
for(const stance of A.tripStances.filter(s=>s.id==='peace'||s.id==='cheers')){
  for(const side of [1,-1]){
    const {frame,sign}=shoot(stance,side,42,'petal');
    assert.equal(sign,stance.id==='cheers'?3:side<0?1:2);
    const cut=A.fitSign(handSource,slot,frame,sign);
    assert.ok(cut.directions.every(Number.isFinite)&&cut.tint.every(Number.isFinite));
    assert.ok(cut.tint.some((v,i)=>v<handSource.colors[i]-.01),'missing contact tone');
    for(const [bit,suffix] of [[1,'.L'],[2,'.R']]){
      const h=slot('Hand'+suffix);
      const label=i=>nodes[joints[ids[4*i]]].name;
      const pad=digit=>{
        const points=[];
        for(let i=0;i<pos.length/3;i++){
          if(!label(i).startsWith(digit)||!label(i).endsWith(suffix))continue;
          const p=cut.points.subarray(i*3,i*3+3);
          if(sign&bit){
            assert.equal(cut.bones[4*i],h);points.push(p);
          }else assert.deepEqual(p,restPoint(i));
        }
        return points;
      };
      const thumb=pad('Thumb3');
      if(!(sign&bit))continue;
      const ring=pad('Ring'),little=pad('Little');
      const close=other=>Math.min(...thumb.map(p=>distance(p,other)));
      assert.ok(close(ring)<.0025&&close(little)>.005,'thumb missed ring finger '+suffix);
      const [x,y,z]=A.unit(A.sub(rest.get(slot('Middle1'+suffix)*16),rest.get(h*16)));
      const heights=thumb.map(([a,b,c])=>a*x+b*y+c*z);
      assert.ok(Math.max(...heights)-Math.min(...heights)>.012,'flattened thumb tip');
      for(const [a,b,span] of edges){
        if(cut.bones[4*a]!==h||cut.bones[4*b]!==h)continue;
        const point=i=>cut.points.subarray(3*i,3*i+3);
        const delta=Math.abs(Math.hypot(...A.sub(point(a),point(b)))-span);
        assert.ok(delta<.004,'folded knuckle stretched by '+delta);
      }
    }
  }
}
// Recreate the high-resolution flounces. The hip alone underestimates
// skirt clearance when she turns. Check the visible and far hand against
// nearby cloth samples in height and azimuth, including the turned hems.
const cloth=A.clothRig(order,slot),{sheets,samples}=A.skirtDraft;
const panels=sheets.flatMap(({rows,id})=>Array((rows+1)*(samples+1)).fill(id));
cloth.attach(panels);
const texels=cloth.finish(),actor={x:0,z:0,yaw:0,life:{cutId:0,scene:{pose:'out'}}};
const hips=16*slot('Hips');
const digits=joints.map(j=>/^(Index|Middle|Ring|Little|Thumb)/.test(nodes[j].name));
const cols=120;
let checks=0,clearance=Infinity;
for(const stance of A.tripStances.filter(s=>['turn','guide','look'].includes(s.id))){
  for(const side of [-1,1]){
    const {frame}=shoot(stance,side),point=skinned(frame,fitted);
    actor.life.cutId++;
    cloth.update(0,frame,actor,A.rotation(0),null);
    const [cx,,cz]=A.transform(frame.subarray(hips),rest.get(hips));
    const angle=(x,z)=>Math.floor((A.tau+Math.atan2(x-cx,z-cz))*cols/A.tau)%cols;
    const radial=(x,z)=>Math.hypot(x-cx,z-cz);
    const shell=new Map();
    for(let i=0;i<panels.length*8;i+=8){
      const x=texels[i],z=texels[i+2],height=Math.floor(texels[i+1]/.006);
      const sector=angle(x,z),radius=radial(x,z);
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
        const key=(height+a)*cols+(sector+b+cols)%cols;
        shell.set(key,Math.max(radius,shell.get(key)||0));
      }
    }
    for(let i=0;i<pos.length/3;i++){
      if(!digits[ids[4*i]])continue;
      const [x,y,z]=point(i),edge=shell.get(Math.floor(y/.006)*cols+angle(x,z));
      if(!edge)continue;
      const gap=radial(x,z)-edge;
      assert.ok(gap>.003,stance.id+' finger too close to skirt, side '+side+' vertex '+i);
      clearance=Math.min(clearance,gap);checks++;
    }
  }
}
assert.ok(checks>9000);
// For the cheek gesture, both plaits start outside the fingertip's path.
// Match the index pad and the folded fingers in the moving head frame.
const head=16*slot('Head');
function landmarks(name){
  const source=model.meshes.find(m=>m.name===name).primitives[0];
  const p=values(source.attributes.POSITION),points=[];
  for(let i=0;i<p.length;i+=3){
    if(p[i+1]>1.22&&p[i+1]<1.46&&p[i+2]>.028)points.push(p.subarray(i,i+3));
  }
  return points;
}
const cheek=landmarks('Face • Skin'),fringe=landmarks('Graphite silk');
function distance([x,y,z],points){
  let best=Infinity;
  for(const p of points)best=Math.min(best,(x-p[0])**2+(y-p[1])**2+(z-p[2])**2);
  return Math.sqrt(best);
}
const gesture=A.tripStances.find(s=>s.id==='wink');
for(const side of [-1,1])for(const seed of [1,413,931,1528]){
  const {frame}=shoot(gesture,side,seed),point=skinned(frame,fitted);
  const m=frame.subarray(head),index=slot('Index3.'+(side>0?'R':'L'));
  let touch=Infinity,space=Infinity;
  for(let i=0;i<pos.length/3;i++){
    if(!digits[ids[4*i]]||side*pos[3*i]>0)continue;
    const [x,y,z]=point(i);
    const local=[0,4,8].map(k=>(x-m[12])*m[k]+(y-m[13])*m[k+1]+(z-m[14])*m[k+2]);
    if(ids[4*i]===index)touch=Math.min(touch,distance(local,cheek));
    space=Math.min(space,distance(local,fringe));
  }
  assert.ok(touch>.0005&&touch<.005,'index pad to cheek '+touch);
  assert.ok(space>.004,'finger to fringe '+space);
}
// Check the photographed braid after the coat and elbow corrections.
// Test the front arc below the shoulder, where a raised selfie sleeve
// used to go through the plait. The centre line at the shoulder itself
// is inside the coat and is not an appropriate clearance reference.
for(const f of ['coats','home-outerwear','home-wardrobe','home-wardrobe-hair'])
  new vm.Script(read(f),{filename:f}).runInContext(ctx);
const wardrobe=A.homeWardrobe(null,order,slot);
const locks=model.meshes.find(m=>m.name==='Graphite silk').primitives[0].attributes;
const [hair,hairBones,hairWeights]=[locks.POSITION,locks.JOINTS_0,locks.WEIGHTS_0].map(values);
function tipPoints(frame){
  const points=[];
  for(let i=0;i<hair.length/3;i++){
    if(hairBones[i*4]<slot('Plait.4')||hairBones[i*4]>slot('PlaitTip')||hair[i*3+1]>1.129)continue;
    const p=hair.subarray(i*3,i*3+3),v=[0,0,0];
    for(let j=i*4;j<i*4+4;j++){
      const t=A.transform(frame.subarray(16*hairBones[j]),p);
      for(let k=0;k<3;k++)v[k]+=hairWeights[j]*t[k];
    }
    points.push(v);
  }
  assert.ok(points.length>100);
  return points;
}
let gap=Infinity;
for(const stance of A.tripStances.filter(s=>['peace','cheers'].includes(s.id))){
  for(const outfit of ['petal','duffle'])for(const side of [-1,1])for(const seed of [2,118,1528]){
    const {frame}=shoot(stance,side,seed,outfit);
    const life={outfit,hair:'loose',scene:{pose:'out'}};
    wardrobe.select(life);
    wardrobe.poseBraid(frame,{life});
    const tips=tipPoints(frame);
    const [shoulder,elbow,wrist]=['UpperArm.L','Forearm.L','Hand.L'].map(name=>{
      const i=16*slot(name);
      return A.transform(frame.subarray(i),rest.get(i));
    });
    for(const [a,b] of [[shoulder,elbow],[elbow,wrist]]){
      const axis=A.sub(b,a),length2=A.dot(axis,axis);
      for(const p of tips){
        const v=A.sub(p,a);
        const k=A.clamp(A.dot(v,axis)/length2);
        gap=Math.min(gap,Math.hypot(...A.sub(v,A.mul(axis,k))));
      }
    }
  }
}
assert.ok(gap>.044&&Number.isFinite(gap),'V sleeve inside front braid '+gap);
console.log('Minimum V pose arm-axis to plait gap',(gap*1000).toFixed(1),'mm.');
console.table(tests);
console.log(checks,'skin samples at the two flounces, minimum estimated gap',(clearance*1000).toFixed(1),'mm.');
console.log('Travel portraits passed',tests.length*128,'rig solves and',edges.length,'finger edge samples per pose and side.');
