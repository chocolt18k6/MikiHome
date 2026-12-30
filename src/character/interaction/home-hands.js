'use strict';
// Key positions in desk space, from the left index finger to the thumb.
// The same travel drives each rendered keycap and its contact point.
Apt.playKeys=[[5,2],[4,1],[3,2],[2,2],[3,4],[9,2],[10,1],[11,2],[12,2]].map(([i,j])=>({
  i,j,x:-.219+i*.023+(j===4?.069:0),z:.137+j*.023
}));
Apt.playMouse=[-1.887,.793,-2.035];

// Device coordinates face away from the player (+Z). Positive X is her
// left. Controls, finger pads and the display share one animation clock.
Apt.deviceInput=(kind,t,weight,game)=>{
  const {sin,cos,clamp,mix}=Apt;
  function ramp(x){x=clamp(x);return x*x*(3-2*x)}
  const pulse=(u,a,b,d=.12)=>ramp((u-a)/d)*(1-ramp((u-b)/d));
  // Lead the jump in Night Relay by the time it takes the thumb to
  // press down. Use the actual gate, including after a game restart.
  const jump=game.active&&!game.over?Apt.jumpTime(game):-2;
  const jumpPress=pulse(jump,-.093,.091,.098);
  if(kind==='pc'){
    const u=t%6.72;
    const press=[pulse(u,.82,1.57)+pulse(u,4.84,5.08),pulse(u,.17,2.19)+pulse(u,3.41,5.52),
      pulse(u,2.52,3.29)+pulse(u,5.65,6.23),pulse(u,.57,1.94),
      jumpPress].map(a=>a*weight);
    press.push(0,0,0,0);
    const drag=pulse(u,1.44,3.33,.38)+pulse(u,4.76,5.66,.29);
    const dx=(.016*sin(t*1.57)+.009*sin(t*3.31)*drag)*weight;
    const dz=(.011*sin(t*2.23)+.008*drag)*weight;
    const mouse=Apt.add(Apt.playMouse,[-dz,0,dx]);
    const clicks=[pulse(u,.46,.59,.08)+pulse(u,.78,.87,.08)+pulse(u,1.53,2.56)+pulse(u,4.54,4.65,.08),
      pulse(u,3.41,3.72)+pulse(u,5.1,5.38)].map(a=>a*weight);
    return {kind,press,mouse,clicks};
  }
  if(kind==='phone'){
    const u=t%7.8;
    const slide=ramp((u-.9)/.65)+ramp((u-4.63)/.54);
    const swipe=pulse(u,.69,1.67,.19)+pulse(u,4.42,5.29,.19);
    const tap=pulse(u,2.53,2.62,.12)+pulse(u,2.89,3.01,.11)+pulse(u,6.4,6.52,.11);
    const left=pulse(u,3.33,3.44,.13)+pulse(u,6.04,6.19,.11);
    const move=slide-ramp((u-1.88)/.71)-ramp((u-5.48)/.73);
    const focus=pulse(u,2.2,3.32,.29)+pulse(u,6.04,6.82,.26);
    return {kind,scroll:2*Math.floor(t/7.8)+slide,
      thumbs:[[.017-.008*move,-.018+.033*move,-.008-.006*(1-Math.max(swipe,left))],
        [-.019+.009*focus,-.022+.012*focus,-.008-.006*(1-tap)]]};
  }
  const pad=kind==='pad',u=t%6.3;
  const play=pulse(u,.06,2.03,.35)+pulse(u,2.9,5.8,.32);
  const stick=[(pad?.046:.105)+.005*play*cos(t*3.22), (pad?-.009:.018)+.004*play*sin(t*2.49),pad?-.038:-.021];
  const buttons=[0,1,2,3].map(i=>[-(pad?.059:.105)+.009*sin(i*Math.PI/2),
    (pad?.014:.017)+.009*cos(i*Math.PI/2),pad?-.033:-.018]);
  const change=(pulse(u,1.68,3.42,.23)+pulse(u,4.57,5.73,.21))*(1-pulse(jump,-.375,.229,.232));
  const presses=[0,pulse(u,2.02,2.16,.08)+pulse(u,2.42,3.23)+pulse(u,4.93,5.19),
    pulse(u,.34,.47,.089)+pulse(u,.68,.8,.079)+pulse(u,1.09,1.36)+pulse(u,3.93,4.2),0];
  presses[1]*=change;
  presses[2]=Math.max(jumpPress,presses[2]*(1-change));
  const thumb=buttons[2].map((v,i)=>mix(v,buttons[1][i],change));
  const push=Math.max(presses[1],presses[2]);
  thumb[2]+=.0021*push-.0024*(1-push)-.004*sin(change*Math.PI);
  return {kind,stick,buttons,presses,thumbs:[stick,thumb]};
};

// Work in the device frame. Distal directions and pad centres come from
// the gloved mesh in the palm's bind frame, in index-to-thumb order.
Apt.deviceHands=({off,basis,align,transpose})=>{
  const {sub,add,mul,dot,unit,transform,times,clamp}=Apt;
  const pads=[[.0118,.0002,.0103],[.0124,-.0009,.0112],[.0112,-.001,.0083],
    [.0104,-.0009,.0063],[.015,.0036,.0044]];
  const radii=[.00486,.00458,.00425,.00396,.00455];
  const lengths=[.0123,.0132,.0108,.0093,.0116];
  function target(input,s){
    const {kind}=input;
    if(kind==='remote'){
      // The remote lies across the palm. The index edge of the hand
      // points towards the emitter, leaving the thumb free above it.
      return {wrist:[-.0508,-.02336,.00349],dir:[.9,-.1815,.4356],across:[-.4356,-.074,.9]};
    }
    if(kind==='pc'){
      const keyboard=s>0;
      const [right,forward,left,shift,space]=input.press;
      const lean=.0013*(left-right)+.0008*(shift-space);
      if(input.laptop){
        const r=input.rest,hover=.003*r;
        return {origin:keyboard?Apt.tableKeys.left:Apt.tableKeys.right,
          wrist:[keyboard?lean:0,.03+hover,-.106],dir:[.021*s,.113,1],across:[-s,0,0]};
      }
      if(!keyboard&&input.study){
        const k=input.typing,arc=Math.sin(Math.PI*k);
        const origin=input.mouse.map((v,i)=>Apt.mix(v,[-1.918,.813,-1.856][i],k));
        return {origin,wrist:[0,.03423-.00423*k+.054*arc,-.071-.035*k-.036*arc],
          dir:[.038-.059*k+.21*arc,.176-.063*k+.053*arc,1],across:[1,0,0]};
      }
      const origin=keyboard?[-1.918,.813,-1.718]:input.mouse;
      return {origin,wrist:keyboard?[lean,.03-.0011*space,-.106+.001*forward]:[0,.03423,-.071],
        dir:keyboard?[.021,.113,1]:[.038,.176,1],across:[-s,0,0]};
    }
    const pad=kind==='pad',phone=kind==='phone';
    const wrist=phone?[s*.072,s>0?-.019:-.04,-.037]:
      pad?[s*.11,-.029,-.023]:[s*.154,-.021,-.033];
    return {wrist,dir:[-s*(pad?.016:.16),pad?.278:.211,1],across:[0,1,-.13]};
  }
  function pose(limb,contact,weight,set){
    const {side:s,hand,palm,tips,thumbs}=limb;
    const {r,input,wrist,dir,across}=contact;
    const {kind}=input,pc=kind==='pc',pad=kind==='pad';
    const grip=basis(dir,across),axis=times(grip,palm);
    set(hand,times(r,axis),weight);
    const chains=[...tips,thumbs];
    const restPalm=transpose(palm);
    function finger(f,angles){
      const chain=chains[f];
      let m=axis;
      for(let i=0;i<3;i++){
        const rest=i===2?transform(restPalm,pads[f].map((v,j)=>j===2?v*s:v),0):off(chain[i],chain[i+1]);
        m=times(align(transform(m,rest,0),angles[i]),m);
        set(chain[i],times(r,m),weight);
      }
    }
    // Place the pad, then solve the two proximal segments about a bend
    // plane. Never scale a finger in order to get the last millimetre.
    function touch(f,point,normal,approach,pole){
      const [i,j,h]=chains[f],tip=unit(approach);
      const root=add(wrist,transform(axis,off(hand,i),0));
      const radius=pc?radii[f]:radii[f]+s*.000185;
      const end=sub(add(point,mul(normal,radius)),mul(tip,lengths[f]));
      const d=sub(end,root),n=unit(d);
      const a=Math.hypot(...off(i,j)),b=Math.hypot(...off(j,h));
      const len=clamp(Math.hypot(...d),Math.abs(a-b)+.0005,a+b-.00019);
      const x=(len*len+a*a-b*b)/(2*len);
      const out=unit(sub(pole,mul(n,dot(n,pole))));
      const first=add(mul(n,x),mul(out,Math.sqrt(Math.max(0,a*a-x*x))));
      finger(f,[first,sub(mul(n,len),first),tip]);
    }
    if(kind==='remote'){
      // Curl under the case. Each finger meets a slightly different
      // point along the rounded side, leaving the switches exposed.
      for(let f=0;f<4;f++){
        const z=[.03,.015,-.002,-.019][f];
        const x=[.019,.0212,.0207,.0183][f],y=[0,.005,.003,-.001][f];
        touch(f,[x,y,z],[1,0,0],[.03,1,.029],[.84,-.57,.049]);
      }
      const a=input.press;
      touch(4,[-.008,.0165-.0067*a,.036+.002*a],[0,1,0],[.64,-.34-.41*a,.69],[-1,.46,-.12]);
      return;
    }
    if(kind==='pinch'){
      // Oppose the thumb and index about the thickness of this piece.
      const {pinch:[x,y,z],width,grasp}=input;
      const gap=width+.012*(1-grasp);
      touch(0,[x,y,z+gap-.00074],[0,0,1],[.74,.06,-.72],[.19,.17,1]);
      touch(4,[x,y,z-gap-.00065],[0,0,-1],[.43,-.03,1],[.29,1,-.3]);
      for(let j=1;j<4;j++){
        const k=.16*(j-1);
        finger(j,[[.32+k,-.06,.94],[.92,-.16,.12-.67*k],[.58,-.24,-.82]]);
      }
      return;
    }
    if(kind==='earpiece'){
      // Fan the finger pads across the flat outer disc. The thumb stays
      // below the slider and clear of the raised indicator at the centre.
      const y=[.011,-.005,-.019,-.033,.032],z=[.02875,.0357,.0282,.0184,-.019];
      const inset=[.00118,.00069,.00056,.00061,.00035];
      for(let f=0;f<5;f++){
        const angle=f===4?[-s*.51,-.11,1]:[-s*.68,.075-.039*f,1];
        touch(f,[s*(input.rim-inset[f]-.000105*s),y[f],z[f]],[s,0,0],angle,f===4?[s*.21,.84,.08]:[s,.14,.43]);
      }
      return;
    }
    if(kind==='cutlery'){
      // Pinch the narrow sides of the spoon above the plate. The other
      // fingers curl back towards the palm instead of raking the ceramic.
      touch(0,[-.0045,.001,-.022],[-1,0,0],[.54,-.79,-.16],[-.5,.2,.87]);
      touch(4,[.00578,.001,-.025],[1,0,0],[-.238,-.954,.19],[.86,.31,-.15]);
      for(let j=1;j<4;j++){
        const x=.071-.121*j;
        finger(j,[[x,-.53,.88],[x+.22,-.904,-.376],[x+.29,-.167,-.946]]);
      }
      return;
    }
    if(kind==='plate'){
      // A thumb on top, four finger pads fanned under the flared rim.
      // Use the thin outer 20 mm only, leaving room for the table mat.
      for(let f=0;f<4;f++){
        const z=[.007,-.009,-.025,-.041][f];
        const radius=[.1117,.1087,.1097,.1117][f];
        const x=s*Math.sqrt(radius*radius-z*z);
        const underside=.007+(radius-.080)*.286;
        touch(f,[x,underside,z],[-s*.263,-.965,.07],
          [-s*.873,.104,.531],[s*.771,-.278,-.377]);
      }
      touch(4,[s*.114,.021,-.023],[0,1,0],[-s*.94,-.21,.425],[s*.23,1,.33]);
      return;
    }
    if(kind==='mug'){
      // The tapered ceramic wall touches a different point on each
      // fingertip. Aim tangentially so the nail never enters the drink.
      for(let f=0;f<5;f++){
        const a=[.729,.403,.371,.53,2.96][f];
        const x=s*Math.sin(a),z=Math.cos(a);
        const y=[.024,.011,-.003,-.017,.007][f]+.004*s;
        const radius=input.radius||.037+.006*Apt.clamp((y+.057)/.113);
        const distal=f===4?[-s,.18,.061]:[-s*z,.112+.058*f,Math.abs(x)];
        const wall=radius+[.00029,.00061,.00069,.00034,-.00009][f];
        touch(f,[x*wall,y,z*wall],[x,0,z],distal,
          f===4?[s*.4,.77,-.94]:[s*.98,.39,.71]);
      }
      return;
    }
    if(!pc){
      for(let f=0;f<4;f++){
        const a=(pad?[.901,.568,.342,.251]:[.429,.292,.17,.219])[f];
        const curve=(pad?[.218,.23,.24,.493]:[.226,.27,.301,.338])[f];
        const bend=curve+(kind==='phone'?(f===3?.036:.045):0)+(s===-1?.017:0);
        const spread=[.117,.027,-.045,-.169][f];
        finger(f,[[-s,spread,a],[-s,spread*.84,-bend],[-s,spread*.42,-bend-.165]]);
      }
      const point=input.thumbs[s<0?1:0];
      touch(4,point,[0,0,-1],[-s,.16,.66],[s*.16,.35,-1]);
    }else if(s>0){
      // WASD cluster, shift and space. Other fingertips hover while one
      // depresses a key. The spacebar is hit with the side of the thumb.
      for(let f=0;f<5;f++){
        const key=Apt.playKeys[f],push=input.press[f];
        const x=f===4?-.061:-key.x-.127;
        const y=.0032-.0064*push+[0,-.00011,.00035,.00004,.00019][f];
        const z=.16-key.z+([.006,-.0045,.004,-.0054,0][f]);
        touch(f,[x,y,z],[0,1,0],f===4?[-.32,-.68,.67]:[(f-1)*.148,-1,[.17,.74,.12,.6][f]],
          f===4?[-.22,1,-.08]:[0,1,.33]);
      }
    }else if(input.study&&input.typing>0){
      // Carry the right hand over the numpad before putting any pressure
      // on a key. Interpolate fingertip goals in the moving palm's frame.
      const k=input.typing;
      const mouse=[[.009,.02138,.024],[-.009,.0218,.028],[-.027,.009,.014],
        [-.0327,-.004,-.001],[.0325,0,-.012]];
      const normals=[[0,1,0],[0,1,0],[-.76,.65,0],[-1,0,0],[1,0,0]];
      const distal=[[0,-.868,.49],[0,-.868,.49],[-.19,-.82,.63],[.26,-.89,.46],[-.16,-.14,1]];
      const poles=[[0,1,.34],[0,1,.34],[-.56,1,0],[-1,.46,0],[1,.23,0]];
      const mix3=(a,b)=>a.map((x,i)=>Apt.mix(x,b[i],k));
      for(let f=0;f<5;f++){
        const key=Apt.playKeys[f===4?4:f+5],press=f===4?0:input.press[f+5];
        const point=[f===4?.061:.011-key.x,.0031-.0064*press,.16-key.z+[.006,-.0045,.004,-.0054,0][f]];
        const dest=f===4?[.32,-.68,.67]:[(1-f)*.148,-1,[.17,.74,.12,.6][f]];
        const pad=mix3(mouse[f],point);
        pad[1]+=.054*Math.sin(Math.PI*k);pad[2]-=.036*Math.sin(Math.PI*k);
        touch(f,pad,unit(mix3(normals[f],[0,1,0])),mix3(distal[f],dest),
          mix3(poles[f],f===4?[.22,1,-.08]:[0,1,.33]));
      }
    }else{
      // The two mouse buttons have separate travel. The remaining three
      // fingers brace the curved sides while the whole mouse moves.
      for(let f=0;f<2;f++){
        const push=input.clicks[f];
        touch(f,[f?-.009:.009,(f?.0218:.02138)-.0024*push,.024+f*.004],[0,1,0],[0,-.868,.49],[0,1,.34]);
      }
      touch(2,[-.027,.009,.014],[-.76,.65,0],[-.19,-.82,.63],[-.56,1,0]);
      touch(3,[-.0327,-.004,-.001],[-1,0,0],[.26,-.89,.46],[-1,.46,0]);
      touch(4,[.0325,0,-.012],[1,0,0],[-.16,-.14,1],[1,.23,0]);
    }
  }
  return {target,pose};
};
