// Offline checks. Run with node demo-apartment/checks/festivals.cjs.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
const html=read('companion.html'),ctx=vm.createContext({Intl:undefined});
for(const [,name] of html.matchAll(/<script src="([^"]+)"/g)){
  if(name!=='companion.js')vm.runInContext(read(name),ctx,{filename:name});
}
const A=vm.runInContext('Apt',ctx),keys=Object.keys(A.festivals);
const day=s=>Date.parse(s+'T00:00:00Z')/86400000;
const expect=(date,key)=>assert.equal(A.seasonAt(day(date)),key,date);
assert.deepEqual(keys.sort(),['birthday','christmas','lunar','qixi','valentine']);
for(const [date,key] of Object.entries({
  '2026-12-23':'winter','2026-12-24':'christmas','2026-12-25':'christmas','2026-12-26':'winter',
  '2026-12-29':'newyear','2027-01-07':'newyear','2027-01-08':'winter',
  '2026-02-15':'winter','2026-02-16':'lunar','2026-02-22':'lunar','2026-02-23':'winter',
  '2027-02-04':'winter','2027-02-05':'lunar','2027-02-06':'lunar','2027-02-11':'lunar',
  '2027-02-12':'winter','2027-02-14':'valentine','2027-02-15':'winter',
  '2028-01-25':'lunar','2028-01-31':'lunar','2028-02-01':'winter',
  '2029-02-14':'valentine','2029-02-15':'lunar','2029-02-19':'winter',
  '2027-04-10':'spring','2027-04-11':'birthday','2027-04-12':'spring',
  '2006-07-31':'qixi','2006-08-30':'summer','2026-07-07':'qixi','2026-08-19':'qixi',
  '2027-08-07':'summer','2027-08-08':'qixi','2027-08-09':'summer','2028-08-26':'qixi',
  '2100-02-09':'lunar','2100-08-12':'qixi'
}))expect(date,key);
// No Intl or network in this context. Enforce the traditional calendar
// windows, including the leap-month years and the overlapping fixed dates.
for(let year=2000;year<=2100;year++){
  const occurrences=[],festival=[];
  const first=Date.UTC(year,0,1)/86400000;
  for(let d=first;d<first+366;d++){
    const name=A.festivalAt(d);
    if(A.lunarWeek(d))occurrences.push(d);
    if(name==='qixi')festival.push(d);
    if(name==='lunar')assert.ok(A.lunarWeek(d));
  }
  assert.equal(occurrences.length,7);
  assert.equal(occurrences[6]-occurrences[0],6);
  assert.equal(festival.length,2);
  assert.equal(festival[0],Date.UTC(year,6,7)/86400000);
  assert.ok([182,183,184,212,213,214].includes(festival[1]-occurrences[1]),year);
}
console.log('2000–2100 civil-date coverage without Intl, lunar leap months, 7 July and New Year passed.');
// A triangle can be skipped by the depth shader only as a whole. Changing
// vertex material across the rigid / deformable boundary would create a
// phantom occluder with two original corners and one clipped corner.
function checkDepthClass({indices,data},key){
  const rigid=i=>data[indices[i]*10+9]<30;
  for(let i=0;i<indices.length;i+=3)
    if(rigid(i)!==rigid(i+1)||rigid(i)!==rigid(i+2))assert.fail(key+' mixed depth at '+i);
}
const validate=(mesh,key)=>{
  checkDepthClass(mesh,key);
  assert.equal(mesh.data.length%10,0,key);
  assert.ok(mesh.data.length&&mesh.data.every(Number.isFinite),key);
  assert.equal(mesh.indices.length%3,0);
  assert.ok(mesh.indices.every(i=>Number.isInteger(i)&&i>=0&&i<mesh.data.length/10),key);
  for(let v=0;v<mesh.data.length;v+=10){
    assert.ok(Math.hypot(mesh.data[v+3],mesh.data[v+4],mesh.data[v+5])>1e-7,key);
    assert.ok(mesh.data[v+1]>=-.015&&mesh.data[v+1]<2.89,key);
  }
  const size=mesh.indices.length/3;
  assert.ok(size<115000,key);
  return size;
};
const counts={};
for(const key of keys){
  assert.ok(html.includes('value="'+key+'"'));
  assert.ok(A.linenPattern[key]>5&&A.festivalNotes[key]&&A.festivalPalette[key].length===8);
  counts[key]=validate(A.festivalLayout(key),key);
}
assert.notEqual(validate(A.festivalLayout('valentine',true),'overlap'),counts.valentine);
console.log('Active prop triangles',counts);
// Actual draw ranges, a simulated GL with no browser or shader requirement.
let vaos=0,buffers=0,uploads=0;
const calls=[];
const gl={
  createVertexArray:()=>++vaos,createBuffer:()=>++buffers,
  bindVertexArray(){},bindBuffer(){},bufferData(){uploads++},
  enableVertexAttribArray(){},vertexAttribPointer(){},
  drawElements(type,count,kind,offset){calls.push([offset/4,count])}
};
const apartment=A.apartment(true),cuts=Array.from(apartment.occasionCuts);
checkDepthClass(apartment,'apartment');
for(const pane of apartment.glass){
  for(let i=9;i<pane.mesh.data.length;i+=10)assert(pane.mesh.data[i]<30,'glass queries require unshifted vertices');
}
assert.equal(cuts.length,6);assert.ok(cuts.every((i,j)=>i%3===0&&(!j||i>cuts[j-1])));
const n=apartment.indices.length,home=A.festiveApartment(gl,apartment);
const [i,j,k,l,a,h]=cuts;
function show(season,lunarAccent=false){
  calls.length=0;
  home.arrange({season,lunarAccent});home();
  if(!keys.includes(season))assert.deepEqual(calls,[[0,n]]);
  else{
    assert.deepEqual(calls.slice(0,-1),[[0,i],[j,k-j],[l,a-l],[h,n-h]]);
    if(!lunarAccent)assert.equal(calls.at(-1)[1],counts[season]*3);
  }
  const before=uploads;
  assert.equal(home.arrange({season,lunarAccent}),false);
  assert.equal(uploads,before,'unchanged frame re-uploaded geometry');
}
show('winter');assert.equal(buffers,2);assert.equal(vaos,1);
for(const s of keys)show(s);
show('valentine',true);show('valentine');show('newyear');show('qixi');show('spring');
assert.equal(buffers,4);assert.equal(vaos,2);
assert.equal(A.apartment(false).occasionCuts,undefined);
console.log('Base-room restoration, draw ranges, shared GPU buffers and separate walk entry passed.');
