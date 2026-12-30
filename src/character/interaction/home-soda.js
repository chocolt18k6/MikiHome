'use strict';
// The can is opened once, after walking away from the fridge. Audio, ring,
// index finger and the first sip use the same real-time cues.
Apt.popTime=1.38;
Apt.sodaOpening=life=>{
  if(life.scene.pose!=='soda'||!['stay','finish'].includes(life.phase))return null;
  const t=life.age+life.gestureStart;
  const ease=x=>{x=Apt.clamp(x);return x*x*(3-2*x)};
  const pop=Apt.popTime;
  const open=ease((t-pop+.104)/.219);
  const lift=open*(1-ease((t-pop-.16)/.27));
  const hold=ease((t-.012)/.954)*(1-ease((t-pop-.489)/.793));
  const reach=ease((t-.038)/1.015)*(1-ease((t-pop-.279)/.843));
  return {open,hold,reach,ring:.094*open+1.03*lift,hook:open*(1-ease((t-pop-.12)/.201))};
};
Apt.pullRing=({off,basis,align})=>{
  const {transform,times,add,sub,mul,unit,pitch}=Apt;
  return (l,tab,r,point)=>{
    const {hand,tips,thumbs,palm}=l,{hook,reach}=tab;
    const dir=unit([.817,.126+.048*hook,.536]),across=[.537,.02,-.81];
    const axis=times(basis(dir,across),palm);
    const joints=[];
    // The other fingers remain on the near side of the rim as the index
    // hooks under the tab, raises it, and clears it on the way down.
    function finger(chain,dirs){
      let rot=axis,p=transform(axis,off(hand,chain[0]),0);
      for(let j=0;j<3;j++){
        const v=j===2?off(chain[1],chain[2]):off(chain[j],chain[j+1]);
        rot=times(align(transform(rot,v,0),dirs[j]),rot);
        joints.push([chain[j],rot]);
        p=add(p,j<2?transform(rot,v,0):mul(unit(dirs[j]),.012));
      }
      return p;
    }
    const pad=finger(tips[0],[[.97,.06,.39],[.845,-.64,.163],[.47+.39*hook,-.89,.05]]);
    for(let i=1;i<4;i++){
      const curl=i*.178;
      finger(tips[i],[[.78,-.13-curl,.64],[.18-curl,-.89,.23],[-.62-curl,-.44,-.28]]);
    }
    finger(thumbs,[[.67,-.46,-.71],[.95,-.42,.13],[.81,-.44,.46]]);
    const ring=transform(pitch(tab.ring),[0,0,-.019],0);
    const arc=1-Math.exp(-8*(1-reach));
    const end=point(add(ring,[-.005-.044*arc,.074+.049*arc,.001]));
    return {point:sub(end,pad),axis,dir,joints,amount:reach};
  };
};
