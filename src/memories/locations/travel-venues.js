'use strict';
(()=>{
  const {PI,tau,cos,sin}=Apt,T=Apt.destinations;
  function truss(g,x,y,z,width,h=.32,c=0x53536a){
    const {rod}=g;
    for(const s of [-1,1])rod([x-width/2,y+s*h/2,z],[x+width/2,y+s*h/2,z],.032,c,7,6);
    const n=Math.ceil(width/(h*1.17));
    for(let j=0;j<n;j++){
      const dy=(j%2?1:-1)*h/2;
      rod([x-width*.5+j*width/n,y-dy,z],[x-width*.5+(j+1)*width/n,y+dy,z],.02,c,7,5);
    }
  }
  T.dome=g=>{
    const {b,turn,box,cyl,ball,orb,rod,rail,sign,tree,towers,person,ground,camera,light,iron,white,red,teal,ink,glass}=g;
    light([0,9,9],36,2.317);ground(117,0xbeb5a5);
    towers(0,0,-75,176,11,26,47);box(-34.73,23.175,-22,9.326,46.35,10.63,0x38638a,10);
    cyl(0,5.605,0,27.276,11.209,0xa7a6a2,4,48,29.167);
    for(const y of [4.984,9.023,12.021])cyl(0,y,0,28.37+.143*y,.644,white,4,64);
    for(let i=0;i<60;i++){
      const end=turn(0,0,0,tau*i/60);
      box(0,6.89,28.868,2.681,3.446,.196,glass,5);
      box(0,2.46,28.419,2.258,4.781,.841,0x3b4855,5);
      box(1.515,6.114,28.874,.381,12.228,.547,white,7);
      box(0,1.947,28.908,.075,3.863,.102,iron,7);end();
    }
    // Inflated roof, subdivided into lozenges by two crossing cable families.
    const pt=(a,t)=>[29.856*sin(a)*t,12.133+9.717*(1-t*t),29.856*cos(a)*t];
    b.grid(104,43,0xfff7e9,3,(u,t)=>[pt(u*tau,t),[.645*t*sin(u*tau),1,.645*t*cos(u*tau)]]);
    for(let i=-8;i<=8;i++)for(const swap of [true,false]){
      const q=i/8.823,w=Math.sqrt(1-q*q);
      g.line(t=>{
        const v=w*(2*t-1),x=swap?q:v,z=swap?v:q;
        return [29.874*x,12.187+9.717*(1-x*x-z*z),29.874*z];
      },27,.073,0xabb6ba,7,5);
    }
    box(0,10.296,29.336,16.836,2.36,1.207,white,7);
    sign(0,10.319,29.962,16.153,2.167,'TOKYO  DOME',white,0x214574);
    for(const s of [-1,1]){
      box(s*9.316,7.238,28.599,3.744,7.327,1.139,ink);
      sign(s*9.316,7.238,29.181,3.531,6.997,s>0?'星　屑|LIVE|午後':'22|GATE',s>0?0x5f4584:0x2c5184,white,false,0,true);
      for(let j=0;j<7;j++)tree(s*(12.714+j*3.998),0,31.446-j*.907,5.014,g.leaves);
    }
    for(let j=0;j<51;j++)person((g.rnd()-.49)*36,.013,30.628+g.rnd()*11.463,.897+.16*g.rnd(),PI+g.rnd()*.664);
    camera([13.835,12.489,66.389],[0,10.971,21.449],42.41);

    // The second photograph is taken from the stands before the show.
    const off=124,end=turn(off,0,0);
    const lamps=[],violet=0xb976fe,pink=0xfc658f,blue=0x4fcaf7;
    const glow=[violet,blue,pink,0xf8bc61,0xfef2cf];
    box(0,6.547,0,90,58,88,0x161429,20);
    box(0,1.119,-17.647,43,3.917,18.231,0x2b263e,7);
    for(let j=0;j<5;j++)box(0,1.117+j*.457,-8.523,39,.082,.148,glow[j%3],6);
    for(const s of [-1,1]){
      box(s*13.83,8.275,-17.97,6.37,10.415,.383,0x382371,21);
      for(let j=0;j<8;j++){
        box(s*(9.186+j*.83),8.145,-17.447,.169,9.39*(.881+.119*cos(2*j)),j*.011+.09,glow[j%3],6);
      }
      for(let j=0;j<5;j++){
        box(s*18.651,11.551-.81*j,-15.813,1.686,.754,1.066,0x252436,7);
      }
    }
    box(0,9.419,-19.677,19.737,11.805,.537,0x27134d,21);
    for(let j=0;j<3;j++)g.line(t=>[cos(t*tau)*(4.861-.377*j),9.636+sin(t*tau)*(4.861-.377*j),-18.813],
      79,.065,glow[j],6,6);
    for(let j=0;j<10;j++)rod([0,9.634,-18.31],
      [2.788*sin(j*PI/5),9.634+2.788*cos(j*PI/5),-18.31],.254,j%2?0xffc5b5:0xf3cc82,6,6,.017);
    for(let j=0;j<124;j++)orb((g.rnd()-.5)*18.257,4.213+10.612*g.rnd(),-19,.027+g.rnd()*.044,g.pick(glow),6,6);
    for(let j=0;j<3;j++){
      truss(g,0,15.917+j*2.715,-17+j*11.267,46,.697);
      for(let k=-5;k<=5;k++){
        const x=k*3.587,y=15.497+j*2.715,z=-17+j*11.267,c=glow[(k+j+6)%3];
        cyl(x,y,z,.329,.563,ink,7);
        orb(x,y-.296,z,.212,c,6,8);
        if(j===1||j===0&&k===0)lamps.push([x+off,y-.296,z,2.366,c]);
      }
    }
    for(let j=0;j<13;j++)for(let k=0;k<36;k++){
      const x=(k-17.5)*1.093+(g.rnd()-.5)*.46,z=-6.388+j*1.842;
      const h=1.245+(.35*g.rnd())+.0194*(z+5)**2+.012*x*x;
      ball(x,h-.463,z,.412,.703,.364,0x171c33,3,6);orb(x,h+.293,z,.305,0x251e34,0,6);
      const from=[x+.311,h+.343,z],tip=[x+(g.rnd()-.23)*.89,h+.832+g.rnd()*.416,z+.118];
      rod(from,tip,.069,g.pick(glow),6,6);
    }
    end();
    camera([off-4.217,13.763,19.662],[off,8.152,-12.233],47.619,{inside:[.379,.329,.661],glow:lamps});
  };

  T.live=g=>{
    const {camera,light,box,turn,rod,orb,cyl,ball,line,sign,white,ink,iron,teal,brown,red,gold}=g;
    light([0,1.501,-1.451],5.633,1.781,[.626,.821,.347]);
    g.scene.inside=[.623,.488,.841];
    box(0,2.511,0,10.43,6.026,13.71,0x252239,12);
    box(0,-.151,0,10.371,.302,13.63,ink,19);
    box(0,.216,-2.156,10,.432,5.892,0x694243,19);
    box(0,.388,.801,9.86,.077,.083,0xd37588,6);
    box(0,2.282,-4.677,8.121,3.727,.241,0x212033,3);
    const glow=[];
    for(let i=-21;i<=21;i++)cyl(i*.188,2.254,-4.518,.111,3.63,i%2?0x462139:0x6c283a,3,10);
    for(let j=0;j<3;j++)line(t=>[cos(t*tau)*(1.41-j*.146),2.429+sin(t*tau)*(1.41-j*.146),-4.235],44,.021,[0x76bcec,0xf7a6a4,0xe884b9][j],6,6);
    box(0,2.767,-4.094,2.966,.779,.062,ink);
    sign(0,2.767,-4.046,2.815,.708,'星 座 通 り',0x301937,0xffebb6,false,0,true);
    truss(g,0,4.129,-1.1,9.667);truss(g,0,4.175,-3.547,9.667);
    for(let j=-4;j<=4;j++){
      const x=j*.944,c=[0xf7af69,0x9a7eff,0xfa6490,0x55b6ff][(j+4)&3];
      rod([x,4.188,-1.119],[x,3.716,-.891],.214,iron,7);
      orb(x,3.707,-.857,.185,c,6,12);glow.push([x,3.701,-.843,1.096,c]);
    }
    for(const s of [-1,1]){
      // Speaker stacks, floor monitors and a microphone on a tripod.
      for(let j=0;j<2;j++){
        const x=s*3.688,y=1.011+j*1.194;
        box(x,y,-.875,1.064,1.182,.724,0x161729,7,.028);
        rod([x,y,-.534],[x,y,-.471],.416,0x43465c,7,24);
        rod([x,y,-.473],[x,y,-.453],.341,ink,3,24);
        ball(x,y,-.443,.139,.139,.039,0x414052,7,10);
      }
      box(s*1.41,.599,.367,.841,.329,.542,ink,3,.046);
      const v=turn(s*1.055,.439,-.43);
      cyl(0,.739,0,.013,1.479,0xb7adbd,7,8);
      for(let j=0;j<3;j++)rod([0,.173,0],[.297*sin(j*2.094),.009,.297*cos(j*2.094)],.019,ink,7,7);
      rod([-.122,1.277,.275],[.033,1.535,-.066],.013,iron,7);
      rod([.01,1.522,-.133],[.051,1.558,.073],.034,ink,7);
      orb(.053,1.557,.078,.049,white,7);v();
    }
    rod([0,.821,-3.183],[0,.821,-2.567],.406,0xdec6b1,7,24);
    rod([0,.821,-2.567],[0,.821,-2.529],.382,ink,3,24);
    rod([0,.821,-2.529],[0,.821,-2.511],.089,white,7,18);
    for(const i of [-1,1]){
      const x=.654*i;
      cyl(x,.827,-2.917,.011,.83,white,7);
      cyl(x,1.017,-2.917,.231,.327,0x9d4252,7,18);
      cyl(x,1.189,-2.917,.238,.028,white,7,18);
      cyl(x*1.249,1.208,-3.189,.017,1.556,white,7);
      cyl(x*1.249,1.879,-3.189,.359,.039,gold,7,26,.09);
      cyl(i*.194,1.473,-2.817,.176,.299,0xad4558,7);
      cyl(i*.194,1.608,-2.817,.181,.033,white,7);
    }
    const back=turn(2.171,.439,-.671,-.241,-.144,1.222);
    for(const s of [-1,1])rod([0,.327,-.074],[s*.189,.005,.035],.021,iron,7,8);
    cyl(0,.291,-.074,.024,.589,iron,7);
    const coral=0xf14236;
    for(const s of [-1,1]){
      ball(.071*s,.222,0,.139,.144,.061,coral,14,20);
      ball(.084*s,.391,0,.105,.101,.048,coral,14,18);
      ball(.142*s,.435,0,.041,.111,.027,coral,14,12);
    }
    ball(0,.302,0,.127,.18,.059,coral,14,20);
    ball(-.034,.31,.051,.094,.137,.011,0xfdecc2,14,22);
    box(0,.721,0,.059,.728,.055,0x7b4c32,2);
    box(0,.736,.032,.052,.711,.012,0x42201c,2);
    for(let i=0;i<16;i++)box(0,.475+i*.039,.038,.053,.003,.006,0xd7d2ca,7);
    for(let i=0;i<3;i++)box(0,.264+i*.068,.065,.083,.024,.014,ink,7);
    for(let j=0;j<6;j++){
      const x=(j-2.5)*.008;
      rod([x,.197,.074],[x,1.111,.043],.00129,white,7,5);
      orb(j%2?.059:-.053,1.089+j*.024,0,.013,white,7);
    }
    box(0,1.148,0,.084,.166,.039,0xcd723d,7,.011);
    for(let j=0;j<3;j++)orb(.076+.042*sin(j*1.2),.165+j*.036,.063,.014,gold,7);
    back();
    line(t=>[2.38+t*.714+.29*sin(8.542*t),.451+.244*Math.exp(-t*12),-.583+.516*sin(t*tau)],26,.011,ink,3);
    glow.push([0,2.63,-4.074,.853,0xd2729c],[2.128,1.616,-1.32,1.136,0x794953]);
    camera([-1.447,1.464,5.021],[.263,2.117,-1.341],64.23,{glow});
    camera([2.438,1.22,1.136],[2.1,1.235,-.736],49.417,{glow,inside:[1.21,.882,.978],near:.022});
  };

  T.jelly=g=>{
    const {b,scene,light,camera,box,turn,line,cyl,orb,ball,rod,ink,white}=g;
    light([0,2,0],6.5,1.35);scene.inside=[.216,.375,.719];
    box(0,2.226,0,18,7.961,17.426,0x121a32,4);
    box(0,-.171,0,17.713,.342,15.772,0x35334e,1);
    box(0,2.72,-3.081,13.826,5.41,.034,0x044b92,21);
    for(const s of [-1,1]){
      const x=5.083*s;
      box(x,2.528,1.44,1.751,5.667,.941,ink,4);
      box(4.257*s,2.503,1.398,.051,4.298,.168,0x336cba,6);
      box(0,2.544+2.283*s,1.484,9.051,.526,.972,0x22243a,7);
      box(0,2.544+2.023*s,1.509,8.462,.021,.117,0x2c93e2,6);
    }
    const glow=[];
    function jelly(x,y,z,s,roll,color){
      const end=turn(x,y,z,0,roll,s);
      // Translucent-looking scalloped bell, four oral arms, fine filaments.
      const pt=(u,t)=>{
        const a=t*tau,h=cos(1.494*u),r=sin(1.556*u)*(.526+.026*cos(a*14)*u);
        return [[r*sin(a),h*.417-.021*u*cos(a*14),r*cos(a)],[sin(a)*u,h*1.53,cos(a)*u]];
      };
      b.grid(56,12,color,22,(t,u)=>pt(u,t));
      line(t=>pt(1,t)[0],56,.011,0x9feaf5,6,6);
      for(let i=0;i<4;i++){
        const a=tau*i/4;
        ball(.153*sin(a),.067,.153*cos(a),.087,.089,.082,0xf3c6fa,22,10);
        b.grid(4,16,0x84b4ea,22,(u,t)=>{
          const r=.094+.044*sin(t*13+i);
          return [[r*cos(a)+.076*sin(t*14+i)+.115*(u-.5),
            .092-t*.542-.143*t*(i%2),r*sin(a)+.048*cos(u*PI*2.4+t*13)],[sin(u*PI+.2),.167,cos(u*PI+.2)]];
        });
      }
      for(let i=0;i<11;i++){
        const a=tau*i/11,d=.61+.301*g.rnd();
        line(t=>[.451*cos(a)*(1-.24*t)+.064*sin(t*11+i),
          .052-t*d,.458*sin(a)+.068*sin(i+t*8.748)],24,.0042,0x67addd,6,5);
      }
      end();
      if(glow.length<11)glow.push([x,y+.174*s,z,.947*s,0x31548d]);
    }
    jelly(.913,2.71,.226,.941,-.148,0x66abd3);
    jelly(-1.132,1.719,-.11,.691,.252,0xce9ade);
    jelly(-1.913,3.14,-.875,.817,.268,0x79b6e7);
    for(let k=0;k<12;k++)jelly((k%2?1:-1)*(1.27+g.rnd()*3.51),1.041+g.rnd()*2.927,
      -.872-g.rnd()*1.6,.273+g.rnd()*.442,g.rnd()-.45,g.pick([0x9dd9ea,0x8ebeed,0xc393d7]));
    for(let j=0;j<133;j++){
      const r=.007+g.rnd()**6*.031;
      orb((g.rnd()-.5)*9,.413+g.rnd()*4.199,-2.55+g.rnd()*2.3,r,0x64b9e5,22,6);
    }
    for(let j=0;j<36;j++){
      const x=g.rnd()*5.47-3.269,y=3.52+.504*sin(x)+g.rnd()*.54;
      ball(x,y,-2.466,.085,.027,.019,0x5f91c3,22,8);
      rod([x-.071,y,-2.466],[x-.121,y,-2.466],.003,0x6897c6,22,5,.029);
    }
    camera([-1.613,1.583,6.373],[.24,2.578,-.082],51.581,{glow});
    camera([1.468,2.437,1.987],[.919,2.567,.184],43.519,{glow,near:.027});
  };

  T.stars=g=>{
    const {camera,light,scene,box,orb,ball,cyl,rod,turn,ink,iron,white,eggshell}=g;
    scene.inside=[.296,.342,.563];
    light([0,2,0],9,3);
    orb(0,0,0,15.973,0x101431,23,84);
    box(0,-.115,0,26,.241,21,0x201f3b,3);
    cyl(0,.683,0,.707,1.376,ink,7);
    for(let j=0;j<6;j++)cyl(0,.237+j*.145,0,.721,.068,j===3?0x2593c6:iron,7,20);
    box(0,1.433,0,1.233,.393,.907,0x6c6372,7,.083);
    rod([-.576,1.66,0],[.772,2.066,0],.26,iron,7);orb(0,1.879,0,.542,0x252640,7,18);
    for(const s of [-1,1]){
      const x=.889*s,y=1.879+.264*s;
      orb(x,y,0,.403,0x4f5669,7,18);
      for(let j=0;j<16;j++){
        const a=j*2.398,q=(j/15-.5)*2,r=Math.sqrt(1-q*q);
        const pt=t=>[x+t*r*cos(a),y+q*t,t*r*sin(a)];
        rod(pt(.351),pt(.451),.086,white,7,10);
        orb(...pt(.462),.062,j%5?0x213646:0x8adcff,j%5?5:6,8);
      }
    }
    for(let i=0;i<38;i++){
      const a=tau*i/38;
      const end=turn(0,0,0,a);
      box(0,.768,-13.756,2.301,1.563,.373,iron,3);
      box(0,1.577,-13.757,2.289,.055,.379,0x7585d3,6);
      for(let j=0;j<4;j++){
        if(!(i%9)||j===0&&i%2)continue;
        const z=-4.723-j*1.745;
        box(0,.306,z,.616,.582,.678,ink,7);
        box(0,.618,z,.81,.185,.84,0x635279,3);
        const back=turn(0,.671,z+.334,0,0,1,.426);
        box(0,.546,0,.828,1.207,.236,0x655382,3);
        box(0,1.071,-.078,.724,.199,.184,0x9580a2,3);
        back();
        for(const s of [-1,1])box(.421*s,.801,z,.089,.147,.767,ink,7);
      }
      end();
    }
    const glow=[[.937,2.476,.203,.637,0x3a76df]];
    function constellation(points,tone){
      let last;
      for(const [x,y] of points){
        const z=-Math.sqrt(14.6**2-x*x-y*y);
        orb(x,y,z,.082,tone,6,12);
        if(last)rod(last,[x,y,z],.009,0x89a7d7,6,5);
        if(glow.length<12)glow.push([x,y,z,.681,tone]);last=[x,y,z];
      }
    }
    constellation([[-6.3,8.517],[-4.913,8.813],[-3.715,8.359],[-2.814,7.697],
      [-.359,7.242],[-.44,5.613],[-2.336,5.713],[-2.814,7.697]],0x80c7ff);
    constellation([[2.187,9.467],[3.819,8.374],[4.91,9.067],[6.512,8.51],[6.186,10.382]],0xf5d8a9);
    camera([.284,1.575,3.498],[-.115,3.89,-4.62],73.513,{glow});
    camera([-.476,1.411,-1.533],[-.19,7.96,-10.293],73.671,{glow});
  };

  T.library=g=>{
    const {camera,light,box,turn,rod,orb,ball,sign,cyl,tree,pot,ink,white,oak,iron,eggshell,teal,red,gold}=g;
    light([0,1,0],5.691,1.592,[.812,.468,.311]);
    g.ground(43,0xb99269,19);
    g.scene.inside=[1.023,.994,.939];
    box(0,4.16,0,9.927,.281,16.812,eggshell,4);
    box(0,1.985,-6.363,9.935,4,.198,eggshell,4);
    box(-4.646,2.076,0,.227,4.15,16.732,0xe3d6be,4);
    for(let j=-4;j<=4;j++){
      box(3.471,2.018,j*1.623,.133,4.036,.129,iron,7);
      box(0,3.966,j*1.623,9.45,.159,.133,oak,2);
      tree(7.347,0,j*2.951,5.841,g.leaves);
    }
    for(let j=0;j<=2;j++)box(3.47,.722+j*1.616,0,.127,.107,16.51,iron,7);
    box(3.498,.316,0,.137,.632,16.51,0xcbb694,2);
    const covers=[0x376781,0x847584,0x8f3937,0xbe7153,0x4f8068,0xedbd51,0x514659,0x6ea39e,0xe6d7a8,0xeea393,0x674238,0xf2ece6];
    function stack(x,z,a,i){
      const end=turn(x,0,z,a);
      box(0,1.235,-.153,2.579,2.47,.069,oak,2);
      for(const s of [-1,1])box(1.294*s,1.247,0,.067,2.494,.433,0xc38e5c,2);
      for(let k=0;k<=6;k++){
        const y=.105+k*.388;
        box(0,y,0,2.621,.042,.446,0xc18d5f,2);
        if(k===6)break;
        let cursor=-1.249;
        while(cursor<1.127){
          const w=.057+g.rnd()*.051,h=.264+.093*g.rnd(),z=g.rnd()*.043;
          const center=cursor+w*.51;
          box(center,y+.022+h/2,z,w,h,.244,g.pick(covers),3);
          box(center,y+.084,z+.124,w*.93,.039,.007,eggshell,3);
          if(g.rnd()<.48)box(center,y+h-.027,z+.125,w*.917,.011,.009,gold);
          cursor+=w+.009;
        }
      }
      sign(0,2.536,.184,.518,.145,['文 学','芸 術','旅 行','小 説','歴 史'][i],teal,white);
      end();
    }
    for(let j=0;j<3;j++)stack(-1.448,1.448-2.67*j,PI/2,j);
    for(let k=0;k<2;k++)stack(-.847+2.667*k,-5.814,0,3+k);
    for(let k=0;k<3;k++){
      const z=1.515-2.39*k;
      box(2.235,.764,z,1.863,.079,1.267,0xcd9766,2,.012);
      for(const s of [-1,1])for(const t of [-1,1])box(2.235+s*.856,.394,z+t*.562,.069,.787,.073,oak,2);
      const end=turn(1.039,0,z,PI/2);
      box(0,.457,0,.474,.073,.435,teal,3,.028);
      for(const s of [-1,1]){
        for(const t of [-1,1])box(s*.201,.207,t*.18,.041,.419,.039,oak,2);
        box(.198*s,.723,-.201,.039,.534,.036,oak,2);
      }
      box(0,.856,-.204,.481,.203,.044,oak,2);end();
      pot(2.837,.804,z-.446,.431,eggshell);
      cyl(2.198,3.606,z,.012,.79,ink,7);
      cyl(2.198,3.197,z,.289,.316,teal,7,22,.061);
      orb(2.198,3.136,z,.104,0xffeaba,6);
    }
    const end=turn(1.94,.809,1.557,-1.213);
    box(0,.011,0,.562,.019,.379,0x8b3435,3,.009);
    for(const s of [-1,1]){
      box(.142*s,.033,0,.273,.032,.36,eggshell,3);
      const page=turn(.008*s,.065,0,0,-.057*s);
      box(.132*s,0,0,.265,.011,.354,white,3);
      for(let j=0;j<12;j++){
        const count=j%5===0?12:22;
        for(let i=0;i<count;i++){
          if(i===7&&j%3===1)continue;
          const x=s*(.024+j*.019),z=.147-i*.0131;
          box(x,.0061,z,.005+g.rnd()*.0041,.0006,.0077,0x877e74);
          box(x+.0004,.0065,z,.0021,.0003,.0092,0x9e9688);
        }
      }
      page();
    }
    const stem=turn(.112,.091,.018,-.631,0,.844,-.13);
    const copper=0xb26626;
    rod([0,.018,-.096],[0,.018,.18],.0034,copper,2,6);
    for(let j=-2;j<=2;j++){
      const a=j*.623,length=.154-.033*Math.abs(j);
      const leaf=turn(0,.018,.042,a);
      ball(0,0,-length*.46,.024,.004,length*.58,j%2?0xc88137:copper,8,14);
      rod([0,.004,0],[0,.005,-length],.0012,0xe4aa54,3,5);
      leaf();
    }
    stem();
    rod([-.28,.014,-.214],[-.059,.014,-.251],.009,gold,7,8);
    rod([-.28,.014,-.214],[-.303,.014,-.209],.009,brownTip,7,8,.001);
    end();
    camera([.562,1.612,5.054],[.926,1.638,-.831],58.61);
    camera([1.36,1.426,1.859],[1.936,.851,1.555],44.66,{near:.041});
  };
  const brownTip=0x4b3331;
  T.post=g=>{
    const {camera,light,ground,box,cyl,ball,rod,turn,house,pot,sign,tree,streetLamp,white,red,eggshell,ink,glass,iron}=g;
    light([.05,1.49,.721],7.136);
    ground(83,0xaba495,1);g.towers(0,0,-37,104,13,10,22);
    for(let j=-3;j<=3;j++)if(j){
      house(j*6.933,0,-g.rnd()*3.241,6.391,5.967+g.rnd()*4,2,g.pick([eggshell,white,0xdda784,0xe0b98d]));
      tree(j*6.553,0,.453,3.773+g.rnd()*1.553,g.leaves);
    }
    house(0,0,0,7.316,7.238,2,0xeddfc8);
    const scarlet=0xcb3326;
    box(0,1.615,.204,7.071,3.186,.513,eggshell,4);
    for(let j=-3;j<=3;j++){
      box(j*.939,1.455,.479,.899,2.436,.123,iron,7);
      box(j*.939,1.509,.561,.836,2.292,.066,glass,5);
      box(j*.939,1.431,.608,.919,.099,.033,red,7);
    }
    box(0,3.102,.779,7.226,.665,1.056,scarlet,7);
    sign(-1.206,3.101,1.319,3.754,.558,'〒　郵 便 局',scarlet,white);
    box(3.265,4.271,.594,.971,1.481,.674,scarlet,7);
    sign(3.265,4.266,.939,.919,1.382,'〒',scarlet,white,false,0,true);
    for(let j=0;j<4;j++)pot(2.45+j*.483,0,1.98+g.rnd()*.516,.699+.386*g.rnd(),j%2?white:0x735f50);
    pot(-2.22,0,1.869,1.366);streetLamp(-4.066,0,2.32,1.084);
    const back=turn(.762,0,2.54,-.088);
    cyl(0,.123,0,.364,.246,0x858581,4,28);
    cyl(0,.331,0,.222,.448,scarlet,7,30);
    cyl(0,.962,0,.333,.988,scarlet,7,36);
    for(const y of [.276,.528,1.409])cyl(0,y,0,y<.33?.274:.346,.041,0xb6271c,7,36);
    cyl(0,1.452,0,.391,.111,scarlet,7,36,.368);
    ball(0,1.502,0,.331,.069,.331,scarlet,7,32);
    box(0,1.19,.326,.429,.129,.1,0xa61c18,7,.021);
    box(0,1.176,.381,.371,.062,.009,ink);
    box(0,1.259,.381,.41,.032,.092,scarlet,7,.01);
    sign(0,1.332,.34,.303,.074,'郵 便',scarlet,white);
    sign(0,.982,.339,.163,.167,'〒',scarlet,white);
    sign(0,.743,.341,.224,.171,'取 集 時 刻|10　14　17',0xfffceb,ink,false,0,true);
    back();
    // Postcards with little colour prints of the sea, sunset and hills.
    const board=turn(-.872,0,1.339,.339);
    box(0,.417,0,.556,.831,.33,0x996346,2);box(0,.838,.037,.666,.038,.416,0xcd9d67,2);
    for(let j=0;j<3;j++){
      const y=.936+j*.087,z=.217-.115*j;
      for(let k=-1;k<=1;k++){
        const end=turn(k*.186,y,z,0,0,1,-.194);
        box(0,0,0,.168,.214,.015,eggshell,3);
        box(0,.017,.008,.141,.141,.003,[0x7ca6bb,0xe69485,0x9ec7ad][(k+j+1)%3],0);
        const r=(k+j+1)%3;
        rod([.025,.052,.011],[.025,.052,.012],.017,0xffda94,0,22);
        const low=-.052;
        for(let i=0;i<2;i++){
          const h=low+.011*i,z=.013+.002*i,v=i?.065:-.065;
          const p=[v*.344,(i?.009:.033)-r*.004,z];
          g.panel([-.07,h,z],[.07,h,z],p,p,i?0x4c7769:0x4d607d);
        }
        box(0,low+.009,.017,.139,.019,.001,r?0x416476:0x369790);
        for(let q=0;q<3;q++)box(-.044+.021*q,low+.006+.004*(q%2),.018,.014,.001,.001,white);
        box(0,-.069,.012,.073,.003,.001,0xc3ae8f);end();
      }
      box(0,y-.072,z+.042,.586,.034,.055,0xbe8259,2);
    }
    board();
    camera([-3.698,1.604,7.69],[.507,2.027,.815],52.318);
    camera([-1.531,1.484,2.723],[-.847,1.105,1.582],40.746);
  };

  T.market=g=>{
    const {camera,light,ground,house,towers,box,cyl,ball,orb,sign,person,rod,turn,teal,white,ink,red,eggshell,iron,gold,oak}=g;
    light([-1,1.654,1.27],8.102,.896);
    ground(98,0x938682,11);towers(-2,0,-48,83,11,8,21);
    const stalls=[
      ['玉 子 焼',0xf8ca54,ink],['ま ぐ ろ',0x172951,white],['海 鮮',white,red],['焼 き 物',0xac3433,white],
      ['鮨　処',ink,white],['青 果',0x417557,eggshell],['う に',eggshell,ink],['お 茶',teal,white]
    ];
    for(const s of [-1,1]){
      for(let j=0;j<8;j++){
        const stop=turn(3.723*s,0,2.848-j*4.091,-s*PI/2);
        const idx=(j*2+(s+1)/2)%8,[word,c,fg]=stalls[idx];
        house(0,0,0,4.039,g.pick([5.227,6.419,9.87]),2,g.pick([0xd7c5a5,0xeccf9d,0xb59a81,0xe0ddc7]));
        box(0,1.282,.12,3.871,2.481,.318,0x3c2b28,2);
        box(0,1.016,1.194,3.815,.558,.762,0x875444,2);
        box(0,.658,1.332,3.857,1.264,.644,oak,2);
        box(0,.929,1.327,3.921,.084,.733,eggshell,4);
        const canopy=turn(0,2.74,.89,0,0,1,.144);
        box(0,0,0,4.073,.076,2.195,c,3);
        for(let k=-3;k<=3;k++)box(k*.562,-.174,1.083,.541,.353,.041,c,3);
        canopy();
        box(0,3.076,.477,3.648,.731,.691,c,7);
        sign(0,3.076,.839,3.53,.676,word,c,fg,false,0,true);
        sign(0,2.473,2.04,2.196,.253,word,c,fg,false,0,true);
        for(const a of [-1,1]){
          cyl(a*1.758,2.139,1.813,.191,.563,0xfa5437,3,16);
          for(const k of [-1,1])cyl(a*1.758,2.139+k*.292,1.813,.19,.054,ink,7);
          sign(a*1.758,2.147,2.015,.174,.437,'築地',0xe0402b,ink,true);
          box(a*1.912,1.291,1.661,.059,2.583,.064,iron,7);
        }
        if(j===0&&s<0){
          for(let k=-5;k<=5;k++){
            const x=k*.287;
            box(x,1.364,1.493,.264,.077,.287,0xb96b27,2);
            for(let v=0;v<3;v++){
              box(x,1.44+.061*v,1.493,.253,.069,.226,v%2?0xe49d27:0xffce52,0,.021);
            }
          }
          // A serving on the lip of the stall, with rolled, toasted edges.
          box(0,1.327,1.725,.774,.045,.461,0x99623f,2);
          const plate=turn(.065,1.361,1.847,-.161);
          box(0,0,0,.268,.013,.178,white,14,.006);
          for(let k=-3;k<=3;k++){
            const w=.211-Math.abs(k)*.008,d=.123-Math.abs(k)*.008;
            box(0,.042+k*.009,0,w,.012,d,k%2?0xffcc48:0xe69c28,0,.005);
          }
          box(0,.077,0,.187,.012,.105,0xf9be3b,0,.006);
          for(let k=0;k<24;k++)ball(.164*(g.rnd()-.5),.083,.09*(g.rnd()-.5),
            .005+.007*g.rnd(),.001,.005+.006*g.rnd(),0xc97728,2,8);
          rod([0,.028,0],[.207,.013,0],.006,0xd5a45c,2,8);
          plate();
        }else{
          for(let i=-4;i<=4;i++){
            const x=i*.394;
            box(x,1.329,1.416,.384,.081,.456,eggshell,4);
            for(let n=-1;n<=1;n++)ball(x+.11*n,1.403,1.416,.054,.073,.186,
              idx===1?0xd96a61:g.pick([0x6e9277,0xc57745,0xe3b149,0xa6adac]),14,8);
          }
        }
        stop();
      }
      for(let j=0;j<11;j++)person(s*(.433+g.rnd()*.871),0,.851-g.rnd()*17.113,.841+g.rnd()*.161,g.rnd()*tau);
      for(let j=0;j<3;j++)g.line(t=>[s*(.644+j*.412),4.476+j*.316-.716*sin(t*tau*2),10-41*t],37,.022,ink,7,5);
    }
    camera([.151,1.576,6.581],[-.964,2.025,.565],64.727);
    camera([-1.486,1.724,3.106],[-1.871,1.397,2.785],42.774,{near:.014,inside:[1.18,1.079,.914]});
  };
  T.pool=g=>{
    const {camera,light,scene,box,water,rod,orb,panel,cyl,rail,tree,sign,teal,ink,white,red,iron,glass}=g;
    light([0,2,1],21,1.571,[.821,.746,.327]);
    scene.inside=[.94,1.029,1.098];
    box(0,8.375,0,24.7,.381,34.96,0xdaebec,9);
    box(-11.957,4.32,0,.286,8.441,36.31,0x66b3cb,9);
    for(const s of [-1,1]){
      box(0,4.142,s*16.93,24.324,8.382,.31,0xc9e0e9,9);
      box(0,1.028,s*16.714,24.111,1.886,.211,teal,9);
      box(0,-.165,14.727*s,23.98,.733,4.441,white,9);
      box(9.726*s,-.165,0,4.452,.733,25.141,white,9);
      box(7.551*s,.203,0,.171,.047,25.168,0x316a85,9);
      for(let j=0;j<=5;j++){
        const x=(j-2.5)*2.5;
        box(x,.471,12.983*s,.46,.538,.433,white,9);
        box(x,.768,12.983*s,.644,.083,.593,0x468bb0,4);
        sign(x,.519,12.749*s,.259,.232,String(j+1),white,ink,false,s>0?PI:0);
      }
      const z=s*7.513;
      rod([-8.215,2.86,z],[8.215,2.86,z],.016,ink,7,6);
      for(let j=-15;j<=15;j++){
        const x=j*.483;
        panel([x-.215,2.864,z],[x+.214,2.864,z],[x,2.483,z+.034],[x,2.483,z+.034],j%2?white:0x2160a4,3);
      }
      const x=s*8.186;
      for(const u of [-7.513,7.513])cyl(x,1.548,u,.046,2.728,iron,7,8);
      for(const z of [-11.05,-10.45])g.line(t=>[x*.912+.548*s*cos(PI*t),.092+.922*sin(PI*t),z],15,.038,white,7,8);
    }
    for(let i=-4;i<=4;i++){
      const z=i*3.764;
      box(11.777,4,z,.141,8.325,.148,white,7);
      box(0,7.99,z,23.746,.438,.293,0x8dadbe,7);
      box(0,7.743,z,12.692,.087,.193,0xd5f3f9,6);
      tree(15.28,0,z,6.493);
    }
    for(let j=1;j<=4;j++)box(11.776,1.923*j,0,.133,.112,34.24,white,7);
    water(.014,0x259abf,0,0,15.056,25.103);
    for(let j=1;j<6;j++){
      const x=(j-3)*2.5;
      rod([x,.065,-12.5],[x,.065,12.5],.035,0x4f83a5,7,6);
      for(let k=-50;k<=50;k++){
        const c=(k+50)%4<2?(Math.abs(k)>28?red:0x275eb4):white;
        rod([x,.061,k*.247-.117],[x,.061,k*.247+.117],.087,c,14,8);
      }
    }
    rod([0,4.411,-16.679],[0,4.411,-16.455],.81,iron,7,28);
    rod([0,4.411,-16.451],[0,4.411,-16.392],.743,white,7,28);
    for(const a of [1.194,3.941])rod([0,4.411,-16.372],[.647*cos(a),4.411+.647*sin(a),-16.372],.043,red,7,6);
    camera([-7.997,2.152,14.867],[1.637,2.141,-2.468],57.139);
    camera([7.923,.724,3.456],[4.212,.45,-.118],50.657);
  };
})();
