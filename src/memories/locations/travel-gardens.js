'use strict';
(()=>{
  const {PI,tau,cos,sin}=Apt,T=Apt.destinations;
  function torii(g,x,y,z,r,red=false){
    const {turn,box,cyl,rod,ink,gold,teal}=g;
    const end=turn(x,y,z,0,0,r),wood=red?0xdd4423:0x9d7251;
    for(const s of [-1,1]){
      rod([1.323*s,.029,0],[1.218*s,3.079,0],.156,wood,2,18,.129);
      cyl(1.318*s,.302,0,.173,.612,red?ink:0x837868,7,14);
      cyl(1.219*s,2.952,0,.203,.111,wood,2,18);
      cyl(1.312*s,.622,0,.17,.042,red?gold:teal,7,14);
    }
    box(0,2.467,0,3.412,.171,.172,wood,2);
    box(0,2.713,0,.238,.517,.151,wood,2);
    if(!red){
      box(0,2.707,.102,.369,.537,.062,0x55423a,2);
      for(const x of [-.107,0,.107])g.orb(x,2.733,.142,.048,gold,7,8);
    }
    for(let j=-9;j<=9;j++){
      const x=j*.214,t=turn(x,3.142+.148*(j/9)**4,0,0,.305*(j/9)**3);
      box(0,0,0,.256,.217,.312,wood,2);
      box(0,.145,0,.265,.096,.364,red?ink:0x664633,7);
      t();
    }
    end();
  }
  T.meiji=g=>{
    const {box,ground,tree,bush,person,turn,cyl,ball,sign,light,camera,roof,rnd,teal,ink,brown,eggshell,red}=g;
    const tones=[0x254833,0x2b523c,0x487449,0x427453,0x28452b,0x2b6234];
    light([0,5,0],26,1.53);ground(150,0xc9b9a5,4);
    box(0,-.011,-14,112,.023,130,0xb8a58d,4);
    for(const s of [-1,1])for(let i=0;i<6;i++)bush(12.78*s,.218,11-i*9,5.573,tones);
    torii(g,0,0,0,3.31);torii(g,0,0,-36,2.691);
    for(const s of [-1,1]){
      for(let i=0;i<17;i++){
        const z=14-i*3.656;
        tree(s*(8.831+3.637*rnd()),0,z,13.79+5.84*rnd(),tones);
        bush(s*(7.542+1.57*rnd()),0,z,1.717,tones);
      }
      for(let j=0;j<5;j++)person(s*(1.35+2.845*rnd()),0,-6-j*3.367,.993,rnd()*6.2);
      const f=turn(s*5.798,0,-11.866,-s*PI/2);
      g.rail(0,0,0,43,.798,brown,22,1);f();
    }
    for(let j=-3;j<=3;j++)tree(j*6,0,-58,12+4*rnd(),tones);
    for(let j=0;j<3;j++)person(-1.874+j*1.011,0,3.21-j*.743,1,PI);
    const rack=turn(5.51,0,8.72,-PI/2);
    box(0,1.566,0,7.674,3.14,.531,brown,2);
    roof(0,3.547,.37,8.323,1.683,.547);
    const words=['清風','朝日','松','花月','金波','山水','白鶴','千代','祝'];
    for(let j=0;j<4;j++){
      box(0,j*.758+.184,.489,7.817,.064,.849,brown,2);
      for(let i=-4;i<=4;i++){
        const a=i*.844,y=j*.758+.568,k=(i*4+18+j*3)%9,c=[red,teal,0x233461][k%3];
        cyl(a,y,.654,.351,.644,eggshell,3,16);
        for(const q of [-1,1]){
          cyl(a,y+.283*q,.654,.368,.065,0xc3a981,3,16);
          cyl(a,y+.207*q,.654,.363,.025,ink,3,16);
          ball(a+.207*q,y,.937,.057,.227,.033,c,3,8);
        }
        sign(a,y,1.015,.399,.451,words[k],0xffefd0,c,true);
      }
    }
    rack();
    camera([1.782,1.727,17.71],[0,5.266,-.753],51.25);
    camera([1.127,1.536,10.053],[5.045,1.634,8.576],47);
  };
  T.nezu=g=>{
    const {light,camera,box,ground,tree,rod,turn,cyl,ball,orb,line,bush,rnd,month,red,ink}=g;
    const stone=0x828082;
    light([0,2,0],11,.865);ground(93,0x8e9451,8);
    box(0,.031,0,2.184,.132,60,0xb9ad96,1);
    for(let i=0;i<15;i++)torii(g,0,0,4.833-i*1.645,.927,true);
    const blooming=month===4||month===5;
    for(const s of [-1,1])for(let i=0;i<14;i++){
      const x=(2.704+rnd()*1.17)*s,z=8.441-i*2.313;
      if(i%2)tree(x*1.379,0,z,5.616+4.22*rnd(),g.greens);
      for(let j=0;j<3;j++){
        const a=x+.61*j*s,d=z+j*.614;
        bush(a,0,d,.894+rnd()*.834,blooming&&j!==1?[0xbf336a,0xec6681,0xfea9b0]:g.greens);
      }
    }
    for(let i=0;i<3;i++)g.person(.534-i*.463,.107,-7.277-i*1.73,.953,PI);
    for(const s of [-1,1]){
      box(6.735*s,1.02,0,.281,2.061,42,0xb0a692,4);
      box(6.735*s,2.117,0,.469,.121,42,0x444f5a,7);
      for(let j=-4;j<4;j++)tree(9.396*s,0,3.423*j,7+g.rnd()*4,g.greens);
    }
    const fox=turn(1.854,0,5.427,-.353);
    for(const [w,y] of [[.892,.082],[.727,.294],[.789,.537],[.646,.683]]){
      box(0,y,0,w,.215,w,stone,4,.044);
    }
    ball(0,1.127,-.021,.236,.438,.219,stone,4,21);
    for(const s of [-1,1]){
      ball(s*.146,.949,-.092,.139,.218,.187,stone,4,14);
      rod([.136*s,1.247,.131],[.122*s,.807,.19],.067,stone,4,9,.045);
      ball(.121*s,.812,.201,.083,.064,.116,stone,4,10);
    }
    line(t=>[.197+.133*sin(PI*t),.867+t*.545,-.177-.174*sin(t*PI*.9)],13,.091,stone,4,8);
    const h=turn(0,1.594,.084,-.49);
    ball(0,0,0,.207,.213,.193,stone,4,22);
    ball(0,-.06,.146,.117,.083,.177,stone,4,16);
    ball(0,-.019,.301,.053,.033,.042,ink,7,10);
    for(const s of [-1,1]){
      const q=turn(.132*s,.169,0,0,-.221*s);
      cyl(0,.078,0,.096,.265,stone,4,7,.009);cyl(0,.076,.032,.064,.206,0x4a4247,4,6,.007);q();
      ball(s*.109,.031,.159,.042,.013,.016,ink,7,9);
    }
    h();g.cyl(0,1.421,.049,.234,.082,red,3,14);
    g.panel([-.084,1.162,.24],[.086,1.162,.24],[.191,1.453,.187],[-.186,1.453,.187],red,3);
    orb(0,1.347,.233,.045,g.gold,7);fox();
    camera([-.051,1.453,7.487],[.111,1.604,-.886],62.84);
    camera([.58,1.578,7.01],[1.798,1.329,5.427],44);
  };
  T.hama=g=>{
    const {light,camera,box,roof,rail,ball,cyl,rod,orb,turn,water,tree,towers,person,rnd,leaves,ink,oak,eggshell,brown,gold}=g;
    light([0,3,0],19,1.47);water(0,0x407c77);
    towers(0,0,-108,254,20,21,58);
    towers(-31,0,-46,70,8,24,48);towers(38,0,-65,90,7,16,41);
    box(0,.114,-24,215,.557,26,0x698657,8);
    for(let j=-10;j<=10;j++)tree(3.238*j,0,-14-rnd()*3,5+4*rnd(),j%3?g.greens:leaves);
    for(let j=-19;j<=19;j++)ball(j*1.53,.091,-10.83,.893,.4+.414*rnd(),1.091,0x675f52,4,8);
    box(0,.966,0,10.874,.345,8.457,brown,2);
    for(let j=-3;j<=3;j++)for(const s of [-1,1])cyl(j*1.589,.419,s*3.77,.142,1.335,oak,2,9);
    box(0,2.329,0,8.096,2.412,6.034,eggshell,4);
    for(const j of [-1,1]){
      const quit=turn(0,0,0,PI*j/2);
      box(0,2.398,4.057,5.87,1.861,.084,ink,5);
      for(let x=-3;x<=3;x++)box(x,2.39,4.166,.138,2.51,.22,oak,2);
      quit();
    }
    box(0,2.407,3.037,7.97,1.986,.11,0xe5cca5,4);
    for(let j=-18;j<=18;j++)box(j*.219,2.401,3.12,.026,1.817,.046,oak,2);
    for(let j=0;j<6;j++)box(0,1.516+j*.32,3.142,8.02,.031,.037,brown,2);
    for(let j=-4;j<=4;j++)box(j,2.394,3.207,.104,2.521,.171,oak,2);
    roof(0,3.754,0,11.376,9.706,1.959,0x58515a);
    for(const s of [-1,1]){
      box(10.5*s,.911,1.428,10.149,.228,1.832,oak,2);
      for(const z of [.573,2.283])rail(10.5*s,1.025,z,10,.812,0xc28753,11,1);
      for(let j=0;j<6;j++)box((5.83+j*1.72)*s,.397,2.059,.143,.911,.165,brown,2);
    }
    person(-6.737,1.025,1.466,.948,PI*.5);
    box(0,1.253,3.787,.547,.238,.472,brown,2);
    box(0,1.383,3.787,.659,.036,.492,0xa26747,2,.012);
    box(0,1.411,3.787,.394,.021,.222,0x672d29,14,.009);
    for(const z of [3.677,3.897])box(0,1.423,z,.402,.022,.007,gold,7);
    cyl(-.084,1.438,3.784,.048,.036,0x58433a,4,28);
    cyl(-.084,1.478,3.784,.062,.074,0x74988c,14,34,.081);
    cyl(-.084,1.516,3.784,.076,.004,0x6a8f32,4,36);
    for(let i=0;i<77;i++){
      const a=i*2.39,r=.064+.01*rnd();orb(-.084+r*cos(a),1.518,3.784+r*sin(a),.001+.002*rnd(),0xb7d26c,4,5);
    }
    cyl(.087,1.429,3.785,.075,.018,eggshell,14,32,.08);
    for(let j=0;j<5;j++)ball(.087+.019*sin(j*tau/5),1.464,3.785+.019*cos(j*tau/5),
      .027,.026,.029,0xe793a2,3,12);
    orb(.087,1.488,3.785,.012,0xf9cd55,0,12);
    rod([.17,1.447,3.84],[.193,1.447,3.715],.005,oak,2,5,.002);
    camera([8.843,2.469,17.843],[0,3.351,.114],45.7);
    camera([.132,1.712,4.107],[0,1.466,3.794],54.5,{near:.017,water:false,inside:[1.07,1.024,.985]});
  };
  T.wisteria=g=>{
    const {light,camera,water,turn,line,towers,tree,box,ball,person,bush,cyl,orb,rnd,pick,month,red,gold,oak,brown}=g;
    const bloom=month===4||month===5;
    light([0,2,0],12,1.029);water(0,0x3e726e);
    towers(0,0,-46,126,19,9,21);
    box(0,.012,-15,57,.413,13.263,0x688146,8);
    for(let i=-6;i<=6;i++)tree(i*3,0,-10.043,4.937+rnd()*4.029);
    for(const s of [-1,1]){
      box(9.398*s,.075,0,10.57,.399,43,0x7d9659,8);
      for(let i=-4;i<=4;i++)bush((5.76+rnd())*s,0,i*2.14,2.137);
    }
    const arch=x=>.303+1.557*(1-x*x/24.01);
    for(let j=-17;j<18;j++){
      const x=j*.284,h=arch(x),done=turn(x,h,-2.727,0,Math.atan(-.1297*x));
      box(0,0,0,.363,.112,2.303,red,2);
      for(const z of [-1.122,1.122])box(0,-.163,z,.371,.315,.167,0x8e3026,2);
      done();
      if(j%2===0)for(const z of [-3.776,-1.694]){
        cyl(x,h+.561,z,.066,1.163,red,2,8);orb(x,h+1.153,z,.096,gold,7);
        if(j%6===0)cyl(x,h*.438,z,.099,h,red,2,9);
      }
    }
    for(const z of [-3.776,-1.694])for(const a of [.284,.654,1.009])
      line(t=>[9.766*(t-.5),arch(9.766*(t-.5))+a,z],29,.048,red,2,8);
    person(-1.213,arch(-1.213)+.052,-2.629,1,-1.424);
    person(.497,arch(.497)+.052,-2.821,.943,1.648);
    function arbor(x,z,w,d,y,n){
      for(const s of [-1,1]){
        for(const v of [-1,1])box(x+s*w/2,y/2,z+v*d/2,.114,y,.117,oak,2);
        box(x,y,z+s*d/2,w+.5,.136,.125,brown,2);
      }
      for(let i=0;i<16;i++)box(x+(i/15-.5)*w,y+.126,z,.097,.119,d+.451,oak,2);
      const colors=bloom?[0xc7a3ee,0xae81dd,0x9975cf,0xb999ee,0xddaefe]:g.greens;
      for(let i=0;i<n;i++){
        const a=x+w*(rnd()-.5),b=z+d*(rnd()-.5),h=.269+.705*rnd();
        ball(a,y+.173,b,.523,.207,.461,pick(g.greens),8,6);
        const c=pick(colors);
        if(bloom){
          cyl(a,y-h*.483,b,.016,h,c,16,7,.106);
          for(let m=0;m<12;m++){
            const r=.073*(1-.786*m/12),f=m*2.4;
            ball(a+r*sin(f),y-h*m/12,b+r*cos(f),r,.064,r,m%3?c:pick(colors),8,5);
          }
        }else if(i%3===0)ball(a,y-h*.21,b,.137,h*.344,.152,c,8,6);
      }
    }
    arbor(-3.417,3.536,3.442,3.757,3.881,143);
    arbor(3.949,4.439,3.112,3.574,3.446,138);
    camera([.13,1.496,7.047],[0,1.882,-2.76],54.43);
    if(bloom)camera([1.164,2.178,7.239],[2.449,2.808,3.543],47);
    else camera([3.857,.824,1.787],[.951,1.358,-2.61],51.4);
  };
  T.panda=g=>{
    const {ground,light,camera,tree,bush,spray,rod,orb,turn,ball,line,cyl,box,rnd,ink,brown,white}=g;
    ground(77,0x71854b,8);light([0,1.14,0],3.516,.551);
    for(let i=-4;i<=4;i++){
      tree(i*1.26,0,-5,4.237+rnd()*3.218);bush(i*.956,.132,-3.592,1.883);
    }
    for(const s of [-1,1]){
      spray(s*1.954,0,-1.41,3.187,g.greens);
      bush(1.835*s,0,-.342,.97);
    }
    const woodColor=0x734533;
    rod([-2.563,.739,.155],[2.34,1.427,-.223],.142,woodColor,2,17,.104);
    rod([1.011,0,-.11],[1.462,2.225,-.256],.167,brown,2,16,.103);
    rod([-1.583,0,.07],[-1.954,2.26,.06],.17,brown,2,13,.097);
    for(let i=0;i<6;i++){
      const k=turn(-.891-i*.114,0,-.551,i*1.278,.113*(i-2));
      cyl(0,.907,0,.026,1.814,.5>rnd()?0x7a9d3a:0x466629,8,9);
      for(let j=0;j<6;j++){
        const a=turn(0,.876+.151*j,0,j*2.01,-1.435);
        ball(0,.162,0,.033,.194,.014,0x689732,8,8);a();
      }
      k();
    }
    const animal=turn(-.049,1.219,.018,-.113,.132);
    const tan=0xc5532c,rust=0xa74024,black=0x332323,lightFur=0xfdf0d9;
    const tail=t=>[.317+t*.519,.237-.449*t*t,-.035+.257*t];
    for(let i=0;i<10;i++){
      const r=.077-.034*i*i/100,c=i%2?0xe49048:0x934128;
      rod(tail(i/10),tail((i+1)/10),r,c,3,16,r-.004);
      ball(...tail((i+.52)/10),r*.976,r*1.046,r*1.088,c,3,12);
    }
    orb(...tail(1),.041,0xe49048,3,14);
    ball(.008,.221,0,.368,.173,.177,tan,3,24);
    ball(0,.133,0,.299,.119,.157,black,3,20);
    for(const s of [-1,1])for(const k of [-1,1]){
      const x=.209*s+.027*k,z=.082*k;
      ball(x,.131,z,.095,.145,.088,black,3,15);
      ball(x-.035,.018,z,.094,.05,.057,black,3,15);
    }
    const face=turn(-.269,.32,.056,-.343,.05);
    ball(0,0,0,.194,.169,.177,rust,3,26);
    for(const s of [-1,1]){
      const ear=turn(.131*s,.127,.011,0,-s*.417);
      ball(0,.027,0,.072,.092,.044,lightFur,3,17);
      ball(0,.028,.015,.052,.068,.037,black,3,16);
      ear();
      const mask=turn(.115*s,-.044,.084,s*.663,-.684*s);
      ball(.015*s,0,0,.062,.111,.06,lightFur,3,18);mask();
      ball(.077*s,.023,.151,.055,.072,.035,0x772e20,3,14);
      const brow=turn(.087*s,.086,.143,s*.38,-.307*s);
      ball(0,0,0,.052,.024,.017,lightFur,3,12);brow();
      ball(.077*s,.027,.181,.022,.025,.014,black,14,16);
      orb(.077*s+.007,.036,.192,.006,white,6,8);
      ball(.032*s,-.051,.173,.064,.057,.047,lightFur,3,17);
      for(let i=0;i<2;i++)rod([s*.058,-.051-i*.009,.212],[s*.168,-.046-i*.026,.227],.0007,lightFur,3,5);
    }
    ball(0,-.033,.216,.031,.022,.021,black,14,16);
    line(t=>[.066*(t-.5),-.066-.006*sin(t*PI),.215],8,.0022,black,3);
    face();animal();
    camera([.46,1.637,2.089],[.073,1.368,.006],48.5,{highlight:[-.365,1.561,.139]});
    camera([-.539,1.639,.927],[-.318,1.551,.174],37.85,{near:.024});
  };
  function bike(g,x,y,z){
    const {turn,line,rod,box,ball,ink,white,brown,iron}=g,e=turn(x,y,z,-.13,.025);
    const c=0x2d8c9a;
    for(const s of [-1,1]){
      const a=.522*s;
      line(t=>[a+.326*sin(tau*t),.341+.326*cos(tau*t),0],43,.024,ink,4,8);
      line(t=>[a+.302*sin(tau*t),.341+.302*cos(tau*t),0],41,.008,0xe9e1cd,7,6);
      for(let j=0;j<18;j++)rod([a,.341,0],[a+.3*sin(tau*j/18),.341+.3*cos(tau*j/18),0],.0026,0xb0b0ab,7,5);
      for(const z of [-.054,.054]){
        rod([a,.341,z],[s>0?.383:-.146,.764,z],.017,c,7,8);
        if(s<0)rod([a,.341,z],[0,.317,z],.019,c,7,8);
      }
    }
    const frame=[[-.177,.932,0],[0,.317,0],[.385,.752,0],[-.148,.777,0]];
    for(let i=1;i<frame.length;i++)rod(frame[i-1],frame[i],.024,c,7,9);
    rod([.417,.633,0],[.355,1.061,0],.023,iron,7);
    rod([.355,1.061,-.307],[.355,1.061,.307],.018,iron,7);
    ball(-.193,.934,0,.142,.039,.077,brown,3,13);
    for(const s of [-1,1])rod([.269,1.047,s*.301],[.384,1.061,s*.301],.032,brown,3);
    line(t=>[.099*cos(t*tau),.318+.099*sin(t*tau),.072],18,.014,iron,7,6);
    rod([-.521,.317,.066],[0,.237,.076],.006,ink,7);
    rod([-.521,.377,.066],[0,.419,.076],.006,ink,7);
    rod([.014,.326,.071],[-.096,.204,.119],.013,iron,7);
    box(-.096,.204,.129,.12,.023,.086,ink,7);e();
  }
  T.showa=g=>{
    const {light,camera,box,ground,spray,tree,bench,bush,person,rnd,fall,greens,pick,ball,rod}=g;
    light([0,3,0],21,1.172);ground(163,0x859854,8);
    box(0,0,-11,7.395,.094,92,fall?0xc99c54:0xbc9d75,4);
    const tones=fall?[0xffcf3f,0xeab62e,0xf7c12e,0xe79519,0xf9dd44]:[0x75ae52,0x8bb943,0x879e38,0x68a553];
    for(const s of [-1,1]){
      for(let j=0;j<11;j++){
        const z=10.161-j*4.922;
        if(j<5)spray(s*3.823,.014,z,7.16+rnd(),tones,1.293);
        else tree(s*3.823,0,z,7.24+rnd(),tones,1.305);
        bush(s*6.794,.15,z,2.177,greens);
      }
      for(let j=0;j<4;j++)person(s*(.824+rnd()*2.332),.051,-5.269-j*6.325,.914+.139*rnd(),s>0?PI:0);
    }
    for(let j=0;j<5;j++)tree(-10+j*5,0,-44,9,tones);
    for(let i=0;i<392;i++){
      const x=(rnd()-.5)*6.836,z=12-rnd()*22;
      if(fall||i%11===0)ball(x,.071,z,.051,.012,.079,pick(tones),8,5);
      if(i<170){
        const a=4.349+1.3*rnd(),d=4.66*rnd(),h=.369*rnd()+.266;
        rod([a,0,d],[a,h,d],.009,0x639233,8,5);
        ball(a,h,d,.08,.052,.092,pick([0xe67463,0xff9db1,0xc63352,0xffca53,0xffebde]),8,6);
      }
    }
    bench(3.382,.047,2.31,-PI/2);bike(g,2.668,.054,2.343);
    camera([0,1.566,9.038],[0,2.536,-3.611],58);
    camera([1.323,1.038,4.348],[2.64,.657,2.37],45.8);
  };
})();
