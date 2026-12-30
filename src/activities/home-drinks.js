'use strict';
// A little espresso unit against the end of the island. The machine, the
// flow and both hands agree on one world-space position for the mug.
(()=>{
  const {sin,cos,PI,rotation,transform,add,sub,times,clamp,material:M}=Apt;
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const rise=(t,a,b)=>smooth((t-a)/(b-a));
  const wave=(t,a,b,d,e)=>rise(t,a,b)*(1-rise(t,d,e));
  Apt.brewStation={x:2.848,z:1.871,yaw:0};
  Apt.coffeePoint=[2.939,1.08,2.311];
  Apt.brewKey=[2.855,1.265,2.252];
  Apt.hotCup=life=>{
    const coffee=life.scene.pose==='coffee',phase=life.phase;
    const pouring=coffee&&phase==='brew',returning=coffee&&phase==='replace';
    const carry=coffee&&life.carry>.01;
    const t=phase==='finish'?life.gestureStart:life.age;
    const period=coffee?21.3:24.6;
    const u=t%period,steady=phase==='stay';
    const sip=steady?wave(u,3.05,4.84,6.49,8.68):0;
    const drink=steady?wave(u,4.69,5.46,5.87,6.93):0;
    // A pause between sips can end while she is still looking into the
    // cup. Carry that gaze into the first part of the set-down gesture.
    const release=phase==='finish'?1-rise(life.age,0,.92):0;
    const seek=wave(u,1.45,2.92,7.95,9.56)*(steady?1:release);
    const blow=steady?wave(u,3.2,3.89,4.18,4.63):0;
    const riseCup=pouring?rise(t,6.78,8.56):returning?1-rise(t,.53,2.27):1;
    const grasp=pouring?rise(t,5.13,6.54):returning?1-rise(t,2.49,3.96):+carry;
    const press=pouring?wave(t,.06,1.38,1.86,3.26):0;
    const flow=pouring?wave(t,1.94,2.33,5.06,5.49):0;
    const sips=Math.floor(t/period)+rise(u,5.51,6.58);
    // The cup on the sill retains its level between visits.
    const level=steady?(coffee?1:life.teaStart??1)*(1-.18*(1-Math.exp(-sips*.24))):life.hotLevel;
    const fill=pouring?rise(t,2.27,5.32):returning?level*(1-rise(t,3.2,4.25)):
      carry||life.scene.pose==='tea'?level:0;
    const angle=-.055*sip-(.443+.98*(1-fill))*drink;
    return {coffee,pouring,returning,carry,u,sip,drink,seek,blow,riseCup,grasp,press,flow,fill,angle};
  };
  Apt.teaThings=build=>{
    const cream=0xf2e8d8,body=0x346264,charcoal=0x27212a,brass=0xdba363,steel=0xafb6b2;
    const {ceramic,metal}=M;
    build('coffeeMaker',b=>{
      const [x,,z]=Apt.coffeePoint;
      b.local(x,z,0,()=>{
        b.box(0,1,.109,.269,.033,.358,body,metal,.014);
        b.box(0,1.128,.194,.256,.255,.186,cream,ceramic,.023);
        b.box(0,1.1165,.099,.222,.202,.015,charcoal,metal,.004);
        b.box(0,1.265,.113,.277,.119,.329,body,metal,.022);
        b.box(0,1.307,.111,.281,.022,.337,brass,metal,.01);
        b.box(0,1.322,.112,.28,.018,.336,cream,ceramic,.009);
        b.box(.019,1.016,.008,.216,.01,.139,charcoal,metal,.004);
        for(let j=0;j<12;j++)b.box(.107-j*.016,1.02,.008,.011,.004,.128,steel,metal,.002);
        b.cyl(0,1.201,0,.057,.026,steel,metal,30,.047);
        b.cyl(0,1.178,0,.018,.027,charcoal,metal,24);
        b.cyl(0,1.166,0,.012,.008,brass,metal,18);
        b.rod([0,1.263,-.047],[0,1.263,-.061],.037,steel,metal,30);
        b.rod([0,1.263,-.061],[0,1.263,-.064],.031,cream,ceramic,30);
        b.rod([0,1.263,-.065],[.012,1.281,-.065],.0017,charcoal,metal);
        b.rod([.096,1.273,-.048],[.096,1.274,-.066],.013,brass,metal,24);
        b.rod([-.084,1.265,-.045],[-.084,1.265,-.057],.019,steel,metal,22);
        for(const i of [-1,1])b.cyl(.063*i,1.354,.159,.054,.053,cream,ceramic,26);
      });
    });
    build('brewButton',b=>{
      b.rod([0,0,.006],[0,0,-.004],.014,body,metal,18);
      b.rod([0,0,-.004],[0,0,-.005],.006,0x8de3cd,M.indicator,16);
    });
    build('stream',b=>b.cyl(0,.5,0,.0024,1,0xb56b33,metal,12,.003));
    for(const tea of [true,false]){
      const id=tea?'porcelain':'mocha';
      build(id,b=>{
        const glaze=tea?0x6a9592:0xe9d7bb;
        b.rod([0,-.057,0],[0,.056,0],.037,glaze,ceramic,40,.043,false);
        b.cyl(0,-.057,0,.037,.002,glaze,ceramic,40);
        b.rod([0,.056,0],[0,-.049,0],.0387,cream,ceramic,40,.0336,false);
        b.cyl(0,-.049,0,.034,.002,cream,ceramic,32);
        b.grid(40,8,cream,ceramic,(u,v)=>{
          const a=2*PI*u,s=cos(PI*v),r=.0408+.0022*s;
          return [[r*cos(a),.056+.0021*sin(PI*v),r*sin(a)],[s*cos(a),sin(PI*v),s*sin(a)]];
        });
        for(const [y,r,col] of [[.048,.04295,brass],[-.048,.03787,tea?cream:body]])
          b.rod([0,y-.002,0],[0,y+.002,0],r,col,ceramic,40,r+.00025,false);
        for(let i=0;i<16;i++){
          const a=i*PI/8,x=.0404*cos(a),z=.0404*sin(a);
          b.ball(x,.023+.005*sin(4*a),z,.0032,.0032,.0032,tea?cream:body,0,8);
        }
      });
      build(id+'Fill',b=>{
        b.cyl(0,0,0,.0381,.003,tea?0xb79740:0x743819,ceramic,36);
        if(!tea)for(let j=0;j<9;j++){
          const a=2.31*j;
          b.ball(.029*cos(a),.001,.029*sin(a),.006,.0014,.005,0xd5a467,0,10);
        }
      });
    }
  };
  Apt.pourCoffee=(life,item,show,located)=>{
    const hot=Apt.hotCup(life),[x,y,z]=Apt.coffeePoint;
    show('coffeeMaker',rotation(0));
    const button=located(Apt.brewKey);
    button[14]+=.006*hot.press;
    show('brewButton',button);
    if(!item&&!hot.carry)show('mocha',located([x,y,z]));
    if(hot.flow>0){
      const stream=located([x,1.163,z]);
      stream[5]=-(.127-.078*hot.fill)*hot.flow;
      show('stream',stream);
    }
  };
  Apt.cupFill=(id,m,life,show)=>{
    const hot=Apt.hotCup(life);
    if(hot.fill<=.01||id==='mocha'&&!hot.coffee)return;
    const water=rotation(0);
    water[0]=water[10]=.88+.12*hot.fill;
    // Keep the free surface almost horizontal below the low edge as the
    // cup is tilted. The glaze conceals the far side of the liquid.
    const r=times(Apt.pitch(-.96*hot.angle),water);
    r[13]=-.046+.081*hot.fill-.006*hot.drink;
    show(id+'Fill',times(m,r));
  };

  Apt.hotHands=({life,hot,arm,arms,item,k,grip,angles,lerp,localPoint,mouth})=>{
    const {coffee,pouring,returning,sip,drink,riseCup,grasp,press}=hot;
    const breath=life.moment.breath,active=pouring||returning;
    const r=angles(0,hot.angle);
    const from=localPoint(...Apt.coffeePoint);
    const held=coffee?[.032,.291+.006*breath,.241]:[-.047,.433+.004*breath,.202];
    const carry=[.114,.245,.242];
    let center;
    if(active){
      // Draw the cup out from under the spout before lifting. Reverse
      // exactly on the way back so it settles on the drip tray.
      center=lerp(from,carry,riseCup);
      center[2]-=.07*sin(PI*riseCup);
      center[1]+=.058*wave(riseCup,.25,.71,.71,1);
    }else{
      const rim=add(mouth(),[.001,-.004,.007]);
      const tip=sub(rim,transform(r,[0,.056,-.041],0));
      center=lerp(coffee?lerp(carry,held,k):held,tip,sip);
      center[2]+=.035*sin(PI*sip);
      if(!coffee)center[1]+=.012*sin(PI*sip);
      life.mouth=.086*sip+.115*hot.blow;
      life.eyes=.83*drink;
    }
    const cup=item(coffee?'mocha':'porcelain',center,r,coffee?1:grip);
    // The palms stay upright on the sides. The wrists sit lower than
    // the fingertips so the elbows can hang naturally beneath them.
    function holdCup(s){
      const reach=active?grasp:coffee&&s>0?1:k;
      const close=active?rise(grasp,.72,1):coffee&&s>0?1:rise(k,.31,.95);
      // Level the left hand before it slides the cup beneath the spout.
      // The fingertips keep their contacts while the wrist follows the elbow.
      const low=active?1-riseCup:0;
      const wrist=[s*.068,-.031+.004*s+.014*low,-.035-.006*low];
      const dir=[-s*(.264-.038*low),.626-.337*low,.746+.179*low];
      const across=[0,dir[2],-dir[1]];
      const grip=cup(wrist);
      const p=active?lerp([.222,.074,.172],grip,grasp):grip;
      if(active){
        p[0]+=.055*sin(PI*grasp);
        p[1]+=.115*sin(PI*grasp);
        p[2]-=.079*sin(PI*grasp);
      }
      arm(s,p,transform(r,dir,0),[s*.65,-1,-.31],0,.139*(1-close),reach);
      const hand=arms.get(s);
      hand.across=transform(r,across,0);
      if(close>.001)hand.cup={r,wrist,dir,across,close,input:{kind:'mug'},cup:true};
    }
    holdCup(1);
    if(active){
      if(pouring){
        const goal=localPoint(...Apt.brewKey);
        const target=add(goal,[-.036,-.033,-.092+.012*press]);
        const wrist=lerp([-.201,.031,.144],target,press);
        wrist[1]+=.071*sin(PI*press);
        arm(-1,wrist,[.19,.437,.91],[-.813,-1,-.44],0,.053,rise(press,0,.66));
        arms.get(-1).across=[.938,.38,-.41];
        arms.get(-1).switch=true;
      }
    }else holdCup(-1);
  };
  // A short translucent plume, depth-tested against the room and the
  // character. The billows rise vertically even if the mug is tilted.
  Apt.teaSteam=(gl,compile)=>{
    const program=compile(`#version 300 es
      uniform mat4 vp;
      uniform vec3 origin,across;
      out vec2 p;
      void main(){
        p=vec2(float((gl_VertexID&1)*2-1),float(gl_VertexID/2));
        vec3 q=origin+.066*across*p.x+vec3(0.,.169*p.y,0.);
        gl_Position=vp*vec4(q,1.);
      }`,`#version 300 es
      precision highp float;
      uniform vec2 phase;
      in vec2 p;
      out vec4 frag;
      void main(){
        float t=phase.x,y=p.y;
        float plume=0.;
        for(int i=0;i<3;i++){
          float j=float(i);
          float x=.233*(j-1.)+(.045+.112*y)*sin(y*10.-3.*t+j*2.)+.19*y*sin(3.*y-1.54*t+j);
          float d=(p.x-x)/(.085+.23*y);
          plume+=exp(-d*d)*(.57+.39*sin(y*9.-4.2*t+j*2.3));
        }
        float alpha=smoothstep(0.,.117,y)*(1.-smoothstep(.17,.95,y));
        frag=vec4(1.,.96,.87,min(.195,phase.y*plume)*alpha);
      }`);
    return (hero,cam)=>{
      const {life}=hero;
      if(!life)return;
      const cup=life.props.find(p=>p.id==='porcelain'||p.id==='mocha');
      const meal=life.scene.pose==='meal'&&hero.seat?.down>=.68;
      const parked=cup?.id==='porcelain'?0:Apt.traceWarmth?.(life)||0;
      const company=life.scene.pose==='work'&&life.memory?.tea&&life.phase==='stay';
      if(!meal&&!cup&&!parked&&!company)return;
      const hot=cup&&Apt.hotCup(life);
      const age=life.phase==='finish'||life.phase==='rise'?life.mealAge:life.age;
      const cold=meal&&['yogurt','salmon'].includes(life.dish);
      const alpha=meal?(cold?0:.077*(1-rise(age,17,62))):
        hot?hot.fill*.159*(1-hot.sip)*clamp(cup.model[0]**2+cup.model[2]**2):0;
      // Steam from the second cup dissipates independently of the food.
      const spare=(meal||company)&&life.memory?.tea&&Apt.spareTeaPosition ?
        .114*(1-rise(company?life.age:age,13,49)) : 0;
      if(alpha<.003&&spare<.003&&parked<.02)return;
      const at=meal?add(Apt.plate,[.011,.021,.029]):cup&&transform(cup.model,[0,.053,0]);
      gl.useProgram(program);gl.bindVertexArray(null);
      gl.uniformMatrix4fv(loc(program,'vp'),false,cam.vp);
      gl.uniform3f(loc(program,'across'),cam.view[0],cam.view[4],cam.view[8]);
      gl.depthRange(0,.92);gl.depthMask(false);gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      function billow(origin,strength,offset){
        if(strength<.003)return;
        gl.uniform3fv(loc(program,'origin'),origin);
        gl.uniform2f(loc(program,'phase'),(life.seconds+offset)%320,strength);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }
      billow(at,alpha,0);
      billow(Apt.spareTeaPosition,spare,2.56);
      if(parked&&Apt.traceLanding)billow(transform(Apt.traceLanding({kind:'tea'}),[0,.053,0]),.159*parked,0);
      gl.disable(gl.BLEND);gl.depthMask(true);gl.depthRange(0,1);
    };
  };
})();
