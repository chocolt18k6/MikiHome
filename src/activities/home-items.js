'use strict';
// A little original cartoon for the TV. Draw on a small off-screen canvas
// at animation cadence, independent of the display's refresh rate.
Apt.cartoon=()=>{
  const sheet=document.createElement('canvas');
  sheet.width=640;sheet.height=360;
  const ctx=sheet.getContext('2d');
  function oval(x,y,w,h,fill,angle=0){
    ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,Math.PI*2);ctx.fill();
  }
  function poly(points,fill){
    ctx.fillStyle=fill;ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.closePath();ctx.fill();
  }
  let frame=-1;
  return (seconds,moment,reset=false)=>{
    const next=Math.floor(seconds*15);
    if(!reset&&next===frame)return null;
    frame=next;
    const t=frame/15;
    const cue=moment?.name==='film'?moment.u:-1;
    const [planeX,y,tilt]=Apt.paperPlane(t,cue);
    const sky=ctx.createLinearGradient(0,0,0,332);
    const sunset=.5+.5*Math.cos(t*.167);
    const blend=(a,b)=>'rgb('+a.map((x,i)=>Math.round(x+(b[i]-x)*sunset)).join(',')+')';
    sky.addColorStop(0,blend([49,127,195],[97,87,139]));
    sky.addColorStop(1,blend([254,226,179],[255,176,140]));
    ctx.fillStyle=sky;ctx.fillRect(0,0,640,360);
    oval(477,96,56,56,'#fff2c1');
    for(let i=0;i<8;i++){
      const x=795-(i*189+t*18)%930,h=39+i*29%160;
      oval(x,h,76,17,'#fff2dd9e');oval(x+16,h-14,29,20,'#fff2ddab');
    }
    for(let l=0;l<3;l++){
      for(let i=0;i<11;i++){
        const x=819-(t*(16+33*l)+i*117)%1287;
        const bottom=288+53*l+36*Math.sin(6.26*i+l*3.16);
        oval(x,bottom,145,92+24*Math.sin(i*7),['#816e9e','#525789','#303c69'][l]);
        if(l===1){
          const h=bottom-97-23*Math.sin(i*7);
          ctx.fillStyle='#403350';ctx.fillRect(x,h-38,38,62);
          poly([[x-6,h-37],[x+17,h-65],[x+44,h-37]],'#91465b');
          ctx.fillStyle='#ffeaa2';ctx.fillRect(x+7,h-24,9,11);ctx.fillRect(x+23,h-24,8,11);
        }
      }
    }
    ctx.save();ctx.translate(planeX,y);ctx.rotate(tilt);
    // A tiny ginger cat and its paper plane.
    const ink='#392844',apricot='#ed9151',white='#fff0d1';
    poly([[-47,-11],[-147,-38-16*Math.sin(4*t)],[-124,-17],[-176,-6],[-38,5]],'#c0395c');
    oval(-28,-9,39,35,ink);oval(-28,-10,35,31,apricot);
    poly([[-59,-43],[-67,-97],[-23,-73],[10,-72],[42,-93],[47,-41]],ink);
    poly([[-54,-43],[-60,-87],[-14,-60],[8,-60],[37,-85],[42,-42]],apricot);
    oval(-5,-43,53,42,ink);oval(-5,-44,49,39,apricot);
    oval(9,-33,29,21,white);
    for(const x of [-16,28]){
      oval(x,-50,5,Math.sin(t*4)>.98?1:8,ink);
      oval(x+2,-53,1.8,2.4,'#fff7de');
    }
    poly([[4,-40],[16,-40],[9,-33]],ink);
    poly([[-151,-1],[196,-12],[-46,87],[-47,34]],ink);
    poly([[-134,3],[178,-7],[-44,34]],white);
    poly([[-42,39],[172,-4],[-42,79]],'#b6c5eb');
    poly([[-31,43],[188,-8],[64,62]],'#fff8e3');
    for(const x of [-19,29])oval(x,-1,13,9,white);
    ctx.restore();
    return sheet;
  };
};

// In utensil space the grip is centred on z = -.018 and the very
// front of the lip is at .117. The meal rig targets these two points.
Apt.spoonMesh=b=>{
  const {cos,sin,PI,unit,material:{flatware}}=Apt;
  const silver=0xd8d5ca;
  // Pressed oval bowl, deeper towards the broad end, and a rolled rim.
  // Run the radius back inwards for the underside of the same shell.
  const bowl=[[0,-.0058],[.26,-.00528],[.51,-.00384],[.72,-.00170],
    [.88,.00076],[.971,.00264],[.988,.00291],[.999,.00278],[1,.00218],
    [.91,.00003],[.743,-.00283],[.52,-.00497],[.27,-.00645],[0,-.00696]];
  b.grid(40,bowl.length-1,silver,flatware,(u,v)=>{
    const j=Math.round(v*(bowl.length-1)),[r,y]=bowl[j];
    const [a,before]=bowl[Math.max(0,j-1)],[d,after]=bowl[Math.min(bowl.length-1,j+1)];
    const x=cos(2*PI*u),z=sin(2*PI*u),taper=1+.145*r*z;
    const dy=r?after-before:0;
    const normal=unit([-dy*x/(.0207*taper),d-a,
      dy*(.145*r*x*x/taper-z)/.032]);
    return [[.0207*r*x*taper,y,.085+.032*r*z],normal];
  });
  // A gently crowned, flattened handle with a flared, rounded end.
  // Keep the working thickness under the thumb and taper into the neck.
  const shaft=[[-.064,.0001,.0001,0],[-.063,.004,.00185,0],[-.061,.0061,.00252,0],
    [-.057,.007,.00285,0],[-.044,.0065,.00285,0],[-.018,.00546,.0028,0],
    [.012,.00437,.00238,0],[.034,.00342,.00192,.0003],[.047,.00318,.0017,.0015],
    [.054,.00474,.00149,.0019],[.056,.00542,.00123,.0008],[.06,.004,.00065,-.0014]];
  b.grid(16,shaft.length-1,0xe1ba83,flatware,(u,v)=>{
    const j=Math.round(v*(shaft.length-1)),[z,w,h,y]=shaft[j];
    const a=shaft[Math.max(0,j-1)],d=shaft[Math.min(shaft.length-1,j+1)];
    const x=cos(2*PI*u),t=sin(2*PI*u),nx=x*h,ny=t*w;
    const nz=-(nx*x*(d[1]-a[1])+ny*(d[3]-a[3]+t*(d[2]-a[2])))/(d[0]-a[0]);
    return [[x*w,y+t*h,z],unit([nx,ny,nz])];
  });
};
Apt.homeItems=(gl,program,bind)=>{
  const {Batch,PI,unit,sin,cos,rotation,times,material:M}=Apt;
  const {wood,linen,metal,ceramic,indicator}=M;
  const parts={};
  function build(id,draw){
    const b=new Batch();
    draw(b);
    parts[id]=id==='pillow'?Apt.pillowMesh(b,gl):b.upload(gl);
  }
  const milk=0xfff0d8,ink=0x292435,steel=0xdedada,brass=0xe8b776;
  build('curtain',b=>{
    b.grid(144,14,0xc2b2a0,linen,(u,v)=>{
      const pattern=u*27*PI+v*.51;
      return [[u,.095+2.639*v+.012*sin(pattern+2.2),.058*sin(pattern)+.009*cos(v*PI)],
        unit([-cos(pattern)*2.62,0,1])];
    });
  });
  build('duvet',b=>{
    // UVs stay material coordinates as the hem unrolls. The vertex
    // shader samples the body envelope at its actual position on the bed.
    function field(start,end,tone){
      b.grid(Math.max(4,Math.round((end-start)*85)),92,tone,40,(a,v)=>
        [[start+(end-start)*a,0,v],[0,1,0]]);
    }
    field(0,.159,0x77958c);field(.159,.174,0xd1b57f);
    field(.174,.886,0x7f9d94);field(.886,.894,0x526c65);
    field(.894,.985,0xffedd5);field(.985,1,0xdbccb3);
    field(1,1.052,0xcbbca4);
  });
  build('entry',b=>{
    b.box(-.515,1.142,0,1.044,2.278,.068,0x7c4e37,wood,.019);
    b.box(-.514,1.143,-.035,.928,2.15,.021,0x855637,wood,.01);
    b.cyl(-.886,1.071,-.102,.018,.46,brass,metal);
    for(const y of [.87,1.273])b.rod([-.886,y,-.10],[-.886,y,-.03],.014,brass,metal);
    b.rod([-.519,1.533,-.049],[-.519,1.533,-.065],.021,brass,metal);
  });
  const shelves=Apt.stockShelves(gl);
  build('bin',Apt.doorBins);
  build('fridge',b=>{
    b.box(.228,1.431,0,.457,1.451,.068,0xb5b2a9,metal,.022);
    b.box(.23,1.422,.036,.405,1.369,.012,0xdbe1dc,ceramic,.005);
    b.box(.423,1.428,-.036,.012,1.32,.009,0x90928f,metal);
    b.rod([.407,1.06,-.067],[.407,1.477,-.067],.01,steel,metal,12);
    for(const y of [1.075,1.461])b.rod([.407,y,-.067],[.407,y,-.035],.01,steel,metal,12);
  });
  build('tv',b=>b.box(.505,1.18,-3.49,.005,.849,1.528,ink,21));
  Apt.buildLaptop?.(build);
  Apt.mealParts(build);
  Apt.softThings(build);
  Apt.teaThings(build);
  Apt.snackThings(build);
  build('cup',b=>{
    const glaze=0x81b7b2;
    b.rod([0,-.069,0],[0,.067,0],.037,glaze,ceramic,28,.043,false);
    b.cyl(0,-.068,0,.037,.002,glaze,ceramic,28);
    b.grid(28,5,glaze,ceramic,(u,v)=>{
      const x=cos(2*PI*u),z=-sin(2*PI*u),k=cos(PI*v),h=sin(PI*v);
      const r=.041+.002*k;
      return [[r*x,.067+.002*h,r*z],[x*k,h,z*k]];
    });
    b.rod([0,.067,0],[0,.051,0],.039,0xa6ccc7,ceramic,28,.0383,false);
    b.cyl(0,.053,0,.0386,.002,0x945630,0,28);
  });
  function bookSide(b,side){
    b.box(side*.079,0,0,.157,.219,.017,0xfff1cd,0,.003);
    b.box(side*.081,0,.01,.162,.227,.005,0x36747a,linen,.002);
    b.box(side*.081,.03,.013,.106,.099,.001,0xedcd91,0);
    b.box(side*.081,.037,.014,.099,.078,.001,0x447a7e,0);
    b.box(side*.081,-.063,.014,.081,.005,.001,0xf2d695,0);
    for(let j=0;j<15;j++)b.box(side*.079,.087-j*.012,-.009,.117-.018*(j%4),.002,.001,0x92765d,0);
  }
  build('book',b=>{
    for(const side of [-1,1])b.local(0,0,side*-.26,()=>bookSide(b,side));
    b.box(0,0,.009,.019,.226,.014,0x204950,linen,.004);
    if(!Apt.drawBookBoard)b.box(.016,-.095,-.011,.009,.071,.002,0xac4d41,0);
  });
  // Divide the moving leaf into short strips in arc-length coordinates.
  // The same deformation carries the writing on both faces.
  const strips=12,span=.149/strips;
  for(let i=0;i<strips;i++)build('paper'+i,b=>{
    b.box(span/2,0,0,span+.00008,.211,.0014,milk,0);
    for(let j=0;j<12;j++){
      const half=.0565-.005*(j%3);
      const x0=Math.max(.071-half-i*span,0),x1=Math.min(.071+half-i*span,span);
      if(x1<=x0)continue;
      for(const side of [-1,1])b.box((x0+x1)/2,.081-j*.014,side*.00087,x1-x0,.0019,.00049,0x63514b,0);
    }
  });
  build('remote',b=>{
    b.box(0,0,0,.039,.017,.145,ink,metal,.007);
    b.cyl(-.008,.009,.038,.008,.002,0xe28665,0,16);
    b.cyl(0,.009,.014,.013,.003,0xe7dcd7,0,20);
    b.cyl(0,.011,.014,.006,.003,ink,0,16);
    for(let j=0;j<3;j++)b.box(0,.009,-.008-j*.014,.027,.004,.006,steel,0,.002);
  });
  build('phone',Apt.phoneMesh);
  function button(b,x,y,z,c=ink,r=.006){
    b.rod([x,y,z],[x,y,z-.006],r,c,metal,14);
  }
  build('stick',b=>{
    b.rod([0,0,.012],[0,0,.003],.0049,0x514b5d,metal,16);
    b.rod([0,0,.004],[0,0,.0006],.0107,ink,metal,24);
    b.rod([0,0,.001],[0,0,0],.0083,0x484356,0,22);
  });
  for(const [id,tone] of [['action',0xcc556b],['button',0x373349]]){
    build(id,b=>b.rod([0,0,.007],[0,0,0],.0038,tone,metal,16));
  }
  build('console',b=>{
    b.box(0,0,0,.179,.105,.017,ink,metal,.007);
    b.box(0,0,-.009,.157,.084,.003,0x83e7ea,23);
    for(const side of [-1,1]){
      const x=side*.105;
      b.box(x,0,0,.038,.105,.024,side===1?0x48b5c7:0xef665a,metal,.011);
      if(side<0)button(b,x,-.018,-.012,ink,.01);
      else for(let j=0;j<4;j++)button(b,x+.009*sin(j*PI*.5),-.017+.009*cos(j*PI*.5),-.012,ink,.0037);
      b.rod([x,.018*side,-.011],[x,.018*side,-.013],.0125,ink,metal,18);
      b.box(x,.047,0,.023,.01,.025,ink,metal,.004);
    }
  });
  build('pad',b=>{
    b.box(0,.009,0,.127,.057,.046,ink,metal,.021);
    b.box(0,.014,-.025,.05,.028,.002,0x777084,metal,.001);
    b.box(0,.036,-.011,.034,.003,.002,0x5cdbff,indicator);
    for(const side of [-1,1]){
      b.ball(.059*side,-.01,0,.023,.053,.03,0xe9e9ef,metal,22);
      button(b,.046*side,-.009,-.021,ink,.014);
      b.rod([.059*side,.014,-.013],[.059*side,.014,-.027],.015,0xc5c4ce,metal,20);
    }
    button(b,-.046,-.009,-.027,ink,.011);
    b.box(.059,.014,-.029,.023,.008,.006,ink,metal,.002);
    b.box(.059,.014,-.029,.008,.023,.006,ink,metal,.002);
  });
  build('key',b=>b.box(0,0,0,.02,.014,.019,0xe7e3dd,0,.003));
  build('space',b=>b.box(0,0,0,.181,.014,.019,0xff865f,0,.003));
  build('mouse',b=>{
    b.box(0,-.009,0,.063,.008,.094,0x242135,metal,.004);
    b.ball(0,-.002,-.002,.032,.023,.051,0x90a2ba,metal,24);
    b.box(0,.018,.021,.005,.006,.021,ink,metal,.002);
  });
  build('click',b=>b.box(0,0,0,.017,.006,.023,0xb4c0cf,metal,.002));
  build('can',b=>{
    b.cyl(0,0,0,.033,.128,0x31a9bf,29,36);
    for(const k of [-1,1]){
      b.cyl(0,.064*k,0,.032,.006,steel,metal,26);
      b.cyl(0,.055*k,0,.0335,.004,milk,metal,26);
    }
    b.ball(0,.067,.014,.01,.0012,.007,0x899eaa,metal,12);
    b.cyl(0,.068,0,.003,.004,steel,metal,12);
  });
  build('canMouth',b=>b.ball(0,.0678,.014,.01,.0012,.007,ink,metal,12));
  build('canTab',b=>{
    b.box(0,0,-.004,.012,.0024,.01,0x8299a8,metal,.001);
    b.cyl(0,.001,0,.0024,.0014,steel,metal,12);
    const ring=a=>[.0068*Math.cos(a),0,-.014+.0075*Math.sin(a)];
    for(let i=0;i<12;i++)
      b.rod(ring(i*PI/6),ring((i+1)*PI/6),.00178,0x687887,metal,7);
  });
  build('spoon',Apt.spoonMesh);
  Apt.buildContinuity?.(build,bookSide);
  Apt.tidyThings?.(build);
  Apt.buildRoller(build);
  Apt.buildSouvenirs?.(build);
  Apt.buildMemories?.(build);
  const broadcast=tex(),gameScreen=Apt.monitor(),cartoon=Apt.television();
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
  const magnets=Apt.tripMagnets?.(gl);
  let notebook,writing=false;
  const moving=loc(program,'movable'),matrix=loc(program,'itemMatrix');
  function update(hero){
    const {life,game}=hero;
    const work=life.controls?.laptop;
    const video=work?(notebook??=Apt.studyScreen())(life.controls,!writing):life.screen==='film'?cartoon(life):
      game.active&&life.scene.spot!=='desk'?gameScreen(game):null;
    writing=!!work;
    bind(program,'broadcast',7,broadcast);
    if(video){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
  }
  function draw(hero){
    const {life}=hero;
    bind(program,'broadcast',7,broadcast);
    gl.uniform1i(moving,1);
    function show(id,m,resting=false){
      if(id==='recycledCan')return show('can',m,true);
      if(id==='tidyBook'||id==='traceBook')return Apt.showTraceBook(hero,show,located,m);
      if(id==='pillow'&&Apt.tracePillow)m=Apt.tracePillow(life,m);
      gl.uniformMatrix4fv(matrix,false,m);
      if(id==='pillow')parts[id](life.hugging?life.embrace:null);
      else if(id==='porcelain'&&Apt.brought?.(life,'cup'))parts.glazed();
      else parts[id]();
      if(!resting&&!life.task&&(id==='mocha'||id==='porcelain'))Apt.cupFill(id,m,life,show);
      if(id==='can'){
        const tab=resting||life.openCan?{open:1,ring:.094}:Apt.sodaOpening(life);
        if(tab?.open>.48)show('canMouth',m);
        const lift=Apt.pitch(tab?.ring||0);
        lift[13]=.069;
        show('canTab',times(m,lift));
      }
    }
    const ident=rotation(0);
    Apt.pourCoffee(life,life.props.find(p=>p.id==='mocha'),show,located);
    show('entry',rotation(1.436*life.entry,.082,4.759));
    const door=rotation(1.518*life.fridge,4.439,3.983);
    show('fridge',door);
    magnets?.(life.travel);
    if(life.fridge>0){
      shelves(life.pantryDish,matrix);
      show('bin',door);
    }
    if(life.fridge>0&&!life.props.some(p=>p.id==='can')){
      const can=rotation(0,Apt.coldCan[0],Apt.coldCan[2]);
      can[13]=Apt.coldCan[1];
      show('can',can);
    }
    if(life.screen&&life.scene.spot==='sofa')show('tv',ident);
    if(life.scene.pose==='meal'&&hero.seat?.down>.62){
      gl.uniform4fv(loc(program,'portion'),Apt.mealPortion(life).marks);
      show('dish-'+(life.bakery?'bakery':life.dish),ident);
      show('cup',located(Apt.mealCup(life).at));
    }
    if(!life.props.some(p=>p.id==='pillow'))show('pillow',Apt.pillowIdle());
    const covered=life.scene.id==='sleep'?life.weight:0;
    gl.uniform3f(loc(program,'clothPull'),covered,.0033*sin(life.seconds*1.58),life.outfit==='classic'?.016:0);
    const folding=life.scene.id==='sleep'&&life.phase==='finish';
    const fold=folding?(.72+.25*cos(life.seconds*.113))*(1-covered):Apt.traceRelax?.(life,'quilt')||0;
    gl.uniform1f(loc(program,'quiltFold'),fold);
    const bedding=loc(program,'bedding');
    gl.uniform1i(bedding,Apt.linenPattern?.[life.memory?.season]||0);
    show('duvet',ident);
    gl.uniform1i(bedding,0);
    if(life.blackout>.001)for(const side of [-1,1]){
      const m=rotation(0,-4.185+side*1.542,-4.681);
      m[0]=-side*(.103+1.448*life.blackout);
      show('curtain',m);
    }
    function located(v,angle=0){
      const m=rotation(angle,v[0],v[2]);m[13]=v[1];return m;
    }
    Apt.drawLaptop?.(hero,show,located);
    const input=life.controls,pc=input?.kind==='pc'&&!input.laptop;
    gl.uniform2f(loc(program,'handset'),((input?.scroll||0)%4)*1.5,Math.floor(life.minute));
    Apt.playKeys.forEach(({x,z,j},i)=>{
      show(j===4?'space':'key',located([-2.078+z,.806-(pc?.0032*input.press[i]:0),-1.845-x],PI/2));
    });
    const mouse=located(pc?input.mouse:Apt.playMouse,-PI/2);
    show('mouse',mouse);
    for(let i=0;i<2;i++){
      const y=.019-(pc?.0024*input.clicks[i]:0);
      show('click',times(mouse,located([i?-.011:.011,y,.023])));
    }
    if(!life.hidden)for(const {id,model,curl} of life.props){
      if(id==='page'){
        let a=[0,0,0];
        for(let i=0;i<strips;i++){
          const b=Apt.leafEdge(curl,(i+1)/strips);
          const arc=rotation(Math.atan2(a[2]-b[2],b[0]-a[0]),a[0],a[2]);
          show('paper'+i,times(model,arc));
          a=b;
        }
        continue;
      }
      if(id==='headset'){Apt.showHeadset(model,life,show);continue}
      show(id==='bite'?'bite-'+life.dish:id,model);
      if(input?.buttons&&id===input.kind){
        show('stick',times(model,located(input.stick)));
        input.buttons.forEach(([x,y,z],i)=>{
          show(i===2?'action':'button',times(model,located([x,y,z+.0021*input.presses[i]])));
        });
      }
    }
    Apt.drawContinuity?.(hero,show,located);
    Apt.drawTidy?.(hero,show,located);
    Apt.showRoller(life,show,located);
    Apt.drawSouvenirs?.(hero,show,located);
    Apt.drawMemories?.(hero,show,located);
    gl.uniform1i(moving,0);
  }
  return {update,draw,bindScreen:()=>bind(program,'broadcast',7,broadcast)};
};
