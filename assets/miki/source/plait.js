// The same ten authored plait, knot, tip and ribbon joints are used in
// both styles. Only these transforms differ from the full animation.
let plaitFront=false,plaitPhase=0,bodyLag=1;
const braidSlots=performances.sweep?.braidSlots||[],path=performances.sweep?.route!=null?floats(performances.sweep.route):null;
const ribbonPose=new Float32Array(16*braidSlots.length),shoulderEnd=new Float32Array(16*boneCount);
const shoulderRef=braidSlots.map(i=>skinOrder.find(a=>a[0]===16*i).slice(2));
const hanger=slotOf('UpperChest')*16,baseChest=slotOf('Chest')*16,springs=['Bodice.L','Bodice.R'].map(n=>slotOf(n)*16);
function ease01(u){u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
function settleBraid(){
 if(!path)return 0;
 if(take==='sweep')return ease01((tideFrame-16)/29)*ease01((221-tideFrame)/29);
 if(!plaitFront||!cycle.drapedPose)return 0;
 resample(cycle.drapedPose,cycle.frames,tideFrame,ribbonPose);
 braidSlots.forEach((slot,i)=>upload.set(ribbonPose.subarray(i*16,i*16+16),slot*16));
 return 1;
}
// Interpolate about the actual knot / fibre station instead of the world
// origin. In particular this preserves translations of disconnected joints.
function blendStation(a,i,b,j,t,o,k,V){
 const u=quat(a,i),v=quat(b,j),s=u.reduce((p,c,l)=>p+c*v[l],0)<0?-1:1;
 const [x,y,z,w]=u.map((p,l)=>p*(1-t)+v[l]*s*t);
 const r=2/(x*x+y*y+z*z+w*w);
 const M=[1-r*(y*y+z*z),r*(x*y+w*z),r*(x*z-w*y),0,
          r*(x*y-w*z),1-r*(x*x+z*z),r*(y*z+w*x),0,
          r*(x*z+w*y),r*(y*z-w*x),1-r*(x*x+y*y),0,0,0,0,1];
 for(let l=0;l<3;l++){
   M[12+l]=(1-t)*a[i+12+l]+t*b[j+12+l];
   for(let n=0;n<3;n++){
     const h=4*n+l;
     M[12+l]+=V[n]*((1-t)*a[i+h]+t*b[j+h]-M[h])
   }
 }
 o.set(M,k)
}
function passShoulder(src,t,goal,amount){
 if(!path)return;
 const a=Number.isFinite(splice.braid)?splice.braid:0;
 plaitPhase=a+(amount-a)*t;
 if(!a&&!amount)return;
 const station=Math.min(49,Math.floor(plaitPhase*50));
 const guide=new Float32Array(16),world=new Float32Array(16);
 for(let k=0;k<braidSlots.length;k++){
   const i=16*braidSlots[k],h=(station*braidSlots.length+k)*16;
   if(Math.abs(a-amount)<.015){
     blendStation(src,i,goal,i,t,upload,i,shoulderRef[k]);continue
   }
   blendStation(path,h,path,h+16*braidSlots.length,plaitPhase*50-station,guide,0,shoulderRef[k]);
   for(let l=0;l<4;l++)for(let c=0;c<4;c++){
     let q=0;for(let n=0;n<4;n++)q+=upload[hanger+4*n+c]*guide[4*l+n];
     world[4*l+c]=q
   }
   if(t<.32)blendStation(src,i,world,0,ease01(t/.32),upload,i,shoulderRef[k]);
   else blendStation(world,0,goal,i,ease01((t-.68)/.32),upload,i,shoulderRef[k]);
 }
}
function applyLag(){
 if(bodyLag>=1)return;
 // Both sides are driven by Chest. Interpolate about their joint heads,
 // preserving the skin, shirt, jacket, pin and chain as one ensemble.
 for(const i of springs)if(i>=0){
   const bind=skinOrder.find(a=>a[0]===i).slice(2);
   blendStation(upload,baseChest,upload,i,bodyLag,upload,i,bind)
 }
}
