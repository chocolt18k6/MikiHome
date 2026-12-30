'use strict';
// A palm can point along the arm and still have an inverted cuff. Separate
// bending from pronation. All calculations are local to the current pose,
// including when a preview starts directly on a contact frame.
Apt.wristRig=({limbs,bind,off,spin,align,blend,transpose})=>{
  const {clamp,times,transform,dot,sub,unit}=Apt;
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const maxBend=(a,start,width)=>a<=start?a:start+width*Math.tanh((a-start)/width);
  const angle=(a,b)=>Math.acos(clamp(dot(a,b),-1,1));
  const rotationAngle=m=>Math.acos(clamp((m[0]+m[5]+m[10]-1)/2,-1,1));
  const twist=(a,b,axis)=>{
    const r=times(b,transpose(a));
    return Math.atan2(dot(axis,[r[6]-r[9],r[8]-r[2],r[1]-r[4]]),r[0]+r[5]+r[10]-1);
  };
  const wrists=limbs.map(l=>({
    ...l,shaft:unit(off(l.fore,l.hand)),palmAxis:unit(off(l.hand,l.finger)),
    digits:[...l.thumbs,...l.tips.flat()]
  }));
  return (frame,hero,k=0,rolling=false,grips=null,rail=false)=>{
    const {life}=hero,{scene,moment}=life;
    if(!hero.seat&&!k&&!life.carry&&!life.handle)return;
    const mat=i=>frame.subarray(i,i+16);
    const at=i=>transform(mat(i),bind.get(i));
    function place(i,r,point){
      const m=mat(i);
      m.set(r);m.set(sub(point,transform(r,bind.get(i),0)),12);
    }
    for(const {side:s,arm,fore,elbow,hand,digits,shaft,palmAxis} of wrists){
      const upper=mat(arm),sleeve=mat(fore),before=mat(hand);
      const wrist=at(hand),joint=at(fore),down=unit(sub(wrist,joint));
      const held=grips?.get(s),bar=rail&&s<0;
      const contact=moment.touch?.hand>.01&&(moment.touch.name==='hair'?s>0:s<0);
      const across=m=>times(align(transform(m,shaft,0),down),m);
      const guide=rolling||bar||held?.lap||held&&held.support===undefined;
      const base=guide?across(upper):null;
      let h=before;
      // During a roll the palm turns with the elbow. Until the object is
      // actually within reach use a relaxed local pose, not a world-space
      // blend of two opposing hand frames.
      if(rolling&&k>0&&k<1){
        const from=s>0?.955:1.37;
        // On the sofa the upper hand settles on the other sleeve. Let
        // the elbow lead it across the chest with a neutral wrist. The
        // inward twist used to pick up a device would reverse the roll.
        const target=scene.prone?(s>0?2.52:-.64):scene.spot==='guest'?
          (s<0?2.27:scene.pose==='sleep'?-1.36:1.16):(s>0?-2.23:scene.pose==='watch'?0:-1.1);
        const roll=from*(1-smooth(k/.46))+target*smooth((k-.32)/.56);
        const neutral=times(spin(down,roll),base);
        const join=smooth(k/.145)*(1-smooth((k-.776)/.217));
        h=blend(before,neutral,join);
      }
      const grip=held?.support!==undefined?held.support:held?.ring?smooth((held.ring.amount-.73)/.26):bar?1:contact?smooth(moment.touch.hand/.22):held?.can||held?.cup?smooth(held.close):
        held||scene.pose==='meal'?smooth((k-.72)/.24):0;
      const hold=Math.max(grip,held?.lap||0);
      if(hold<1){
        const dir=unit(transform(h,palmAxis,0)),bend=angle(dir,down);
        const bound=maxBend(bend,.50,.183);
        if(bend>bound)h=times(blend(Apt.rotation(0),align(dir,down),(1-bound/bend)*(1-hold)),h);
      }
      if(guide){
        // Align the cuff with the hand by twisting around the forearm's
        // own axis. Neither end of the bone moves. The middle of the elbow
        // shares the bend and keeps the seam continuous.
        const target=across(h);
        const delta=twist(base,target,down);
        const amount=held?.support!==undefined?held.support:held?.ring?smooth(held.ring.amount):rolling||scene.lying?smooth(k/.177):bar?smooth(k/.68):
          held.can||held.cup?smooth(held.close)*smooth((Math.max(life.carry,k)-.53)/.4):smooth((k-.21)/.63);
        const next=times(spin(down,.84*delta),base);
        const turned=Math.max(amount,held?.lap||0);
        const f=blend(sleeve,next,turned),e=blend(mat(elbow),blend(upper,next,.5),turned);
        place(elbow,e,joint);place(fore,f,joint);
      }
      if(hold<1){
        // Relax the wrist during a transfer without moving the point
        // of support or unrolling the captured fingers.
        const a=rotationAngle(times(h,transpose(sleeve)));
        const limit=maxBend(a,.76,.205);
        if(a>limit)h=blend(h,sleeve,(1-limit/a)*(1-hold));
      }
      if(h===before)continue;
      // Rigid correction about the wrist includes every phalanx. Rebuilding
      // just the hand matrix would detach the gloves from the fingers.
      const change=times(h,transpose(before));
      for(const i of digits){
        const r=times(change,mat(i));
        const v=transform(change,sub(at(i),wrist),0);
        place(i,r,Apt.add(wrist,v));
      }
      place(hand,h,wrist);
    }
  };
};
