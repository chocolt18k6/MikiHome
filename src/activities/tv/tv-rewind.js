'use strict';
// 倒回七秒 · The same stretch of bridge is played twice from one clock.
Apt.rewindFilm=pen=>{
  const {PI,sin,cos,clamp,mix}=Apt;
  const {c,ink,path,rect,poly,oval,at,alpha,star,fade,glow,loop,rand,step,pulse,
    rod,hand,arm,skin,between,hinge,blink,mote,reel,ray}=Apt.cels(pen);
  const steel='#49607a',black='#192037',coat='#c28b51',tan='#ffce75',deep='#293151',slate='#333751';
  const blue='#69fcff',red='#f54b4c',rust='#8a2942',night='#10182d',milk='#fef7dd';
  let t;
  const line=(a,b,w,col)=>rod(a,b,w,col,null);
  function rain(time,d=1){
    for(let i=1;i<=109;i++){
      const x=loop(733*rand(i*4)-time*(31+42*rand(i)),711)-30;
      const y=loop(373*rand(i*1.49)+time*(276+113*rand(i)),401)-31;
      poly([x+4,y-19*d,x,y],null,i%4?'#b2efff42':'#a7ebff66',i%6?.87:1.62);
    }
  }
  function ravine(x=0,dawn=0){
    rect(0,0,640,360,fade(0,360,'#141b3e','#335477','#4f93a0','#162f4f'));
    alpha(dawn,()=>rect(0,0,640,317,fade(0,300,'#40356c','#f4987b','#ffe9b5')));
    glow(451,124,174,dawn?'#ffce9ca1':'#65ffff31');
    for(let j=0;j<26;j++){
      const u=loop(33*j-x,814)-40,y=56+rand(j*23)*107;
      rect(u,y,34,255-y,j%4?deep:'#263f65');
      rect(u+13,y-10,6,12,night);
      for(let i=0;i<7;i++)rect(u+5,y+8+12*i,20,4,i%3?'#6c7dad61':'#f4bb68ad');
    }
    rect(0,201,640,160,fade(201,360,'#144d6b','#281f45'));
    for(let j=0;j<70;j++){
      const x=rand(j*6.11)*641,y=201+rand(j)*160;
      rect(x+8*cos(j+2*t),y,11+24*rand(j),1.18,j%4?'#66dae536':'#ffbb876b');
    }
    path('M-120 12 Q242 217 782 -7',null,night,6);
    for(let j=0;j<8;j++){
      const x=32+81*j;
      line([x,103-57*((x-304)/430)**2],[x,231],2.8,night);
    }
  }
  function timer(x,y,k,time,hue=tan){
    at(x,y,k,0,()=>{
      rect(-3,-3,137,39,steel);rect(0,0,131,33,night);
      c.font='bold 24px Consolas, monospace';c.textAlign='center';
      c.fillStyle=hue;c.fillText('23:59:'+Math.floor(52+clamp(time,0,7)).toString(),65,24);
      glow(65,17,64,hue+'24');
    });
  }
  function tile(x,y,l,w=0){
    at(x,y,1,w,()=>{
      rect(0,0,l,32,night);rect(0,0,l,6,'#8fadc2');
      rect(0,10,l,7,steel);
      for(let i=0;i<l-23;i+=38)poly([i,24,i+16,24,i+20,30,i+4,30],null,'#cfa554',4);
    });
  }
  function bridge(q){
    const a=step(q,4.06,5.76),b=step(q,4.72,6.71),j=step(q,3.7,4.527);
    for(const x of [53,514]){
      rod([x,251],[x,46],11,steel,night,2.56);
      rod([x,45],[x+63,45],9,steel);
      line([x+11,51],[x+59,51],7,milk);
      glow(x+34,51,58,'#f9c27c92');
      poly([x+14,54,x-45,257,x+129,257,x+58,54],fade(54,245,'#ffd38451','#ffc36d07'));
    }
    timer(135,34,1.11,q);
    for(let i=0;i<=7;i++)if(i<=3||i>=6){
      rect(i*92,201,5,57,night);
      rect(i*92,200,5,8,red);
    }
    for(const y of [201,227]){
      line([0,y],[303,y],4,night);line([507,y],[640,y],4,night);
    }
    tile(-2,259,311);tile(494,259,153);
    tile(309,259,92,.16*j+1.365*a);
    tile(401+86*a,259+167*b,94,-.27*j-.67*b);
    if(j>0)alpha(j*(1-b),()=>{
      for(let i=0;i<19;i++){
        const x=389+(rand(i*4.19)-.5)*(56+171*a);
        at(x,259-48*sin(a*PI)*rand(i)+73*b,.21+rand(i*5),i+a*6,()=>rect(-7,-7,15,11,steel));
      }
    });
    for(let j=0;j<8;j++){
      const x=rand(j*8)*240+41;
      oval(x,259,5+loop(t*32+j*3,11),1.6,null,'#d5ffff8a',1.18);
    }
  }
  function watch(x,y,k,back=0,light=0){
    at(x,y,k,0,()=>{
      oval(0,-46,9,11,null,tan,5);rect(-5,-46,10,9,coat);
      oval(0,0,44,44,coat,ink,2.43);oval(0,0,40,40,tan,ink,1.77);
      oval(0,0,36,36,deep,ink,1.57);oval(0,0,26,26,null,steel,.75);
      for(let j=0;j<60;j++){
        const a=j*PI/30;
        line(ray([0,0],j%5?32:28,a),ray([0,0],34,a),j%5?.775:2,j%5?steel:milk);
      }
      for(let i=0;i<8;i++)oval(...ray([0,0],23,-PI/2-(1+i)*PI/30),1.48,1.48,i<back?blue:'#89676c');
      line([0,0],[-4,-21],2.67,tan);line([0,0],[.7,-26],1.54,milk);
      const a=-PI/2-PI/30*(1+back);
      line([0,0],ray([0,0],32,a),1.63,light?blue:red);
      oval(0,0,3.11,3.11,tan);
      if(light>0)alpha(light,()=>{
        glow(...ray([0,0],32,a),18,'#4dffffcf');glow(0,0,56,'#36fcff69');
      });
    });
  }
  function manHead(panic,relief,future=false){
    const squeeze=blink(t,1.086+future);
    oval(-29,10,8,11,skin,ink,2);
    path('M-30 -11 L-18 -29 L20 -30 L31 -9 L28 5 L33 12 L29 15 L27 30 L8 38 L-15 30 L-28 17Z',skin,ink,2.34);
    path('M-25 3 L-10 23 L11 31 L24 23 L10 35 L-12 29 L-24 17Z','#d88968');
    path('M-27 15 L-36 9 L-34 -5 L-45 -12 L-32 -17 L-43 -27 L-25 -27 L-29 -39 L-16 -35 L-11 -49 L5 -41 L21 -45 L20 -38 L41 -32 L32 -24 L43 -14 L32 -9 L34 3 L25 -6 L20 -19 L8 -5 L13 -22 L-4 -12 L-15 5 L-18 -3Z',slate,ink,2.51);
    path('M-32 -21 L-20 -23 L-21 -30 L-10 -28 L-6 -38 L4 -30 L19 -34 L11 -27 L2 -28 L-8 -20Z',steel);
    path('M-21 -2 L-9 -21 L-10 -9Z',milk);
    for(const s of [-1,1]){
      const u=7+13*s;
      if(squeeze<.23)line([u-6,6],[u+6,6],2.2,ink);
      else{
        oval(u,5,7.7,(4.84+3.36*panic)*squeeze,milk);
        oval(u+1.2,5+panic,3.77,4.71*squeeze,ink);
        oval(u+1,3,1.24,1.36*squeeze,white);
        poly([u-7,3,u-4,-panic*4,u+5,0-panic*4,u+7,2],null,ink,2.19);
      }
      const h=3*(1-relief)-3*panic;
      line([u-s*6,-5+h],[u+s*7,-5-h-3*panic],3,ink);
    }
    poly([9,8,14,14,10,15],null,'#9c5053',1.7);
    if(panic>.35)oval(10,24,7,2.3+panic*3,'#804052',ink,1.78);
    else poly([2,24,11,24,19,24-3*relief],null,ink,2.14);
    for(let i=0;i<6;i++)line([i*4-4,30+(i%3)],[i*4-3,32+(i%3)],1.33,toast);
    if(panic>.1)oval(-17,11,2,3.55,'#91e8ff',steel,.7);
    if(future)path('M-28 11 L-32 8 L-36 4 L-34 -6 M32 -6 L40 -13 L34 -25',null,blue,2);
  }
  const white='#fffdf5',toast='#804641';
  function man(x,y,k,o={}){
    const {future=false,run=0,panic=0,relief=0,lean=0,fall=0,grip,flip=1}=o;
    const color=future?'#71989b':coat,scarf=future?'#e46056':red;
    const swing=sin(t*9.53)*run;
    at(x,y,k,0,()=>{
      if(future)glow(0,-91,114,'#41d8ef66');
      for(const s of [-1,1]){
        const p=[s*(14+swing*21)+fall*32,-7-21*Math.max(0,s*swing)-fall*(s>0?24:7)];
        const knee=[s*14+s*18*swing+12*fall,-43];
        rod([10*s,-82],knee,16,deep);rod(knee,p,14,slate);
        oval(p[0]+3,p[1],14,7,ink);rect(p[0]-10,p[1]+4,24,3,steel);
      }
      at(0,-83,1,.274*run+lean,()=>{
        path('M-25 -51 Q-6 -66 21 -53 L28 16 L16 22 L2 1 L-8 21 L-36 15Z',color,ink,2.77);
        path('M-13 -53 L-1 -21 L11 -51Z',slate,ink,1.82);
        line([-21,-43],[19,3],5,ink);line([-20,-44],[19,2],2,toast);
        rod([18,-40],[23,1],15,color);
        hand(24,4,1.46);
        const f=7*cos(t*4.82);
        poly([-19,-53,-75,-49+f,-94,-68+f,-88,-54+f,-109,-39+f,-54,-37+f,-16,-45],scarf,ink,2.38);
        at(0,-85,1,-lean*.564-.064,()=>manHead(panic,relief,future));
        path('M-27 -58 L27 -57 L21 -45 L-20 -43Z',scarf,ink,2.2);
        rect(-18,-50,18,4,rust);
      });
      const a=.274*run+lean;
      const near=grip?7:-16;
      const shoulder=[near*cos(a)+40*sin(a),-83-40*cos(a)+near*sin(a)];
      const target=grip?[(grip[0]-x)/(k*flip),(grip[1]-y)/k]:[24-43*swing+39*panic,-89-29*panic];
      const elbow=hinge(shoulder,target,41,40,1);
      arm(shoulder,target,18,color,future?steel:'#9e5645',1,elbow);
      hand(...target,Math.atan2(target[1]-elbow[1],target[0]-elbow[0]),1.24,grip?.29:panic*.82);
    },flip);
  }
  function accident(q,rewinding=false){
    ravine();bridge(q);
    const slip=step(q,3.48,4.583),fall=step(q,4.241,5.779);
    const x=158+223*step(q,-1.33,5.39)-14*fall;
    if(fall>.021){
      // The deck drops beneath him. His reaching hand catches the
      // remaining lip while the minute hand is still short of midnight.
      const p=[mix(x-43,299,fall),mix(181,253,fall)];
      man(x,259+165*fall,.892,{panic:1,flip:-1,lean:-.29*fall,fall,grip:p});
    }else man(x,259,.892,{run:.44*(1-slip),panic:slip,lean:-.417*slip});
    rain(q,.91);
    if(rewinding){
      for(let i=0;i<10;i++){
        const x=loop(q*97+i*73,741);
        rect(x-123,22+33*i,113,1.89,'#6cf6ff87');
      }
      glow(311,162,278,'#7efffe4a');
    }
  }
  function desperate(u,v){
    ravine(33);tile(-14,52,292);
    const grip=[252+15*v,61+7*v],drop=14*v+2*cos(t*8.1);
    const p=[372,179+drop];
    path('M287 364 L302 251 Q356 207 430 259 L482 365Z',coat,ink,4.52);
    arm([317,252+drop],grip,38,coat,'#9c6044',1,[269,158+drop]);
    hand(...grip,-1.722,3.3,.15);
    at(...p,2.133,.253,()=>manHead(1,0));
    path('M302 233 Q390 262 439 221 L450 251 Q362 296 307 261Z',red,ink,5);
    const a=.31*sin(t*2);
    const clock=ray([182,61],171,1.571+a);
    line([182,61],clock,3.32,tan);
    watch(...clock,.79,0,step(u,3.85,5.427));
    rain(t);glow(143,274,133,'#37d9ff47');
  }
  function reverse(u,v){
    const progress=step(u,1.231,5.082);
    rect(0,0,640,360,fade(0,360,'#10233f','#185474','#173051'));
    for(let j=0;j<42;j++){
      const a=j*PI/21,r=loop(46*j+105*u,275)+43;
      line(ray([320,168],r,a),ray([320,168],r+42,a),1.42,'#51cce66e');
    }
    for(let i=0;i<3;i++){
      const r=109+loop(u*.775+i*.333)*187;
      oval(320,174,r,r,null,'#68ecfc6e',2.48);
    }
    timer(9,17,.911,7*(1-progress),blue);
    watch(320,179,2.961+.37*v,7*progress,.89);
    // The gloved cuff closes on the winding crown, seven marks run back.
    const p=step(u,0,1.177)-step(u,4.571,5.445);
    rod([594,-33],[544-181*p,0+15*p],62,coat,ink,4);
    hand(557-205*p,13+4*p,2.747,4.242);
    if(u>1.327){
      c.font='bold 41px Consolas, monospace';c.fillStyle=blue;
      c.textAlign='center';c.fillText('−'+Math.round(progress*7)+' s',553,291);
    }
    alpha(step(u,5.283,6),()=>rect(0,0,640,360,'#8bd8e2'));
  }
  function rescue(u,v){
    ravine();
    const together=step(u,1.42,2.49),pull=step(u,2.48,4.027);
    const q=u;
    bridge(q);
    const a=201+117*step(u,-.143,2.462)-88*pull;
    const f=41+132*step(u,-.062,2.345)-64*pull;
    const middle=[(f+a)/2,178+6*sin(PI*pull)];
    const right=between([a-26,183],middle,together);
    const left=between([f+39,162],middle,together);
    man(a,259,.853,{panic:pulse(u,1.62,2.44,5.11,6.773),run:.26*(1-together),
      grip:right,flip:-1,lean:-.121+.456*pull});
    man(f,259,.855,{future:true,run:1-together,grip:left,lean:.25-.421*pull});
    if(together>=1){
      const g=1-step(u,2.49,3.6);
      glow(...middle,64,'#87ffeb60');if(g>.01)star(...middle,18*g,t,blue);
    }
    rain(q);mote(t,16,blue,28);
  }
  const play=reel('rewind',[
    [0,(u,v)=>{
      ravine(45*v);bridge(0);man(74+100*v,259,.893,{run:.425});
      rain(u,.91);glow(221,77,101,'#ff80352f');
    }],
    [6,u=>accident(u)],
    [13,desperate],[19,reverse],
    [25,(u,v)=>{
      const progress=step(u,.08,4.624);
      accident(7*(1-progress),true);
      alpha(1-step(u,0,.549),()=>rect(0,0,640,360,'#8bd8e2'));
      const appear=step(u,4,5.708);
      if(appear>0){
        alpha(appear,()=>man(42,259,.846,{future:true}));
        oval(45,177,49*appear,116*appear,null,blue,3.3);
        glow(52,166,101,'#48e3ff77');
      }
    }],
    [31,rescue],
    [38,(u,v)=>{
      ravine(0,.454*v);bridge(7);
      const vanish=1-step(u,2.567,5.685);
      man(254,269,1.146,{flip:-1,relief:step(u,1.056,3.861),panic:1-step(u,0,1.174)});
      alpha(vanish,()=>man(98,271,1.156,{future:true,relief:1}));
      if(vanish<1)for(let i=0;i<52;i++){
        const h=rand(4*i);
        const x=103+96*(1-vanish)*sin(i*7)+44*(rand(i)-.5);
        const y=257-183*h-126*(1-vanish);
        star(x,y,4*rand(i)*sin(PI*vanish),u,blue);
      }
      alpha(1-v,()=>rain(t));
    }],
    [44,(u,v)=>{
      ravine(0,.65+.35*v);
      const show=step(u,.17,2.071);
      const grip=[247,301-62*show];
      man(427,485,2.049,{flip:-1,relief:step(u,1.4,3.753),grip,lean:.243});
      watch(grip[0],grip[1]+53,1.027,7,1-show*.785);
      glow(147,103,176,'#ffad6193');mote(t,36,'#feebc2',11);
    }]
  ]);
  return time=>{t=time;play(t)};
};
