'use strict';
// Free-hand gestures end at a point on the moving head. Solve the arm only
// after seating, neck motion and breathing, so the hand doesn't slide off
// the face. Co-ordinates below are metres in the head's bind space.
Apt.touchRig=({bind,limbs,head,basis,transpose,align,blend,spin,off})=>{
  const {times,clamp,sin,cos,PI,add,sub,mul,dot,cross,transform,unit,mix}=Apt;
  const lerp=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  return (frame,touch,standing)=>{
    const {name,u,hand:k,hold}=touch;
    if(k<.00001)return;
    const hair=name==='hair',rub=name==='rub';
    const limb=limbs[hair?1:0],{side:s,arm,fore,elbow,hand,tips,thumbs}=limb;
    const bone=i=>frame.subarray(i,i+16);
    const pivot=i=>transform(bone(i),bind.get(i));
    const pose=(i,r,at)=>{
      const m=bone(i);
      m.set(r);
      m.set(sub(at,transform(r,bind.get(i),0)),12);
    };
    const face=bone(head);
    const toHead=p=>transform(face,p,0);
    const brush=smooth((u-1.41)/1.18);
    const stroke=sin((u-1.6)*13.2)*hold;
    const forward=hair?[-.262-.075*brush,.975-.164*brush,-.335-.406*brush]:
      rub?[.395+.063*stroke,.892,-.367]:[.838,.698,-.062];
    const across=hair?[0,-.36,-1]:rub?[.78,-.44,-.526]:[-.73,.82,.102];
    const axis=basis(toHead(forward),toHead(across));
    const palm=times(axis,limb.palm);
    const phalanges=[];
    // Describe each digit by its curl and its distance from its neighbours.
    // The first two segments give the exact offset from the wrist to the
    // index knuckle or fingertip. Keep the other fingers a little softer.
    function finger(chain,angles,spread){
      let r=palm;
      const dirs=[];
      for(let j=0;j<3;j++){
        const a=angles[j],v=transform(axis,[cos(a),spread*(1-.21*j),s*sin(a)],0);
        const segment=j===2?off(chain[1],chain[2]):off(chain[j],chain[j+1]);
        r=times(align(transform(r,segment,0),v),r);
        dirs.push(r);
      }
      phalanges.push({chain,dirs});
    }
    for(let f=0;f<4;f++){
      const angles=hair?[.03+.044*f,.146+.092*f,.258+.116*f]:
        rub?(f===0?[.29,1.69,2.61]:[.90+.052*f,2.18+.04*f,2.81]):
        [.055+.033*f,.166+.063*f,.312+.101*f];
      finger(tips[f],angles,(1.44-f)*(hair?.097:rub?.064:.043));
    }
    finger(thumbs,rub?[.96,.864,.581]:hair?[.42,.49,.568]:[.24,.42,.57],hair?.65:rub?.24:.383);
    const index=tips[0],fingerAxis=phalanges[0].dirs;
    let reach=transform(palm,off(hand,index[0]),0);
    if(hair||rub)reach=add(reach,transform(fingerAxis[0],off(index[0],index[1]),0));
    if(hair)reach=add(reach,transform(fingerAxis[1],off(index[1],index[2]),0));
    if(!hair&&!rub)reach=transform(palm,off(hand,limb.finger),0);
    const point=hair?[.090+.012*sin(PI*brush)+.036*brush,1.422+.013*sin(PI*brush)-.011*brush,.083-.080*brush]:
      rub?[-.046-.0041*stroke,1.412+.0021*cos((u-1.6)*13.2)*hold,.0739-.0015*stroke]:
      [-.018,1.345,.139-.007*hold];
    const goal=sub(transform(face,point),reach);
    const start=pivot(hand),shoulder=pivot(arm),oldElbow=pivot(fore);
    // Clear the chest on the way up. The hand opens before it comes near
    // the cheek and only relaxes again once clear of the nose and collar.
    const arc=sin(k*PI);
    const wrist=add(lerp(start,goal,k),[s*(hair?.109:.049)*arc,.018*arc,(standing?.238:.127)*arc]);
    const upper=off(arm,fore),lower=off(fore,hand);
    const a=Math.hypot(...upper),b=Math.hypot(...lower);
    const d=sub(wrist,shoulder),n=unit(d);
    const len=clamp(Math.hypot(...d),Math.abs(a-b)+.009,a+b-.0005);
    const along=(a*a-b*b+len*len)/(2*len);
    // Carry the elbow around as the fingers pass the ear. Let the forearm
    // take the turn rather than bending the wrist sideways.
    const guidePole=hair?lerp([.42,-.788,1.11],mul(toHead(forward),-1),.74*smooth((k-.32)/.64)):
      [s*.54,-.98,.29];
    const pole=lerp(unit(sub(oldElbow,shoulder)),guidePole,smooth(k/.79));
    const normal=unit(sub(pole,mul(n,dot(pole,n))));
    const up=add(mul(n,along),mul(normal,Math.sqrt(Math.max(0,a*a-along*along))));
    const down=sub(mul(n,len),up);
    const orig=bone(hand).slice();
    const weight=smooth(k/.91);
    // Carry roll through a forward-facing guide. A direct interpolation
    // from the dangling hand to a raised one can turn backwards by 180°.
    const guide=[s*.186,0,1];
    const from=align(sub(start,oldElbow),guide),to=align(guide,down);
    const end=align(toHead(forward),guide);
    const basePalm=times(from,orig),finalPalm=times(end,palm);
    let wristTurn;
    if(hair&&!standing){
      // The seated palm starts face down on the skirt. Pass through an
      // edge-on hand to avoid ambiguity when the two rolls differ by π.
      const edge=times(spin(guide,-PI/2),basePalm);
      wristTurn=blend(blend(basePalm,edge,weight),blend(edge,finalPalm,weight),weight);
    }else wristTurn=blend(basePalm,finalPalm,weight);
    const tilt=blend(Apt.rotation(0),align(down,toHead(forward)),smooth((k-.73)/.27));
    let palmPose=times(tilt,times(to,wristTurn));
    if(k>.65){
      // Using the guide aligns the pointing direction, but a curved path
      // can leave a residual roll about it. Unwind this local roll before
      // contact so the thumb clears the cheek at any head pitch.
      const atContact=times(align(down,toHead(forward)),times(to,finalPalm));
      const unroll=times(transpose(atContact),palm);
      palmPose=times(palmPose,blend(Apt.rotation(0),unroll,smooth((k-.65)/.31)));
    }
    const elbowPos=add(shoulder,up),wristPos=add(elbowPos,down);
    const raised=times(align(sub(oldElbow,shoulder),up),bone(arm));
    const lowerPose=times(to,times(from,bone(fore)));
    const aligned=times(align(transform(palmPose,lower,0),down),palmPose);
    const forePose=blend(lowerPose,aligned,.67*weight);
    pose(arm,raised,shoulder);
    pose(elbow,blend(bone(elbow),blend(raised,forePose,.5),smooth(k/.33)),elbowPos);
    pose(fore,forePose,elbowPos);
    pose(hand,palmPose,wristPos);
    const follow=times(palmPose,transpose(orig));
    for(const {chain,dirs} of phalanges){
      let parent=hand;
      for(let j=0;j<3;j++){
        const i=chain[j],from=times(follow,bone(i));
        const to=times(times(palmPose,transpose(palm)),dirs[j]);
        pose(i,blend(from,to,weight),transform(bone(parent),bind.get(i)));
        parent=i;
      }
    }
  };
};
