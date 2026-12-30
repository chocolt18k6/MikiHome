'use strict';
// 冰上的小星星 · Missed edge, second try, single rotation and a finish.
Apt.rinkFilm=pen=>{
  const {PI,sin,cos,clamp,mix}=Apt;
  const {c,ink,path,poly,oval,rect,fade,glow,at,alpha,star,step,pulse,rand,loop,reel,
    rod,arm,hand,between,hinge,ray,hair,face,mote}=Apt.cels(pen);
  const white='#fffafd',sky='#47cfe7',snow='#c7f8ff',blue='#295998',aqua='#2486b3',leg='#483263';
  const girl={style:'bun',hair:'#6a3c6b',low:'#392553',light:'#a15c85',iris:'#6781c1',accent:sky,pin:'star'};
  let t;
  const line=(a,b,w,col)=>rod(a,b,w,col,null);
  function hall(d){
    rect(0,0,640,360,fade(0,188,'#30578d','#75bfe0','#fff1cf'));
    const u=loop(d,552);
    for(let j=0;j<16;j++){
      const x=j*92-u-77;
      if(x< -109||x>640)continue;
      rect(x,0,83,147,fade(0,184,'#8ac9ef','#fff4d1'));
      for(let i=0;i<3;i++)rect(x,33+i*45,83,3,'#567cab');
      rect(x+40,0,3,158,'#567cab');
      poly([x+52,0,x+74,0,x+24,145,x+2,145],'#ecffff55');
      if(j%3===1){
        poly([x+1,0,x+55,0,x+55,55,x+28,79,x+1,55],j%2?blue:'#9465b2','#fff5d9',2.35);
        star(x+28,31,15,t,white);
      }
    }
    path('M-5 78 Q260 -87 647 43',null,'#466795',8);
    path('M-5 86 Q260 -79 647 51',null,'#dce7ff',3.11);
    rect(0,131,640,30,'#5b719f');
    for(let j=0;j<70;j++){
      const x=loop(10*j-u,695)-19;
      oval(x,138+rand(j)*17,5,9,['#404d73','#823f78','#9fb8ce','#f4b99e'][j%4]);
    }
    rect(0,154,640,38,fade(154,194,'#c1d7eb','#fff2da'));
    rect(0,151,640,4,'#b64466');rect(0,188,640,6,'#fdaf59');
    for(let j=0;j<14;j++){
      const x=loop(79*j-u,1106);
      rect(x,156,2,33,'#a7bed5');
      star(x+42,170,9,t,j%2?'#91b5cf':'#b679a9');
    }
    rect(0,194,640,166,fade(194,360,'#7ab2d6','#d5f0fd','#b2cfee'));
    for(let i=0;i<28;i++){
      const x=loop(92*i-u*.71,2576)-159;
      poly([x,194,x+46,194,x+5,360,x-99,360],'#ffffff21');
    }
    oval(332-.335*d,326,382,78,null,'#568dbc80',5);
    oval(431-.56*d,323,174,33,null,'#eb719349',3);
    glow(493,88,161,'#fffad1b8');
    for(let j=0;j<58;j++){
      const x=loop(rand(j)*890-d*1.27,890)-120,y=202+rand(j*3.716)*163;
      poly([x,y,x+31,y-6,x+82,y-9],null,'#ffffff82',1);
    }
    mote(t,15,'#fffef9',4);
  }
  function skate(p,a,k=1){
    at(...p,k,a,()=>{
      for(const x of [-7,7])rect(x,-9,2.3,9,ink);
      path('M-12 -1 L14 -1 Q20 -1 22 -6',null,ink,3.3);
      path('M-12 -1 L14 -1 Q20 -1 22 -6',null,'#c0fafc',1.2);
      path('M-9 -7 L-9 -24 L3 -24 L5 -16 Q7 -14 13 -14 Q18 -13 18 -7Z',white,ink,2.2);
      path('M-7 -15 L-6 -10 L15 -9 L-1 -7 L-8 -8Z','#91bbd6');
      for(let i=0;i<3;i++)line([2+i,-21+i*3],[6+i,-23+i*3],1.48,blue);
      line([-8,-23],[3,-23],2.1,sky);
    });
  }
  function iceSpray(x,y,v,k=1){
    if(v<=0)return;
    at(x,y,k,0,()=>{
      for(let i=0;i<27;i++){
        const p=loop(t*2.4+rand(i));
        const a=-p*(31+rand(i+4)*103),b=-74*p*(1-p)*(1+rand(i*3.7))*v;
        const w=Math.min(v,1-p)*3;
        oval(a,b,w*1.3,w,white,null,0,i);
      }
    });
  }
  function curve(x,y,k,end=1){
    at(x,y,k,0,()=>{
      const q=[];
      for(let i=0;i<=26;i++){
        const f=i/26*end;
        q.push(-378*f,37*sin(f*PI*1.4)-24*f);
      }
      poly(q,null,'#94b6d7',3.4);
      poly(q,null,white,1.66);
    });
  }
  // The weight-bearing blade stays at the local origin. Raise the pelvis
  // from the bent knee and move the whole rig on a parabola in flight.
  function skater(x,y,k,o={}){
    const {speed=0,spiral=0,hop=0,spin=0,crunch=0,fall=0,turn=.3,enclose=0,
      bow=0,smile=.62,focus=0,handsUp=0,joy=0,stroke=0,lost=0}=o;
    const air=89*hop;
    const rotation=cos(turn),side=sin(turn),rear=rotation<-.09;
    const dx=11*speed+16*crunch-33*fall+3*side;
    const high=-92+20*crunch+69*fall+6*spiral;
    const hips=[dx,high],base=[0,0];
    const balance=.205*speed+.631*spiral+.26*crunch-.53*fall+.838*bow;
    const spine=ray(hips,50,balance-PI/2);
    const headAt=ray(spine,33,balance*.46-PI/2);
    const free=[-18-43*stroke-56*spiral-5*crunch+36*fall+28*enclose+33*spin*side,
      -9*stroke-84*spiral-41*enclose-14*spin-3*crunch+5*fall];
    if(fall>.01){
      free[0]=mix(free[0],44,fall);free[1]=mix(free[1],1,fall);
    }
    const legAt=(s,p,a)=>{
      const above=[hips[0]+s*rotation*8,hips[1]];
      const ankle=[p[0]+16*sin(a),p[1]-16*cos(a)];
      const knee=hinge(above,ankle,40,38,-1);
      rod(above,knee,14,leg);rod(knee,ankle,11,leg);
      rod(between(knee,ankle,.124),between(knee,ankle,.773),4,'#76568e',null);
      skate(p,a);
    };
    const armAt=s=>{
      const a=[spine[0]+s*18*rotation,spine[1]+s*13*sin(balance)*rotation];
      const f=s*rotation;
      const open=[a[0]+f*(53+9*spiral),a[1]+24-23*speed+f*17*spiral-51*handsUp+5*sin(t*2+s)];
      const cross=[spine[0]-f*13,spine[1]+13-f*5];
      const lean=s===-1?[-79,-6]:[-4,-48];
      const palm=between(between(open,cross,enclose),lean,fall);
      const elbow=hinge(a,palm,31,32,f>0?1:-1);
      arm(a,palm,11,sky,blue,s,elbow);
      hand(...palm,Math.atan2(palm[1]-elbow[1],palm[0]-elbow[0]),.827,.625*(1-enclose),1,white);
    };
    oval(x,y+3,49*k*(1-hop*.31),5.8*k,'#4b69a251');
    at(x,y-k*air,k,0,()=>{
      legAt(-1,free,-.32*stroke-.536*spiral-.36*enclose);
      legAt(1,base,.19*hop);
      const back=side<0?-1:1;
      armAt(back);
      at(...hips,1,balance,()=>{
        c.scale(.77+.23*Math.abs(rotation),1);
        path('M-17 -46 Q-2 -58 17 -46 L12 -13 L22 0 L-21 0 L-13 -18Z',blue,ink,2.33);
        path('M-19 -45 Q-4 -33 16 -45 L12 -30 L1 -23 L-16 -31Z',sky);
        path('M-12 -48 L0 -31 L12 -48Z',white,ink,1.45);
        star(0,-29,6,t);
        at(0,-13,1,.073*sin(3*t)+.084*stroke,()=>{
          at(0,0,1-.026*hop,.045,()=>{
            c.scale(1+.39*spin,1-.21*spin);
            path('M-14 -2 Q-24 10 -37 23 Q-14 34 7 29 L32 23 L15 0Z','#c782cf',ink,2);
            path('M-15 -6 Q-26 9 -39 17 Q-9 30 31 17 Q21 4 15 -6Z',sky,ink,1.83);
            path('M-13 -4 L-22 21 L-16 22 L-7 -4 M6 -4 L12 19 L21 19 L11 -4Z',aqua);
            path('M-32 17 Q-8 28 27 17',null,white,2.67);
          });
        });
        if(rear)path('M-8 -47 L-35 -62 L-16 -37 L-32 -27 L11 -48Z','#f79ac3',ink,1.8);
      });
      armAt(-back);
      at(...headAt,.87,balance*.295+.18*lost-.17*joy,()=>{
        c.scale(.926+.074*Math.abs(rotation),1);
        hair(girl,t,0);
        if(rear){
          oval(0,-3,36,41,girl.low,ink,2.48);
          oval(1,-9,34,34,girl.hair);
          oval(3,-29,26,6,girl.light);
          oval(1,-25,19,18,girl.low,ink,2.16);oval(3,-30,14,12,girl.hair);
          path('M-2 -18 L-22 -28 L-17 -6 L0 -12 L20 -1 L22 -25Z',sky,ink);
          star(0,-14,9,t);
        }else face(girl,t,{turn:side*.7,look:side,down:lost,smile,joy,
          scowl:focus,alert:lost,mouth:lost*.81+smile*.23});
      });
      if(lost>.18)for(let i=0;i<3;i++)star(headAt[0]+37*cos(4*t+i*2.09),headAt[1]-46+5*sin(4*t+i*2.09),6*lost,t);
    });
    iceSpray(x,y,Math.min(1,crunch+.21*speed)*(1-hop),k);
  }
  const play=reel('rink',[
    [0,(u,v)=>{
      hall(v*258);
      const x=75+437*v,y=270+35*sin(PI*v),s=.5+.5*sin(u*4.83);
      curve(x,y,.86);skater(x,y,.884+.28*sin(v*PI),{speed:.817,stroke:s,crunch:.26*(1-s)});
    }],
    [5,(u,v)=>{
      hall(258+v*493);
      const arc=sin(PI*v),x=223+134*v,y=263+33*arc;
      curve(x,y,1.717);
      at(x,y,3.11,0,()=>{
        const p=.5+.5*cos(t*3.2);
        rod([-22,-104],[-42-39*p,-21-25*p],12,leg);
        skate([-39-39*p,-4-27*p],-.31*p);
        rod([5,-120],[1,-12],12,leg);skate([0,0],.027*sin(t*2));
      });
      iceSpray(x,y,.62+.3*cos(t*3.2),1.5);
      for(let i=0;i<4;i++)star(loop(614-v*720+113*i,650),y-2+12*sin(t+i),6+3*sin(4*t+i),t,'#fff');
    }],
    [11,(u,v)=>{
      const slip=step(u,1.926,2.58),catchIce=pulse(u,1.558,2.27,2.552,3.38);
      const x=161+214*step(u,-.69,3.65);
      hall(363+155*step(u,-1,3.41));curve(x,294,1);
      skater(x,294,1.25,{speed:1-slip,stroke:.62*(1-slip),crunch:.76*catchIce,
        fall:slip,smile:0,lost:pulse(u,1.842,2.223,3.596,4.93),focus:step(u,3.73,4.713)});
      iceSpray(x-45,294,catchIce,1.52);
    }],
    [16,(u,v)=>{
      hall(559);const rise=step(u,1.189,4.1);
      const breath=pulse(u,.213,.65,1.353,1.842);
      const y=339+181*rise;
      skater(445-135*rise,y,2.23,{fall:1-rise,joy:breath,smile:.142,
        focus:.712*(1-breath),crunch:.45*sin(PI*rise),turn:.024});
      glow(499,105,176,'#fff1ba6b');
    }],
    [21,(u,v)=>{
      const spiral=pulse(u,1.45,2.87,4.88,5.92);
      const p=.5+.5*sin(u*4.3);
      hall(690+422*v);
      const x=111+398*v,y=283+19*sin(v*PI*2);
      curve(x,y,1.22);
      skater(x,y,1.26,{speed:1,spiral,stroke:p*(1-spiral),focus:.284,crunch:(1-spiral)*(.281*p+.51*step(u,5.13,5.94))});
    }],
    [27,(u,v)=>{
      const f=clamp((u-1.251)/2.412);
      const hop=4*f*(1-f),landing=pulse(u,3.22,3.709,4.02,4.89),takeoff=1-step(u,.97,1.655);
      const x=119+397*step(u,-1.57,8.6),y=287+18*sin(v*PI);
      hall(1112+201*v);
      if(hop<.52)curve(x,y,.87,1-hop);
      skater(x,y,.957,{speed:1-hop,spin:hop,crunch:.595*takeoff+.67*landing,
        enclose:pulse(u,1.26,1.87,2.947,3.741),turn:.332+2*PI*step(f,.085,.893),hop,
        spiral:.73*step(u,4.11,5.443),smile:step(u,3.413,5.12),focus:.44*hop});
      if(f>0)for(let i=0;i<19;i++){
        const r=clamp(f-i*.017),q=sin(PI*r);
        if(!q)continue;
        star(x-i*9-24,252-87*q+9*cos(7*t+i),q*(3+rand(i)*5),t);
      }
    }],
    [34,(u,v)=>{
      hall(1314+47*v);
      const speed=pulse(u,0,.95,3.747,4.725),x=333-23*v;
      oval(x,286,73,10,null,'#f8ffff',2);
      oval(x,288,95,15,null,'#f8ffffb3',1);
      skater(x,287,1.221,{turn:PI*5*(1-cos(v*PI)),spin:speed,enclose:.592*speed,
        handsUp:pulse(u,1.233,2.114,4.163,4.846),smile:1,joy:.5*speed});
      for(let i=0;i<28;i++){
        const a=6*t+i*2.271;
        star(x+cos(a)*116,285+sin(a)*16-85*rand(i)*speed,1.62+4*speed*rand(4*i),t,white);
      }
    }],
    [39,(u,v)=>{
      hall(1361);const bow=pulse(u,1.16,2.156,2.769,3.89);
      skater(296,308,1.211+.057*v,{bow,smile:1,joy:bow,handsUp:1-bow});
      for(let i=0;i<51;i++){
        const a=i+2*t;
        oval(612*rand(i)+16*sin(a),loop(421*rand(34*i)+91*u,401)-21,4,2.21,
          ['#fffdf6','#ffaed4','#ffda70'][i%3],null,0,a);
      }
    }]
  ]);
  return time=>{t=time;play(t)};
};
