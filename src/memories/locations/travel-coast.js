'use strict';
(()=>{
  const {PI,tau,cos,sin}=Apt,T=Apt.destinations;
  T.bay=g=>{
    const {camera,light,water,towers,box,turn,orb,cyl,rod,ball,rail,sign,tree,streetLamp,glass,white,red,
      teal,ink,iron,eggshell}=g;
    light([0,6,-10],36,3.493);
    water(0,0x376980);towers(-21,0,-92,256,21,10,21);towers(-6,0,-168,386,21,24,35);
    box(0,.716,-27,165,1.971,11.031,0xa78d76,4);
    // Landmark Tower has flared, deeply grooved corners.
    const facade=0xabb1b7;
    const top=turn(-31,0,-56.13,-.157);
    box(0,22.279,0,10.641,44.559,10.683,0x6f8592,10);
    for(let k=0;k<4;k++){
      const face=turn(0,0,0,k*PI/2);
      for(const s of [-1,1]){
        box(4.427*s,24.61,5.298,1.719,42.639,1.713,facade,10);
        box(4.427*s,45.759,5.298,1.78,3.213,1.72,facade,4);
        for(let j=0;j<3;j++)box(s*(3.584+j*.764),23.44,6.159,.231,47.201,.249,0xddd7cc,4);
        rod([s*3.176,43,5.449],[s*4.83,.911,7.117],.486,facade,4,6);
      }
      for(let j=0;j<43;j++)box(0,j*1.022+.477,5.378,7,.151,.116,0xd3d4cf,4);
      box(0,44.399,5.378,8.816,1.231,.488,0xdcd8c9,4);
      face();
    }
    top();
    for(let j=0;j<3;j++){
      const x=-17.441+9.084*j,h=26.16-3.616*j;
      box(x,h*.5,-41.38,7.78,h,9.68,0x9badbb,10);
      for(let k=0;k<23;k++)box(x,k*h/23,-36.49,7.763,.126,.157,white,7);
      for(let k=0;k<4;k++)box(x-k*.7,h+.61*k,-41.39,7.671-1.402*k,.685,9.51,0xd5d4ce,10);
    }
    for(let i=0;i<24;i++){
      const w=.66+Math.sqrt(1-(i/24.7)**2)*12.84;
      box(28.427-w*.5,2+i*.909,-31.223,w,.909,6.721,0x7e9cb1,5);
      box(28.427-w*.5,2.367+i*.909,-31.223,w+.122,.154,6.85,white,7);
    }
    box(28.419,12.137,-31.226,.751,22.432,6.831,white,4);
    for(let i=0;i<=17;i++)tree(-31.391+4.188*i,1.696,-22.947,3.214+g.rnd()*2.802);
    const ferris=turn(3.051,14.011,-20.193,-.274),r=11.321;
    const colors=[0xd1433a,0xe4863a,0x3e9273,0x527b9a,0xd45066];
    const wheel=(a,z,radius=r)=>[cos(a)*radius,sin(a)*radius,z];
    for(const s of [-1,1]){
      for(const q of [-1,1])rod([0,0,1.372*s],[q*4.731,-13.741,s*2.579],.271,teal,7,8);
      for(const f of [r,r*.93,r*.758])g.line(t=>wheel(t*tau,s*.847,f),64,.064,white,7,6);
      for(let j=0;j<48;j++){
        const a=tau*j/48;
        rod([0,0,s*.804],wheel(a,s*.847),.039,white,7,5);
        rod(wheel(a,s*.847),wheel(a+tau/48,s*.847,r*.927),.036,teal,7,5);
      }
    }
    for(let j=0;j<48;j++){
      const a=tau*j/48,[x,y]=wheel(a,0),c=colors[j%5];
      rod([x,y,-.892],[x,y,.892],.053,teal,7,6);
      cyl(x,y-.279,0,.048,.511,iron,7,6);
      box(x,y-.667,0,.751,.846,1.28,c,7);
      box(x,y-.61,0,.758,.397,1.296,glass,5);
      box(x,y-.601,.657,.067,.391,.035,c,7);
    }
    rod([0,0,-1.613],[0,0,1.613],1.35,white,7,32);
    const when=Math.floor(g.shot.at+g.shot.span*.49)%1440;
    sign(0,0,1.634,2.866,1.213,Math.floor(when/60)+':'+String(when%60).padStart(2,'0'),ink,0xffab36,false,0,true);
    ferris();
    box(0,.196,17.453,132,2.631,13.361,0xb48962,19);
    rail(0,1.519,11.384,114,1.014,iron,57,3);
    for(let i=-7;i<=7;i++)streetLamp(i*9.643,1.489,12.255,1.068);
    camera([21.387,5.738,10.445],[2.951,13.324,-20.516],45.781);
    camera([-17.382,3.184,11.145],[-8.712,8.353,-17.779],60.613);
  };

  T.enoden=g=>{
    const {camera,light,water,hill,box,turn,rod,ball,orb,cyl,sign,rail,train,teal,glass,white,gold,eggshell,iron,ink}=g;
    light([0,1.563,0],14.781,2.16);
    water(-3.976,0x217ca9);hill(-84,-4,-161,192,14.837,0x799eae,1.639);
    box(0,-1.147,-1.983,111,2.091,17.489,0x807667,4);
    box(0,-.096,-6.32,112,.166,7.849,0x545e6b,11);
    for(const z of [-3.16,-6.278,-6.541,-9.66])box(0,.008,z,117,.019,.064,z< -7||z> -4?white:gold);
    rail(0,.012,-9.986,117,.83,0xbfc9ca,61,2);
    for(let j=-60;j<=60;j++)box(j*.753,-.014,0,.239,.121,2.379,0x685346,2);
    for(const z of [-.623,.623])box(0,.066,z,99,.111,.089,iron,7);
    box(0,.064,.136,4.896,.12,4.068,0x606168,11);
    const end=turn(0,.036,2.202,0,0,1,-.204);
    box(0,-.559,6.638,7.544,1.243,13.722,0x77767d,11);
    for(const s of [-1,1]){
      box(2.362*s,.076,6.631,.141,.016,12.96,eggshell);
      box(3.52*s,.139,6.691,.557,.257,13.628,0xa99e8c,4);
      for(let j=0;j<4;j++)g.bush(3.434*s,.239,3.573+j*2.342,1.218);
    }
    end();
    // Keep the lens on the pedestrian side of the crossing in both views.
    for(const s of [-1,1]){
      const x=2.428*s,z=1.965;
      for(let j=0;j<17;j++)cyl(x,.192+j*.23,z,.081,.231,j%2?ink:gold,7,10);
      box(x,.707,z,.487,.693,.419,gold,7);
      for(const q of [-1,1]){
        const stop=turn(x,3.563,z+.093+.043*q,0,q*.786);
        for(let k=-3;k<=3;k++)box(k*.182,0,0,.183,.171,.061,k%2?ink:0xffc52b,7);
        stop();
        const x1=x+q*.229;
        rod([x1,2.865,z],[x1,2.865,z+.231],.217,ink,7,24);
        rod([x1,2.865,z+.232],[x1,2.865,z+.259],.156,q>0?0xf33e24:0x772c27,q>0?6:14,24);
        box(x1,3.059,z+.217,.383,.059,.418,ink,7);
      }
      box(x,2.233,z+.05,.319,.679,.161,white,7);
      sign(x,2.233,z+.146,.287,.644,'踏切',ink,white,true);
      for(let k=0;k<10;k++)box(x-s*(.126+k*.236),1.037,z,.237,.089,.086,k%2?ink:0xfdd451,7);
    }
    for(let j=-4;j<=4;j++){
      const x=j*12.117-5.233+(j===1?2.1:0);
      cyl(x,3.437,1.514,.127,6.874,0x868580,4,12);
      box(x,5.834,.113,.106,.106,3.161,iron,7);
      for(let k=0;k<5;k++)g.line(t=>[x+t*12.117,5.033+k*.384-.363*sin(t*PI),.436*k],12,.031,ink,7,5);
    }
    train(12.916,.119,0,14.615,0x17654e,0xe0b451,0xf1e7c8);
    train(27.665,.119,0,14.519,0x17654e,0xe0b451,0xf1e7c8);
    rail(-11.431,.031,1.717,16.683,.884,teal,9);
    for(const [x,z] of [[-16,-59],[7,-71],[31,-104]]){
      ball(x,-3.768,z,2.323,.542,.934,white,7);
      cyl(x,-.811,z,.057,6.412,white,7,8);
      const top=[x-.061,2.338,z];
      g.panel([x-.126,-2.766,z],[x-2.461,-2.768,z],top,top,white,3);
    }
    camera([-.784,3.649,10.562],[.321,1.088,-2.323],50.74);
    camera([.196,2.206,5.146],[6.9,1.778,0],50.212);
  };

  T.kawagoe=g=>{
    const {camera,light,ground,box,cyl,rod,turn,person,pot,sign,tree,house,roof,oak,brown,white,ink,eggshell,red,gold,iron}=g;
    light([-.617,4.539,-1.002],15.877,1.574);
    ground(133,0x9b948b,11);
    for(let j=-3;j<=3;j++)house(j*6.716,0,-47-g.rnd()*7,6.531,7.833,2,eggshell);
    for(let k=0;k<10;k++)tree((g.rnd()-.5)*21.28,0,-31.693,6.963+g.rnd()*4.486,g.leaves);
    const dark=0x413c3a,tile=0x36373c,paint=0xeedcca;
    // The open top floor and bronze bell distinguish the clock tower.
    const end=turn(-3.877,0,0,.119);
    for(let i=0;i<3;i++){
      const base=[0,5.904,10.582][i],h=[5.904,4.678,3.411][i],w=1.824-i*.176;
      for(const s of [-1,1])for(const t of [-1,1])
        box(s*w,base+h*.483,w*t,.247,h*1.061,.247,0x76513b,2);
      for(const a of [0,PI*.5,PI,-PI/2]){
        const face=turn(0,base,0,a);
        for(const y of [.327,h-.327,h-.647])box(0,y,w,2*w+.45,.166,.201,0x704632,2);
        if(i===2){
          for(let k=-6;k<=6;k++)box(k*.213,.689,w,.071,.951,.071,oak,2);
          box(0,1.076,w,2*w+.438,.111,.145,oak,2);
          for(const s of [-1,1])rod([w*s,h-1.091,w],[.819*s,h-.264,w],.093,oak,2,6);
        }else{
          const high=i?h:h-2.641;
          box(0,h-high*.5,w-.125,w*1.979,high,.132,0x704d39,2);
          for(let k=-10;k<=10;k++)box(w*k/11,h-high*.508,w,.059,high,.044,0x94654b,2);
          for(let k=1;k<4;k++)box(0,h-k*.731,w+.041,2*w+.166,.091,.069,0x51392d,2);
          if(i===1){
            box(0,h*.774,w+.061,1.794,.721,.026,ink);
            for(let k=-5;k<=5;k++)box(k*.144,h*.774,w+.087,.053,.718,.053,0x7f5741,2);
          }
        }
        face();
      }
      roof(0,base+h,0,2*w+1.581,2*w+1.58,i===2?1.391:.826,tile);
    }
    cyl(0,12.529,0,.628,1.602,0x49615b,7,28,.539);
    g.ball(0,13.296,0,.528,.349,.528,0x435756,7,20);
    cyl(0,11.809,0,.691,.133,0x49615b,7,28);
    sign(1.448,3.952,1.896,.377,1.477,'時の鐘',brown,eggshell,true,0,true);
    end();
    const words=['だんご','茶　屋','蔵 づ く り','菓 子','お 芋','陶 器','珈 琲','手 ぬ ぐ い'];
    for(const s of [-1,1]){
      box(2.757*s,.017,-2,.718,.041,74,0xb7ad96,1);
      for(let i=-2;i<=6;i++){
        if(s<0&&i===0)continue;
        const stall=turn(3.584*s,0,-6.114*i,-s*PI/2);
        const tone=i%3?dark:paint,h=5.799+g.rnd()*1.94,index=(i*2+4+(s+1)/2)%8;
        box(0,h*.5,-2.936,5.833,h,5.877,tone,4);
        for(const y of [3.022,h-.34])box(0,y,.08,5.963,.237,.31,paint,4);
        for(const q of [-1,1]){
          box(q*1.394,h-1.661,.242,1.706,1.782,.571,paint,4);
          box(q*1.394,h-1.661,.537,1.473,1.55,.046,ink);
          for(let j=-3;j<=3;j++)box(q*1.394+j*.193,h-1.656,.573,.081,1.491,.077,brown,2);
        }
        box(0,1.423,.113,5.392,2.846,.188,0x382c27,2);
        for(let j=-16;j<=16;j++)box(j*.159,1.353,.244,.051,2.706,.084,oak,2);
        roof(0,h,-2.963,6.23,7.63,1.72,tile);roof(0,2.817,.227,6.132,2.221,.453,tile);
        for(let k=0;k<5;k++)box((k-2)*.512,2.033,.663,.491,.92,.044,i%2?0x364d65:0x843c2c,3);
        sign(0,2.131,.69,2.031,.544,words[index],i%2?0x364d65:0x843c2c,white);
        g.ball(1.886,1.989,.951,.232,.387,.243,red,3,14);cyl(1.886,2.515,.951,.034,.546,brown,2);
        pot(-2.136,0,.74,.971);stall();
      }
    }
    for(let k=0;k<28;k++)person((g.rnd()-.52)*4.517,.03,-2.878-g.rnd()*23,.883+g.rnd()*.172,g.rnd()*tau);
    camera([1.766,1.793,16.917],[-2.074,6.717,-.147],51.481);
    camera([.642,1.679,3.932],[-.478,2.507,-3.413],59.316);
  };
  T.takao=g=>{
    const {camera,light,box,turn,tree,bush,rail,rod,cyl,sign,bench,teal,iron,white,eggshell,gold,ink,glass}=g;
    light([0,2,1],12.643,2.731);
    const colors=g.month===11?[0xcd5132,0xf69438,0xab331c,0xe4b147,0xb94a2f]:g.leaves;
    const grade=.332;
    const slope=turn(0,0,0,0,0,1,grade);
    box(0,-.428,0,21.33,.718,56.226,0x657440,8);
    box(0,-.099,0,4.612,.183,51.302,0x74695a,4);
    for(let i=-44;i<=44;i++)box(0,.041,.566*i,2.244,.091,.187,0x53473f,2);
    for(const s of [-1,1]){
      box(s*.689,.13,0,.094,.133,51.209,iron,7);
      for(let j=0;j<69;j++)box(s*1.944,.074,-22+.652*j,.536,.214,.43,0xb7b0a1,4);
    }
    rod([0,.172,-23],[0,.172,21],.042,0x39333a,7,8);
    slope();
    for(let j=-7;j<=7;j++)for(const s of [-1,1]){
      const z=j*2.813;
      tree(s*(4.942+g.rnd()*2.234),-.355*z-.267,z,5.185+g.rnd()*2.524,colors,1.144);
      bush(s*3.229,-.353*z,z,1.41,colors);
    }
    for(let k=0;k<5;k++){
      const y=.593-k*.491,z=(k-2)*1.529;
      box(0,1.676+y,z,2.689,2.574,1.531,k<3?0xe39b28:0x349264,7);
      box(0,3.016+y,z,2.864,.135,1.673,eggshell,7);
      for(const s of [-1,1]){
        box(s*1.35,1.97+y,z,.028,1.31,1.429,ink);
        box(s*1.374,1.97+y,z,.025,1.2,1.311,glass,5);
      }
    }
    const face=turn(0,-1.344,3.855);
    box(0,1.716,0,2.716,2.691,.14,0x23915a,7);
    box(0,2.491,.102,2.683,1.139,.107,0xe9ac27,7);
    box(0,2.148,.213,2.534,1.252,.117,ink,7);
    for(const s of [-1,1]){
      box(s*.624,2.141,.281,1.139,1.101,.037,glass,5);
      g.orb(s*.964,.971,.133,.139,0xffda92,6,12);
    }
    box(0,1.394,.174,2.689,.092,.269,white);
    sign(0,.918,.162,1.313,.341,'高 尾 山',0x1b7654,white,false,0,true);
    face();
    camera([-1.843,-.984,9.771],[.027,1.124,2.621],47.147);

    // The second lens looks over a sheltered observation platform.
    const offset=315;
    const end=turn(offset,0,0);
    for(let j=0;j<6;j++){
      const c=[0x517556,0x547860,0x507472,0x597c8c,0x6383a1,0x8b98a6][j];
      const z=-29-j*24;
      const width=85+j*57,h=10+j*4;
      g.b.grid(193,1,c,0,(u,v)=>{
        const t=u*PI,k=t*5.3+j*2.5;
        const ridge=.27*sin(k)+.119*cos(t*15+j)+.043*sin(k*6.11)+.033*cos(t*78)+.019*sin(t*143);
        return [[width*(u-.5),v?(j*2.118-1.53+ridge*h):-33,z],[.18*cos(k),.31,1]];
      });
    }
    // Dark cedars break up the nearest ridge. Leave a view of the valleys
    // between them, with a paler, snow-tipped silhouette in clear weather.
    for(let k=0;k<102;k++){
      const x=(k-50.5)*.279+.267*g.rnd(),z=-19.872-g.rnd()*6.736;
      const y=-5.745+1.681*cos(.337*x+.862)+sin(.71*x)*.642+(z+24)*.442;
      const h=2.08+1.578*g.rnd(),c=g.pick([0x315d49,0x43644b,0x4d7055,0x3c594b]);
      cyl(x,y-1,z,.064,h+2,0x554535,2,5);
      for(let j=0;j<3;j++)cyl(x,y+h*(.146+j*.227),z,.723-.173*j,h*.585,c,8,7,.025);
    }
    if(g.shot.sky<2){
      const z=-173;
      for(let i=-56;i<56;i++){
        const point=(j,l,dz=0)=>{
          const t=Math.max(0,(Math.abs(j)-3)/53);
          return [12.772+j*1.052,33.611-32.768*t**.803+.292*sin(3*j)+.224*cos(j)-l,z+dz];
        };
        const snow=j=>Math.max(.01,(g.warm?2.533:8.213)-.571*Math.abs(j)+1.17*sin(2.21*j)+.681*cos(j));
        const base=i>1?0x7e8ca7:0x637491;
        g.panel(point(i,55),point(i+1,55),point(i+1,0),point(i,0),base);
        if(Math.abs(i)<19)g.panel(point(i,snow(i),.1),point(i+1,snow(i+1),.1),
          point(i+1,0,.1),point(i,0,.1),i>1?0xf2f0ee:0xdbdfed);
      }
    }
    box(0,-.21,2,16.323,.406,9.017,0xc29a68,19);
    rail(0,0,-2.346,17.326,1.288,0x6c5546,10,3);
    bench(-3.237,0,-1.032,PI+.042);
    for(const s of [-1,1]){
      tree(s*5.613,-5.477,-6.784,6.412,colors,1.118);
      bush(s*1.587,-.449,-3.164,.863,colors);
    }
    // A few sprays of leaves frame the upper corner of the view.
    const stem=[-3.941,4.594,-4.149];
    for(let k=0;k<5;k++){
      const base=[-2.083+.136*k,3.09+.199*k,-4.12-.026*k];
      rod([stem[0],stem[1]-.356*k,stem[2]+.152*k],base,.039,0x5b372c,2,7,.009);
      for(let n=0;n<8;n++){
        const p=[base[0]+.244*(n-4),base[1]+.057*(4-n)+.127*sin(2*n),base[2]+.17*cos(n)];
        if(p[0]>-.912)continue;
        rod(base,p,.012,0x563729,2,6,.005);
        for(let j=0;j<6;j++){
          const close=turn(p[0]+.124*cos(j),p[1]+sin(j*3)*.143,p[2]+.141*sin(j),
            (g.rnd()-.5)*1.512,g.rnd()*tau,.87+.47*g.rnd(),g.rnd()*1.142);
          const c=g.pick(g.fall?colors:g.greens);
          for(let a=-2;a<=2;a++){
            const leaf=turn(0,0,0,0,a*.553,1-.112*Math.abs(a));
            g.panel([0,0,0],[.026,.059,0],[0,.14,-.029],[-.026,.059,0],c,8);leaf();
          }
          close();
        }
      }
    }
    end();
    camera([offset-.531,1.94,-.272],[offset+.103,2.594,-10.96],47.116);
  };
})();
