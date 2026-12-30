'use strict';
Apt.apartment=(companion=false)=>{
  const {PI,tau,cos,sin,unit,seed,Batch,material:M}=Apt;
  const b=new Batch(true),rand=seed(912);
  b.companion=companion;
  const box=b.box.bind(b),cyl=b.cyl.bind(b),rod=b.rod.bind(b),ball=b.ball.bind(b);
  const local=b.local.bind(b),block=b.block.bind(b);
  const {oak,wood,linen,stone,rug,glow,metal,leaf,tile,screen,plaster,shade,art,ceramic}=M;
  const paper=0xffefda,bone=0xe3d4bd,walnut=0x825034,ash=0xcc9765,smoke=0x3d3431,brass=0xbd8a4a,
    charcoal=0x29282a,sage=0x607c70,teal=0x356566,rust=0xc65c35,gold=0xe4a349,ink=0x344352;
  const pair=[-1,1],palette=[paper,ink,walnut,sage,rust,gold,bone,teal];
  function books(x,y,z,n,s=1){
    for(let i=0;i<n;i++){
      const h=(.021+.026*rand())*s,w=(.18+.05*rand())*s,d=(.13+.05*rand())*s;
      local(x,z,rand()*.4-.2,()=>{
        box(0,y+h/2,0,w,h,d,palette[Math.floor(rand()*8)]);
        box(.003,y+h/2,.002,w-.005,h*.65,d,0xe8d7b6);
      });y+=h;
    }
  }
  function pot(x,y,z,s=1,c=paper){
    cyl(x,y+.14*s,z,.135*s,.28*s,c,ceramic,28,.175*s);
    cyl(x,y+.265*s,z,.179*s,.025*s,c,ceramic,28);
    cyl(x,y+.282*s,z,.156*s,.006*s,0x402a20);
  }
  // Branches with folded, drooping leaves. Each side has its own normal.
  function plant(x,y,z,s=1,tint=paper){
    pot(x,y,z,s,tint);
    const colors=[0x365532,0x70863b,0x426538,0x83984b,0x244935];
    for(let j=0;j<8;j++){
      const angle=j*2.4,l=(.07+rand()*.23)*s;
      const X=x+cos(angle)*l,Z=z+sin(angle)*l,H=(.49+j*.091+rand()*.16)*s;
      rod([x,y+.2*s,z],[X,y+H,Z],.011*s,0x69432b,0,6,.003*s);
      for(let k=0;k<8;k++){
        const a=angle+k*2.39,t=1-k*.068;
        const origin=[x+(X-x)*t,y+H*t,z+(Z-z)*t];
        const len=(.13+rand()*.17)*s,up=.25+rand()*.75;
        const color=colors[Math.floor(rand()*colors.length)];
        b.grid(5,2,color,leaf,(u,v)=>{
          const f=sin(u*PI),w=(v-.5)*len*.53*f;
          return [[origin[0]+cos(a)*u*len-sin(a)*w,origin[1]+len*(up*u-u*u*.84)+Math.abs(w)*.39,
            origin[2]+sin(a)*u*len+cos(a)*w],unit([cos(a)*(1.68*u-up)+sin(a)*(v-.5),1,sin(a)*(1.68*u-up)-cos(a)*(v-.5)])];
        });
      }
    }
  }
  const {vase,fruitBowl,rubberTree}=Apt.garden(b);
  b.lamps=[];
  b.lamp=(x,y,z,power,radius)=>{
    const [X,Y,Z]=b.point(x,y,z);
    b.lamps.push({x:X,y:Y,z:Z,power,radius});
  };
  const {lamp,nightstand,slippers,toilet,bathtub}=Apt.fittings(b);
  function pendant(x,z,h,r){
    b.lamp(x,h-.11,z,r>.2?2.08:1.13,r>.2?4.6:3.25);
    cyl(x,2.91,z,.11,.06,smoke,metal);
    cyl(x,(2.9+h)/2,z,.007,2.9-h,charcoal);
    ball(x,h,z,r,r*.83,r,0xffe6b3,shade,36);
    for(const a of pair)cyl(x,h+a*r*.818,z,.165*r,.026,smoke);
  }
  function cup(x,y,z,c=bone){
    cyl(x,y+.047,z,.037,.094,c,ceramic,20,.044);
    cyl(x,y+.094,z,.038,.002,0x522916);
    for(let i=0;i<8;i++){
      const p=k=>[x+.039+.031*sin(k*PI/8),y+.05+.031*cos(k*PI/8),z];
      rod(p(i),p(i+1),.006,c,ceramic,6);
    }
  }
  function picture(x,y,z,a,w,h,roller=false){
    local(x,z,a,()=>{
      cameraStop(0,.016,w,.071,y+h*.5,y-h*.5);
      box(0,y,0,w,.02+h,.05,walnut,wood);
      box(0,y,.027,w-.035,h-.02,.01,paper);
      box(0,y,.034,w-.14,h-.13,.01,0xe3cfac,roller?M.print:art);
      if(roller)Apt.rollerFrame(b);
    });
  }
  function pillow(x,y,z,a,w,h,c){
    local(x,z,a,()=>{
      box(0,y,0,w,h,.21,c,linen,.102);
    });
  }
  // These projections can hide the lens without blocking the floor.
  // Keep them out of the walking and interaction collision shapes.
  b.cameraStops=[];
  function cameraStop(x,z,width,depth,top=3,bottom=0){
    const [X,,Z]=b.point(x,0,z),c=Math.abs(b.frame[0]),s=Math.abs(b.frame[2]);
    b.cameraStops.push({x:X,z:Z,w:(c*width+s*depth)/2,d:(c*depth+s*width)/2,top,bottom});
  }
  // Shell and openings. +Z faces the entry. The skyline is on the opposite side.
  box(-.2,-.06,.05,11.4,.12,9.7,0xd2a06f,oak);
  box(-.2,3.01,.05,11.4,.14,9.7,0xf1e3d2,plaster);
  function wall(x,z,w,d,c=0xf3e7d7){
    box(x,1.47,z,w,2.94,d,c,plaster);block(x,z,w,d,true,3);
    box(x,.048,z,w+.023,.096,d+.023,0xb69578,wood);
    box(x,2.91,z,w+.034,.06,d+.034,bone);
  }
  wall(-5.9,.05,.14,9.84);
  if(!companion)wall(-.2,4.9,11.53,.14);
  else{
    // The exterior landing is only seen while passing through the doorway.
    wall(-3.465,4.9,5,.14);wall(2.83,4.9,5.47,.14);
    block(-.435,4.9,1.06,.14,true,3);
    box(-.435,2.62,4.9,1.08,.64,.14,bone,plaster);
    for(const x of [-.968,.096])box(x,1.15,4.824,.052,2.3,.186,smoke,wood);
    box(-.436,2.307,4.818,1.113,.06,.18,smoke,wood);
    box(-.4,.002,5.844,4.78,.059,2.13,0x726760,linen);
    box(-.4,1.479,6.87,4.74,3.06,.14,0xab9c86,plaster);
    box(-.4,2.78,5.804,4.77,.14,2.19,bone,plaster);
    for(const side of [-1,1])box(-.4+side*2.36,1.48,5.843,.12,3,2.1,ash,wood);
    box(-.4,1.04,6.767,4.74,.096,.084,walnut,wood);
    box(-1.15,1.91,6.732,.21,.32,.132,0xffd694,glow,.016);
    b.lamp(-1.11,1.887,6.57,1.45,3.28);
  }
  wall(5.5,2.78,.14,4.36);
  // Window side to service core: two bedrooms, a cross hall, then the
  // bath / dressing room / WC. Coordinates are shared with the floor plan.
  const alongX=(z,left,right)=>wall((left+right)/2,z,right-left,.13);
  const alongZ=(x,front,back)=>wall(x,(front+back)/2,.13,back-front);
  alongZ(-2.47,-4.8,-.07);alongZ(.25,-4.8,-.07);
  alongX(-.07,-5.9,-3.75);alongX(-.07,-2.69,-1.09);alongX(-.07,-.03,.315);
  alongZ(.25,1.4,4.9);
  alongX(1.4,-5.9,-3.58);alongX(1.4,-2.56,-1.065);
  alongX(2.33,-5.9,-4.1);
  alongZ(-4.1,1.4,2.525);alongZ(-4.1,3.515,4.9);
  alongZ(-2.32,1.4,4.9);
  alongZ(-1.13,1.4,1.62);alongZ(-1.13,2.56,3.49);
  alongX(3.49,-2.32,-1.13);
  // Pocket doors. The frame stays in the static mesh and each sliding
  // panel has its own small mesh so it can retract into the partition.
  b.doors=[];
  function door(x,z,w,vertical=false,wet=false){
    const axis=vertical?-PI/2:0,panel=new Batch(),edge=wet?0x8a908d:walnut;
    local(x,z,axis,()=>{
      box(0,2.58,0,w,.72,.13,0xf3e7d7,plaster);
      box(0,2.215,0,w+.06,.06,.158,edge,wood);
      cameraStop(0,0,w+.15,.16,3,2.185);
      for(const k of pair){
        box(k*w*.5,1.11,0,.052,2.22,.159,edge,wood);
        cameraStop(k*w*.5,0,.052,.159,2.22);
      }
      box(0,.005,0,w,.01,.14,wet?0xa4adab:ash,metal);
    });
    panel.local(x,z,axis,()=>{
      panel.box(0,1.109,0,w-.024,2.196,.039,wet?0xb7ceca:0xbc875e,wet?screen:wood);
      for(const k of pair){
        panel.box(k*(w/2-.038),1.11,0,.045,2.19,.05,edge,metal);
        panel.box(0,1.11+k*1.06,0,w-.045,.069,.051,edge,metal);
        if(!wet)panel.box((vertical?-1:1)*(w/2-.116),1.04,k*.022,.052,.231,.008,smoke,metal,.003);
        else panel.box(-w/2+.098,1.04,k*.03,.036,.36,.021,smoke,metal,.009);
      }
      if(wet)panel.box(0,.19,0,w-.072,.054,.054,edge,metal);
    });
    b.doors.push({x,z,w,dx:-cos(axis),dz:-sin(axis),panel});
  }
  door(-3.22,-.07,1.06);door(-.56,-.07,1.06);
  door(-3.07,1.4,1.02);door(-4.1,3.02,.99,true,true);door(-1.13,2.09,.94,true);
  // One set of zone dimensions for the model and the map.
  b.tiles=[
    [-5.9,2.33,-4.1,4.9,0xa7b6b4,'#afcbcc'],[-4.1,1.4,-2.32,4.9,0xe2d6c2,'#cddcda'],
    [-2.32,1.4,-1.13,3.49,0xd7cdc1,'#d5dbd3'],[-2.32,3.49,.25,4.9,0x938d88,'#d3c8ba']
  ];
  for(const [l,t,r,bottom,col] of b.tiles)
    box((l+r)/2,.004,(t+bottom)/2,r-l,.008,bottom-t,col,tile);
  // The three west-facing windows share a mirror pass. The return
  // window at the corner has its own plane, even in the same view.
  b.glass=[];
  function windowWall(x,z,a,w,divisions){
    const axis=a===0?2:0,at=axis===2?z:x;
    let pane=b.glass.find(g=>g.axis===axis&&g.at===at);
    if(!pane){
      pane={axis,at,mesh:new Batch(),corners:[]};
      b.glass.push(pane);
    }
    pane.mesh.local(x,z,a,()=>pane.mesh.grid(1,1,paper,0,(u,v)=>{
      const p=[w*(u-.5),.187+v*2.49,0];
      pane.corners.push(pane.mesh.point(...p));
      return [p,[0,0,1]];
    }));
    local(x,z,a,()=>{
      block(0,0,w,.14,true,3,'window');
      box(0,.083,0,w,.166,.22,0x544641,metal);
      box(0,.17,.018,w,.038,.246,0x9e846a,wood);
      box(0,2.817,0,w,.25,.34,bone,plaster);
      box(0,2.677,0,w,.036,.14,smoke,metal);
      for(let k=0;k<=divisions;k++){
        const X=(k/divisions-.5)*w;
        box(X,1.42,0,.059,2.55,.13,0x383238,metal);
        box(X,1.42,.07,.033,2.55,.011,0x71615a,metal);
      }
      // Recessed track, pleated side panels and a brass tie-back.
      box(0,2.74,.2,w,.047,.072,walnut,wood);
      for(const side of pair) {
        cameraStop(0,.156,w,.187,3,2.69);
      const width=w>5?.55:.34;
        const cx=side*(w*.5-width*.5-.035);
        cameraStop(cx,.197,width+.067,.306);
        b.grid(72,12,0xf6e5cd,linen,(u,v)=>{
          const t=u*12*PI,vary=1-.13*sin(v*PI)+.05*cos(v*PI);
          return [[cx+(u-.5)*width*vary+side*.065*sin(v*PI),.037+2.69*v+.011*sin(t+2),
            .237+(.067+.019*cos(v*PI))*sin(t+v*.49)+.035*cos((u+v)*PI)],unit([-cos(t+v*.49)*4,0,1])];
        });
        box(cx+side*.065,1.02,.302,width*.87,.043,.024,0xc9a476,metal);
      }
    });
  }
  windowWall(2.875,-4.8,0,5.25,3);
  windowWall(-4.185,-4.8,0,3.43,2);windowWall(-1.11,-4.8,0,2.72,2);
  windowWall(5.5,-2.1,-PI/2,5.4,3);
  for(const [x,z] of [[-2.47,-4.8],[.25,-4.8],[5.5,-4.8],[5.5,.6]])box(x,1.47,z,.31,2.94,.32,bone,plaster);
  // Lounge and low media cabinet.
  local(2.3,0,0,()=>{
    box(-1.955,1.42,-3.49,.058,2.84,2.45,walnut,wood);
    for(let i=0;i<32;i++)box(-1.922,1.45,-4.645+i*.074,.036,2.9,.04,0x98643d,wood);
    box(-1.722,.252,-3.49,.445,.375,2.19,walnut,wood,.013);
    block(-1.72,-3.49,.46,2.22,false,.47);
    for(let i=-1;i<=1;i++)box(-1.494,.267,-3.49+i*.724,.032,.315,.707,ash,wood);
    cameraStop(-1.855,-3.49,.119,1.59);
    box(-1.855,1.179,-3.49,.09,.902,1.584,0x222022,metal,.021);
    box(-1.805,1.18,-3.49,.014,.852,1.534,0x1d2530,screen);
    books(-1.69,.45,-2.84,3);vase(-1.675,.444,-4.31,.77,teal,3);
  });
  // Each place is defined at the seated pelvis. Its entrance faces the
  // clear aisle, which need not coincide with the chair's backrest.
  b.seats=[];
  function seat(id,label,x,z,yaw,seat,view,options={}){
    const solid=b.solids.at(-1);
    const s={id,label,x,z,yaw,seat,view,solid,kind:solid.symbol,
      depth:.394,stand:.565,side:.55,range:1.02,...options};
    s.standX=x+sin(yaw)*s.stand;s.standZ=z+cos(yaw)*s.stand;
    b.seats.push(s);
    return s;
  }

  local(.249,0,0,()=>{
    box(2.795,.006,-2.36,3.49,.012,3.08,0xe6ceac,rug,.005);
    local(3.905,-2.375,-PI/2,()=>{
      block(0,0,2.82,1.008,false,.954,'sofa');
      b.sofa=seat('sofa','沙发',3.855,companion?-1.934:-1.797,-PI/2,.409,[-1.025,.166,2.62],
        {front:3.667,anchor:3.461,stand:.536,side:.68,range:1.14});
      for(const i of pair)for(const j of pair)cyl(i*1.202,.072,j*.359,.045,.136,walnut,wood,8,.06);
      box(0,.158,0,2.81,.133,.974,walnut,wood,.043);
      box(0,.218,0,2.8,.143,.96,0xb4a389,linen,.052);
      box(0,.468,-.395,2.785,.681,.211,0xcabb9f,linen,.094);
      for(const i of pair){
        box(i*1.285,.417,0,.235,.409,1.002,bone,linen,.087);
        b.padded(31,i*.58,.322,.07,1.142,.174,.834,0xe3d3b7,.078);
        box(i*.58,.667,-.298,1.134,.574,.246,0xdfceb4,linen,.112);
      }
      if(companion){
        pillow(-1.023,.607,-.116,.162,.334,.432,teal);
        // A short bolster rests lengthwise on the far arm. Keep the
        // piped ends clear of turning pages and the handheld console.
        local(1.284,-.096,-.036,()=>{
          const h=.708,button=0xffc581;
          b.grid(32,12,rust,linen,(u,v)=>{
            const a=u*tau,t=2*v-1,f=1-.044*t**6+.009*sin(a*9+t*2);
            return [[.104*f*cos(a),h+.095*f*sin(a),t*.161],
              unit([cos(a),1.08*sin(a),.165*t**5])];
          });
          for(const s of pair){
            b.grid(32,6,0xd2794e,linen,(u,v)=>{
              const a=tau*u,z=.161+.011*sin(v*PI)-.008*(1-v)**4;
              return [[.101*v*cos(a),h+.092*v*sin(a),z*s],
                unit([-.36*cos(v*PI)*cos(a),-.36*cos(v*PI)*sin(a),s])];
            });
            b.grid(32,6,0xffc38b,linen,(u,v)=>{
              const a=tau*u,d=tau*v,r=.0028*cos(d);
              return [[(.1+r)*cos(a),h+(.0914+r)*sin(a),s*.161+.0028*sin(d)],
                [cos(a)*cos(d),sin(a)*cos(d),sin(d)]];
            });
            ball(0,h,.155*s,.014,.014,.006,button,linen,12);
          }
        });
        b.padded(36,.883,.451,.139,.373,.094,.513,0xe9c38a,.046);
      }else{
        pillow(-.888,.619,-.056,.22,.453,.464,teal);
        pillow(-.655,.551,.138,-.16,.431,.307,gold);
        pillow(.995,.617,-.04,-.16,.346,.417,rust);
      }
      b.padded(34,-.338,.417,.15,.386,.024,.777,sage,.011);
      box(-.338,.284,.529,.386,.287,.023,sage,linen,.011);
      for(let i=0;i<13;i++)rod([-.512+i*.029,.146,.54],[-.506+i*.029,.085,.55],.0046,bone,linen,5);
    });
    local(.134,-.43,0,()=>{
      block(2.48,-2.48,1.14,1.14,false,.52,'round');
      cyl(2.48,.215,-2.48,.29,.357,0x7c482e,wood,40,.245);
      for(let i=0;i<36;i++)cyl(2.48+.284*cos(tau*i/36),.219,-2.48+.284*sin(tau*i/36),.016,.32,walnut,wood,8);
      cyl(2.48,.412,-2.48,.542,.067,0xc9905e,wood,64,.566);
      // Keep the original prop ranges so a holiday can exchange only these
      // meshes. The table, navigation, camera bounds and ordinary scene stay put.
      if(companion)b.occasionCuts=[b.indices.length];
      books(2.49,.446,-2.22,2,1.13);vase(2.664,.446,-2.598,1.03);cup(2.288,.446,-2.519,rust);
      if(companion)b.occasionCuts.push(b.indices.length);
    });
  });
  // Leave the sightline from the sofa to the screen clear of the outer leaves.
  plant(4.91,0,-4.08,1.45,bone);block(4.91,-4.08,.52,.52,false,2.15);
  lamp(3.546,0,-4.013,1.66,.246);block(3.546,-4.013,.31,.31,false,1.7);
  if(companion)b.occasionCuts.push(b.indices.length);
  plant(.669,0,-1.828,1.06,0x996549);
  if(companion)b.occasionCuts.push(b.indices.length);
  block(.669,-1.828,.414,.414,false,1.65);
  picture(.351,1.6,-.91,PI/2,.964,1.12,companion);
  const navy=0x273043,graphite=0x252536,mist=0xb6ced4;
  const cyan=0x43d4da;
  const {speaker,tower,gamingChair}=Apt.workstation(b);
  // Dining area.
  function chair(x,z,a,id,entrance,view){
    local(x,z,a,()=>{
      const desk=id==='desk';
      if(desk){
        gamingChair();
        block(0,-.034,.467,.558,false,1.19,'chair');
      }else{
        for(const i of pair)for(const j of pair)rod([i*.211,.012,j*.21],[i*.164,.358,j*.159],.019,walnut,wood,8,.026);
        box(0,.368,0,.473,.07,.445,ash,wood,.032);
        box(0,.423,.012,.431,.06,.395,sage,linen,.029);
        for(const i of pair)rod([i*.171,.345,-.188],[i*.21,.853,-.248],.021,walnut,wood,10);
        box(0,.825,-.225,.492,.146,.071,ash,wood,.034);
        block(0,0,.403,.422,false,.898,'chair');
      }
      const [px,,pz]=b.point(0,0,.081);
      seat(id,desk?'游戏椅':'餐椅',px,pz,entrance,.45,view,{
        face:Math.atan2(b.frame[8],b.frame[10]),stand:desk?.586:.738,range:1.01,side:.94
      });
    });
  }
  // Keep both aisles open and leave room for the knees under the tabletop.
  const dx=3.69,dz=.65;
  cyl(dx,.735,dz,.596,.074,ash,wood,52);cyl(dx,.365,dz,.21,.7,walnut,wood,32,.143);
  block(dx,dz,1.145,1.145,false,.78,'round');
  for(const i of pair){
    const j=i;
    const a=Math.atan2(-i*.77,-j*.635),entrance=Math.atan2(i*.64,-j*.77);
    chair(dx+.77*i,dz+.635*j,a,'dining'+(i<0?'W':'E')+(j<0?'N':'S'),
      entrance,[Math.atan2((i<0?.488:.37)*i,-j),.31,1.96]);
    if(companion){
      // Cork-backed linen mats take the place of the display plates when
      // the kitchen serves real crockery. Leave both place settings alike.
      local(dx-.393*sin(a),dz-.393*cos(a),a,()=>{
        cyl(0,.777,0,.148,.009,0x865d3d,wood,56,.152);
        cyl(0,.783,0,.152,.004,0x396e6e,linen,56);
        cyl(0,.785,0,.145,.002,0xf7c370,linen,56);
        cyl(0,.786,0,.141,.002,0xe3ba84,linen,56);
        for(let k=0;k<72;k++){
          const q=k*2*PI/72;
          local(.148*cos(q),.148*sin(q),-q,()=>box(0,.7855,0,.0012,.0008,.006,0xeed8aa));
        }
      });
    }else cyl(dx-.393*sin(a),.78,dz-.393*cos(a),.128,.014,paper,ceramic,24,.14);
  }
  if(companion)b.occasionCuts.push(b.indices.length);
  vase(dx,.775,dz,1.04,rust,1);
  if(companion)b.occasionCuts.push(b.indices.length);
  pendant(dx,dz,2.12,.315);
  picture(5.395,1.644,1.567,-PI/2,1.32,1.25);
  // Galley kitchen and island.
  // End the worktop at the refrigerator. It must not continue through
  // the chilled drawers when the tall door is open.
  // A real opening through both the stone and the cabinet. Leave the
  // complete countertop footprint for walking and camera collisions.
  function surround(x0,x1,z0,z1,y,h,tint,material){
    const strip=(a,b,c,d)=>box((a+b)/2,y,(c+d)/2,b-a,h,d-c,tint,material);
    strip(x0,1.085,z0,z1);strip(1.895,x1,z0,z1);
    strip(1.085,1.895,z0,4.184);strip(1.085,1.895,4.618,z1);
  }
  box(2.431,.38,4.474,3.965,.74,.715,walnut,wood);
  surround(.4485,4.4135,4.1165,4.8315,.831,.162,walnut,wood);
  surround(.441,4.421,4.0585,4.8415,.935,.058,0xe4dcd0,stone);
  block(2.928,4.45,4.974,.783,false,2.6);
  box(2.928,1.376,4.793,4.959,.88,.05,0xb3b9a1,tile);
  for(let i=0;i<7;i++){
    const x=i===6?4.305:.809+i*.615,w=i===6?.207:.599;
    box(x,.488,4.105,w,.77,.04,ash,wood,.009);
    box(x,.819,4.071,Math.min(.266,w*.75),.026,.03,smoke,metal);
    box(x,2.251,4.596,w+.01,1.108,.445,bone,plaster,.012);
    box(x,1.69,4.5,w+.003,.012,.048,0xffcd89,glow);
    b.lamp(x,1.59,4.475,i===6?.16:.42,1.49);
  }
  cameraStop(4.902,4.374,.959,.883);
  if(!companion)box(4.902,1.088,4.41,.959,2.171,.83,0x848484,metal,.046);
  else{
    // A full-depth liner leaves room for the door bins and cold drawers.
    box(4.902,1.088,4.696,.959,2.171,.258,0x848484,metal,.026);
    box(5.131,1.424,4.29,.501,1.462,.589,0x848484,metal,.018);
    box(4.902,.357,4.29,.959,.69,.589,0x848484,metal,.017);
    box(4.902,2.146,4.29,.959,.052,.589,0x848484,metal,.018);
    box(4.441,1.424,4.29,.037,1.444,.589,0x848484,metal,.014);
  }
  for(const s of pair)if(!companion||s>0)box(4.903+s*.235,1.431,3.983,.457,1.451,.068,0xb5b2a9,metal,.022);
  box(4.902,.376,3.976,.933,.605,.077,0xc2beb6,metal,.032);
  box(3.552,.974,4.397,1.041,.033,.568,charcoal,screen);
  for(const i of pair)for(const j of pair)cyl(3.552+i*.248,1,4.399+j*.132,.105,.013,smoke,metal);
  box(3.55,1.674,4.463,1.173,.122,.68,smoke,metal,.018);
  box(3.548,2.24,4.569,1.083,1.061,.547,smoke,metal);
  local(1.49,4.401,0,()=>{
    // Pressed stainless basin. Radii, height and slope run from the
    // sloping floor, around the bottom fillet and over the rolled edge.
    const profile=[
      [.002,.002,.002,.772,0,1],[.333,.137,.016,.776,0,1],
      [.353,.157,.031,.781,-.46,.89],[.37,.174,.043,.794,-.84,.54],
      [.376,.18,.045,.813,-1,.095],[.389,.193,.051,.948,-1,.09],
      [.392,.196,.053,.960,-.82,.57],[.398,.202,.056,.968,-.44,.9],
      [.405,.209,.058,.971,0,1],[.439,.248,.036,.971,0,1],
      [.444,.253,.04,.969,.82,.57],[.445,.254,.041,.963,1,0]
    ];
    for(let j=0;j<profile.length-1;j++){
      const tint=j<2?0x919699:j<5?0x858b8d:j<7?0xbcc2c1:0xd0cfca;
      b.grid(44,1,tint,metal,(u,v)=>{
        const [x,z,r,y,side,up]=profile[j+v];
        const k=Math.round(44*u)%44,q=Math.floor(k/11),a=(q+k%11/10)*PI/2;
        const dx=cos(a),dz=sin(a);
        return [[(q===0||q===3?1:-1)*(x-r)+r*dx,y,(q<2?1:-1)*(z-r)+r*dz],
          unit([side*dx,up,side*dz])];
      });
    }
    cyl(0,.773,0,.069,.006,0xc5c6c0,metal,40);
    cyl(0,.776,0,.059,.002,0x373939,metal,36);
    cyl(0,.777,0,.052,.003,0x999d9c,metal,32);
    for(let k=0;k<12;k++){
      const a=k*PI/6;
      cyl(.039*cos(a),.779,.039*sin(a),.005,.001,0x474a49,metal,8);
    }
    cyl(0,.781,0,.017,.006,0xd4d4cc,metal,20);
    cyl(0,.973,.299,.047,.021,brass,metal,28);
    cyl(0,1.128,.299,.025,.315,brass,metal,28);
    // Sweep the spout through both elbows so there are no pipe ends.
    b.grid(16,21,brass,metal,(u,v)=>{
      const i=Math.round(21*v),end=i>10;
      const a=(end?i-1:i)*PI/20,section=u*tau;
      const r=.043+.019*cos(section);
      return [[.019*sin(section),1.258+r*sin(a),(end?-.015:.256)+r*cos(a)],
        [sin(section),cos(section)*sin(a),cos(section)*cos(a)]];
    });
    cyl(0,1.235,-.058,.021,.058,brass,metal,24);
    cyl(0,1.207,-.058,.018,.008,smoke,metal,24);
    rod([.018,1.06,.299],[.066,1.06,.299],.022,brass,metal,20);
    rod([.06,1.064,.299],[.06,1.155,.259],.008,brass,metal,16);
  });
  plant(2.32,.972,4.59,.37);cup(2.613,.972,4.471);
  local(.32,0,0,()=>{
    box(2.43,.461,2.704,2.461,.91,.772,walnut,wood,.012);
    box(2.43,.944,2.697,2.676,.078,.952,0xf1e5d5,stone,.026);
    block(2.43,2.697,2.676,.952,false,1);
    for(let i=0;i<49;i++)box(1.233+i*.05,.474,2.311,.028,.84,.044,0xb87a47,wood);
    for(const k of pair)pendant(2.43+k*.582,2.697,2.156,.17);
    fruitBowl(2.014,.983,2.619);
    books(3.245,.984,2.71,2,1.25);
  });
  // Entry, shoe storage and a raised timber edge at the end of the genkan.
  function cupboard(x,z,a,w,d,h=2.43,count=3,tint=ash){
    local(x,z,a,()=>{
      block(0,0,w,d,false,h,'closet');
      box(0,h/2,0,w,h,d-.033,walnut,wood);
      const span=w/count;
      for(let j=0;j<count;j++){
        const u=(j+.5)*span-w/2;
        box(u,h/2+.025,d/2-.008,span-.007,h-.056,.043,tint,wood,.007);
        box(u+(j%2?-.39:.39)*span,1.06,d/2+.029,.016,.35,.028,brass,metal,.005);
      }
    });
  }
  box(-.44,.011,3.494,1.38,.022,.067,walnut,wood);
  cameraStop(-.434,4.776,1.133,.139);
  if(!companion){
    box(-.434,1.16,4.796,1.133,2.32,.09,smoke,metal);
    box(-.434,1.133,4.735,1.026,2.259,.05,walnut,wood);
    cyl(-.823,1.071,4.644,.018,.46,brass,metal);
    for(const y of [.87,1.273])rod([-.823,y,4.644],[-.823,y,4.727],.014,brass,metal);
    rod([-.434,1.533,4.715],[-.434,1.533,4.677],.02,brass,metal);
  }
  // Intercom and a small bench beside the shoe cupboard.
  box(.142,1.344,3.012,.08,.257,.165,paper,plaster,.017);
  box(.096,1.381,3.012,.013,.096,.125,smoke,screen);
  cupboard(-2.035,4.19,PI/2,1.216,.41,2.59,3,bone);
  box(-1.456,.22,4.594,.742,.436,.397,ash,wood,.012);
  box(-1.456,.47,4.594,.742,.089,.397,sage,linen,.041);
  block(-1.456,4.594,.742,.397,false,.52);
  slippers();
  picture(-1.437,1.421,4.785,PI,.628,.834);
  // Low linen drawers, lit display shelf and upper storage off the hall.
  cupboard(-5.033,1.813,PI,1.537,.657,.86,3);
  cupboard(-5.033,2.025,PI,1.537,.416,2.59,3,bone);
  box(-5.03,.889,1.66,1.555,.057,.361,bone,stone);
  box(-5.03,2.13,1.648,1.555,.653,.335,ash,wood);
  box(-5.03,1.795,1.588,1.43,.021,.051,0xffe5bd,glow);
  for(const side of pair)b.lamp(-5.03+side*.35,1.71,1.537,.54,1.71);
  vase(-5.446,.922,1.662,1.04,teal,2);books(-4.729,.922,1.662,3);
  picture(-5.789,1.52,.667,PI/2,.925,1.12);
  // The double bed can be approached from either of its long sides.
  function bed(x,z,width,cover){
    local(x,z,PI/2,()=>{
      block(0,0,width+.07,2.19,false,.91,'bed');
      box(0,.178,0,width+.068,.277,2.163,walnut,wood,.048);
      box(0,.587,-1.064,width+.128,1.058,.094,ash,wood,.04);
      seat('master','床沿',x+.107,z+width*.5-.148,0,.46,[1.14,.42,2.27],
        {stand:.546,side:.89,range:1.16,bedX:x,bedZ:z+width*.24,restView:[.57,.674,2.21]});
      seat('windowBed','床沿',x+.107,z-width*.5+.148,PI,.46,[1.94,.45,2.24],
        {stand:.546,side:.89,range:1.16,bedX:x,bedZ:z-width*.24,restView:[2.22,.742,2.18]});
      box(0,.33,0,width,.174,2.082,paper,linen,.078);
      b.padded(33,0,.43,.255,width+.09,.076,1.66,cover,.037);
      b.padded(33,0,.461,-.396,width+.093,.045,.359,paper,.021);
      if(!companion)box(0,.47,.765,width+.103,.014,.35,gold,linen,.006);
      for(const i of pair)b.padded(38,i*width*.24,.481,-.757,.71,.128,.433,bone,.063);
    });
  }
  bed(-4.676,-2.716,1.68,0x79958d);
  box(-4.302,.012,-2.72,2.735,.022,2.899,0xe6d9bd,linen);
  for(const z of [-1.54,-3.91]){
    nightstand(-5.51,z);block(-5.51,z,.524,.484,false,1.08);
  }
  for(const z of [-2.277,-3.151])picture(-5.798,1.751,z,PI/2,.798,.939);
  pendant(-4.218,-2.722,2.411,.295);
  cupboard(-4.793,-.444,PI,1.943,.593,2.61,4,0xc7a581);
  const studio=Apt.gameRoom(b);
  // The low bookcase sits on the back edge of the window seat.
  local(-1.118,-4.228,0,()=>{
    block(0,0,2.258,.826,false,studio.railHeight,'daybed');
    seat('guest','窗边榻',-1.312,-3.987,0,.423,[.177,.185,1.688],{
      stand:.55,side:.94,range:1.15,bedX:-1.071,bedZ:-4.094,
      cushionX:-1.691,cushionZ:-4.119,edgeView:[.343,.291,2.336],
      restView:[.094,.655,2.218]
    });
    box(0,.173,0,2.235,.285,.798,0x493954,wood,.034);
    box(0,.31,0,2.26,.045,.823,0x775969,wood,.018);
    for(const k of [-1,0,1]){
      box(k*.727,.188,.401,.716,.194,.019,studio.drawerColor,wood,.009);
      box(k*.727,.214,.415,.144,.018,.011,brass,metal,.004);
    }
    b.padded(32,0,.382,.014,2.218,.107,.805,0x8a819f,.051);
    box(0,.376,.412,2.132,.008,.008,mist,linen,.004);
    cameraStop(-.968,.068,.43,.54,.973);
    cameraStop(.703,-.289,.753,.24,1.138);
    studio.windowSeat();
  });
  local(-1.783,-.354,0,()=>{
    const width=.5805;
    box(0,.302,0,width,.514,.416,navy,wood,.032);
    block(0,0,width,.416,false,.74,'closet');
    box(0,.574,0,.589,.048,.44,ash,wood,.019);
    // The drawer fronts face into the room (towards the window).
    for(let i=0;i<3;i++){
      const y=.145+.157*i;
      box(0,y,-.21,.535,.146,.023,studio.drawerColor,wood,.009);
      box(0,y+.018,-.228,.108,.015,.018,brass,metal,.005);
    }
    studio.doorGarden();
  });
  // Walnut desk and acoustic slats behind the monitor.
  box(-1.35,.006,-1.83,1.637,.012,1.803,0x464159,linen,.006);
  for(const k of pair)box(-1.35+k*.752,.013,-1.83,.014,.002,1.794,0xb392a8,linen);
  local(-2.078,-1.845,PI/2,()=>{
    box(.09,1.462,-.304,2.486,2.87,.029,navy,plaster);
    for(let i=0;i<37;i++)box(-1.071+i*.065,1.438,-.277,.033,2.852,.034,
      i<9||i>28?0x715044:0x414051,wood,.005);
    box(0,.736,0,1.982,.073,.635,0xa9704c,wood,.023);
    box(0,.695,.277,1.905,.022,.033,graphite,metal,.005);
    box(0,.69,.302,1.866,.007,.008,0xffcd99,glow);
    b.lamp(0,.643,.287,.34,1.07);
    studio.consoleShelf();
    block(0,0,1.98,.635,false,1.47);
    chair(.024,.738,PI,'desk',.005,[.515,.259,2.21]);
    // Monitor arm and 24:10 panel. The screen UVs in the room pass
    // use these same centre coordinates and dimensions.
    box(.024,.794,-.172,.291,.033,.164,graphite,metal,.015);
    box(.024,.964,-.196,.046,.366,.043,graphite,metal,.006);
    box(.024,1.122,-.124,1.024,.447,.065,0x171927,metal,.022);
    box(.024,1.124,-.09,.995,.4146,.006,0xffffff,M.arcade);
    box(.024,.907,-.086,.076,.004,.004,cyan,M.indicator);
    box(.024,1.357,-.088,.464,.022,.034,graphite,metal,.01);
    box(.024,1.345,-.077,.424,.005,.012,0xffe7ba,glow);
    b.lamp(.024,1.313,-.05,.35,1.08);
    // Keycaps, wrist rest and mouse.
    box(.021,.776,.144,.768,.007,.313,0x272738,linen,.003);
    box(-.058,.792,.182,.361,.022,.133,graphite,metal,.009);
    for(let j=0;j<5;j++)for(let i=0;i<15;i++){
      if(j===4&&i>3&&i<10)continue;
      if(companion&&Apt.playKeys.some(k=>k.i===i&&k.j===j))continue;
      const space=j===4&&i===3;
      const key=space||i===14||!i&&!j?0xff865f:j===0||i<2?0x7c94ac:0xe7e3dd;
      box(-.219+i*.023+(space?.069:0),.806,.137+j*.023,space?.181:.02,.014,.019,key,0,.003);
    }
    if(!companion){
      box(.19,.784,.191,.072,.008,.103,navy,metal,.004);
      ball(.19,.793,.191,.032,.023,.05,mist,metal);
      box(.19,.815,.173,.005,.005,.021,graphite,metal);
    }
    for(const k of pair)speaker(.024+k*.562,k>0);
    tower();
    // Over-ear headphones on a stand.
    const hx=-.755;
    cyl(hx,.789,.054,.092,.023,graphite,metal);cyl(hx,.911,.054,.009,.251,graphite,metal);
    for(const k of pair){
      ball(hx+k*.088,.93,.054,.031,.059,.048,graphite,metal);
      ball(hx+k*.11,.933,.054,.011,.037,.032,0x8078af,metal);
      ball(hx+k*.064,.933,.054,.017,.052,.042,0x151622,linen);
    }
    const band=t=>[hx+.099*cos(t),.943+.117*sin(t),.054];
    for(let i=0;i<16;i++)rod(band(i*PI/16),band((i+1)*PI/16),.012,0xa198bd,metal,8);
    studio.pinboard();
    cameraStop(.452,-.131,.87,.255,2.47,2.18);
    // Turn the longest leaves away from the shared bedroom wall.
    local(1.269,-.061,-.35*PI,rubberTree);
    block(1.269,-.061,.341,.336,false,1.09);
  });
  cyl(-1.133,2.865,-2.124,.353,.073,navy,metal,48);
  cyl(-1.133,2.825,-2.124,.318,.016,0xffe8da,glow,48);
  b.lamp(-1.133,2.74,-2.124,2.65,5.15);
  // Separate powder / changing room. The washer and linen shelves stay
  // on the dry side of the bathroom door.
  function basin(x,z,w){
    box(x,.452,z,w,.739,.526,ash,wood,.019);
    block(x,z,w,.562,false,1.18,'basin');
    for(const j of pair){
      box(x,.466+j*.174,z-.277,w-.035,.333,.035,0xd0a37a,wood,.01);
      box(x,.565+j*.174,z-.307,w*.42,.017,.03,brass,metal);
    }
    box(x,.844,z,w+.014,.06,.59,paper,stone,.014);
    cyl(x,.919,z-.043,.161,.094,paper,ceramic,36,.201);
    cyl(x,.968,z-.043,.174,.005,0xc1bdb8,ceramic);
    cyl(x,.972,z-.043,.02,.006,smoke,metal);
    cyl(x,.992,z+.184,.021,.26,brass,metal);
    rod([x,1.121,z+.184],[x,1.121,z+.014],.018,brass,metal);
    cyl(x,1.103,z+.014,.019,.053,brass,metal);
    cameraStop(x,z+.22,w,.095,2.17,1.10);
    box(x,1.633,z+.236,w-.012,1.04,.049,walnut,wood,.02);
    box(x,1.633,z+.207,w-.068,.981,.017,0x889da1,screen);
    for(const i of pair){
      box(x+i*(w/2-.046),1.633,z+.185,.026,.968,.027,0xffe5c3,glow);
      b.lamp(x+i*(w/2-.046),1.633,z+.113,.64,2.4);
    }
  }
  basin(-3.59,4.538,.857);
  plant(-3.898,.88,4.604,.232,teal);
  box(-2.769,.488,4.466,.686,.965,.679,0xf3f1e8,ceramic,.044);
  block(-2.769,4.466,.691,.74,false,1,'washer');
  // Front-loading machine, brushed bezel, recessed black glass and controls.
  for(const [z,r,c,m] of [[4.148,.265,0x9e9b96,metal],[4.113,.232,charcoal,screen],[4.088,.179,ink,screen]])
    rod([-2.769,.449,z],[-2.769,.449,z-.038],r,c,m,48);
  box(-2.769,.838,4.119,.614,.131,.026,bone,ceramic,.012);
  box(-2.607,.838,4.095,.209,.071,.025,ink,screen);
  rod([-2.823,.838,4.121],[-2.823,.838,4.069],.048,smoke,metal,28);
  cameraStop(-2.769,4.659,.725,.36);
  for(const y of [1.365,1.827]){
    box(-2.769,y,4.659,.717,.043,.328,ash,wood);
    for(let i=0;i<3;i++)box(-2.865,y+.064+i*.081,4.677,.415,.081,.288,i===1?sage:paper,linen,.037);
    cyl(-2.549,y+.139,4.655,.067,.227,teal,ceramic);
  }
  box(-3.256,.014,3.642,.985,.013,.526,0xa4b6aa,linen);
  cameraStop(-2.491,2.959,.092,.818);
  rod([-2.501,1.443,2.578],[-2.501,1.443,3.348],.015,brass,metal);
  for(const z of [2.578,3.348])rod([-2.501,1.443,z],[-2.382,1.443,z],.015,brass,metal);
  for(const i of pair)box(-2.507,1.19,2.959+i*.165,.06,.535,.297,i<0?paper:sage,linen,.028);
  // Waterproof wet room with a tub across the far wall and a distinct
  // shower floor, linear drain, adjustable rail, mixer and hand shower.
  box(-5.794,1.459,3.581,.076,2.88,2.412,0x709797,tile);
  box(-4.982,1.46,4.808,1.637,2.88,.059,0xb2b8ae,stone);
  bathtub(-4.959,4.34);
  block(-4.959,4.34,1.592,.897,false,.64,'tub');
  box(-4.959,.922,4.729,1.241,.068,.131,walnut,wood,.018);
  for(const k of [-1,0,1]){
    const x=-4.64+k*.124;
    cyl(x,1.046,4.712,.046,.184,[teal,bone,rust][k+1],ceramic);
    cyl(x,1.155,4.712,.024,.034,charcoal);
  }
  box(-5.156,.012,3.788,.815,.006,.098,smoke,metal);
  for(let k=0;k<20;k++)box(-5.535+k*.04,.017,3.788,.026,.006,.086,0xaaa89f,metal);
  cameraStop(-5.699,2.768,.08,.46);
  cameraStop(-5.655,3.284,.19,.412);
  cameraStop(-5.383,3.247,.462,.287,3,2.127);
  cyl(-5.637,1.418,3.247,.015,1.535,0xaaa89f,metal);
  for(const y of [.663,2.17])rod([-5.76,y,3.247],[-5.637,y,3.247],.024,smoke,metal);
  rod([-5.637,2.17,3.247],[-5.308,2.17,3.247],.017,smoke,metal);
  cyl(-5.308,2.151,3.247,.142,.043,smoke,metal);
  rod([-5.625,.857,3.081],[-5.625,.857,3.448],.043,0xc6c4bd,metal,24);
  rod([-5.618,1.45,3.18],[-5.56,1.629,3.18],.023,paper,ceramic);
  rod([-5.56,1.629,3.18],[-5.509,1.605,3.18],.06,smoke,metal,24);
  const hose=t=>[-5.616+.178*sin(PI*t),.856+.594*t-.843*sin(PI*t),3.376-.196*t];
  for(let i=0;i<16;i++)rod(hose(i/16),hose((i+1)/16),.011,0xbab8b1,metal,8);
  box(-5.717,1.425,2.773,.035,.876,.455,0x95acb0,screen,.016);
  // Independent WC opening onto the entrance hall, with a compact hand basin.
  box(-1.726,1.46,3.404,1.047,2.894,.047,0xa6b7ad,plaster);
  toilet(-1.726,3.014);
  block(-1.726,3.053,.466,.724,false,.964,'wc');
  seat('wc','马桶盖',-1.726,2.935,PI,.475,[PI-.139,.24,1.55],{side:.43});
  cameraStop(-1.726,3.254,1.043,.38);
  box(-1.726,2.143,3.254,1.043,.623,.298,bone,wood);
  box(-1.726,1.821,3.236,1.044,.042,.347,walnut,wood);
  rod([-2.249,.77,2.421],[-2.13,.77,2.421],.008,brass,metal);
  rod([-2.13,.77,2.422],[-2.13,.77,2.575],.068,paper,linen,28);
  box(-2.179,.853,2.501,.151,.019,.182,ash,wood);
  picture(-1.727,1.524,1.504,0,.614,.791);
  for(const [x,z] of [[-.46,3.76],[-.46,.61],[2.9,-2.011],[-2.76,.61],[-5.063,.61],
    [-3.29,2.54],[-5.05,3.69],[-1.72,2.47],[3.641,4.02]]){
    b.lamp(x,2.775,z,2.46,5.2);
    cyl(x,2.924,z,.103,.028,smoke,metal);cyl(x,2.906,z,.082,.012,0xffe4b9,glow);
  }
  return b;
};
