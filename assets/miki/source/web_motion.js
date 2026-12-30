// All clips share the same skin. Sample one palette for every rendering pass.
let passage=1,blendStart=null,lidPulse=0;
let previousSpark=0,previousVeil=0,previousLip=1;
function floats(index){
 const sample=buffer(index);
 return new Float32Array(sample.buffer,sample.byteOffset,sample.byteLength/4);
}
const performances=Object.fromEntries(['tide','walk','heart','sweep','dance'].map(k=>{
 const data=model.animations?.find(a=>a.extras?.[k])?.extras[k];
 return [k,data&&{...data,matrices:floats(data.view),face:floats(data.expressions),drapedPose:data.draped!==undefined?floats(data.draped):null,lids:data.wink!==undefined?floats(data.wink):null}]
}));
let cycle=performances.tide,take='tide',performanceMats=cycle?.matrices,faceCurves=cycle?.face;
let splice=null,playSpeed=1;
const boneCount=model.skins[0].joints.length;
const matrixTexture=tex(),upload=new Float32Array(16*boneCount),lids=new Float32Array(4),wink=new Float32Array(1);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,4,boneCount,0,gl.RGBA,gl.FLOAT,null);
let theatre=false,tideFrame=0,tideRun=false,stillStudy='',repaintKey='',look=0;
function resample(data,count,t,out){
 const i=Math.floor(t),w=t-i;
 const stride=out.length;
 const o=i*stride,p=((i+1)%count)*stride;
 const prev=((i+count-1)%count)*stride,after=((i+2)%count)*stride;
 const a=w*w-.5*(w*w*w+w),b=1-2.5*w*w+1.5*w*w*w,c=.5*w+2*w*w-1.5*w*w*w,d=.5*w*w*(w-1);
 for(let j=0;j<stride;j++)out[j]=data[prev+j]*a+data[o+j]*b+data[p+j]*c+data[after+j]*d;
}
const jointList=model.skins[0].joints;
const slotOf=name=>jointList.findIndex(j=>model.nodes[j].name===name);
const crownSlot=slotOf('Head'),shoes=[slotOf('Foot.R'),slotOf('Foot.L')];
const soles=new Float32Array(12);
function pointPose(mat,id,x,y,z,buf=[],off=0){
 const i=id*16;
 for(let j=0;j<3;j++)buf[off+j]=mat[i+j]*x+mat[i+4+j]*y+mat[i+8+j]*z+mat[i+12+j]/.00127;
 return buf
}
function plantSoles(){
 for(let k=0;k<2;k++){
    const slot=shoes[k],s=2*k-1;
    pointPose(upload,slot,s*46,0,-27,soles,6*k);
    pointPose(upload,slot,s*46,0,86,soles,6*k+3)
 }
}
// Blend rotations on SO(3), then carry every joint head through its
// new parent. A matrix cross-fade would collapse a turning forearm.
const skinOrder=(()=>{
 const joints=model.skins[0].joints,skin=[];
 function walk(id,parent,origin){
   const i=joints.indexOf(id);if(i<0)return;
   const n=model.nodes[id];
   const head=origin.map((v,k)=>v+(n.translation?.[k]||0));
   skin.push([i*16,parent,...head]);
   for(const j of n.children||[])walk(j,i*16,head)
 }
 walk(model.skins[0].skeleton??joints[0],-1,[0,0,0]);
 return skin
})();
function quat(M,k){
 const a=M[k],b=M[k+5],c=M[k+10];
 const d=1+a+b+c;
 const x=M[k+6]-M[k+9],y=M[k+8]-M[k+2],z=M[k+1]-M[k+4];
 const e=M[k+1]+M[k+4],f=M[k+2]+M[k+8],g=M[k+6]+M[k+9];
 const q=d>1?[x,y,z,d]:a>b&&a>c?[1+a-b-c,e,f,x]:b>c?[e,1-a+b-c,g,y]:[f,g,1-a-b+c,z];
 const n=1/Math.hypot(...q);
 return q.map(v=>v*n)
}
function mixPose(source,t){
 const m=upload;
 for(const [i,j,X,Y,Z] of skinOrder){
    const u=quat(source,i),v=quat(m,i);
    const sign=u[0]*v[0]+u[1]*v[1]+u[2]*v[2]+u[3]*v[3]<0?-1:1;
    const [x,y,z,w]=u.map((n,r)=>(1-t)*n+sign*t*v[r]);
    const l=2/(x*x+y*y+z*z+w*w);
    m[i]=1-l*(y*y+z*z);m[i+1]=l*(x*y+w*z);m[i+2]=l*(x*z-w*y);
    m[i+4]=l*(x*y-w*z);m[i+5]=1-l*(x*x+z*z);m[i+6]=l*(y*z+w*x);
    m[i+8]=l*(x*z+w*y);m[i+9]=l*(y*z-w*x);m[i+10]=1-l*(x*x+y*y);
    for(let c=0;c<3;c++)m[i+12+c]=j<0?(1-t)*source[i+12+c]+t*m[i+12+c]:
        m[j+12+c]+X*(m[j+c]-m[i+c])+Y*(m[j+4+c]-m[i+4+c])+Z*(m[j+8+c]-m[i+8+c]);
 }
 // Preserve floor contact throughout a transition out of a kick.
 let y=Infinity;
 for(const k of shoes)for(const z of [-39,0,52,94]){
    const i=16*k;
    y=Math.min(y,m[i+13]+.00127*(m[i+1]*(k===shoes[1]?46:-46)+m[i+9]*z))
 }
 const lift=y*Math.min(1,Math.min(t,1-t)*16);
 for(let i=13;i<m.length;i+=16)m[i]-=lift;
}
function samplePlay(){
 const cacheKey=take+'/'+tideFrame+'/'+plaitFront+'/'+bodyLag+'/'+(splice?.elapsed??'');
 if(cacheKey===repaintKey)return;
 resample(performanceMats,cycle.frames,tideFrame,upload);
 const targetPhase=settleBraid();plaitPhase=targetPhase;
 resample(faceCurves,cycle.frames,tideFrame,lids);
 if(cycle.lids)resample(cycle.lids,cycle.frames,tideFrame,wink);
 else wink[0]=0;
 if(splice){
   const t=Math.min(1,splice.elapsed/splice.duration);
   const a=t*t*t*(10+t*(-15+6*t));
   if(targetPhase||splice.braid)shoulderEnd.set(upload);
   if(!splice.styleOnly)mixPose(splice.pose,a);
   passShoulder(splice.pose,a,shoulderEnd,targetPhase);
   if(!splice.styleOnly){
     for(let i=0;i<4;i++)lids[i]=splice.face[i]*(1-a)+lids[i]*a;
     wink[0]=splice.wink*(1-a)+wink[0]*a
   }
 }
 for(let i=0;i<4;i++)lids[i]=Math.max(0,lids[i]);
 const sum=lids[0]+lids[1];
 if(sum>1){lids[0]/=sum;lids[1]/=sum}
 wink[0]=Math.max(0,Math.min(1-lids[0]-lids[1],wink[0]));
 applyLag();plantSoles();
 gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,matrixTexture);
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,boneCount,gl.RGBA,gl.FLOAT,upload);
 repaintKey=cacheKey
}
function uploadMotion(p){
 const play=theatre&&cycle;
 const fit=!play&&(raised>0||bent>0)&&clipFrame<0;
 const active=!!play||clipFrame>=0||fit;
 gl.uniform1i(loc(p,'animated'),active);
 gl.uniform1i(loc(p,'skinPose'),9);
 gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,matrixTexture);
 if(play)samplePlay();
 else if(fit){
    const key='sleeve/'+raised+'/'+bent;
    if(key!==repaintKey){
      liftMatrices(raised);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,boneCount,gl.RGBA,gl.FLOAT,upload);
      repaintKey=key
    }
 }
 else if(active){
    const cacheKey=[clipFrame,clipMatrices===turnMotion,clipMatrices===briskMotion].join('/');
    if(cacheKey!==repaintKey){
      const sample=sampleMotion(clipFrame);
      for(let i=0;i<boneCount;i++){let offset=16*clip.map[i];upload.set(sample.subarray(offset,offset+16),16*i)}
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,boneCount,gl.RGBA,gl.FLOAT,upload);
      repaintKey=cacheKey;
    }
 }
 gl.uniform1fv(loc(p,'clothWeight[0]'),drapeWeights(upload,active));
 if(play&&stillStudy){
    const b=Math.max(0,Math.min(1,(lids[0]+lids[1]-.39)/.598));
    lidPulse=b*b*(3.-2.*b);
 }else lidPulse=0;
 gl.uniform2f(loc(p,'transition'),play?passage:1,lidPulse);
 gl.uniform1f(loc(p,'winkWeight'),play&&!stillStudy?wink[0]:0);
 if(play&&!stillStudy)gl.uniform4fv(loc(p,'expressionWeights'),lids);
 else gl.uniform4f(loc(p,'expressionWeights'),0,0,0,0);
}
