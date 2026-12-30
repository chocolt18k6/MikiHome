// Sparse standard glTF morphs are packed once into vertex streams. The
// face and clothes never share vertices, so both use the same 16 slots.
// Momentary comparison only. Leave animation clocks, rig and camera alone.
// Rebuild the shadow pass as well as the visible surface on either edge.
let showPriorFolds=false;
function compareFolds(held){
  if(showPriorFolds===held)return;
  showPriorFolds=held;
  lightKey='';
  draw();
}
window.addEventListener('keyup',e=>{if(e.code==='KeyV'||e.key.toLowerCase()==='v')compareFolds(false)});
window.addEventListener('blur',()=>compareFolds(false));
document.addEventListener('visibilitychange',()=>{if(document.hidden)compareFolds(false)});
const clothDrives=Object.entries(model.extras?.clothDrivers||{});
const clothWeights=new Float32Array(20);
const driverHeads=new Map(skinOrder.map(([id,parent,x,y,z])=>[
  model.nodes[jointList[id/16]].name,[id/16,x/.00127,y/.00127,z/.00127]
]));
function drapeWeights(matrix,active){
  clothWeights.fill(0);
  if(!showPriorFolds)clothWeights[13]=1;
  if(!active)return clothWeights;
  const points=new Map();
  function p(name){
    if(!points.has(name))points.set(name,pointPose(matrix,...driverHeads.get(name)));
    return points.get(name)
  }
  function dist(x,y){
    const a=p(x),b=p(y);
    return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  }
  for(let k=0;k<clothDrives.length;k++){
    if(!clothDrives[k][1].length||showPriorFolds&&k<12)continue;
    const [a,b,start,end,other]=clothDrives[k][1];
    const d=dist(a,b),v=other?(d*d-dist(a,other)**2)/172-9:d;
    const t=Math.max(0,Math.min(1,(v-start)/(end-start)));
    clothWeights[k+2]=t*t*(3-2*t)
  }
  return clothWeights;
}
function bindDrape(src){
  const pr=src.primitives[0],n=model.accessors[pr.attributes.POSITION].count;
  // Four displacements and four normal differentials per vertex. Store
  // channel indices in the last attribute, reserving 0 and 1 for rest.
  // The fourth components carry the neutral Fall offset plus its
  // normal differential without consuming another attribute slot.
  const stride=36,packed=new Float32Array(n*stride),count=new Uint8Array(n);
  pr.targets.forEach((t,k)=>{
    const key=src.extras.targetNames[k],id=clothDrives.findIndex(q=>q[0]===key)+2;
    if(id<2||id>=clothWeights.length)throw Error(key);
    for(const [att,offset] of [['POSITION',0],['NORMAL',3]]){
      const sparse=model.accessors[t[att]].sparse;
      const a=buffer(sparse.indices.bufferView),b=buffer(sparse.values.bufferView);
      const ids=new (sparse.indices.componentType===5123?Uint16Array:Uint32Array)(a.buffer,a.byteOffset,sparse.count);
      const v=new Float32Array(b.buffer,b.byteOffset,sparse.count*3);
      for(let j=0;j<ids.length;j++){
        const i=ids[j],start=i*stride;
        packed[start+31]=2;
        if(key==='Fall'){
          for(let q=0;q<3;q++)packed[start+4*(q+offset)+3]=v[j*3+q];
          continue
        }
        let lane=0;
        while(lane<count[i]&&packed[start+32+lane]!==id)lane++;
        if(lane===4)throw Error('Too many cloth channels '+key+' '+i);
        if(lane===count[i])count[i]++;
        packed[start+32+lane]=id;
        const index=start+lane*8+offset/3*4;
        for(let q=0;q<3;q++)packed[index+q]=v[j*3+q]
      }
    }
  });
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,packed,gl.STATIC_DRAW);
  [5,6,9,10,11,12,13,14,15].forEach((slot,i)=>{
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot,4,gl.FLOAT,false,4*stride,16*i);
  })
}
