'use strict';
// The task clock describes where an object is, then both palms are posed
// around that very same transform. All stationary poses are room-space
// anchors, including the first frame of a pickup and the last of a put-down.
(()=>{
  const {PI,clamp,sin,cos,add,sub,mul,times,rotation,transform,mix}=Apt;
  const ease=u=>{u=clamp(u);return u*u*(3-2*u)};
  const step=(u,a,b)=>ease((u-a)/(b-a));
  const pulse=(t,a,b,c,d)=>step(t,a,b)*(1-step(t,c,d));
  const blend3=(a,b,t)=>a.map((u,i)=>mix(u,b[i],t));
  const arc=(p,q,t,h=.067)=>add(blend3(p,q,t),[0,h*sin(PI*t),0]);
  const entry=Apt.taskLanding={
    table:[3.387,.787,.4],sink:[1.492,1.032,4.29],cup:[3.496,.841,.2],
    dryCup:[1.234,1.058,4.323],dryPlate:[1.714,.996,4.183],drySpoon:[1.309,.9947,4.252],
    shelf:[.694,.462,-3.905],pantry:[2.16,1.029,4.223],bin:[.954,1.169,4.207],
    unpack:[3.601,.984,2.36],fold:[3.527,.984,2.353]
  };
  Apt.tidyHands=ctx=>{
    const {life,hero,hip,upper,spine,chest,top,neck,head,arm,arms,grips,basis,angles,blend,localPoint,item,balance}=ctx;
    const job=life.task;
    if(job)job.gaze=null;
    if(!job?.arrived&&!job?.stage)return;
    if(job.roll)return Apt.turnRoller(ctx);
    const {id,kind,where,stage,arrived,span}=job;
    const t=arrived?Math.min(span,life.age):0;
    const chair=hero.seat?.down||0;
    const perch=job.spot==='guest'&&!stage;
    const plate=kind==='table',bag=kind==='bag',tea=kind==='tea',can=kind==='soda',snack=kind==='snack',book=kind==='book';
    const basin=stage&&(plate||tea),bed=id==='makeBed',desk=id==='wipePlace';
    const reach=arrived?(stage?pulse(t,.035,1.27,span-1.08,span-.09):
      pulse(t,0,perch?.983:1.244,span-(desk?1.437:1.236),span-.12)):0;
    const load=stage||arrived&&kind&&kind!=='quilt';
    const take=stage?1-step(t,.061,1.553):can||snack?step(t,1.259,2.565):step(t,span-1.667,span-.12);
    const begin=stage?1:step(t,.036,1.202);
    const release=stage&&arrived?step(t,span-(can?1.41:1.26),span-.03):0;
    const weight=begin*(1-release);
    const admiring=bag&&stage?pulse(t,2.286,3.934,4.553,5.799):0;
    const putting=bag&&stage?pulse(t,4.029,5.328,5.778,6.742):0;
    const bend=basin?.599:plate?1.12:bag?stage?.353-.202*admiring:.702:book?stage?1.203:1.014:can?.397:snack?stage?.51:1.094:
      bed?1.087:id==='cleanRug'?.187:desk?1.037:.447;
    const turn=perch?.58*reach:0;
    const carry=stage&&!arrived,breath=life.moment.breath;
    const wiping=id==='wipePlace'||id==='makeBed',vac=id==='cleanRug',laundry=id==='foldLinen';
    const sway=wiping?.18*sin(t*2.76)*reach:vac?.189*sin(t*1.52):0;
    const amount=vac?(stage?1-release:begin):wiping||laundry?reach:weight;
    // Let the head leave the object gradually as she prepares to stand,
    // and ease from the carrying posture into the next reach. In the nook
    // the underlying seated head is already turned towards the window.
    const carrying=!job.to?0:stage?(arrived?1-step(t,0,.86):1):step(t,span-.95,span-.06);
    const bow=(perch?.25:bend)*reach+.056*carrying;
    const look=bag&&stage?.704-.56*admiring+.141*putting:perch?.573:vac?.49:.973;
    const headDown=look*reach+(bag&&stage?.158*carrying:mix(.245,.158,carrying))*amount;
    if(!carry&&!chair&&reach>.001){
      const side=vac?.022*sin(t*1.52):desk?.066+.028*sin(t*2.76):wiping?.026*sin(t*2.76):can&&!stage?.084:0;
      const depth=basin?.054:book?stage?.281:.114:snack&&!stage?.151:bed?.167:plate?.093:desk?.082:.036;
      const forward=basin?.119:book?stage?.086:.088:snack&&!stage?.125:bed?.084:plate?.158:desk?.15:bag&&stage?.067:.042;
      balance(mul([side,-depth,forward],reach));
    }
    const tilt=perch?-.435*reach:.026*sin(t*2.79)*reach;
    const pan=turn+sway;
    for(const [bone,q] of [[spine,.47],[chest,.79],[top,1],[neck,.77],[head,1]]){
      const face=bone===neck||bone===head;
      const r=angles(pan*q*(face?1.12:.83)-q*putting*(face?.393:.119),
        q*(face?headDown:bow+.008*breath),tilt*(face?.57:q)+.068*admiring*q);
      upper(bone,r,Math.max(reach,amount)*(1-.26*carrying));
    }
    job.lean=reach;
    // Use the same moving point for neck, head and eyes. Recompute the
    // eye origin after the neck turns, leaving a little pitch to the eyes.
    // A soft minimum distance damps yaw when a hand passes under her chin.
    function watch(point){
      if(!arrived||reach<=0)return;
      job.gaze=point;
      const track=step(reach,.025,.93);
      const strength=Math.max(reach,amount)*(1-.26*carrying);
      for(let pass=0;pass<2;pass++){
        const eye=ctx.headFrame().point([0,1.413,.064]);
        const [x,y,z]=sub(point,eye);
        const yaw=clamp(Math.atan2(x,Math.max(.125,z)),-.84,.94);
        const pitch=clamp(Math.atan2(-y,Math.max(.064,Math.hypot(x,z)))-.105,.012,1.105);
        const scan=mix(pan*1.12-.393*putting,yaw*.9,track);
        const look=mix(headDown,pitch,track);
        upper(neck,angles(scan*.57,look*.61+.13*bow,tilt*.31),strength);
        upper(head,angles(scan,look,tilt*.44+.032*admiring),strength);
      }
    }
    const home=name=>localPoint(...entry[name]);
    const axis=rotation(-hero.yaw);
    function palm(s,p,dir,across,close=.22,k=amount){
      if(k<=.0001)return;
      arm(s,p,dir,[s*.905,-.891,-.464],0,close,k);
      arms.get(s).across=across;
    }
    function surface(s,p,dir,across,k,approach,joint){
      if(k<=.0001)return;
      palm(s,p,dir,across,0,k);
      const hand=arms.get(s);
      hand.approach=approach;
      hand.support={joint,weight:step(k,.26,.93)};
    }
    const flat=(s,p,k=amount)=>{
      if(bed||laundry){
        palm(s,add(p,[s*.021,.041,-.063]),[-s*.19,-.253,1],[-s,0,0],.17,k);
        return;
      }
      const inward=-s*.205;
      surface(s,add(p,[s*.015,.034,-.068]),[inward,-.168,1],[-s,0,0],k,
        [s*.032,snack?.138:.131,snack?-.03:-.047],(i,j)=>i===4?
          [[-s*.6,-.275,.74],[-s*.33,-.126,.92],[-s*.12,-.09,1]][j]:
          [inward+s*(i-1)*.073,[-.13,-.11,-.062][j],1]);
    };
    const faceCup=(s,p,grasp,k=amount)=>{
      const contact=[s*(can?.069:snack?.076:.065),-.005,can?-.029:-.032];
      const swivel=rotation(!stage&&snack?.48*reach*take:0);
      const spread=!stage&&(can||snack)?.015*sin(PI*grasp):0;
      const wrist=add(contact,[s*(.036*(1-grasp)+spread),.016*(1-grasp),0]);
      const dir=[-s*.305,.423,.78],across=[0,.79,-.42];
      palm(s,add(p,transform(swivel,wrist,0)),transform(swivel,dir,0),transform(swivel,across,0),.19,k);
      // Only the fully closed pose is bound to the vessel. During release
      // the open palm carries its fingers away together.
      if(arms.has(s)){
        const hand=arms.get(s);
        hand.cup={r:swivel,wrist:contact,dir,across,close:grasp*k,
          input:{kind:'mug',radius:can?.033:0},cup:true};
        if(can||snack){
          hand.approach=[s*.061,snack&&!stage?.104:stage?.124:.179,-.106];
          hand.pole=[s*1.24,-.739,-.308];
        }
      }
    };
    const picture=(id,p,r=rotation(0),factor=1)=>item(id,p,r,factor);
    const land=()=>Apt.traceLanding(job);

    if(vac){
      // Keep the head on the rug while the telescoping stem pivots in
      // the handle. A forward pass is longer than its return stroke.
      const stroke=.5-.5*cos((t-.5)*2.013);
      const x=-.165+.128*sin(1.41*t)*reach;
      const hand=[x,.135+.029*reach,.263+.135*stroke*reach];
      const base=[x+.147*sin(1.5*t)*reach,.058-hip[1],.437+.312*stroke*reach];
      const d=sub(base,hand);
      const q=stage?1-step(t,span-1.04,span-.13):step(t,.012,.87);
      const shaft=times(Apt.aim([0,-1,0],Apt.unit(d)),rotation(0));
      for(let j=4;j<7;j++)shaft[j]*=Math.hypot(...d);
      picture('sweeperTube',hand,shaft,q);
      picture('sweeperHead',base,rotation(-sway),q);
      picture('sweeperGrip',hand,angles(0,.18),q);
      palm(-1,add(hand,[-.039,.023,-.036]),[.375,-.818,.52],[.07,.412,.901],1.27,amount);
      return;
    }
    if(laundry){
      const base=home('fold'),q=step(t,1.29,3.34),r=step(t,4.31,6.48);
      const row=step(t,7.04,8.39);
      const placed=arc(base,add(base,[-.226,.037,.035]),row,.074);
      const root=blend3(base,placed,step(t,6.42,6.78));
      picture('linenPile',add(base,[-.226,0,.035]),axis);
      const sheet=(s,w)=>{
        const rot=angles(0,0,s*PI*w);
        const hinge=add(root,[s*.068,.004+.004*w,0]);
        const center=add(hinge,transform(rot,[s*.066,0,0],0));
        picture('foldEnd',center,rot);
        return add(hinge,transform(rot,[s*.112,0,-.029],0));
      };
      picture('foldCenter',root,rotation(0));
      // Look a little ahead of the fold, without following each wrist
      // through the entire arc over the crease.
      watch(add(root,[.062*(1-2*step(t,2.1,5.34)+step(t,5.96,6.98)),.034,0]));
      for(const s of [-1,1]){
        const w=s>0?q:r;
        const corner=sheet(s,w);
        const hold=pulse(t,s>0?.54:3.49,s>0?1.24:4.21,s>0?3.35:6.51,s>0?4.14:6.91);
        const park=add(root,[s*.127,.045,-.121]);
        const target=add(root,[s*.069,.013,-.033]);
        const hand=blend3(blend3(park,corner,hold),target,step(t,6.53,7.02));
        flat(s,hand,amount);
      }
      return;
    }
    if(wiping){
      const w=id==='makeBed';
      const stroke=sin(2.76*t),wide=.159*stroke;
      const forward=.059*cos(t*5.52);
      const p=localPoint(...(w?[-3.734-forward,.62,-2.66+wide]:[3.517+wide,.793,.293+forward]));
      if(!w)picture('wipe',p,angles(-.14+.21*stroke),amount);
      if(!w)watch(blend3(localPoint(3.517,.807,.293),p,.34));
      flat(-1,p);
      flat(1,localPoint(...(w?[-3.659,.612,-2.473]:[3.754,.783,.184])),amount*.946);
      return;
    }
    if(!load)return;
    const prop=plate?null:land();
    const pickup=plate?home('table'):localPoint(...prop.slice(12,15));
    const rec=perch||chair>0;
    // Keep the bottom of a loaded plate above the drying rack during
    // the last turn, including the lowest point of her walking cycle.
    const carryY=(plate?.169:bag?-.314:can?.184:snack?.181:.15)+(rec?.223*chair:0);
    // Keep the book ahead of the knees until the feet are down. Then
    // draw it in so both elbows can hang beside the waist as she walks.
    const free=stage?0:reach;
    const center=bag?[.29,carryY,.108]:plate?[0,carryY,.321]:can||snack?
      [.149+(snack?.021:.056)*free,carryY+.041*free,.247+(snack?.066:-.036)*free]:
      book?[.015,carryY+.036*(1-chair),.213+.093*chair]:[.006,carryY+.078*(1-chair),.256+.046*(1-chair)];
    const drop=home(plate||tea?'sink':book?'shelf':can?'bin':snack?'pantry':'unpack');
    const moving=stage?drop:pickup;
    const obj=arc(moving,center,take,bag?.082:.089);
    const src=plate?axis:times(axis,prop);
    if(!plate)src.fill(0,12,15);
    const bookYaw=where==='guest'?PI/2:-PI/2;
    const stored=book?times(axis,times(rotation(where==='guest'?0:PI),Apt.pitch(-PI/2))):bag?axis:rotation(0);
    const level=book?times(rotation(bookYaw),Apt.pitch(-PI/2)):rotation(0);
    const r=blend(stage?stored:src,level,take);
    const grip=stage?1-release:step(t,.829,1.342);
    if(bag){
      const pinch=stage?1-step(t,1.64,2.11):step(t,.82,1.45);
      const unwrap=stage?step(t,2.671,3.907):0;
      const unpacked=stage?step(t,4.042,5.284):0;
      const down=stage?step(t,4.762,5.818):0;
      const flatten=stage?step(t,5.76,6.958):0;
      const flatBag=[...r];
      for(let j=4;j<7;j++)flatBag[j]*=1-.96*flatten;
      const open=stage?step(t,1.51,2.464):0;
      const sack=picture(stage?'openSack':'shoppingBag',obj,flatBag,1-flatten*.57);
      if(stage){
        // Hinge each cord at its two eyelets. The opening is clear
        // before the hand and the contents come up through the rim.
        for(const s of [-1,1]){
          const axis=times(flatBag,rotation(s<0?PI:0));
          const pivot=sack([0,.196,.072*s]);
          picture('sackCord',pivot,times(axis,Apt.pitch(1.813*open)),1-flatten*.57);
        }
      }
      const keepsake=job.treat?.model;
      const wrapped=keepsake&&where==='parcel',pot=keepsake==='pot';
      const ticket=keepsake==='ticket',folio=keepsake==='folio';
      // Move sideways only once the lowest point is clear. Match the
      // final height to each mesh's origin, including flat paper gifts.
      const foot=wrapped?pot?-.0575:ticket?-.002:-.001:
        where==='parcel'?.0955:where==='citrus'?.167:where==='bakery'?.089:.18;
      // The wrapped parcel shares the bag origin all the way from the
      // entrance. Only the gift inside needs the mesh-specific offset.
      const initial=wrapped&&stage?pot?.158:ticket?.157:folio?.115:.092:0;
      const lift=initial+(.261-foot-initial)*unwrap;
      const tip=stage?step(t,4.447,5.646):0;
      const tx=wrapped?-.218:where==='flowers'?-.258:-.229;
      const contents=add(obj,[tx*unpacked,mix(lift,-foot+.001,down),.018*unpacked-.013*admiring]);
      const unpacking=pulse(t,1.735,2.617,5.93,6.87);
      const focus=add(contents,[0,wrapped?pot?.029:ticket?.006:.046:where==='flowers'?.217:.122,0]);
      watch(blend3(add(obj,[0,stage?.204*(1-flatten)+.024:.321,0]),focus,stage?unpacking:0));
      if(wrapped&&stage){
        const reveal=step(t,1.948,2.67);
        if(reveal<1)picture(where,obj,r,1-reveal);
        const gift=pot?'glazed':'gift-'+keepsake;
        const swivel=times(r,rotation(PI-.069-.418*putting));
        const angle=ticket?-PI/2*tip:folio?.961*(1-tip):-.079*admiring;
        picture(gift,contents,times(swivel,Apt.pitch(angle)),reveal);
      }else picture(where,contents,r,1-.67*(stage?step(t,6.376,7.151):0));
      const handle=sack([.023,.378,-.035]);
      const brace=add(obj,[.131,.153*(1-flatten)+.03,-.004]);
      const left=blend3(handle,brace,stage?step(t,1.55,2.613):0);
      const retreat=stage?step(t,5.818,6.68):0;
      left[1]+=.025*(1-pinch)+.016*retreat;
      const liftWrist=stage?step(t,.027,.831):0;
      left[1]-=.014*liftWrist*pinch;left[2]-=.019*liftWrist*pinch;
      palm(1,left,blend3([-.13,-.92,.41],[-.199,-.48,.937],liftWrist),
        blend3([.11,.42,.919],[-.207,.883,.47],liftWrist),.21+1.04*pinch,amount);
      if(stage){
        const gather=pulse(t,1.627,2.743,5.863,6.558);
        const at=pot?[-.061,.026,-.033]:ticket?[-.059,.035,-.039]:
          folio?[-.061,.05,-.03]:[-.068,.073,-.036];
        const loose=where==='flowers'?[.008,.225,-.048]:
          where==='citrus'?[-.082,.238,-.044]:[-.076,.258,-.055];
        const top=add(contents,wrapped?at:loose);
        if(!wrapped){top[2]-=.016*putting;top[1]-=.011*putting}
        const fold=add(obj,[-.09,.221*(1-flatten)+.039,-.047]);
        const right=blend3(fold,top,gather);
        right[1]+=.129*sin(PI*gather);
        palm(-1,right,blend3([.485,-.744,.45],[.668,-.303,.61],wrapped?gather:0),
          [.52,.658,.488],.14+.724*gather,step(t,1.094,2.424)*(1-release));
      }
      return;
    }
    if(plate){
      // Keep the load level until the cup and cutlery are off the plate.
      const stack=stage?1:step(t,1.365,2.29);
      const lift=stage?step(t,1.905,2.862):0;
      const park=stage?step(t,3.616,4.42):0;
      const wash=stage?pulse(t,4.58,5.07,6.76,7.21):0;
      const scrub=wash*sin(5.25*t),swirl=wash*cos(4.22*t);
      const lower=stage?step(t,7.165,8.068):0;
      const spot=arc(add(obj,[-.012*scrub,-.002*wash,.037*wash]),home('dryPlate'),lower,.037);
      const tilt=angles(.057*swirl,-.057*swirl,.105*scrub);
      const rack=home('dryCup');
      const cup=arc(arc(home('cup'),add(spot,[.027,.089,-.01]),stack,.111),rack,lift,.078);
      cup[2]-=.042*sin(PI*lift);
      const placed=home('drySpoon');
      // The underside of the bowl and the thicker end of the handle
      // rest together at this pitch, on both the plate and rack.
      const atTable=transform(axis,[-.039,.02575,-.033],0);
      const spoon=arc(add(spot,blend3(atTable,[-.046,.02575,-.022],stage?1:take)),placed,park,.08);
      const utensil=times(blend(times(axis,rotation(-.16)),rotation(.096),stage?1:take),Apt.pitch(-.029));
      picture(stage&&t>6.417?'cleanPlate':'usedDish',spot,tilt);
      picture('spoon',spoon,utensil);
      picture('emptyCup',cup,rotation(0));
      const follow=stage?pulse(t,1.34,1.916,2.83,3.32):1-step(t,2.12,2.695);
      const handle=stage?pulse(t,3.08,3.438,4.38,4.916):0;
      watch(blend3(blend3(add(spot,[.009*scrub,.032,.01]),add(cup,[0,.027,0]),follow),spoon,handle));
      const rub=stage?pulse(t,4.53,5.08,6.456,7.14):0;
      const sponge=add(spot,transform(tilt,[-.013+.037*scrub,.024,.022+.023*swirl],0));
      if(stage){
        job.water=pulse(t,4.08,4.67,6.81,7.143);
        job.waterHit=hip[1]+spot[1]+.022;
        picture('sponge',sponge,tilt,rub);
      }
      const handoff=stage?pulse(t,1.287,1.798,2.938,3.556):1-step(t,2.31,2.837);
      const holding=stage?pulse(t,1.46,1.885,2.835,3.173):pulse(t,.997,1.357,2.257,2.59);
      const cupFingers=stage?pulse(t,1.374,1.775,2.881,3.164):pulse(t,.917,1.262,2.29,2.694);
      const pinchFingers=stage?pulse(t,3.164,3.616,4.447,4.991):0;
      const spoonHand=stage?pulse(t,2.938,3.556,4.47,5.137):0;
      const clean=stage?pulse(t,4.47,5.137,6.354,7.002):0;
      const mop=add(sponge,[-.03,.091,-.089]);
      const rimAxis=times(tilt,rotation(.635*lower));
      const turn=v=>transform(rimAxis,v,0);
      const mugGrip=[-.076,-.005,-.024],toward=[.305,.423,.78],top=[0,.79,-.42];
      const cupTurn=rotation(-.442*lift);
      const mug=add(cup,transform(cupTurn,add(mugGrip,[
        -.048*(1-holding)-.015*sin(PI*holding),.014*(1-holding),0
      ]),0));
      const grip=[-.038,.0603,-.052],facing=[.42,-.476,.786],edge=[.922,.128,-.4];
      const pinch=add(spoon,transform(utensil,grip,0));
      for(const s of [-1,1]){
        const right=s<0;
        // Raise both hands before the trunk reaches the table. The left
        // hand waits outside the plate, clear of the approaching cup.
        const hold=stage?(right?1-pulse(t,1.016,1.353,6.86,7.256):1)*(1-step(t,8.068,8.823)):
          step(t,right?2.76:1.58,right?3.037:2.916);
        const easeOff=1-hold;
        const wrist=[s*.16675,.03172,-.07122],dir=[-s*1.37,-.289,1],across=[s*.899,.466,1];
        const clear=right?0:stage?.005*step(easeOff,.092,.267):.0065*pulse(t,1.933,2.137,2.402,2.658);
        const side=add(spot,turn(add(wrist,[
          s*.046*step(easeOff,0,.694),.046*step(easeOff,.548,1)+clear,-.029*easeOff
        ])));
        const x=right?handoff:0,y=right?spoonHand:0,z=right?clean:0;
        const mixPose=(a,b,c,d)=>add(mul(a,1-x-y-z),add(mul(b,x),add(mul(c,y),mul(d,z))));
        const p=mixPose(side,mug,pinch,mop);
        p[1]+=.044*sin(PI*x)*(1-y)+.034*sin(PI*y)+.048*sin(PI*z);
        // Arc over the cup lip on the way to the spoon.
        if(right&&stage){
          const away=pulse(t,2.91,3.16,3.202,3.553);
          p[0]-=.017*pulse(t,2.922,3.036,3.09,3.383);
          p[1]+=.085*away+.009*sin(PI*pinchFingers);
          p[2]-=.048*away;
        }
        // Blend complete palm frames. The thumb vectors of the sponge
        // grip and rim support oppose each other halfway through the turn.
        const palmUp=basis(turn(dir),turn(across));
        const open=basis([stage?s*.221:-s*.16,-.212,.95],[s*.032,1,.316]);
        const unwind=stage?step(t,8.124,8.966):1-step(t,1.67,2.618);
        let axis=blend(palmUp,open,unwind);
        if(right){
          const toCup=stage?pulse(t,1.104,1.853,4.471,5.138):1-step(t,2.349,2.821);
          axis=blend(axis,times(cupTurn,basis(toward,top)),toCup);
          axis=blend(axis,times(utensil,basis(facing,edge)),y);
          axis=blend(axis,basis([.328,-.343,.88],[.93,.07,-.326]),z);
        }
        const direction=axis.slice(0,3),thumb=axis.slice(4,7);
        const k=stage?1-step(t,8.345,9.469):step(t,.012,right?1.046:1.12);
        if(k<.0001)continue;
        palm(s,p,direction,thumb,.24,k);
        const hand=arms.get(s);
        hand.approach=[s*.074,.148,-.088];
        hand.pole=blend3([s*1.16,-.704+(right&&stage?.45*step(t,6.93,7.72):0),-.41],
          [-.494,-1.18,-1.09],stage?0:x);
        hand.carryFrame=step(k,.082,.921);
        // Curl just ahead of contact. An extra smoothstep on the palm
        // curve would compress the entire finger roll into a few frames.
        const rim=stage?(right?1-pulse(t,1.082,1.37,6.781,7.117):1)*(1-step(t,8.252,8.824)):
          right?step(t,2.698,2.954):step(t,1.473,2.419);
        if(rim>.0001){
          hand.cup={r:rimAxis,wrist,dir,across,close:rim,input:{kind:'plate'},cup:true};
        }else if(right&&pinchFingers>.0001){
          hand.cup={r:utensil,wrist:grip,dir:facing,across:edge,close:pinchFingers,input:{kind:'cutlery'},cup:true};
        }else if(x>.001){
          hand.cup={r:cupTurn,wrist:mugGrip,dir:toward,across:top,close:cupFingers,input:{kind:'mug'},cup:true};
        }
      }
      return;
    }
    if(tea){
      const wash=stage?pulse(t,1.751,2.942,span-2.605,span-1.011):0;
      const scrub=wash*sin(5.25*t);
      const lower=stage?step(t,span-2.45,span-1.09):0;
      const cup=add(obj,[-.016*scrub+.222*lower,-.017*wash+.025*lower,.053*wash-.107*lower]);
      watch(add(cup,[0,.027,0]));
      picture('porcelain',cup,r);
      for(const s of [-1,1])faceCup(s,cup,grip);
      if(stage){
        job.water=pulse(t,2.338,2.918,span-2.708,span-2.206);
        job.waterHit=hip[1]+cup[1]+.035;
      }
      return;
    }
    if(book){
      picture('tidyBook',obj,r);
      watch(add(obj,[0,.021,0]));
      // Keep hold of the same short edges. In the nook the near edge
      // swings into her left palm first. The other hand meets the book
      // as it clears the rail. Never turn the book inside a closed grip.
      const turn=rotation(Math.atan2(-r[2],r[0])-bookYaw);
      const follow=v=>transform(turn,v,0);
      const lifted=step(take,.018,.344),wrap=step(take,.287,.617);
      for(const s of [-1,1]){
        const receive=perch&&s<0?step(t,1.87,3.008):1;
        const close=perch&&s<0?step(t,2.973,3.296):wrap;
        const k=amount*receive;
        const open=1-step(k,.65,1);
        const edge=[s*(.15+.002*lifted+.025*open),.035-.025*lifted+.024*open,-.065];
        const wrist=follow(edge);
        const aim=follow([-s*.229,-.262,.97]),across=follow([-s*.234,.974,.044]);
        surface(s,add(obj,wrist),aim,across,k,[s*.071,.13,-.064],(i,j)=>{
          if(i===4){
            const grip=[[-s*.93,mix(-.319,.555,lifted),.583],[-s*.94,-.189,.691],[-s*.79,-.66,.73]][j];
            return follow(grip);
          }
          // First meet the edge above the shelf. Only curl the last
          // digits underneath once there is space below the pages.
          const curl=i*.115+lifted*.135*Math.max(0,i-1);
          const x=[.16+curl*.47,.318+curl,.309+curl*1.13][j];
          const y=[-.352,-.393,-.144][j]+.044*i*(1-lifted);
          const under=[[-s*.58,i===2?-.434:-.138,.91],[-s,-.13,.52],[-s,i===2?.065:.701,.32]][j];
          return follow(blend3([-s*x,y,.95],under,i<2?0:close));
        });
      }
      return;
    }
    const dropIn=stage&&can?step(t,1.61,2.22):0;
    const put=add(obj,[0,-.221*dropIn,0]);
    const clean=stage?0:pulse(t,snack?.02:1.19,snack?2.01:2.518,span-1.61,span-.14);
    watch(blend3(add(obj,[0,.01-.07*dropIn,0]),add(pickup,[0,-.041,0]),clean));
    picture(can?'recycledCan':where,put,r,1-dropIn*.72);
    const reset=stage?step(t,1.46,1.923):0;
    faceCup(1,add(obj,[.035*reset,.034*reset,-.037*reset]),grip*(1-reset),amount);
    if(!stage){
      const spot=add(pickup,[-.013+.034*sin(7*t),can?-.065:-.055,.013*cos(8*t)]);
      picture('wipe',spot,rotation(.34),step(clean,.74,.99));
      flat(-1,spot,clean);
      job.crumbs=1-step(t,2.484,span-1.298);
    }
  };
})();
