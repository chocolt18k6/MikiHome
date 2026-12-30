'use strict';
// Test rendered link extents on the fitted Metalwork stream, including
// the fourth clavicle weight after an empty third joint at the shoulder.
const assert=require('node:assert/strict');
const {Apt:A,room,walk,hero,time,model,attribute,order,slot,bind,poseFrame}=require('./companion.cjs');
const {dot,mul,unit,sub,add,transform,clamp}=A;
const mesh=model.meshes.find(m=>m.name==='Metalwork').primitives[0],a=mesh.attributes;
const skin={
  positions:attribute(a.POSITION),indices:attribute(mesh.indices),
  joints:attribute(a.JOINTS_0).slice(),weights:attribute(a.WEIGHTS_0).slice()
};
A.strapBinding(skin,slot);
const slide=A.satchelRig(order,slot),chain=A.chainRig(order,slot,skin);
const rings=Array.from({length:chain.data.length/16},()=>[]);
assert.equal(rings.length,102);
chain.labels.forEach((n,i)=>{if(n)rings[n-1].push(i)});
const xyz=i=>skin.positions.subarray(3*i,3*i+3);
const centers=rings.map(ids=>[0,1,2].map(j=>{
  const v=ids.map(i=>xyz(i)[j]);
  return .5*(Math.max(...v)+Math.min(...v));
}));
const home=A.household(room,walk,time,1066),{life}=home,dt=1/30;
time.setWeather('sun');time.paused=true;life.debug=true;
const norm=p=>Math.hypot(...p);
let samples=0,pairs=0;
function check(frame,note){
  const data=chain.update(frame);
  const at=i=>data.subarray(16*i,16*i+16);
  // Test the two separate runs, from the bag end to the leather strap.
  for(const [first,last] of [[0,57],[58,101]]){
    for(const i of [first,last]){
      let target=[0,0,0];
      const j=rings[i][0]*4;
      for(let k=j;k<j+4;k++){
        const p=transform(frame.subarray(16*skin.joints[k]),centers[i]);
        target=add(target,mul(p,skin.weights[k]));
      }
      assert.ok(norm(sub(transform(at(i),centers[i]),target))<.0001,note+' loose clasp '+i);
    }
    let prev,center;
    for(let i=first;i<=last;i++){
      const m=at(i),p=transform(m,centers[i]),points=rings[i].map(j=>transform(m,xyz(j)));
      if(prev){
        // Foreshortening alone can hide a real gap in a screenshot.
        // Look along the line of centres in 3D, before projection.
        const dir=unit(sub(p,center));
        const tail=Math.max(...prev.map(v=>dot(dir,v)));
        const head=Math.min(...points.map(v=>dot(dir,v)));
        assert.ok(head-tail<.0001,note+' open link '+i+' gap '+(head-tail));
        pairs++;
      }
      prev=points;center=p;
    }
  }
  if(hero.seat?.tuck>.35&&life.phase==='seat'&&!hero.seat.rest){
    const bone=name=>{
      const i=16*slot(name);
      return transform(frame.subarray(i),bind.get(i));
    };
    const start=bone('Thigh.R'),v=sub(bone('Shin.R'),start);
    for(let i=58;i<102;i++){
      const delta=sub(transform(at(i),centers[i]),start);
      const d=norm(sub(delta,mul(v,clamp(dot(delta,v)/dot(v,v)))));
      assert.ok(d>.067,note+' link inside raised thigh '+i+' distance '+d);
    }
  }
  samples++;
}
for(const [id,phase,start,end] of [
  ['text','stay',0,1.2],['sofaListen','stay',0,4.3],
  ['sillView','seat',2.93,5.97],['sofaCurl','seat',2.93,5.97],
  ['sofaPillow','stay',.01,4.8],['sofaSide','stay',0,1.6],['sofaProne','stay',0,1.6]
]){
  home.preview(id,true);
  const before=samples;
  for(let i=0;i<1400;i++){
    home.advance(dt/2);home.advance(dt/2);
    if(life.phase!==phase){if(samples>before)break;continue}
    if(life.age<start)continue;
    if(life.age>end)break;
    if(i%3)continue;
    const {frame}=poseFrame(dt);
    slide(frame,life,hero.seat);
    check(frame,id+' '+life.age.toFixed(2));
  }
  assert.ok(samples-before>8,'missing chain motion '+id);
}
console.log(samples+' posed chains, '+pairs+' adjacent links and four anchors per pose passed.');
