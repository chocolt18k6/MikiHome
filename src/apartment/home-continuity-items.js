'use strict';
// All landings use the same world-space matrix in the hand and in the
// room. Book space has +Y at the top of the page and +Z on the dust jacket.
(()=>{
  const {PI,sin,cos,mix,clamp,transform,rotation,times,add,sub,material:M}=Apt;
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const ramp=(t,a,b)=>ease((t-a)/(b-a));
  const side=[-1,1],cream=0xffedcc,ochre=0xd9a362,green=0x356663;
  const tray=.638,rail=.69;
  function at(x,y,z,a=0){
    const m=rotation(a,x,z);m[13]=y;return m;
  }
  function landing({kind,where}){
    if(kind==='book'){
      const m=where==='guest'?at(-1.408,rail+.022,-4.517,-PI/2+.033):at(3.926,tray+.022,-1.11,PI/2-.032);
      return times(m,Apt.pitch(-PI/2));
    }
    if(kind==='tea')return at(-1.619,rail+.058,-4.502,-2.972);
    if(kind==='snack')return at(3.74,tray+.060,-1.219,.452);
    if(kind==='soda')return at(1.924,.983+.067,2.299,.215);
    if(kind==='bag')return at(-1.219,.5145,4.553,-1.446);
  }
  Apt.traceLanding=landing;
  Apt.buildContinuity=(build,bookSide)=>{
    // A saddle tray clips over the arm. The felt underlay follows the
    // rounded top and keeps the hard edge clear of the reading pillow.
    build('armTray',b=>{
      // Only the narrow end projects over the seat. Leave space for the
      // open book and for her right hand when she is reading on her front.
      b.box(3.863,.629,-1.089,.434,.018,.222,0x995934,M.wood,.008);
      b.box(3.735,.629,-1.242,.178,.018,.084,0x995934,M.wood,.008);
      b.cyl(3.74,.639,-1.219,.055,.004,0x876140,M.wood,32);
      b.box(3.863,.619,-1.104,.395,.006,.119,0x5d4836,M.linen,.003);
      for(const d of side){
        b.box(3.863,.597,-1.093+d*.106,.382,.065,.009,0x835235,M.wood,.004);
        b.box(3.863,.638,-1.089+d*.103,.412,.002,.003,ochre,M.wood);
      }
      b.box(3.862,.638,-1.104,.002,.001,.206,0x714739,M.wood);
    });
    for(const s of side)build(s>0?'leftLeaves':'rightLeaves',b=>bookSide(b,s));
    build('binding',b=>{
      b.box(0,0,0,.021,.226,.014,0x204950,M.linen,.005);
      for(const y of [-.084,.076])b.box(0,y,.006,.021,.006,.003,ochre,M.linen);
    });
    build('bookmark',b=>{
      b.box(0,-.006,0,.011,.025,.0019,0xae4339,M.linen);
      b.box(0,-.014,0,.011,.002,.0021,0xffc580,M.linen);
    });
    for(const crisp of [false,true])build(crisp?'crispCrumbs':'cakeCrumbs',b=>{
      for(let j=0;j<8;j++){
        const t=j*2.4,r=.062+j*.003;
        const x=.018+.59*r*sin(t),z=.035+.71*r*cos(t);
        const k=.0024+.0014*(1+sin(2.1*j));
        b.ball(x,.0011,z,k,.0016,.66*k,crisp?0xf6c04c:j%3?0xd88f36:0x653b25,0,8);
      }
    });
    build('waterRing',b=>{
      b.grid(32,1,0x9a937d,M.ceramic,(u,v)=>{
        const r=.036+v*.0021+.0011*cos(u*36);
        return [[r*cos(u*6),.0008,r*sin(u*6)],[0,1,0]];
      });
      for(let i=0;i<4;i++)b.ball(.045+.004*sin(i*41),.0009,.03-.012*i,.002,.0012,.0035,0xc5c3b3,M.ceramic,8);
    });
    // An open paper sack, rolled rim, pleated ends and tied cord handles.
    function paperBag(b,handles){

      b.box(0,.003,0,.211,.006,.138,0xac693d,M.plain);
      for(const s of side){
        const ink=0x795039;
        b.box(0,.112,.069*s,.211,.224,.003,0xd1995e,M.plain);
        b.box(0,.217,.070*s,.213,.014,.004,0xe9b474,M.plain);
        b.box(0,.028,.0707*s,.21,.026,.0015,green,M.linen);
        b.box(0,.048,.071*s,.21,.004,.0012,cream,M.linen);
        for(const f of side)b.local(s*.099,f*.035,s*f*.19,()=>{
          b.box(0,.112,0,.003,.224,.073,0xba804c,M.plain);
        });
        for(const f of side)b.ball(f*.052,.196,.071*s,.009,.009,.002,ink,M.metal,10);
        const cord=i=>[.052*cos(PI*i/18),.196+.14*sin(PI*i/18),s*(.072-.063*sin(PI*i/18))];
        if(handles)for(let j=0;j<18;j++)b.rod(cord(j),cord(j+1),.0037,cream,M.linen,8);
        b.rod([0,.122,.070*s],[0,.122,.073*s],.051,green,M.linen,32);
        b.rod([0,.122,.073*s],[0,.122,.075*s],.045,cream,M.linen,32);
        for(let j=0;j<5;j++){
          const t=j*2*PI/5;
          b.rod([0,.122,.076*s],[.029*sin(t),.122+.029*cos(t),.076*s],.009,green,M.linen,9,.003);
        }
        b.ball(0,.122,.076*s,.008,.008,.003,ochre,M.linen,10);
      }
    }
    build('shoppingBag',b=>paperBag(b,true));
    build('openSack',b=>paperBag(b,false));
    build('sackCord',b=>{
      const p=i=>[.052*cos(PI*i/18),.14*sin(PI*i/18),-.063*sin(PI*i/18)];
      for(let j=0;j<18;j++)b.rod(p(j),p(j+1),.0037,cream,M.linen,8);
    });
    build('parcel',b=>{
      b.box(0,.175,0,.184,.159,.113,0xd4b18a,M.linen);
      b.box(0,.255,0,.189,.003,.017,cream,M.linen);
      b.box(-.023,.257,.019,.066,.002,.043,0xffefcd,M.plain);
      b.box(.051,.256,0,.012,.003,.112,0x936649,M.plain);
    });
    build('bakery',b=>{
      for(const s of side){
        const x=.061*s;
        b.ball(x,.239+.023*s,.009,.041,.127,.042,0xd08a43,24,20);
        for(let i=0;i<3;i++){
          const y=.241+.023*s+.03*i;
          b.rod([x-.022,y,-.025],[x+.019,y+.013,-.026],.005,0xf9cd87,24,8,.002);
        }
      }
    });
    build('citrus',b=>{
      for(const s of side){
        b.ball(.057*s,.225+.012*s,0,.046,.044,.046,0xf39736,24,16);
        b.ball(.065*s,.271+.012*s,0,.021,.006,.011,0x677f46,M.leaf,12);
      }
    });
    build('flowers',b=>{
      const {bloom,blade}=Apt.garden(b);
      for(let i=0;i<7;i++){
        const t=i*2.4,x=.067+.055*sin(t),z=.048*cos(t),y=.311+.054*sin(i*3.73);
        b.rod([.049,.181,0],[x,y,z],.0025,0x537448,M.leaf,6);
        blade([.049+(x-.049)*.68,.181+(y-.181)*.68,z*.68],t+.8,.034,.009,.013,.013,0x779458);
        bloom([x,y,z],t,.655,.024,i%2?cream:0xe99789,7,i<3);
      }
    });
    // A used place setting occupies the mat only after the original meal
    // has left the render pass. The spoon and mug are the household models.
    build('usedDish',b=>{
      b.cyl(0,.004,0,.082,.008,0xe7e1cf,M.ceramic,40);
      b.rod([0,.007,0],[0,.019,0],.08,0xe8e5d8,M.ceramic,40,.122,false);
      b.cyl(0,.019,0,.123,.003,green,M.ceramic,40);
      b.cyl(0,.0201,0,.117,.002,0xf7edda,M.ceramic,40);
      for(let i=0;i<13;i++)b.ball(.06*cos(i*1.8),.022,.041*sin(i*.74),
        .0034,.0016,.002,i%3?0xd39c53:0x668454,0,8);
    });
  };

  function book(hero,show,located,m,fold,value){
    // At .0 both halves exactly match the open book. At 1 their outside
    // surfaces are 44 mm apart and the lower cover rests on the shelf.
    const root=times(m,times(at(-.081,0,0),rotation(-PI/2)));
    const angle=mix(-.26,PI/2,fold);
    for(const s of side){
      const hinge=at(s*.0095*fold,0,0,s*angle);
      const board=times(root,hinge);
      show(s>0?'leftLeaves':'rightLeaves',board);
      Apt.drawBookBoard?.(hero,show,s,board,fold);
    }
    const back=times(root,at(0,0,.006*(1-fold)));
    back[0]*=1+fold;back[1]*=1+fold;back[2]*=1+fold;
    show('binding',back);
    if(fold>.01&&!(Apt.drawBookBoard&&hero.life.memory)){
      const tail=times(m,at(-.018,-.113,.021*(value-.5)));
      for(let i=4;i<=6;i++)tail[i]*=fold;
      show('bookmark',tail);
    }
  }
  Apt.showTraceBook=(hero,show,located,m)=>{
    const {fold=1,value}=hero.life.transfer||hero.life.task;
    book(hero,show,located,m,fold,value);
  };
  // Reverse the same transfer to take a book or cup back from its place.
  // Arms and the object move in pelvis space until contact. The final
  // millimetres are a world-space constraint, even as she shifts her weight.
  Apt.transferHands=ctx=>{
    const {life,hero,k,arm,arms,grips,angles,blend,lerp,localPoint,item,basis,limbs,
      reading,moment,upper,spine,chest,top,neck,head,old,hip,bind,targets,balance}=ctx;
    const a=life.transfer,{kind,travel,release}=a;
    const t=travel?0:a.take?a.len-life.age:life.age;
    const prone=life.scene.prone,sill=life.scene.spot==='guest';
    const can=kind==='soda',bag=kind==='bag',tea=kind==='tea',book=kind==='book';
    const sideReach=!prone&&!can&&!bag;
    const breath=moment.breath,g=.31*sin(.41*life.seconds)+.18*sin(.19*life.seconds+1.9);
    const target=landing(a);
    const relative=m=>{
      const r=times(rotation(-hero.yaw),m);
      r.fill(0,12,15);return r;
    };
    const toward=ramp(t,book?.72:.045,release);
    const arc=sin(PI*toward);
    const close=1-ramp(t,release+.035,release+.38);
    const retract=ramp(t,release+.14,release+(prone?.79:1));
    const lean=ramp(t,book?.42:0,release-.18)*(1-ramp(t,release+.13,a.len-.03));
    // Lead the reach with the eyes and neck while the covers are still
    // coming together. A book has a 420 ms delay before the trunk follows.
    const lead=Math.max(lean,ramp(t,0,release*.59)*(1-retract));
    if(prone)hip[2]-=.094*lean;
    else if(lead){
      if(sideReach&&!sill)balance([.106*lean,-.008*lean,.018*lean]);
      else if(bag)balance([.009*lean,-.033*lean,.067*lean]);
      // The hips stay planted. Turn to look at the landing first, then
      // carry the near shoulder over the edge of the armrest.
      const bank=sideReach?(sill?-.32:-.866):-.045;
      const turn=sideReach?(sill?.49:.82):.107;
      const bend=can?.38:bag?.754:sill?.171:.124;
      for(const [bone,q] of [[spine,.37],[chest,.72],[top,1],[neck,1],[head,1]]){
        const face=bone===head||bone===neck;
        const desired=angles(turn*q*(face?1:.69),face?(bone===neck?.32:.603):bend*q,
          bank*q*(face?(bone===neck?.61:.34):1));
        const initial=targets.get(bone)?.[0]||old(bone);
        // 'initial' already contains the current breathing and head offsets.
        targets.set(bone,[blend(initial,desired,face?lead:lean),k]);
      }
    }
    const end=localPoint(...target.slice(12,15));
    const r0=a.source?relative(a.source):book?prone?times(angles(0,0,-PI),angles(.071,-2.205+.068*g)):
      angles(sill?-.238:-.088,.759,.022*g):can?angles(0,.079*breath):angles();
    const p0=a.source?localPoint(...a.source.slice(12,15)):book?
      (prone?[.016,.109,-.778+.008*g]:[(sill?-.082:-.029)+.009*g,(sill?.472:.322)+.006*breath,.361-(sill?.077:0)+.008*breath]):
      tea?[-.047,.433+.004*breath,.202]:can?[.207+.008*breath,.122+.011*g,.223]:
      bag?[.266+.007*breath,-.343+.006*breath,.091+.032*sin(4*life.seconds)]:[.071,.221+.004*breath,.251];
    function rest(s){
      const i=limbs[s>0?1:0].hand;
      return sub(transform(old(i),bind.get(i)),hip);
    }
    function away(v,s,amount){
      const p=lerp(v,rest(s),amount);
      p[1]+=.076*sin(amount*PI);
      p[2]+=.044*sin(amount*PI);
      return p;
    }
    if(book){
      // First close the two leaves about the spine. The free hand slides
      // off the lower corner while the other palm turns the jacket upwards.
      const fold=a.fold=ramp(t,.12,1.22);
      const initial=times(r0,rotation(PI/2));
      const r=blend(initial,relative(target),toward);
      const centre=lerp(add(p0,transform(initial,[.081,0,0],0)),end,toward);
      centre[1]+=prone?.115*arc+.049*sin(PI*fold):.055*arc-.141*ramp(t,.22,1.05)*(1-ramp(t,1.31,2.14));
      centre[2]+=(prone?.043:.055)*arc;
      item('traceBook',centre,r,1);
      for(const s of side){
        const limb=limbs[s>0?1:0];
        const page=reading(limb,r0,q=>add(p0,transform(r0,q,0)),0,0);
        const moving=prone?s<0:s>0;
        const pass=moving?ramp(t,.04,1.21):ramp(t,.46,1.69);
        const direction=moving?(prone?[-.16,-.35,-1]:[.94,-.41,.13]):[-s*.39,-.19,.78];
        const forward=lerp(page.dir,direction,pass);
        const pole=prone?[-s*.45,-1,.45]:[s*.68,-.85,-.74];
        const across=transform(r0,[0,.75,-.66],0);
        let axis=prone?page.axis:times(basis(forward,lerp(across,moving?[-.21,.11,1]:[-s,.18,-.23],pass)),limb.palm);
        const joints=prone?page.joints:page.joints.map(([i,r])=>[i,blend(r,axis,.88*pass)]);
        let point;
        if(moving){
          const {off}=ctx;
          const {mul,dot,unit}=Apt;
          const board=times(r,rotation(s*mix(-.26,PI/2,fold)-PI/2));
          const hold=prone?0:ramp(t,.31,1.17);
          if(hold){
            // Turn the palm flat against the moving cover, wrap the thumb
            // under the fore edge and release it before touching the wood.
            const high=ramp(t,release-.49,release-.08);
            const hand=times(basis([-1,0,.101],[0,1,0]),limb.palm);
            axis=blend(axis,times(board,hand),hold);
            for(const [i,chain] of [...limb.tips,limb.thumbs].entries()){
              const dirs=i===4?[[-.661+.203*high,.241,-.774+.192*high],[-.769+.325*high,.058+.31*high,-.632+.792*high],[-1,0,.036+.32*high]]:
                [[-.96,0,.27],[-.999,0,.025],[-.98,0,-.225]];
              for(let j=0;j<3;j++){
                const d=j===2?off(chain[1],chain[2]):off(chain[j],chain[j+1]);
                const rot=times(Apt.aim(transform(hand,d,0),unit(dirs[j])),hand);
                const f=joints[3*i+j];
                f[1]=blend(f[1],times(board,rot),hold);
              }
            }
          }
          // Solve from fingertip pads back to the wrist. The lowest pad
          // changes as the cover rolls from vertical to horizontal.
          const offsets=limb.tips.map(([a,b,c],i)=>{
            let p=transform(axis,off(limb.hand,a),0);
            p=add(p,transform(joints[3*i][1],off(a,b),0));
            p=add(p,transform(joints[3*i+1][1],off(b,c),0));
            return add(p,transform(joints[3*i+2][1],mul(unit(off(b,c)),.012),0));
          });
          const hinge=add(centre,transform(r,[-.081,0,s*.0095*fold],0));
          const rim=prone?ramp(t,.96,1.79):0;
          const normal=transform(board,[s*sin(rim*PI/2),0,cos(rim*PI/2)],0);
          const pad=add(add(hinge,transform(board,[s*(.143+.019*rim-.031*hold),-.046+.031*pass-.024*rim,.016-.04*rim],0)),mul(normal,.006));
          const depth=Math.min(...offsets.map(p=>dot(p,normal)));
          const mid=offsets[1];
          const goal=add(sub(pad,mid),mul(normal,dot(mid,normal)-depth));
          const start=lerp(page.point,goal,ramp(t,.04,.21));
          point=prone?lerp(start,page.point,retract):away(start,s,retract);
        }else{
          point=lerp(page.point,prone?add(page.point,[0,.021,.058]):rest(s),pass);
          point[1]+=(sill?.029:.057)*sin(PI*pass);
        }
        arm(s,point,forward,pole,0,.48-.31*retract,k);
        grips.set(s,{page:prone?page:{...page,axis,joints,support:1-ramp(t,.02,.53)}});
      }
      return;
    }
    const centre=lerp(p0,end,toward);
    centre[1]+=(bag?.123:can?.076:tea?.08:.119)*arc;
    centre[2]+=(tea?.113:can?-.025:.047)*arc;
    const r=blend(r0,relative(target),toward);
    if(bag){
      const point=item('shoppingBag',centre,r,1);
      item(a.where,centre,r,1);
      const hand=point([.023,.377,-.035]);
      hand[1]+=.052*(1-close);
      arm(1,away(hand,1,retract),[-.14,-.84,.48],[.87,-.78,-.47],.16,.2+.99*close,k);
      arms.get(1).across=[.27,.39,.89];
      return;
    }
    if(can){
      const point=item('can',centre,r,1);
      const grip=point([.064+.037*(1-close),-.012,-.034]);
      grips.set(1,{r,grip:times(r,basis([-.231,.049,1],[0,1,0])),
        thumb:point([.004,.014,-.036]),press:.76,curlPage:0,can:true,close});
      arm(1,away(grip,1,retract),sub(point([.019,0,.021]),grip),[.697,-.71,-.61],.28,.86,k);
      return;
    }
    item(tea?'porcelain':a.where,centre,r,1);
    if(!tea){
      // Uncurl the pinching hand over the lap before turning to the tray.
      const right=angles(.33,.182,-1.05);
      arm(-1,[-.164,.136,.238],transform(right,[0,0,1],0),[-.829,-1,-.286],0,.109,
        k*(1-ramp(t,.02,1.02)));
      arms.get(-1).across=transform(right,[0,1,0],0);
      arms.get(-1).food=Apt.snackGrip(right,life.scene.crisps);
    }
    for(const s of tea?side:[1]){
      const shift=s<0?ramp(t,.16,1.22):retract;
      const squeeze=s<0?1-ramp(t,.02,.49):close;
      const wr=[.068*s,-.031+.004*s,-.035];
      const wrist=add(centre,transform(r,wr,0));
      wrist[1]+=.022*(1-squeeze);
      const dir=[-s*.264,.626,.746],across=[0,.746,-.626];
      const point=away(wrist,s,shift);
      point[0]+=s*.031*sin(PI*shift);
      arm(s,point,transform(r,dir,0),[s*.65,-1,-.31],0,.113*(1-squeeze),k);
      const hand=arms.get(s);
      hand.across=transform(r,across,0);
      hand.cup={r,wrist:wr,dir,across,close:squeeze,input:{kind:'mug'},cup:true};
    }
  };
  Apt.tracePillow=(life,m)=>{
    let offset=Apt.traceRelax?.(life,'pillow')||0;
    if(life.scene.pillow){
      if(life.phase==='finish')offset=ramp(life.age,3.95,Apt.hugDuration)*(.7+.3*sin(life.seconds*.127));
      else if(life.phase==='stay')offset*=1-ramp(life.age,.12,1.18);
    }
    if(!offset)return m;
    const rotated=times(rotation(-.236*offset),m);
    rotated[12]=m[12]+.053*offset;rotated[14]=m[14]-.05*offset;
    for(let i=4;i<=6;i++)rotated[i]*=1-.047*offset;
    rotated[13]=m[13]-.008*offset;
    return rotated;
  };
  Apt.drawContinuity=(hero,show,located)=>{
    const {life}=hero,{traces={},transfer:a,waitingItem:waiting,props}=life;
    show('armTray',at(0,0,0));
    function rest(kind,item){
      const {where,value}=item,m=landing({where,kind});
      if(kind==='book')book(hero,show,located,m,1,value);
      if(kind==='tea'){
        show('porcelain',m,true);
        if(value>.01)show('porcelainFill',times(m,at(0,-.046+.081*value,0)));
      }
      if(kind==='snack'){
        show(where,m);
        if(value>.01)show(where==='cookies'?'cakeCrumbs':'crispCrumbs',at(m[12],tray,m[14]));
      }
      if(kind==='soda'){
        show('waterRing',at(m[12],.983,m[14]));
        show('can',m,true);
      }
      if(kind==='bag'){
        show('shoppingBag',m);show(where,m);
      }
    }
    for(const kind of ['book','tea','snack','soda','bag']){
      const rec=traces[kind];
      if(life.task?.kind===kind&&(life.task.arrived||life.task.stage))continue;
      if(a?.kind===kind){
        if(!props.length&&!a.travel)rest(kind,a);
      }else if(waiting?.kind===kind)rest(kind,waiting);
      else if(rec&&kind!==({read:'book',tea:'tea',snack:'snack',soda:'soda',out:'bag'})[life.scene.pose])rest(kind,rec);
      else if(rec&&!life.weight&&life.phase!=='stay'&&!life.carry)rest(kind,rec);
    }
    if(traces.shelved&&!(life.task?.kind==='book')){
      const pos=located(Apt.taskLanding.shelf,traces.shelved.where==='lowShelfTurned'?PI:0);
      book(hero,show,located,times(pos,Apt.pitch(-PI/2)),1,traces.shelved.value);
    }
    if(traces.table&&!(life.task?.kind==='table'&&(life.task.arrived||life.task.stage))&&
      !(['meal','work'].includes(life.scene.pose)&&hero.seat?.down>.62)){
      show('usedDish',at(3.387,.787,.4));
      show('spoon',times(at(3.348,.81275,.367,-.16),Apt.pitch(-.029)));
      show('emptyCup',at(3.496,.841,.2));
    }
  };
})();

