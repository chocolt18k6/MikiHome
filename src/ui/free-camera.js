'use strict';
// Positive yaw points right. Both camera modes keep the horizon level.
const cameraDirection=(yaw,pitch)=>[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
Apt.fixedLook=(canvas,fixedView)=>{
  const {clamp,sub}=Apt,rad=Math.PI/180;
  let yaw=0,pitch=0,drag=null,tap=null;
  function clear(){drag=null;tap=null}
  // An inspection can use a different preset with the same id as a daily view.
  function restore(angles=[0,0]){clear();[yaw,pitch]=angles}
  function reset(){if(fixedView())restore();else clear()}
  const portrait=()=>clamp((.92-canvas.clientWidth/Math.max(1,canvas.clientHeight))/.38);
  // Only the turn towards the glass extends past 26°. Narrow screens need
  // a few extra degrees to see the skyline beyond the nearest mullion.
  function limitYaw(id,angle,narrow){
    const left=id==='bed'?64+8*narrow:26;
    const right=id==='sill'?60+6*narrow:26;
    return clamp(angle,-left*rad,right*rad);
  }
  function turn(x,y){
    const view=fixedView();
    if(!view){clear();return}
    yaw=limitYaw(view.id,yaw+x,portrait());
    pitch=clamp(pitch+y,-18*rad,15*rad);
  }
  function pose(view){
    const narrow=portrait(),bias=(view.portraitYaw||0)*rad*narrow;
    const manual=fixedView();
    if(!bias&&(!manual||(!yaw&&!pitch)))return view;
    if(manual)yaw=limitYaw(view.id,yaw,narrow);
    const [x,y,z]=sub(view.aim,view.eye);
    const a=Math.atan2(x,-z)+bias+(manual?yaw:0);
    const b=Math.atan2(y,Math.hypot(x,z))+(manual?pitch:0);
    return {...view,aim:Apt.add(view.eye,cameraDirection(a,b))};
  }
  function key(e){
    if(!fixedView())return false;
    if(e.code==='KeyR'){reset();return true}
    if(!e.shiftKey)return false;
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
    if(!delta)return false;
    turn(delta[0]*rad,delta[1]*rad);
    return true;
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!fixedView()||!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:e.timeStamp,moved:false};
  });
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<3)return;
    const k=1.1/Math.max(320,Math.min(canvas.clientWidth,canvas.clientHeight));
    turn(dx*k,-dy*k);
    drag.x=e.clientX;drag.y=e.clientY;drag.moved=true;
  });
  canvas.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    const {clientX:x,clientY:y,timeStamp:t}=e;
    if(drag.moved||t-drag.start>350)tap=null;
    else if(tap&&t-tap.t<350&&Math.hypot(x-tap.x,y-tap.y)<26)reset();
    else tap={x,y,t};
    drag=null;
  });
  for(const type of ['pointercancel','lostpointercapture'])
    canvas.addEventListener(type,e=>{if(drag?.id===e.pointerId)clear()});
  return {pose,reset,restore,clear,key,get angles(){return [yaw,pitch]},get dragging(){return !!drag}};
};

// Debug only. The virtual eye can cross partitions but stays inside the facade.
// Nothing here changes the character, collision state or the fixed camera list.
Apt.freeCamera=canvas=>{
  const {unit,sub,add,mul,clamp,sin,cos}=Apt;
  const held=new Set(),points=new Map();
  let eye,yaw,pitch,fov,frame,origin;
  function clear(){held.clear();points.clear()}
  function reset(view=origin){
    clear();origin=view;
    if(!view){eye=null;return}
    eye=view.eye.slice();fov=view.fov;frame=view.frame;
    const d=unit(sub(view.aim,eye));
    yaw=Math.atan2(d[0],-d[2]);pitch=Math.asin(d[1]);
  }
  const front=()=>cameraDirection(yaw,pitch);
  const right=()=>[cos(yaw),0,sin(yaw)];
  const pose=()=>({eye,aim:add(eye,front()),fov,frame});
  function move(delta){
    const [x,y,z]=add(eye,delta);
    eye=[clamp(x,-5.79,5.39),clamp(y,.09,2.77),clamp(z,-4.68,4.74)];
  }
  function zoom(k){move(mul(front(),clamp(k,-.7,.7)))}
  function pan(x,y){
    move(add(mul(right(),-x*.003),[0,y*.003,0]));
  }
  function key(e){
    if(!eye||!['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(e.code))return false;
    if(e.type==='keyup')held.delete(e.code);else held.add(e.code);
    return true;
  }
  function advance(dt){
    if(!eye||!held.size)return;
    const axis=(a,b)=>held.has('Key'+a)-held.has('Key'+b);
    const v=add(mul(right(),axis('D','A')),mul(front(),axis('W','S')));
    v[1]+=axis('E','Q');
    const speed=held.has('ShiftLeft')||held.has('ShiftRight')?3.4:1.28;
    move(mul(unit(v),speed*Math.min(dt,.085)));
  }
  canvas.addEventListener('contextmenu',e=>{if(eye)e.preventDefault()});
  canvas.addEventListener('pointerdown',e=>{
    if(!eye)return;
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId,[e.clientX,e.clientY]);
  });
  for(const type of ['lostpointercapture','pointercancel','pointerup'])
    canvas.addEventListener(type,e=>points.delete(e.pointerId));
  canvas.addEventListener('pointermove',e=>{
    const p=points.get(e.pointerId);
    if(!p)return;
    const dx=e.clientX-p[0],dy=e.clientY-p[1];
    if(points.size>1){
      const q=[...points.values()].find(x=>x!==p);
      const before=Math.hypot(q[0]-p[0],q[1]-p[1]);
      zoom(.007*(Math.hypot(q[0]-e.clientX,q[1]-e.clientY)-before));
      pan(dx*.5,dy*.5);
    }else if(e.buttons&6)pan(dx,dy);
    else{
      const k=1.85/Math.max(380,canvas.clientHeight);
      yaw+=dx*k;pitch=clamp(pitch-dy*k,-1.54,1.54);
    }
    p[0]=e.clientX;p[1]=e.clientY;
  });
  canvas.addEventListener('wheel',e=>{
    if(!eye||e.ctrlKey)return;
    e.preventDefault();
    zoom(-e.deltaY*(e.deltaMode ? .044 : .0025));
  },{passive:false});
  return {reset,pose,key,advance,clear,get active(){return !!eye}};
};
