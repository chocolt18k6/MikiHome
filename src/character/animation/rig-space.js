'use strict';
// Shared rest-pose frames for IK, sleeve correction and hand contacts.
Apt.rigSpace=(order,slot)=>{
  const {PI,cos,sin,clamp,mix,rotation:yaw,pitch,times,transform,unit,dot,cross,add,sub,mul}=Apt;
  const id=n=>slot(n)*16;
  const bind=new Map(order.map(([i,parent,...p])=>[i,p]));
  const off=(a,b)=>sub(bind.get(b),bind.get(a));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const lerp=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k));
  const transpose=m=>[m[0],m[4],m[8],0,m[1],m[5],m[9],0,m[2],m[6],m[10],0,0,0,0,1];
  const spin=(axis,angle)=>{
    const [x,y,z]=unit(axis),c=cos(angle),s=sin(angle),d=1-c;
    return [c+d*x*x,d*x*y+s*z,d*x*z-s*y,0,
      d*x*y-s*z,c+d*y*y,d*y*z+s*x,0,
      d*x*z+s*y,d*y*z-s*x,c+d*z*z,0,0,0,0,1];
  };
  const bank=a=>spin([0,0,1],a);
  const angles=(y=0,x=0,z=0)=>times(yaw(y),times(pitch(x),bank(z)));
  function blend(a,b,k){
    if(k<=.00001)return a;
    if(k>=.99999)return b;
    const r=times(b,transpose(a));
    let axis=[r[6]-r[9],r[8]-r[2],r[1]-r[4]];
    const s=.5*Math.hypot(...axis),c=.5*(r[0]+r[5]+r[10]-1);
    if(s<1e-6){
      if(c>0)return a;
      const j=r[0]>r[5]&&r[0]>r[10]?0:r[5]>r[10]?1:2;
      axis=[r[j*4],r[j*4+1],r[j*4+2]];axis[j]+=1;
    }
    return times(spin(axis,Math.atan2(s,c)*k),a);
  }
  function align(from,to){
    const v=unit(from),w=unit(to);
    if(dot(v,w)<-.99999)return spin(cross(v,Math.abs(v[0])<.88?[1,0,0]:[0,0,1]),PI);
    return Apt.aim(from,to);
  }
  const [root,hips,spine,chest,top,neck,head]=['Root','Hips','Spine','Chest','UpperChest','Neck','Head'].map(id);
  const limbs=[-1,1].map(side=>{
    const joint=n=>id(n+(side>0?'.L':'.R'));
    return {side,thigh:joint('Thigh'),shin:joint('Shin'),foot:joint('Foot'),
      clav:joint('Clavicle'),arm:joint('UpperArm'),fore:joint('Forearm'),elbow:joint('Elbow'),hand:joint('Hand'),
      finger:joint('Middle1'),thumb:joint('Thumb1'),index:joint('Index1'),little:joint('Little1'),
      tips:['Index','Middle','Ring','Little'].map(n=>[joint(n+1),joint(n+2),joint(n+3)])};
  });

  function basis(forward,across){
    const a=unit(forward),c=unit(cross(a,across)),b=cross(c,a);
    return [...a,0,...b,0,...c,0,0,0,0,1];
  }
  for(const l of limbs){
    l.sleeve=transpose(basis(off(l.arm,l.fore),[0,0,1]));
    l.palm=transpose(basis(off(l.hand,l.finger),off(l.little,l.index)));
    l.thumbs=[1,2,3].map(j=>id('Thumb'+j+(l.side>0?'.L':'.R')));
  }
  return {id,bind,off,ease,lerp,transpose,spin,bank,angles,blend,align,root,hips,spine,chest,top,neck,head,limbs,basis};
};
