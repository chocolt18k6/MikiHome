'use strict';
// Shared, local, one-time city geometry. The street plan is baked once
// in the same metre grid as the building-height map. Its mip chain is
// important when looking along a road at a shallow grazing angle.
Apt.streetMap=()=>{
  const p=document.createElement('canvas'),c=p.getContext('2d',{alpha:false});
  p.width=p.height=2048;
  c.fillStyle='#918d87';c.fillRect(0,0,p.width,p.height);
  const b=Apt.observer.bearing*Math.PI/180,co=Math.cos(b),si=Math.sin(b);
  c.setTransform(.5*co,-.5*si,-.5*si,-.5*co,1024,1024);
  const colors=['#b2aca1','#555860','#57764c','#3e798e','#77777a','#79797b'];
  const trim=['#918d85','#b4b2ab','#788769','#6b8c8c','#b6b4af','#a3a194'];
  c.lineJoin='round';c.lineCap='round';
  for(const [i,paths] of Apt.district.plan){
    c.beginPath();
    for(const a of paths){
      c.moveTo(a[0],a[1]);
      for(let j=2;j<a.length;j+=2)c.lineTo(a[j],a[j+1]);
      c.closePath();
    }
    c.fillStyle=colors[i];c.fill('evenodd');
    c.strokeStyle=trim[i];c.lineWidth=i===1?.98:i===3?4.6:1.7;
    c.stroke();
    if(i===1){
      // Strips of paving and intermittent highlights on the main curbs.
      c.setLineDash([6.2,13.2]);
      c.strokeStyle='#d9d3ba';c.lineWidth=1.14;c.stroke();
      c.setLineDash([]);
    }
    if(i===4){
      // A single repeated sheet avoids drawing thousands of tiny
      // parking bays outside the actual parking polygons.
      const tile=document.createElement('canvas');
      tile.width=156;tile.height=126;
      const t=tile.getContext('2d'),rand=Apt.seed(27954);
      for(let y=0;y<tile.height;y+=21){
        t.fillStyle='#99999a';t.fillRect(0,y,tile.width,1);
        for(let x=0;x<tile.width;x+=6){
          t.fillStyle='#b8b5ad';t.fillRect(x,y,1,10);
          if(rand()<.47)continue;
          t.fillStyle=rand()<.5?'#434c59':'#c6c4c2';t.fillRect(x+1,y+1,4,8);
          t.fillStyle='#596673';t.fillRect(x+1,y+2,4,2);
        }
      }
      const fill=c.createPattern(tile,'repeat');
      fill.setTransform(new DOMMatrix().rotate(16.62));
      c.fillStyle=fill;c.fill('evenodd');
    }
  }
  // The land-use atlas stores half metres. Paint local hardscape in
  // the same east/north metre frame used for railway and building data.
  c.scale(2,2);c.translate(-Apt.observer.east,-Apt.observer.north);
  Apt.railGround(c);
  // Contact patches anchor the smaller crowns even under an overcast sky.
  const shade=document.createElement('canvas');
  shade.width=shade.height=40;
  const s=shade.getContext('2d'),g=s.createRadialGradient(20,20,2,20,20,20);
  g.addColorStop(0,'#171f16b7');g.addColorStop(.48,'#19271073');g.addColorStop(1,'#19271000');
  s.fillStyle=g;s.fillRect(0,0,40,40);
  for(const [e,n,r] of Apt.district.trees.concat(Apt.avenueBeds)){
    const d=.156*r;
    c.drawImage(shade,e-d,n-d,2*d,2*d);
  }
  return p;
};

// LOD2 vertices are reused within each planar wall. A shared normal for
// a group keeps its window grid continuous through the triangle seams.
Apt.cityProfile=(b,solid,i,x,z,finish)=>{
  const shape=Apt.district.profiles.get(i);
  const {v,f}=shape,{bearing,height}=Apt.observer;
  const {tone,kind,roof,edge,h}=finish;
  const r=bearing*Apt.PI/180,s=Apt.sin(r)/8,c=Apt.cos(r)/8;
  const count=v.length/3,lookup=new Int32Array(count),world=new Float32Array(v.length);
  let tip=0;
  for(let k=0;k<v.length;k+=3){
    world[k]=x+v[k]*c-v[k+1]*s;
    world[k+1]=v[k+2]/8-height;
    world[k+2]=z-v[k]*s-v[k+1]*c;
    if(world[k+1]>world[tip+1])tip=k;
  }
  for(const group of f){
    const axis=group[0],a=r+axis%360*Apt.PI/180;
    const nx=axis<0?0:Apt.cos(a),ny=axis<0?(axis===-1?1:-1):0,nz=axis<0?0:-Apt.sin(a);
    const paint=axis<0?(axis===-1?roof:0x5e6160):axis>=720?edge:tone;
    const mat=axis<0?(axis===-1?16:0):axis>=720?19:axis>=360?0:kind;
    const [R,G,B]=Apt.rgb(paint);
    lookup.fill(-1);
    for(let j=1;j<group.length;j++){
      const index=group[j],k=3*index;
      if(lookup[index]<0){
        lookup[index]=b.data.length/10;
        b.data.push(world[k],world[k+1],world[k+2],nx,ny,nz,R,G,B,mat);
      }
      b.indices.push(lookup[index]);
    }
  }
  if(h>119){
    solid(world[tip],world[tip+1]+.61,world[tip+2],.31,1.27,.31,0x5f625d);
    solid(world[tip],world[tip+1]+1.42,world[tip+2],.92,.65,.92,0x9a4b44,7,0x9a4b44,7);
  }
};

// Sort the index buffer into wedges around the apartment. Keep nearby
// objects and the full ground in one always-visible range. Homogeneous
// bounds allow a conservative clip test across kilometre-scale ranges:
// rescaling vertex (x,y,z,1) by a positive radius preserves every plane
// sign. Reject only when every corner is outside the same clip plane.
Apt.cityRanges=b=>{
  const {min,max,abs,atan2,floor}=Math;
  const count=40,parts=Array.from({length:count+1},()=>({
    lo:[Infinity,Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity,-Infinity],length:0
  }));
  const {indices,data}=b;
  const bins=new Uint8Array(indices.length/3);
  for(let i=0;i<indices.length;i+=3){
    const first=indices[i]*10,x=data[first],z=data[first+2];
    const bin=data[first+9]===25||x*x+z*z<4900?0:
      1+min(count-1,floor((.5+atan2(x,-z)/Apt.tau)*count));
    bins[i/3]=bin;
    const part=parts[bin];
    part.length+=3;
    if(!bin)continue;
    for(let j=i;j<i+3;j++){
      const p=indices[j]*10;
      const scale=1/max(1,abs(data[p]),abs(data[p+2]));
      for(let k=0;k<4;k++){
        const a=k===3?scale:data[p+k]*scale;
        part.lo[k]=min(part.lo[k],a);
        part.hi[k]=max(part.hi[k],a);
      }
    }
  }
  let next=0;
  for(const p of parts){p.start=next;p.cursor=next;next+=p.length}
  const sorted=b.indices=new Uint32Array(next);
  for(let i=0;i<indices.length;i+=3){
    const part=parts[bins[i/3]];
    sorted[part.cursor++]=indices[i];sorted[part.cursor++]=indices[i+1];sorted[part.cursor++]=indices[i+2];
  }
  function seen(m,p){
    for(let row=0;row<3;row++)for(let sign=-1;sign<=1;sign+=2){
      let maximum=0;
      for(let k=0;k<4;k++){
        const c=m[k*4+3]+sign*m[k*4+row];
        maximum+=c*(c<0?p.lo[k]:p.hi[k]);
      }
      if(maximum<-.0001)return false;
    }
    return true;
  }
  // The sun uses the full buffer. Only cache the last colour pass, so
  // taking a souvenir photo never leaves the main camera with stale wedges.
  let matrix;
  const spans=[];
  return (m,draw)=>{
    if(!m)return draw(0,next);
    if(matrix&&matrix.every((v,i)=>v===m[i])){
      for(let i=0;i<spans.length;i+=2)draw(spans[i],spans[i+1]);
      return;
    }
    matrix=Array.from(m);spans.length=0;
    let start=0;
    for(let i=1;i<parts.length;i++){
      const p=parts[i];
      if(!p.length||seen(m,p))continue;
      if(start<p.start)spans.push(start,p.start-start);
      start=p.start+p.length;
    }
    if(start<next)spans.push(start,next-start);
    for(let i=0;i<spans.length;i+=2)draw(spans[i],spans[i+1]);
  };
};
Apt.uploadCity=(b,gl)=>{
  const ranges=Apt.cityRanges(b),draw=b.upload(gl,'ranges');
  return vp=>ranges(vp,draw);
};
