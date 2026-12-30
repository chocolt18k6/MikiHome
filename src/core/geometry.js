'use strict';
const Apt = (() => {
  const PI = Math.PI, tau=2*PI, {cos,sin,hypot} = Math;
  const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const mul=(a,b)=>a.map(v=>v*b), unit=a=>mul(a,1/(hypot(...a)||1));
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  function seed(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
  function times(A,B) {
    const m = new Float32Array(16);
    for(let i=0;i<16;i++)for(let j=0;j<4;j++)m[i]+=A[j*4+(i%4)]*B[(i&12)+j];
    return m;
  }
  function view(pos,back) {
    const right=unit(cross([0,1,0],back)),up=cross(back,right);
    return [right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,
      -dot(pos,right),-dot(pos,up),-dot(pos,back),1];
  }
  function perspective(fov,aspect,n,f){
    const t=1/Math.tan(fov*.5);
    return [t/aspect,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0];
  }
  const rotation=(a,x=0,z=0)=>[cos(a),0,-sin(a),0,0,1,0,0,sin(a),0,cos(a),0,x,0,z,1];
  const transform=(m,[x,y,z],p=1)=>[0,1,2].map(i=>m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12]*p);
  const mat3=m=>[m[0],m[1],m[2],m[4],m[5],m[6],m[8],m[9],m[10]];
  const rgb=c=>Array.isArray(c)?c:[(c>>16)/255,((c>>8)&255)/255,(c&255)/255];
  const material={plain:0,oak:1,wood:2,linen:3,stone:4,rug:5,glow:6,metal:7,
    leaf:8,tile:9,screen:10,plaster:11,shade:12,art:13,ceramic:14,arcade:15,plush:16,indicator:17,print:18,flame:46,flatware:49};
  // Geometry is baked into one static buffer per pass. Dimensions are in metres.
  class Batch {
    constructor(room=false){
      this.data=[];this.indices=[];this.frame=rotation(0);this.room=room;
      this.solids=[];this.walls=[];this.volumes=[];
    }
    local(x,z,a,fn){
      const save=this.frame;this.frame=times(save,rotation(a,x,z));
      fn();this.frame=save;
    }
    point(x,y,z){return transform(this.frame,[x,y,z])}
    block(x,z,w,d,wall=false,top=1,symbol=''){
      const [X,,Z]=this.point(x,0,z),c=Math.abs(this.frame[0]),s=Math.abs(this.frame[2]);
      const W=(w*c+d*s)*.5,D=(w*s+d*c)*.5;
      const box={x:X,z:Z,w:W,d:D,top,symbol};
      this.solids.push(box);
      if(wall)this.walls.push(box);
    }
    vertex(p,n,c,m){
      this.data.push(...transform(this.frame,p),...transform(this.frame,n,0),...rgb(c),m);
    }
    grid(nx,ny,c,m,fn) {
      const first=this.data.length/10;
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
        const [p,n]=fn(i/nx,j/ny);this.vertex(p,n,c,m);
        if(i>0&&j>0){
          const a=first+j*(nx+1)+i;
          this.indices.push(a-nx-2,a-nx-1,a,a-nx-2,a,a-1);
        }
      }
    }
    // Fine interior grid only on upholstery that can take a load.
    padded(type,x,y,z,w,h,d,c,r){
      this.box(x,y,z,w,h,d,c,this.companion?type:material.linen,r,this.companion?.037:0);
    }
    box(x,y,z,w,h,d,c,m=0,r=0,pitch=0){
      const mid=[x,y,z],e=[w/2,h/2,d/2];
      r=Math.min(r,...e);
      if(this.room&&m!==material.glow&&w*h*d>.0004){
        const ax=Math.abs(this.frame[0]),az=Math.abs(this.frame[2]);
        this.volumes.push([...this.point(x,y,z),w*ax+d*az,h,d*ax+w*az]);
      }
      for(let k=0;k<3;k++)for(const sign of [-1,1]){
        const a=(k+1)%3,b=(k+2)%3;
        const t=(v,l)=>!r?(2*v-1)*l:(v===.5?0:Math.sign(v-.5)*(l-(v===0||v===1?0:v===1/3||v===2/3?r:r*.52)));
        const count=i=>!pitch?(r?6:1):4+Math.max(2,Math.ceil((2*e[i]-2*r)/pitch));
        const coord=(v,i)=>{
          if(!pitch)return t(v,e[i]);
          const l=e[i],n=count(i),j=Math.round(v*n);
          if(j===0||j===n)return j?l:-l;
          if(j===1||j===n-1)return (j===1?-1:1)*(l-.52*r);
          return (l-r)*(2*(j-2)/(n-4)-1);
        };
        this.grid(count(a),count(b),c,m,(u,v)=>{
          const p=[0,0,0];p[k]=sign*e[k];p[a]=coord(u,a)*sign;p[b]=coord(v,b);
          const n=[0,0,0];n[k]=sign;
          if(!r)return [add(p,mid),n];
          const inside=p.map((val,i)=>clamp(val,r-e[i],e[i]-r));
          const normal=unit(sub(p,inside));
          return [add(add(inside,mul(normal,r)),mid),normal];
        });
      }
    }
    rod(a,b,r,c,m=0,sides=12,top=r,caps=true){
      const line=sub(b,a),y=unit(line);
      const x=unit(cross(y,Math.abs(y[1])>.95?[0,0,1]:[0,1,0])),z=cross(x,y);
      const ring=u=>add(mul(x,cos(u*tau)),mul(z,sin(u*tau)));
      this.grid(sides,1,c,m,(u,v)=>{
        const n=ring(u);
        return [add(v?b:a,mul(n,v?top:r)),unit(add(n,mul(y,(r-top)/hypot(...line))))];
      });
      if(caps)for(const j of [0,1])this.grid(sides,1,c,m,(u,v)=>[
        add(j?b:a,mul(ring(j?1-u:u),(j?top:r)*v)),mul(y,j?1:-1)]);
    }
    cyl(x,y,z,r,h,c,m=0,sides=24,top=r){
      this.rod([x,y-h/2,z],[x,y+h/2,z],r,c,m,sides,top);
      if(this.room&&r*h>.008)this.volumes.push([...this.point(x,y,z),1.45*r,h,1.45*r]);
    }
    ball(x,y,z,rx,ry,rz,c,m=0,n=16){
      this.grid(n,n/2,c,m,(u,v)=>{
        const a=u*tau,b=(v-.5)*PI,i=cos(a)*cos(b),j=sin(b),k=-sin(a)*cos(b);
        return [[x+i*rx,y+j*ry,z+k*rz],unit([i/rx,j/ry,k/rz])];
      });
    }
    upload(gl,mode=''){
      const vao=gl.createVertexArray();gl.bindVertexArray(vao);
      const vertices=gl.createBuffer(),indices=gl.createBuffer();
      let count=this.indices.length;
      function uploadData(mesh){
        gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.data),gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(mesh.indices),gl.STATIC_DRAW);
        count=mesh.indices.length;
        mesh.data=mesh.indices=null;
      }
      uploadData(this);
      [3,3,3,1].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,12*i)});
      gl.bindVertexArray(null);
      if(mode==='ranges')return (start,size)=>{
        gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,size,gl.UNSIGNED_INT,start*4);
      };
      if(mode==='instances')return n=>{
        gl.bindVertexArray(vao);gl.drawElementsInstanced(gl.TRIANGLES,count,gl.UNSIGNED_INT,0,n);
      };
      const draw=()=>{gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0)};
      if(mode==='replaceable')draw.replace=mesh=>{
        gl.bindVertexArray(vao);uploadData(mesh);gl.bindVertexArray(null);
      };
      return draw;
    }
  }
  return {PI,tau,cos,sin,add,sub,mul,unit,cross,dot,clamp,mix,seed,times,view,perspective,rotation,transform,mat3,rgb,material,Batch};
})();
