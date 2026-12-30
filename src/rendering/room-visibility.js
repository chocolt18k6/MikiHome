'use strict';
// Keep the apartment's original index order, including coplanar details.
// The sun map always sees the complete apartment. Each camera and pane owns
// one bounded cache, never a growing list of matrices from a moving camera.
Apt.sameMatrix=(a,b)=>{
  if(!a)return false;
  for(let i=0;i<16;i++)if(a[i]!==b[i])return false;
  return true;
};
Apt.roomBatches=({data,indices},size=1024)=>{
  const groups=[];
  const stride=3*size;
  for(let start=0;start<indices.length;start+=stride){
    const end=Math.min(start+stride,indices.length);
    let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
    let fixed=true;
    for(let i=start;i<end;i++){
      const v=indices[i]*10;
      // Upholstery, bedding and movable/special materials can be displaced
      // by the vertex shader. Keep their entire group, even at a clip edge.
      if(data[v+9]>=30){fixed=false;break}
      x=Math.min(x,data[v]);X=Math.max(X,data[v]);
      y=Math.min(y,data[v+1]);Y=Math.max(Y,data[v+1]);
      z=Math.min(z,data[v+2]);Z=Math.max(Z,data[v+2]);
    }
    if(!fixed){groups.push({start,end,fixed});continue}
    groups.push({start,end,fixed,x:(x+X)*.5,y:(y+Y)*.5,z:(z+Z)*.5,
      dx:(X-x)*.5+.01,dy:(Y-y)*.5+.01,dz:(Z-z)*.5+.01});
  }
  function outside(g,planes){
    for(const p of planes){
      if(p[0]*g.x+p[1]*g.y+p[2]*g.z+p[3]+p[4]*g.dx+p[5]*g.dy+p[6]*g.dz<0)return true;
    }
    return false;
  }
  return (vp,cache,rect=null)=>{
    if(cache.rect===rect&&Apt.sameMatrix(cache.matrix,vp))return cache.ranges;
    const limits=rect?.limits||[-1,1,-1,1,-1,1],planes=[];
    for(let row=0;row<3;row++)for(let side=0;side<2;side++){
      const sign=side?-1:1,b=limits[2*row+side],p=[];
      for(let j=0;j<16;j+=4)p.push(sign*(vp[j+row]-b*vp[j+3]));
      p.push(Math.abs(p[0]),Math.abs(p[1]),Math.abs(p[2]));
      planes.push(p);
    }
    const ranges=[];
    for(const g of groups){
      if(g.fixed&&outside(g,planes))continue;
      if(ranges.length&&ranges[ranges.length-1]===g.start)ranges[ranges.length-1]=g.end;
      else ranges.push(g.start,g.end);
    }
    cache.matrix=Array.from(vp);
    cache.rect=rect;
    return cache.ranges=ranges;
  };
};

// The mirror is sampled in screen coordinates. Clip each separate pane in
// homogeneous space before division, including corners behind the camera.
// Pad the scissor for the four .61-texel taps, linear filtering and MSAA.
Apt.glassRect=(corners,m,w,h)=>{
  let left=w,bottom=h,right=0,top=0;
  for(let i=0;i<corners.length;i+=4){
    let poly=[0,1,3,2].map(j=>{
      const [x,y,z]=corners[i+j];
      return [0,1,2,3].map(k=>m[k]*x+m[k+4]*y+m[k+8]*z+m[k+12]);
    });
    for(let k=0;k<3;k++)for(const sign of [-1,1]){
      if(!poly.length)break;
      const clipped=[];
      let p=poly[poly.length-1],a=p[3]+sign*p[k];
      for(const q of poly){
        const b=q[3]+sign*q[k];
        if((a>=0)!==(b>=0)){
          const t=a/(a-b);
          clipped.push(p.map((x,j)=>x+t*(q[j]-x)));
        }
        if(b>=0)clipped.push(q);
        a=b;p=q;
      }
      poly=clipped;
    }
    for(const p of poly){
      if(!(p[3]>1e-6))return null;
      const x=w*(.5+.5*p[0]/p[3]),y=h*(.5+.5*p[1]/p[3]);
      left=Math.min(left,x);right=Math.max(right,x);
      bottom=Math.min(bottom,y);top=Math.max(top,y);
    }
  }
  // Fall back to the complete target for ambiguous and edge-on cases.
  if(!(left<right&&bottom<top))return null;
  left=Math.max(0,Math.floor(left)-4);bottom=Math.max(0,Math.floor(bottom)-4);
  right=Math.min(w,Math.ceil(right)+4);top=Math.min(h,Math.ceil(top)+4);
  if(!left&&!bottom&&right===w&&top===h)return null;
  return {x:left,y:bottom,w:right-left,h:top-bottom,
    limits:[2*left/w-1,2*right/w-1,2*bottom/h-1,2*top/h-1,-1,1]};
};

// A query sees only the immutable depth prepass, before doors, cushions
// or the character. Never reuse its verdict after a camera/layout change.
Apt.paneOcclusion=gl=>{
  let query,revision,hidden=false,done=false;
  function reset(){
    if(query)gl.deleteQuery(query);
    query=null;revision=null;hidden=done=false;
  }
  function test(key,draw){
    if(revision!==key){reset();revision=key}
    if(done)return hidden;
    if(query){
      if(gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){
        const result=gl.getQueryParameter(query,gl.QUERY_RESULT);
        hidden=result===false||result===0;
        gl.deleteQuery(query);query=null;done=true;
      }
      return hidden;
    }
    query=gl.createQuery();
    if(query){
      const type=gl.ANY_SAMPLES_PASSED_CONSERVATIVE;
      gl.beginQuery(type,query);
      draw();
      gl.endQuery(type);
    }
    return false;
  }
  return {test,reset};
};
