'use strict';
// Shared profiles for turned wood, pressed porcelain, sewn edges and bent
// metal. Built once in the room batch. No additional per-frame draw calls.
Apt.form=b=>{
  const {tau,cos,sin,sub,unit,cross,add,mul,rotation,times}=Apt;
  function at(x,y,z,yaw,fn){
    const save=b.frame,local=rotation(yaw,x,z);
    local[13]=y;b.frame=times(save,local);fn();b.frame=save;
  }
  // Sample an open patch or a closed sequence of contour rings. Separate
  // tangent averages keep short bevels from inheriting the long side's slope.
  function skin(n,l,col,m,point,closed=false){
    const rows=Array.from({length:l+1},(_,j)=>Array.from({length:closed?n:n+1},(_,i)=>point(i/n,j/l,j)));
    const tangent=(a,p,q)=>!a?sub(q,p):!q?sub(p,a):add(unit(sub(p,a)),unit(sub(q,p)));
    b.grid(n,l,col,m,(u,v)=>{
      const i=closed?Math.round(u*n)%n:Math.round(u*n),j=Math.round(v*l);
      const row=rows[j],p=row[i];
      const around=tangent(row[i-1]||(closed?row[n-1]:null),p,row[i+1]||(closed?row[0]:null));
      const along=tangent(rows[j-1]?.[i],p,rows[j+1]?.[i]);
      const normal=unit(cross(along,around));
      return [p,normal.some(Boolean)?normal:[0,j?1:-1,0]];
    });
  }
  const power=(x,k)=>Math.sign(x)*Math.abs(x)**k;
  // Each row is [height, x radius, z radius, z shift, squareness exponent].
  // Reversing the profile at the lip forms the inside of a vessel.
  function shell(rows,col,m,n=32,k=1,warp){
    skin(n,rows.length-1,col,m,(u,v,i)=>{
      const a=u*tau,[y,r,d=r,z=0,e=k]=rows[i];
      const p=[r*power(cos(a),e),y,z+d*power(sin(a),e)];
      return warp?warp(p,a,i):p;
    },true);
  }
  function cord(point,n,r,col,m,sides=6){
    const spine=Array.from({length:n+1},(_,i)=>point(i/n));
    let ref=[0,1,0];
    const frames=spine.map((p,i)=>{
      const f=unit(sub(spine[Math.min(n,i+1)],spine[Math.max(0,i-1)]));
      if(!i&&Math.abs(f[1])>.92)ref=[1,0,0];
      const x=unit(cross(ref,f));ref=unit(cross(f,x));
      return [p,x,ref];
    });
    b.grid(sides,n,col,m,(u,v)=>{
      const [p,x,y]=frames[Math.round(v*n)],a=u*tau;
      const normal=add(mul(x,cos(a)),mul(y,sin(a)));
      return [add(p,mul(normal,r)),normal];
    });
  }
  return {at,skin,shell,cord};
};
