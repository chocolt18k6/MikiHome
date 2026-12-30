'use strict';
(()=>{
  const {PI,tau,cos,sin}=Apt,T=Apt.destinations;
  function tower(g,x,y,z,s){
    const {turn,box,rod,ball,cyl,iron,eggshell,white,glass}=g;
    const end=turn(x,y,z,0,0,s),paint=0xe84926;
    const tiers=[0,4,8,12,16,20,24,28,32,36,40,44,49,54,59,64,69,74];
    const span=h=>.97+15.74*Math.exp(-h*.062);
    const tint=h=>h<44||h>51&&h<58||h>65?paint:white;
    const point=(h,i)=>[i===0||i===1?span(h):-span(h),h,i===0||i===3?span(h):-span(h)];
    for(let j=1;j<tiers.length;j++){
      const y=tiers[j],a=tiers[j-1],c=tint(a);
      for(let i=0;i<4;i++){
        const p=point(a,i),q=point(a,(i+1)%4),r=point(y,i),u=point(y,(i+1)%4);
        rod(p,r,a<44?.502:.243,c,7,6);
        if(a<13)continue;
        rod(p,q,.215,c,7,5);rod(p,u,.163,c,7,5);rod(q,r,.163,c,7,5);
      }
    }
    for(let j=0;j<4;j++){
      const back=turn(0,0,0,j*PI*.5);
      for(const side of [-1,1]){
        const curve=(u,a=0)=>[side*span(u*16)-side*1.41*sin(PI*u),16*u+a,span(u*16)];
        g.line(t=>curve(t),9,.424,paint,7);
        for(let k=0;k<8;k++){
          rod(curve(k/8),[side*span(2*k+2),2*k+2,span(2*k+2)],.226,paint,7,5);
        }
      }
      g.line(u=>[(u-.5)*16,12+3.74*sin(PI*u),9.169-2.168*sin(PI*u)],14,.455,paint,7);
      for(let i=0;i<=8;i++)rod([-8+i*2,12+3.74*sin(PI*i/8),9.169-2.168*sin(PI*i/8)],[-8+i*2,16,span(16)],.177,paint,7,5);
      back();
    }
    for(const h of [43,74]){
      const d=h===43?12.62:5.37;
      box(0,h,0,d,3.221,d,eggshell,7);
      for(const k of [-1,1]){
        box(0,h+k*.594,0,d+.12,.832,d+.12,glass,5);
        box(0,h+k*1.753,0,d+.427,.251,d+.427,iron,7);
      }
      for(let i=0;i<4;i++){
        const stop=turn(0,0,0,i*PI/2);
        for(let j=-6;j<=6;j++)box(d*j/12,h,d*.5+.079,.107,2.517,.12,white);
        stop();
      }
    }
    for(let i=0;i<9;i++)cyl(0,76.84+i*2.76,0,1.251-i*.124,2.786,i%2?white:paint,7,10,1.126-i*.124);
    ball(0,101,0,.228,.264,.228,0xff3f29,6,8);
    end();
  }
  T.shiba=g=>{
    const {camera,light,ground,towers,tree,bench,bush,streetLamp,box,leaves,person,rail}=g;
    const s=1;light([0,26,0],61,3.6);
    ground(490,0x86a858,8);
    towers(0,0,-43,230,21,9,23);
    towers(-71,0,-26,74,6,24,46);
    box(0,2,0,17,4,16,0x92877b,4);
    box(0,4.031,0,18,.178,17,0x66493e);
    tower(g,0,0,0,s);
    for(let j=0;j<15;j++){
      const q=j%2?1:-1;
      tree(q*(17+g.rnd()*5),0,6+j*3.78,6+g.rnd()*5,j%2?leaves:g.greens);
      bush(q*12,0,11+j*3.29,1.6);
    }
    box(0,.017,43,6.83,.068,53,0xc1a481,1);
    for(let i=0;i<5;i++){
      streetLamp(-3.174,.041,52-i*7,.917);
      bench(3.168,.051,47-i*7,-PI/2);
    }
    for(const q of [-1,1]){
      tree(q*6.613,0,52,9.27,leaves);
      rail(q*10.367,.045,18,7.37,.986);
      tree(q*5,0,17,4.6,leaves);
    }
    person(-1.2,.06,39,1,PI);person(-.54,.06,39.4,.947,PI);
    camera([-1.11,1.576,65],[0,32.94,0],67.84);
    camera([8.317,1.64,12.74],[0,31.46,.25],66.43,{near:.197});
  };

  T.gate=g=>{
    const {b,camera,light,ground,towers,tree,box,ball,rod,orb,cyl,sign,roof,turn,house,person,pot,
      gold,brown,ink,red,white,iron,leaves}=g;
    light([0,4,0],17);
    ground(100,0xb89e89);towers(0,0,-39,98,12,9,21);
    for(const s of [-1,1]){
      house(13.68*s,0,-.427,10,13.073,4);
      for(let j=0;j<6;j++){
        house(5.961*s,0,-6-j*4.54,6,5,2);
        tree(s*3.418,0,-7.673-j*4.18,3.64,leaves);
      }
      tree(9.39*s,0,3.21,6.59);pot(7.64*s,0,3.13,1.327,brown);
    }
    for(const x of [-6.591,-3.047,3.047,6.591])for(const z of [-1.913,1.913]){
      cyl(x,3.274,z,.407,6.548,red,2,20);
      cyl(x,.501,z,.434,1.002,ink,7,18);
      cyl(x,.093,z,.493,.186,0x9d9281,4,18);
      for(const a of [1.016,4.706,5.537,6.329])cyl(x,a,z,.434,.123,brown,2);
      for(let k=0;k<3;k++)box(x,6.417+.294*k,z,1.062+k*.528,.264,.937+k*.311,k===1?white:red,2);
    }
    for(const q of [-1,1]){
      const x=4.832*q;
      box(x,2.839,-.846,3.563,5.678,.226,0x70342a,2);
      box(x,.649,0,3.29,1.298,3.898,red,2);
      box(x,1.368,0,3.381,.182,4.044,ink);
      // Gilt guardians behind the protective wooden lattice.
      const end=turn(x,1.461,.237,-q*.214);
      for(const s of [-1,1]){
        rod([s*.18,.99,0],[s*.341,.074,.025],.224,0x854a2d,7,9,.132);
        rod([s*.414,1.864,0],[s*.653,1.321,.317],.166,0xb6844c,7,9,.101);
      }
      cyl(0,1.38,0,.38,.993,0x864d29,7,10,.485);
      orb(0,2.27,0,.343,0xb48746,7);orb(0,2.684,0,.184,brown,2);end();
      for(let i=-7;i<=7;i++)box(x+i*.184,2.973,1.856,.042,3.066,.044,brown,2);
      for(let i=0;i<5;i++)box(x,1.542+.736*i,1.881,2.982,.039,.045,iron);
      sign(x,1.066,1.955,.575,.562,q>0?'風神':'雷神',ink,gold,false,0,true);
      for(const a of [4.777,5.604,6.361])box(0,a,1.88*q,14.962,.287,.42,red,2);
    }
    box(0,5.528,0,13.85,1.376,3.921,brown,2);
    for(let j=-15;j<=15;j++){
      box(j*.449,5.372,2.131,.123,1.214,.167,red,2);
      box(j*.493,7.268,0,.171,.154,6.264,red,2);
    }
    roof(0,7.495,0,17.207,7.639,3.986);
    for(let j=-22;j<=22;j++){
      const v=j*.344;
      if(Math.abs(v)<6.799)rod([v,7.528,3.848],[v,11.483,0],.061,0x354050,9,6);
    }
    box(0,6.167,2.359,1.726,1.027,.22,gold,7);
    sign(0,6.167,2.474,1.581,.901,'金龍山',0x182e35,gold,false,0,true);
    const z=2.385;
    rod([0,4.258,z],[0,5.013,z],.071,ink,7,8);
    ball(0,2.932,z,1.547,1.738,1.547,0xe33822,3,44);
    for(let j=-9;j<=9;j++){
      const h=j*.147,r=1.547*Math.sqrt(1-(h/1.738)**2);
      cyl(0,h+2.932,z,r+.012,.017,0xa52b1e,2,36);
    }
    for(const s of [-1,1]){
      cyl(0,2.932+s*1.509,z,1.07,.283,0x272329,7,36);
      cyl(0,2.932+s*1.684,z,.913,.123,gold,7,36);
    }
    cyl(0,1.144,z,.727,.139,brown,2,24);
    // Wrap the brush lettering to the body of the lantern.
    const index=b.data.length;
    sign(0,2.934,4.03,1.68,2.401,'雷門',0xffffff,0x211416,true);
    const tile=b.data[index+6],base=b.data[index+7];
    b.indices.length-=6;b.data.length=index;
    const uv=[0,0,0];
    b.grid(30,42,uv,25,(u,v)=>{
      const a=(u-.5)*1.382,h=(v-.5)*2.513,r=1.568*Math.sqrt(1-(h/1.738)**2);
      uv[0]=tile+u*.2455;uv[1]=base-v*.2455;
      return [[r*sin(a),h+2.932,z+r*cos(a)],[sin(a),.48*h,cos(a)]];
    });
    for(let j=0;j<21;j++){
      const x=(j%2?1:-1)*(1.826+g.rnd()*5.33);
      const z=2.66+g.rnd()*4.23;
      // Keep a small aisle clear between the second lens and the lantern.
      person(x>0&&x<4.73&&z>3.41?x+2.864:x,.001,z,.864+.222*g.rnd(),g.rnd()*tau);
    }
    camera([.138,1.65,19.136],[0,5.331,1],51.45);
    camera([2.853,1.531,6.326],[-.031,3.238,2.523],60.855);
  };

  T.crossing=g=>{
    const {camera,light,ground,towers,box,turn,sign,tree,person,cart,streetLamp,rod,orb,white,iron,ink,gold,teal,rose,red}=g;
    light([0,9,0],53,2.15);
    ground(341,0x494e58,11);
    towers(0,0,-81,214,20,31,97);towers(0,0,-125,264,23,68,121);
    for(const a of [0,PI/2,PI,1.5*PI]){
      const leave=turn(0,0,0,a);
      for(const s of [-1,1]){
        for(let j=0;j<7;j++){
          box(s*5,.021,-17-j*5.971,.18,.024,3.072,white);
          cart(s*(2.37+4.74*(j%2)),0,-19.68-6.172*j,PI*.5*s,g.pick([iron,white,white,gold,teal]));
        }
      }
      for(let j=-11;j<=11;j++)box(j*1.008,.038,-13.915,.546,.032,5.491,white);
      for(const s of [-1,1]){
        streetLamp(11.82*s,0,-16,1.788);
        rod([11.8*s,6,-16],[8.018*s,6,-16],.06,ink,7);
        box(8.23*s,6,-16,1.129,.419,.266,ink);
        for(let i=-1;i<=1;i++)orb(8.23*s+i*.335,6,-15.847,.143,i===1?red:0x433e38,i===1?6:0);
      }
      for(let j=0;j<33;j++)person((g.rnd()-.5)*21,0,-11.52-g.rnd()*4.68,.834+.216*g.rnd(),(j%2?1:-1)*PI/2);
      leave();
    }
    const diag=turn(0,0,0,-PI/4);
    for(let j=-16;j<=16;j++)box(j*.966,.074,.013,.516,.019,6.174,white);
    for(let j=0;j<63;j++)person((g.rnd()-.5)*31,.061,(g.rnd()-.5)*4.88,.89+g.rnd()*.162,(j%2?1:-1)*PI/2);
    diag();
    const marks=[['東京|TOKYO',0x216891],['渋谷|駅前',white,ink],['春 夏 秋 冬',red],['0 8 6',ink],
      ['星空|LIVE',0x855492],['カフェ',teal],['レコード',gold,ink],['旅の窓',0xbb4253],
      ['アイス',0xe69897],['CITY|LIGHTS',0x315194],['風　音',0x4683a0],['SODA',0xe35739]];
    for(let i=0;i<4;i++){
      const block=turn(0,0,0,i*PI/2);
      box(40,.098,-40,58,.184,58,0xc8c0ab,1);
      for(let k=0;k<4;k++){
        const x=21.584+k*13.6,h=23+g.rnd()*28;
        const d=k===0?19.327:16.716;
        const face=turn(k?x:19.327,0,-d,k?0:-PI/4);
        box(0,h*.5,-9.402,k?13.446:16.937,h,19.621,g.pick([0x859599,0xa5b9bd,0xc8c1bb]),10);
        box(0,3.174,.653,12.238,4.236,.587,0x455e6f,5);
        for(let n=-5;n<=5;n++)box(n*1.145,3.011,.974,.164,4.413,.146,iron,7);
        for(let j=0;j<2;j++){
          const index=(i*3+k+j*4)%marks.length;
          const [word,bg,fg]=marks[index];
          box(0,10+j*10,1.467,11.64,8.14,.305,iron);
          sign(0,10+j*10,1.638,11.033,7.72,word,bg,fg,false,0,true);
        }
        face();
      }
      for(let j=0;j<6;j++)tree(14.914+j*5.11,.16,-14.455,4.244);
      block();
    }
    camera([-5.376,2.389,9.369],[17.741,9.695,-18.584],66.371);
    camera([12.649,31.984,9.814],[-1.072,2.531,-3.357],65.934);
  };

  T.station=g=>{
    const {camera,light,ground,towers,box,cyl,ball,rod,line,sign,turn,tree,person,streetLamp,rail,
      glass,iron,white,eggshell,ink,leaves}=g;
    const brick=0xba634e,stone=0xe4d6b9,roof=0x464b5c;
    light([0,9,1],32,2.47);ground(215,0xd1c6b5);
    towers(8,0,-48,147,9,27,66);towers(0,0,-94,239,12,41,75);
    const arch=(x,y,z,r,c)=>{
      line(t=>[x+cos(t*PI)*r,y+r*sin(PI*t),z],16,.082,c,4,7);
      for(const s of [-1,1])box(x+s*r,y-.775,z,.122,1.59,.137,c,4);
      box(x,y+r,z,.228,.387,.161,eggshell,4);
    };
    function bay(x,z,top=3){
      for(let j=0;j<top;j++){
        const y=2.185+j*3.873;
        box(x,y,z,1.542,2.214,.075,ink);
        box(x,y,z+.035,1.387,2.079,.058,glass,5);
        box(x,y,z+.104,.063,2.059,.064,stone,7);
        box(x,y+.312,z+.104,1.458,.062,.073,stone,7);
        box(x,y-1.128,z+.125,1.83,.183,.357,stone,4);
        if(j===0)arch(x,y+.52,z+.109,.826,stone);
        else box(x,y+1.083,z+.122,1.767,.221,.225,stone,4);
      }
      for(let k=0;k<4;k++)box(x+1.479,.958+3.881*k,z+.051,.32,1.777,.167,stone,4);
    }
    box(0,6.27,-5.35,157,12.54,10.7,brick,12);
    for(const y of [.526,4.101,7.829,11.659,12.32])box(0,y,.015,157,y<1?1.049:.234,.474,stone,4);
    box(0,13.168,-4.716,157,1.396,9.315,roof,9);
    for(let i=-24;i<=24;i++)if(Math.abs(i)>2&&Math.abs(i-14)>2&&Math.abs(i+14)>2)bay(i*3,0);
    for(const x of [-42,0,42]){
      const end=turn(x,0,-.861);
      cyl(0,6.601,0,8.53,13.2,brick,12,8);
      for(const y of [.52,4.194,11.724,12.558,13.25]){
        cyl(0,y,0,8.756,y<1?1.033:.342,stone,4,8);
      }
      for(let j=-2;j<=1;j++){
        const save=turn(0,0,0,(j+.5)*PI/4);
        for(const s of [-1,1]){
          bay(s*1.319,7.927);
          box(s*3.063,6.128,7.989,.397,11.216,.353,stone,4);
          for(let i=0;i<20;i++)box(s*3.049,i*.544+1.491,8.149,.522,.184,.209,stone,4);
        }
        box(0,12.244,7.854,6.439,.439,.423,roof,7);save();
      }
      const r=[8.722,8.357,8.146,7.846,7.598,6.776,5.627,4.074,2.531,1.439];
      for(let i=0;i<r.length-1;i++)cyl(0,13.72+i*.688,0,r[i],.69,roof,9,8,r[i+1]);
      for(let k=0;k<8;k++){
        const t=k*PI/4;
        line(u=>{const i=Math.round(u*(r.length-1));return [r[i]*sin(t),13.383+i*.688,r[i]*cos(t)]},r.length-1,.107,0x777f80,7);
        const face=turn(0,0,0,t+PI/8);
        box(0,14.741,7.582,2.28,2.929,.842,iron,9);
        box(0,14.777,8.034,1.954,1.952,.087,glass,5);
        arch(0,15.188,8.058,1.015,stone);
        box(0,14.824,8.108,.072,2.159,.073,stone,7);
        face();
      }
      cyl(0,19.826,0,1.583,.684,iron,7,12);
      cyl(0,20.794,0,.726,1.435,stone,4,8);
      cyl(0,21.95,0,1.061,1.292,roof,7,8,.163);
      cyl(0,23.325,0,.083,2.135,iron,7);
      box(0,3.617,7.538,7.831,.451,3.572,roof,7);
      sign(0,3.242,7.993,3.795,.739,'東 京 駅',ink,eggshell,false,0,true);
      for(const s of [-1,1])cyl(3.52*s,1.743,9.007,.117,3.486,iron,7);
      end();
    }
    for(const s of [-1,1]){
      for(let i=0;i<8;i++){
        tree(s*(13.6+i*6.624),0,14.671,5.992,leaves);
        streetLamp(s*(10.775+i*6.646),0,20.229,1.275);
      }
      for(let i=0;i<4;i++)box(s*13.671,.011,10+i*5.939,19.112,.022,.152,eggshell);
    }
    for(let i=0;i<33;i++)person((g.rnd()-.51)*42,.031,8.757+g.rnd()*12.623,.886+g.rnd()*.19,g.rnd()*tau);
    camera([-11.08,1.631,41.378],[1.65,8.701,0],53.177);
    camera([11.083,1.612,17.614],[.391,14.681,1.531],50.946);
  };

  function ferry(g,x,y,z,s=1){
    const {turn,box,ball,rod,cyl,rail,ink,white,red,glass}=g,end=turn(x,y,z,.217,0,s);
    ball(0,.302,0,6.345,.868,1.913,white,7,28);
    box(.034,1.417,0,8.702,1.372,3.296,white,7,.241);
    box(.03,1.688,0,8.74,.573,3.332,glass,5,.087);
    for(let j=-4;j<=4;j++)box(j*.964,1.654,0,.079,.674,3.351,white,7);
    box(.071,2.143,0,9.235,.151,3.61,red,7);
    box(2.44,2.611,0,2.148,.855,2.61,glass,5);
    box(2.44,3.053,0,2.475,.114,2.793,white,7);
    cyl(1.718,3.684,0,.039,1.288,white,7,6);
    for(const side of [-1,1]){
      rail(-1.703,2.211,side*1.566,5.441,.554,white,6,1);
      for(let i=0;i<7;i++){
        const k=turn(-5.418-i*1.03,.039,side*(1.411+i*.526),side*.454);
        box(0,0,0,1.82,.009,.161,0xbbdddb,0);k();
      }
    }
    end();
  }
  T.sumida=g=>{
    const {camera,light,water,towers,box,cyl,ball,rod,line,rail,turn,tree,streetLamp,white,iron,ink,red,gold}=g;
    light([1,4,-6],46,3.7);
    water(0,0x358299);towers(0,0,-86,214,19,12,29);towers(0,0,-174,390,24,16,38);
    box(0,.991,-46,299,3.247,10,0x988778,4);
    for(let j=-12;j<=12;j++)tree(j*5.834,2.609,-43.761,4.815);
    // White mesh spire on the far bank.
    const end=turn(-6,0,-110);
    const rad=y=>1.015+5.94*Math.exp(-.0319*y);
    const silver=0xc6cdd1;
    for(let i=0;i<19;i++){
      const h=i*4;
      cyl(0,h+2,0,rad(h)*.77,4,0x768799,7,12,rad(h+4)*.77);
      for(let k=0;k<10;k++){
        const t=k*tau/10;
        const p=(a,y)=>[rad(y)*sin(a),y,rad(y)*cos(a)];
        rod(p(t,h),p(t,h+4),.113,silver,7,6);
        rod(p(t,h),p(t+tau/10,h+4),.058,silver,7,5);
        rod(p(t,h),p(t-tau/10,h+4),.058,silver,7,5);
      }
    }
    for(const [y,r] of [[55,5.148],[70.9,3.354]]){
      cyl(0,y-1.432,0,r*.46,2.881,silver,7,26,r);
      cyl(0,y+.638,0,r,1.441,0x49586b,5,26,r*1.038);
      for(const j of [0,1.038,1.55])cyl(0,y+j,0,r*1.056,.246,white,7,26);
    }
    cyl(0,79,0,1.332,7,silver,7,16,.792);cyl(0,89.323,0,.766,14.342,white,7,16,.382);
    for(let j=0;j<9;j++)cyl(0,83.3+j*1.53,0,.757-j*.038,.194,iron,7);
    end();
    box(19.078,17.072,-51.119,8.834,34.142,10.11,0xdfa247,10);
    for(let j=0;j<5;j++)box(19.078,32.029+j*.384,-51.1,9.415,.445,10.8,white,4);
    box(29.114,6.133,-48.5,9.363,12.2,7.081,ink,5);
    ball(28.135,14.138,-48.5,4.37,2.256,2.359,gold,7,18);
    rod([29.614,14.463,-48.5],[36.878,17.855,-48.5],2.099,gold,7,12,.034);
    for(const s of [-1,1]){
      const z=-16+s*2;
      box(0,5.483,z,112,.879,.417,0xd04431,7);rail(0,5.93,z,112,1.026,red,61,4);
      for(let j=-2;j<=2;j++){
        const a=j*22;
        line(t=>[a+21.941*(t-.5),1.388+3.251*sin(PI*t),z],18,.335,red,7);
        for(let k=0;k<=20;k++){
          const top=1.388+3.251*sin(PI*k/20);
          box(a+21.941*(k/20-.5),(5.314+top)/2,z,.127,5.314-top,.228,red,7);
        }
      }
      for(let j=-3;j<=3;j++){
        const x=11+j*22;
        box(x,1.573,z,2.489,5.533,1.974,0x897e73,4);
        streetLamp(x,5.93,z,.929);
      }
    }
    box(0,5.724,-16,112,.451,4.091,iron,11);
    ferry(g,.54,0,-1.22);
    camera([.98,2.14,24.13],[1.331,12.13,-16],56.07);
    camera([11.588,1.43,10.825],[.49,2.132,-1.33],47.46);
  };

  T.harajuku=g=>{
    const {camera,light,ground,towers,box,cyl,rod,ball,orb,line,turn,sign,house,person,pot,teal,ink,rose,
      white,red,gold,eggshell,iron}=g;
    light([0,3,2],11,.91);ground(82,0xc6927f,1);towers(0,0,-45,92,11,15,39);
    const candy=[0xfc8398,0x85ccca,0xef934c,0xffcd47,0x9583c9,0xf4afc2];
    const words=['クレープ','リボン','ドーナツ','花　屋','ミルク','古着','ニット','珈琲','雑貨','布・糸'];
    for(const s of [-1,1]){
      for(let j=0;j<9;j++){
        const leave=turn(s*3.727,0,4.306-5.411*j,-s*PI/2);
        const color=candy[((j%5)*3+2+s)%candy.length];
        house(0,0,0,5.227,10.272+(j%4)*2.41,3,g.pick([0xd99b85,white,0xd4efea,eggshell,0xd7cfdb]));
        box(0,3.825,.132,5.069,.895,.287,color);
        const k=(j*2+(s+1)/2)%words.length;
        sign(0,3.825,.281,3.943,.85,words[k],color,ink,false,0,true);
        for(let i=-5;i<=5;i++){
          box(i*.454,3.056,.724,.457,.126,1.444,i%2?color:white,3);
          box(i*.454,2.896,1.436,.454,.372,.037,i%2?color:white,3);
          ball(i*.454,2.72,1.435,.225,.123,.028,i%2?color:white,3,8);
        }
        pot(-2.024,0,1.011,.817,color);
        leave();
      }
      cyl(3.238*s,3.228,0,.182,6.453,white,7);
      cyl(3.238*s,1.146,0,.311,2.291,rose,7);
      for(let j=0;j<12;j++){
        const t=j*.267;
        orb(s*(2.844-.183*sin(j*2.48)),2.632+t,.132+.13*cos(j*2.48),.286,candy[(j+3+s)%6],14);
      }
    }
    const arch=t=>[3.274*cos(t*PI),5.857+1.511*sin(t*PI),0];
    line(arch,38,.136,white,7,10);
    for(let i=0;i<=30;i++)orb(...arch(i/30),.258,candy[(i*7)%6],14);
    box(0,5.549,.034,5.694,1.399,.284,white,7,.134);
    sign(0,5.569,.196,5.213,1.276,'竹 下 通 り|T A K E S H I T A',0xc53f67,white,false,0,true);
    for(let j=0;j<34;j++)person((g.rnd()-.5)*4.561,.017,-2.801-g.rnd()*20,.841+.22*g.rnd(),(j%2)*PI);
    // A small crêpe in the open counter window, with fluted whipped cream.
    const stall=turn(-2.317,0,3.145,1.264);
    box(0,.548,-.252,2.134,1.096,.705,0xe28388,1);
    box(0,1.094,-.429,2.134,.134,.783,0xfca8ac,2);
    box(0,1.294,-.524,2.134,.211,.427,0xd27076,2);
    for(let k=-2;k<=2;k++){
      const c=k%2?0x83b5a8:0xd97d83;
      cyl(k*.43,1.531,-.446,.152,.31,c,14,18,.162);
      for(let j=0;j<14;j++){
        const a=tau*j/14;
        orb(k*.43+.112*sin(a),1.716+g.rnd()*.097,-.446+.11*cos(a),.054,j%3?red:white,14,8);
      }
    }
    box(0,1.066,.115,2.187,.056,.641,eggshell,2);
    const end=turn(0,1.096,.133,-.19,.065);
    cyl(0,.061,0,.064,.121,0xd3eddd,14,22,.081);
    cyl(0,.173,0,.043,.239,0xf5aeaf,3,32,.112);
    cyl(0,.201,0,.069,.027,white,3,32,.078);
    box(0,.23,.082,.117,.052,.026,0xb63959,0,.008);
    sign(0,.23,.096,.106,.046,'イチゴ',0xb63959,white,false,0,true);
    cyl(0,.309,0,.094,.085,0xe7a858,0,26,.129);
    for(let i=0;i<12;i++){
      const a=tau*i/12;
      ball(.089*sin(a),.361+.01*cos(5*a),.089*cos(a),.034,.038,.036,white,14,10);
    }
    for(let i=0;i<5;i++){
      const a=1.257*i;
      const berry=turn(.067*sin(a),.399+.023*cos(2*a),.054*cos(a),a,.091,1,.451);
      ball(0,.017,0,.033,.039,.032,0xcb2332,14,14);
      cyl(0,.047,0,.03,.045,0xd42431,14,14,.011);
      for(let k=0;k<29;k++){
        const r=k<17?.033:.027;
        orb(r*sin(k*2.4),.004+k*.00185,r*cos(k*2.4),.00182,0xffcf89,0,6);
      }
      berry();
    }
    for(let i=0;i<7;i++)ball(.022*sin(i),.439,.019*cos(i),.028,.037,.029,white,14);
    end();stall();
    camera([-.397,1.661,9.521],[.26,3.91,-1],53.03);
    camera([-1.574,1.701,3.445],[-2.176,1.392,3.174],44.82,{near:.008,inside:[1.14,1.06,.99]});
  };

  T.odaiba=g=>{
    const {camera,light,water,towers,box,cyl,rod,line,rail,tree,ball,bush,turn,person,white,glass,iron}=g;
    light([0,5,-3],45,5.81);water(.024,0x307ca1);
    towers(-8,0,-124,319,24,7,27);towers(0,0,-176,445,28,17,39);
    tower(g,-22,0,-126,.527);ferry(g,-1,0,-6,.568);
    for(const s of [-1,1]){
      const x=s*31.233;
      for(const z of [-38,-46]){
        box(x,17.04,z,.969,34.08,1.091,white,7);
        box(x,3.066,z,2.024,6.129,2.623,0xadb0b2,4);
        box(x,34.056,z,1.277,1.49,1.21,white,7);
        g.orb(x,34.89,z,.14,0xff5856,6);
      }
      for(const y of [10.5,16.37,31.11,33.833])box(x,y,-42,.943,.937,8.649,white,7);
      for(let j=0;j<13;j++)rod([x,31.513,-46+8*j/13],[x,33.39,-46+8*(j+1)/13],.076,white,7,5);
      for(let j=0;j<7;j++)box(s*(47.11+17.32*j),5.52,-42,1.277,11.04,7.782,0xb1b5b2,4);
    }
    for(const z of [-38,-46]){
      const cable=t=>[t*62.466-31.233,15.962+18.105*(t*2-1)**2,z];
      line(cable,64,.228,white,7,9);
      for(let i=1;i<38;i++){
        const [x,y]=cable(i/38);rod([x,11.139,z],[x,y,z],.051,white,7,6);
      }
      for(const s of [-1,1]){
        const arc=t=>[s*(31.233+t*37.122),34.068-22.521*t-3.261*sin(PI*t),z];
        line(arc,27,.189,white,7,9);
        for(let i=1;i<21;i++){
          const [x,y]=arc(i/21);rod([x,11.139,z],[x,y,z],.048,white,7,6);
        }
      }
      for(let i=-79;i<=79;i++)rod([i*1.631,9.013,z],[(i+1)*1.631,11.124,z],.092,white,7,6);
      rail(0,11.18,z,252,.443,white,98,1);
    }
    for(const y of [8.919,11.093])box(0,y,-42,259,.438,8.202,0xc8d1d3,7);
    ball(0,-.733,23.558,44.37,2.127,15.1,0xe3c28c,4,58);
    for(let i=0;i<16;i++){
      const x=(i%2?1:-1)*(9.23+.78*i);
      tree(x,1,19.773+g.rnd()*4.5,6+g.rnd()*3);
      bush(x,1,19.487,2.386);
    }
    for(let j=0;j<52;j++){
      const k=turn(-6+g.rnd()*14,1.211+g.rnd()*.2,20.312+g.rnd()*1.5,g.rnd()*tau);
      ball(0,0,0,.105,.042,.067,white,14,8);k();
    }
    for(let j=0;j<4;j++)person(2+j*.794,.726,13.218,.825+g.rnd()*.27,PI+.14*j);
    camera([6.75,3.172,23.678],[.58,11.026,-21.25],63.897);
    camera([-7.491,3.351,18.929],[5.14,2.09,5.111],54.619);
  };
  T.tram=g=>{
    const {camera,light,ground,towers,box,cyl,rod,turn,train,rail,sign,tree,bush,house,person,orb,ball,
      white,iron,teal,ink,eggshell,rose}=g;
    light([0,2,0],17,1.218);
    ground(127,0x85786b,11);towers(0,0,-49,142,18,10,25);
    for(let i=-6;i<=6;i++){
      house(i*6.21,0,-8.457,5.969,6+(i*i)%3*2,2,g.pick([white,eggshell,0xaba8a6,0xdfb1a0]));
      tree(i*6.341+.8,0,-6.137,3.8,g.leaves);
      cyl(i*12.582,4.57,-3.921,.128,9.14,iron,7,8);
      for(const y of [5.148,6.879,7.212]){
        g.line(t=>[(i+t)*12.582,y-.211*sin(t*PI),-3.921],10,.036,iron,7);
        box(i*12.582,y,-1.789,.087,.111,4.612,iron,7);
      }
    }
    for(let j=-50;j<=50;j++)box(j*.775,.055,0,.251,.111,2.65,0x624435,2);
    for(const z of [-.72,.72])box(0,.167,z,95,.113,.109,iron,7);
    rod([-61,4.792,0],[61,4.792,0],.027,iron,7,5);
    train(0,.208,0,12.869,0xd1a243,0xb93e29,eggshell);
    for(const s of [-1,1]){
      rod([.3,3.547,.221*s],[1.167,4.23,.221*s],.054,ink,7,6);
      rod([1.167,4.23,.221*s],[.191,4.768,.221*s],.037,ink,7,6);
    }
    box(-2.67,.39,-2.881,18,.78,2.679,0xa29a8b,4);
    box(-2.67,.795,-1.911,18.002,.035,.309,0xffd664,1);
    for(let j=0;j<5;j++){
      box(2-j*2.774,2.178,-3.78,.11,3.358,.11,teal,7);
      person(1.017-j*2.56,.784,-2.889,.91+.09*g.rnd());
    }
    box(-3.559,3.942,-3.05,12.343,.245,2.12,teal,7);
    box(.68,3.418,-3.58,2.412,.723,.142,white,7);
    sign(.68,3.418,-3.5,2.27,.648,'三 ノ 輪 橋',white,ink,false,0,true);
    rail(0,0,2.317,42,.902,teal,21,3);
    for(let i=-8;i<=10;i++){
      const x=i*.927;
      bush(x,.067,2.954,.646);
      for(let j=0;j<5;j++){
        const z=2.775+g.rnd()*.497,h=.507+g.rnd()*.48,v=x+g.rnd()*.631;
        cyl(v,h-.202,z,.012,.442,teal,8,6);
        const c=g.pick([rose,0xcb334a,eggshell,0xf17d41]);
        for(let k=0;k<6;k++)orb(v+.057*cos(k*PI/3),h,z+.053*sin(k*PI/3),.041,c,3,6);
        orb(v,h+.014,z,.045,0xffb139);
      }
    }
    sign(.68,3.418,-3.657,2.27,.648,'三 ノ 輪 橋',white,ink,false,PI,true);
    camera([11.064,1.896,4.689],[4.169,1.873,.123],46.05);
    camera([5.66,2.334,-3.373],[-.911,2.599,-2.27],53.32);
  };
})();
