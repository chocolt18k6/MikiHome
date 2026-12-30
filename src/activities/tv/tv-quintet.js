'use strict';
// 第五拍，开场！ · The count-in, four instrumental parts, a voice, and a bow.
Apt.quintetFilm=pen=>{
  const {PI,sin,cos,clamp}=Apt;
  const {c,ink,skin,path,poly,oval,rect,fade,glow,at,alpha,star,step,pulse,
    rand,loop,reel,rod,between,ray,arm,hand,hair,face,mote}=Apt.cels(pen);
  const gold='#ffc861',white='#fff1dc',silver='#b6dcec',metal='#3a4268';
  const cast=[
    ['wave','#c95239','#6b2940','#f39259','#ff6577','#a72c59','#77466c'],
    ['short','#373357','#242039','#7164a4','#31b9ac','#215d7a','#61ccb4'],
    ['twins','#d88346','#873e35','#ffbd6f','#ffb643','#b55332','#508396'],
    ['long','#2b4373','#1c2549','#5589b6','#67a4fb','#424b90','#6070b0'],
    ['pony','#955ead','#552e68','#e693bb','#c479ed','#754686','#bf5d7b']
  ].map(([style,hair,low,light,accent,shade,iris],i)=>({style,hair,low,light,accent,shade,iris,pin:i===0?'star':i%3===1}));
  const lamp=['#ffe690','#ffa596','#a0d9ff','#ffe690','#faa6ff','#afdfff'];
  let t,beat,live,clap,finish,excited;
  const line=(a,b,w,col)=>rod(a,b,w,col,null);
  function stage(x=0,pan=0){
    rect(0,0,640,360,fade(0,296,'#101536','#513e8c','#ec7891','#ffcb7f'));
    for(let i=0;i<48;i++){
      const k=rand(i*2+2),u=loop(i*16.4-pan*k+48,708)-34,y=192-93*k;
      rect(u,y,12+14*k,268-y,i%2?'#403964':'#343152');
      for(let j=0;j<7;j++)rect(u+5,y+5+j*10,i%2?7:11,3,(i+j)%3?'#fcb59f77':'#e6bcff45');
    }
    rect(0,213,640,37,metal);rect(0,210,640,4,silver);
    rect(0,233,640,127,fade(233,360,'#634478','#382752','#1c203c'));
    for(let i=-7;i<=7;i++)poly([326+35*i,233,326+86*i,360],null,'#ecc5f92b',1.4);
    for(const k of [252,278,321])rect(0,k,640,1.44,'#ffe3c238');
    const w=90+9*sin(t*3);
    for(let i=0;i<6;i++){
      const u=i*112+37,q=(.33*cos(i+1.44*t)-.18*x)*live;
      at(u,12,1,q,()=>{
        poly([-10,0,-w,343,w,343,10,0],fade(10,336,lamp[i]+'7e',lamp[i]+'00'));
        oval(0,291,w*.92,17,lamp[i]+'1f');
      });
    }
    for(const y of [0,24])line([0,y],[640,y],6,ink);
    for(let j=0;j<26;j++)line([j*26,2],[j*26+22,24],4,ink);
    for(let i=0;i<6;i++){
      const u=37+i*112;
      rect(u-18,4,36,25,ink);oval(u,27,15,7,lamp[i]);
      glow(u,28,46+clap*10,lamp[i]+'a0');
    }
    for(const xx of [8,632])for(const u of [-6,6]){
      line([xx+u,24],[xx+u,247],4,ink);
      for(let y=24;y<235;y+=31)line([xx+u,y],[xx-u,y+31],2,ink);
    }
    for(const u of [48,591]){
      rect(u-35,177,70,98,ink);rect(u-31,182,62,87,metal);
      for(const v of [205,247]){
        oval(u,v,19,19,ink,'#859acc',1.3);oval(u,v,6,6,metal);
      }
    }
    mote(t,22,'#fff7d68c',8);
  }
  function costume(i,blush,play){
    const h=cast[i],accent=h.accent;
    const wave=live*sin(beat*.5+i*.73);
    const sway=wave*4,tilt=.08*wave+.026*sin(3*t)+finish*.088*(i-2);
    const b=finish*.36;
    const offset=-79-4.8*clap*live+22*b;
    const lower=i===2;
    const head=f=>at(sway,offset,1.04,tilt,f);
    head(()=>hair(h,t,.084*wave));
    for(const s of [-1,1]){
      const a=[s*13,10],knee=[s*(17+(i%2)*6),45],foot=[s*(19+(i%2)*10),81];
      if(lower){knee[0]*=2.26;foot[0]*=1.39}
      rod(a,knee,15,skin);rod(knee,foot,13,ink);
      rod(between(knee,foot,.18),foot,8,h.shade);
      at(...foot,.92,-s*.03,()=>{
        path('M-9 -6 L9 -6 Q14 -5 15 2 L15 6 L-10 6Z',white,ink,2);
        rect(-7,-6,15,3,accent);rect(-9,3,23,2,metal);
      },s);
    }
    const hem=6+wave*2;
    at(0,hem,1,-wave*.08,()=>{
      path('M-20 -16 L22 -16 L34 19 Q6 27 -33 21Z',ink,ink);
      path('M-18 -9 L21 -9 L29 17 L-30 16Z',h.shade);
      for(let j=-2;j<=2;j++)poly([j*8,-7,j*11,18],null,ink,2.1);
      path('M-31 19 Q1 23 32 18',null,white,2.4);
    });
    path('M-25 -48 Q0 -62 26 -47 L20 -14 L27 6 L-24 6 L-20 -12Z',accent,ink,2.7);
    path('M-22 -36 Q-15 -7 3 -13 L21 -17 L25 3 L-21 3Z',h.shade);
    path('M-14 -49 L0 -18 L16 -50Z',white,ink,1.4);
    path('M-16 -48 L-5 -37 L-17 -34 L-2 -15 M15 -48 L8 -38 L17 -33 L4 -14',null,ink,1.77);
    oval(0,-47,8,8,skin,ink,1.45);
    star(0,-34,5,t,gold);
    for(const y of [-15,-5])oval(4,y,1.8,1.8,gold);
    play(h);
    head(()=>{
      face(h,t,{seed:i*.68,look:clamp(sin(.924*t+i)*.6-.3*(i%2),-1,1),
        smile:.84,down:blush?.33:.04,mouth:i===0?live*(.246+.715*(.5+.5*sin(beat*2.1)))+.25*finish:
          live*(i===2?.64:.07)+.3*finish,joy:Math.max(finish,i===0?excited:0),alert:i===2?.51:0});
      for(const side of [-1,1])oval(side*31,17,2,4,gold,ink,1);
    });
  }
  function strum(i){
    const bass=i===1,accent=cast[i].accent;
    const a=(bass?-.43:-.269)+.077*sin(beat*.5)*live-.19*finish;
    const neck=ray([-7,-1],64+16*sin(beat*.25),a);
    const wrist=[-8+4*sin(beat),-7+13*sin(beat*2)*live];
    costume(i,true,h=>{
      poly([-23,-43,15,-1],null,ink,8);
      for(const [s,p] of [[-1,wrist],[1,neck]])arm([s*21,-41],p,13,h.accent,h.shade,-s,[s*(s<0?35:42),s<0?-14:0]);
      at(-6,-4,1,a,()=>{
        path('M-19 -21 Q-48 -22 -43 5 Q-38 29 -14 22 Q-3 16 12 23 L29 8 L18 -3 L27 -21 Q9 -10 0 -16Z',bass?'#2eaabc':'#ef5a8b',ink,2.7);
        path('M-24 13 Q-41 2 -27 -14 Q-47 -8 -35 11 Q-29 19 -16 16Z',h.shade);
        path('M-9 -12 Q0 -15 11 -7 L16 9 Q-3 5 -24 15 Q-17 3 -9 -12Z',white,ink,1.33);
        rect(7,-5.5,90,11,ink);
        rect(10,-4,82,8,'#6b3e48');
        for(let j=18;j<96;j+=8)rect(j,-4,.96,8,silver);
        path('M89 -5 L108 -9 L114 -3 L105 4 L90 5Z',accent,ink,1.78);
        for(let j=0;j<4;j++)oval(94+j*4,-6-j*.7,1.9,2,white,ink,.8);
        rect(-20,-7,4,14,ink);rect(-6,-6,6,12,metal);
        for(const y of [-2.9,0,2.9])line([-20,y],[102,y],.8,white);
        for(const x of [-8,2,9])oval(x,11,2,2,metal);
      });
      hand(...wrist,.45,.95);hand(...neck,-.94,.91);
      if(live*clap>.68)star(wrist[0]-11,wrist[1]-7,4.8*clap,t);
    });
  }
  function singer(){
    const raise=pulse(t,27,29,33.41,36.7)+pulse(t,38.26,39.1,40.63,42.1);
    costume(0,false,h=>{
      const q=[48-14*raise,2-102*raise+6*sin(beat)*live];
      arm([22,-40],q,14,h.accent,h.shade,-1,[42,-18-46*raise]);
      hand(...q,-1.196*raise+.42,1,raise);
      arm([-21,-41],[-24,-33],13,h.accent,h.shade,1,[-39,-12]);
    });
    const x=sin(beat*.5)*4;
    const tip=[x-7,-54-4*live*clap+10*finish];
    rod([x-38,-21],tip,6,metal);oval(...tip,7.7,7.4,ink,silver,1.48);
    line([x-14,tip[1]+4],[x-10,tip[1]+7],2.1,gold);
    hand(x-24,tip[1]+17,-.747);
    path('M-35 -24 C-67 9 -18 48 -53 88',null,ink,2.35);
  }
  function drums(){
    const stick=pulse(t,4.82,6.37,8.12,8.943);
    for(const x of [-57,62]){
      const y=x<0?-43:-32;
      rod([x,61],[x,y],3,silver,ink,1);
      oval(x,y,27,5,gold,ink,1.92,.14*Math.sign(x)*cos(beat));
      oval(x,y-4,5,3,'#fde8a0');
    }
    costume(2,false,h=>{
      for(const s of [-1,1]){
        const lift=live*(.51+.47*cos(beat+(s<0?0:PI)));
        const p=[s*(35+10*lift+14*stick),-33-14*lift-50*stick];
        arm([20*s,-41],p,13,h.accent,h.shade,-s,[36*s,-17-29*stick]);
        const click=.5+.5*cos((t-6.48)*PI*4);
        const tip=between(ray(p,36,PI/2-s*(.05+2.296*lift)),
          [s*(29-33*click),-116-11*sin(t*4)],stick);
        rod(p,tip,3,'#ffdeae',ink,1);
        hand(...p,-1,.92);
      }
    });
    for(const s of [-1,1])at(s*34,7,.91,-s*.17,()=>{
      rect(-27,-11,54,29,ink);rect(-25,-9,50,24,'#e86e4b');
      rect(-20,-8,7,21,'#ffc675');rect(-24,11,48,3,silver);
      oval(0,-10,27,7,white,ink,2);
    });
    oval(0,41,35,34,silver,ink,3);oval(0,41,31,30,'#353052',ink,1.5);
    star(0,41,16,t,gold);
  }
  function keys(){
    for(const s of [-1,1])rod([-45*s,78],[50*s,-9],6,metal);
    rect(-66,-17,132,21,ink);rect(-62,-15,124,12,silver);
    for(let j=0;j<23;j++){
      const x=j*5.28-59;
      rect(x,-11,4.53,8.2,white);
      if(j%7!==2&&j%7!==6)rect(x+3,-13,3,6,ink);
    }
    costume(3,true,h=>{
      for(const s of [-1,1]){
        const x=(19+10*sin(beat*.5+s*1.48))*s,y=-18-6*(.5+.5*sin(beat*2+1.7*s))*live;
        arm([s*22,-41],[x,y],12,h.accent,h.shade,s,[s*36,-20]);
        hand(x,y,1.33,.765,.49,s);
      }
    });
    rect(-66,-9,132,10,ink);
    for(let i=0;i<5;i++)rect(34+5*i,-6,3,3,i===Math.floor(loop(t*5,5))?gold:'#6fb5c4');
    for(let j=0;j<25;j++){
      const x=j*5-61;
      rect(x,-12,4.48,6.2,white);
      if(j%7!==2&&j%7!==6)rect(x+3,-13,3,4,ink);
    }
  }
  function member(i,x,y,d=1,flip=1,bow=0){
    oval(x,y+83*d,49*d,6*d,'#2119397c');
    at(x,y,d,-.028*live*sin(beat*.5+i),()=>{
      c.translate(0,16*bow);c.scale(1,1-.19*bow);
      if(i===2)drums();
      else if(i===3)keys();
      else if(i===0)singer();
      else strum(i);
    },flip);
  }
  function audience(){
    for(let i=0;i<24;i++){
      const x=29*i-10,y=361-14*rand(i)-9*clap;
      oval(x,y,18,18,ink);
      const a=-PI/2+.41*sin(beat*.5+i);
      const base=ray([x,y],23,a);
      line([x,y],base,6,ink);line(base,ray(base,13+7*rand(i),a),4,lamp[i%6]);
    }
  }
  function band(u,v){
    stage(0,-17*v);
    const bow=pulse(t,40.43,41.25,41.94,42.98);
    member(2,216,171,.84,1,bow);member(3,426,175,.832,1,bow);
    member(1,82,236,.92,1,bow);member(4,556,243,.928,-1,bow);
    member(0,316,231,1.087,1,bow);
    if(t>38){
      for(let j=0;j<86;j++){
        const y=loop(rand(j*2)*415+95*u,415)-26;
        at(5+624*rand(j*13)+16*cos(3*u+j),y,1,3*u+j,()=>rect(-2,-4,4,8,lamp[j%6]));
      }
    }
    audience();
  }
  const cut=reel('quintet',[
    [0,(u,v)=>{band(u,v);alpha(.554*(1-v),()=>rect(0,0,640,360,'#0c1136'))}],
    [4.5,(u,v)=>{
      stage(0,45*v);member(2,318,274,1.58+.11*v);
      for(let i=0;i<4;i++){
        const p=step(u,1.737+i*.5,2.19+i*.5);
        if(p>0&&p<1)star(318,74-13*p,17*sin(PI*p),t);
      }
    }],
    [9,(u,v)=>{stage(1,83*v);member(1,179+49*v,263,1.84);member(2,487+37*v,192,.905);audience()}],
    [15,(u,v)=>{stage(-1,125*v);member(3,358-95*v,269,1.884);glow(571,126,163,'#9beeff8a')}],
    [21,(u,v)=>{stage(.5,89*v);member(4,432-37*v,268,1.89,-1);glow(96,130,140,'#ffa4f38c')}],
    [26,(u,v)=>{stage(-.4,-42*v);member(0,311-27*v,302,2.084+.1*v);glow(68,194,169,'#ffc88e90');audience()}],
    [32,(u,v)=>{at(320,165,1+.113*(1-v),0,()=>{c.translate(-320,-165);band(u,v)})}],
    [39,band]
  ]);
  return time=>{
    t=time;beat=PI*(t-9)*4;
    live=pulse(t,8.332,9.24,39.65,40.76);
    finish=pulse(t,40,40.664,43.49,44);
    clap=.5+.5*sin(beat);
    excited=pulse(t,28.43,28.667,29.842,30.19)+pulse(t,37.9,38.274,39.7,40);
    cut(t);
  };
};
