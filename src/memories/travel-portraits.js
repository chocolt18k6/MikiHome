'use strict';
// A second, still pose of the same character. Shared VAOs, base textures
// and lighting programs, private joints, hair, skirt, and self-shadow.
// Rendering a picture in the album never seeks the live animation.
Apt.printSubject=({gl,renderer,order,slot,wardrobe,paint,depth,drawPieces,
  skirtWeave,layers,pattern,stance,heart})=>{
  const {view,unit,times,mat3,rotation,transform}=Apt;
  const rig=Apt.tripRig(order,slot,stance,heart);
  const idle={x:0,z:0,yaw:0,life:{scene:{pose:'out'},cutId:0,hidden:false}};
  const actor=rotation(0),zero=new Float32Array(8),loads=new Float32Array(36);
  const {bind}=renderer;
  const self=renderer.shadowMap(1024);
  const joints=tex(),silk=tex();
  const cloth=Apt.clothRig(order,slot),data=cloth.finish(pattern);
  const head=slot('Head')*16;
  const write=(t,w,h,pixels)=>{
    gl.activeTexture(gl.TEXTURE9);
    gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,w,h,0,gl.RGBA,gl.FLOAT,pixels);
  };
  write(silk,256,data.length/1024,null);
  return (shot,light,target,size)=>{
    const {look}=shot;
    const {frame,lids,extra,wink,sign,view:cam,vp}=rig(shot);
    const classic=wardrobe.select(look);
    Object.assign(idle.life,{outfit:look.outfit,hair:look.hair});
    idle.life.cutId++;
    wardrobe.poseBraid(frame,idle);
    wardrobe.update(frame,idle,actor,0);
    write(joints,4,order.length,frame);
    if(classic){
      cloth.update(0,frame,idle,actor,null);
      write(silk,256,data.length/1024,data);
    }
    const {inside,overcast,evening}=light;
    const sunny=inside?0:1-overcast;
    const direction=light.sun;
    const key=unit([-.34+direction[0]*.44,.69+sunny*.18,.71]);
    const local=unit([0,4,8].map(i=>cam[i]*key[0]+cam[i+1]*key[1]+cam[i+2]*key[2]));
    const basis=times([1.42,0,0,0,0,1,0,0,0,0,-.86,0,0,0,0,1],view([0,0,0],local));
    const profile=Apt.profileTurn(cam,frame.subarray(head));
    const folds=drapeWeights(frame,true);
    function pass(p,mvp){
      const u=n=>loc(p,n);
      gl.useProgram(p);
      bind(p,'skinPose',9,joints);bind(p,'clothPose',10,silk);
      gl.uniform1i(u('animated'),1);gl.uniform1i(u('homeSuit'),!classic);
      gl.uniform1i(u('clothActive'),classic);
      gl.uniform1fv(u('clothWeight[0]'),folds);
      gl.uniformMatrix4fv(u('mvp'),false,mvp);
      gl.uniform4fv(u('expressionWeights'),lids);
      gl.uniform3fv(u('homeEmote'),extra);
      gl.uniform1f(u('winkWeight'),wink);
      gl.uniform2f(u('correction'),Math.max(profile,0),Math.max(-profile,0));
      gl.uniform2f(u('biteJaw'),0,0);
      for(const k of ['bedRest','rollRest','legFold','padType','pouchAngle'])gl.uniform1f(u(k),0);
      for(const k of ['sitting','chairPad','chairFrame'])gl.uniform4f(u(k),0,0,0,0);
      gl.uniform1i(u('sideRest'),0);
      gl.uniformMatrix4fv(u('toRoom'),false,actor);
      gl.uniform4fv(u('loads[0]'),loads);
      if(p===paint){
        gl.uniformMatrix3fv(u('rot'),false,mat3(cam));
        gl.uniformMatrix3fv(u('lightMatrix'),false,mat3(basis));
        gl.uniformMatrix3fv(u('headAxes'),false,mat3(frame.subarray(head)));
        gl.uniform4f(u('daylight'),sunny,1-.78*evening,inside?.45:0,inside?.68:0);
        gl.uniform1f(u('lampOff'),0);gl.uniform4f(u('coldLight'),0,0,0,0);
        gl.uniform4fv(u('hemShade[0]'),classic?cloth.form.shade:zero);
        gl.uniform3fv(u('keyDir'),key);
        gl.uniform3fv(u('sunset'),direction);
        gl.uniform2f(u('banking'),1,0);gl.uniform1f(u('repose'),0);
        const tint=inside?inside.map(v=>.369*(v-.935)):
          [.033+.067*evening-.053*overcast,.002-.052*evening-.021*overcast,-.02-.094*evening+.052*overcast];
        gl.uniform3fv(u('printTint'),tint);
        bind(p,'skirtWeave',11,skirtWeave);
        layers.forEach(([name,t],i)=>bind(p,name,i,t));
        bind(p,'shadow',layers.length,self.texture);
      }
      drawPieces(p,wardrobe.pieces,classic,wink,sign,frame);
    }
    self.begin();
    const offset=rotation(0);offset[13]=-.79;
    pass(depth,times(basis,offset));
    target.begin();gl.viewport(0,0,size,size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    pass(paint,vp);
  };
};
