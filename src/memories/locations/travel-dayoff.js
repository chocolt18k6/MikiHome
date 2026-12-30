'use strict';
(()=>{
  const {PI,tau,cos,sin}=Apt,T=Apt.destinations;
  // Four everyday stops. Small rooms are boxed on every side so
  // neither rain nor the sky enters at the edge of the wider selfie.
  function room(g,wall,trim,inside,y=3.664){
    const {box,ground,cyl,ink}=g;
    g.light([0,1.172,0],5.417,.662);g.scene.inside=inside;
    ground(30,trim,19);
    box(0,y/2,-2.492,12,y,.224,wall,4);
    box(0,y,1.683,12,.167,9.27,trim,2);
    for(const s of [-1,1])box(s*5.145,y/2,1.221,.238,y,9.443,wall,4);
    for(let j=-2;j<=2;j++){
      const x=j*1.713;
      cyl(x,y-.466,-.654,.012,.875,ink,7);
      cyl(x,y-.939,-.654,.245,.208,trim,7,16,.076);
      cyl(x,y-1.053,-.654,.214,.035,0xffda96,6,18);
    }
  }
  function croissant(g,x,y,z,yaw,r=1){
    const {turn,ball,line}=g,e=turn(x,y,z,yaw,0,r);
    for(let j=-4;j<=4;j++){
      const a=j*.298,u=Math.abs(j),l=turn(.076*sin(a),.026-.003*u,.078*(1-cos(a)),a*-1);
      const w=.028-.003*u,b=.033-.0053*u;
      ball(0,0,0,w,b*.918,b*1.27,j%2?0xcc5d12:0xea8724,14,11);
      line(t=>[.006+w*.19*sin(t*PI),b*.934*sin(t*PI),1.252*b*cos(t*PI)],10,.00163,0xffbd53,3,5);
      l();
    }
    e();
  }
  T.bakery=g=>{
    const {camera,box,pot,sign,ball,turn,orb,rnd,eggshell,ink,oak,brown,white}=g;
    room(g,0xf8ddb6,0x975930,[1.216,1.062,.951]);
    const labels=['クロワッサン','あんぱん','バゲット','食パン'],wheat=0xffcc72;
    box(0,1.201,-2.249,8.193,2.461,.145,0x894733,12);
    for(let i=-2;i<=2;i++){
      const x=i*1.403;
      box(x,1.167,-2.141,.063,2.256,.47,brown,2);
      for(let j=0;j<4;j++){
        const y=.411+j*.481;
        box(x+.696,y,-2.031,1.369,.047,.593,oak,2);
        for(let n=0;n<5;n++){
          const a=x+.182+n*.255;
          box(a,y+.138,-2.025,.226,.237,.3,0xbe621d,3);
          for(let p=0;p<3;p++)ball(a,y+.257,-2.108+.093*p,.114,.073,.09,0xdb833b,3,8);
        }
      }
    }
    sign(-.987,2.346,-2.126,3.331,.552,'焼きたてパン',0x5c3725,0xfde9bc,false,0,true);
    box(0,.429,-.171,6.871,.859,1.084,brown,2);
    box(0,.877,-.171,7.066,.056,1.199,0xe8b67e,2);
    for(let k=-1;k<=3;k++){
      const end=turn((k-1)*1.024,.922,-.135,0,0,1,.07),i=(k+4)%4;
      box(0,0,0,.938,.049,.863,0x91542c,2);
      box(0,.03,0,.904,.014,.831,eggshell,3);
      for(const s of [-1,1])for(let j=0;j<4;j++){
        box(0,.021+j*.02,s*.418,.94,.015,.026,0xdca665,2);
        box(s*.451,.021+j*.02,0,.041,.015,.846,0xdca665,2);
      }
      for(let j=-2;j<=2;j++){
        const u=j*.155;
        if(i===2){
          const a=turn(u,.092,.002,-.156);
          ball(0,0,0,.071,.059,.375,0xd87a24,3,17);
          for(let v=-2;v<=2;v++){
            const slice=turn(0,.054,.11*v,.485);
            ball(0,0,0,.052,.011,.016,wheat,3,9);slice();
          }
          a();
        }else if(i===3){
          for(let n=0;n<3;n++){
            const a=n*.264-.264;
            box(u,.127,a,.15,.179,.231,0xcc752d,3,.018);
            ball(u,.218,a,.076,.078,.115,wheat,3,9);
          }
        }else for(let n=-1;n<=2;n++){
          if(i===0){
            if(j<2)croissant(g,j*.214+.107,.05,n*.179-.098,rnd()*.389-.19,1.084);
          }else{
            const a=n*.195-.093;
            ball(u,.093,a,.078,.051,.084,0xb35615,14,14);
            for(let p=0;p<9;p++)orb(u+rnd()*.046-.023,.144,a+.036*rnd()-.018,.0036,ink,4,6);
          }
        }
      }
      const tag=turn(0,.114,.449,0,0,1,-.472);
      box(0,0,0,.319,.124,.021,oak,2);sign(0,0,.014,.299,.112,labels[i],eggshell,brown);tag();
      end();
    }
    pot(-3.159,.907,-.241,.86);
    box(2.433,1.647,-.572,1.427,.939,.082,0x3b4541,4);
    sign(2.433,1.647,-.516,1.372,.871,'本日のおすすめ|バターたっぷり|クロワッサン',0x3b4541,white,false,0,true);
    camera([-2.217,1.756,2.617],[-.693,1.457,-.879],54);
    camera([-.914,1.519,.567],[-1.052,1.003,.128],44.92,{near:.034});
  };
  T.laundry=g=>{
    const {camera,box,rod,ball,cyl,turn,line,sign,bench,pot,ink,iron,teal,white,rose,gold}=g;
    room(g,0xb0cfcf,0xa6c1c3,[1.032,1.141,1.188]);
    box(0,.031,0,10,.061,10,0x849aa6,1);
    const hull=0xe4e7e4,chrome=0x94a6ba;
    for(let j=-4;j<=4;j++){
      const i=j+4,x=1.013*j;
      box(x,1.201,-1.925,.991,2.284,.877,chrome,7,.024);
      for(let k=0;k<2;k++){
        const y=.562+k*1.113,d=i%3===0?0xc9644d:0x147684;
        box(x,y+.086,-1.46,.966,1.086,.113,hull,7);
        box(x,y+.497,-1.387,.961,.146,.041,d,7);
        box(x+.256,y+.501,-1.364,.28,.092,.022,ink,7);
        sign(x+.256,y+.501,-1.347,.171,.071,k?'28':'04',ink,0xb3fcd7);
        for(const off of [-.27,-.143,-.031])rod([x+off,y+.509,-1.37],[x+off,y+.509,-1.34],.034,off<-.2?gold:white,7,12);
        for(const [z,r,c,m] of [[-1.421,.391,iron,7],[-1.385,.371,chrome,7],[-1.344,.344,ink,7],[-1.314,.312,0x1c3249,5]])
          rod([x,y,z],[x,y,z+.051],r,c,m,36);
        line(t=>[x+.272*cos(.341+2.026*t),y+.272*sin(.341+2.026*t),-1.249],21,.012,0x9bbac4,14);
        for(let m=0;m<4;m++)ball(x+.104*m-.158,y-.121-.059*sin(m),-1.241,.117,.072,.021,[0x6993ac,0x868b9b,0x63667a,0x8398b1][(m+i+k)%4],5,9);
        box(x+.331,y,-1.281,.074,.162,.094,chrome,7,.014);
      }
    }
    sign(0,2.782,-2.247,5.712,.605,'COIN    LAUNDRY',0x277c8c,white,false,0,true);
    bench(-3.014,.073,.724,1.57);pot(-3.19,.062,-.58,1.118);
    const e=turn(1.76,.037,1.242,-.305);
    for(const s of [-1,1])for(const z of [-.398,.398])box(.86*s,.393,z,.045,.827,.045,iron,7);
    box(0,.849,0,1.94,.092,.96,0xd3a168,2,.025);
    for(let j=0;j<5;j++){
      const towel=turn(-.34,.947+.099*j,0,.038*(j%3-1));
      const c=[0x74a4b4,0xfff4d8,0xc6737a,0xffdaa5,0x87bcb6][j];
      box(0,0,0,.604,.104,.414,c,3,.046);
      for(const s of [-1,1])for(let q=0;q<2;q++){
        const x=(.22+.023*q)*s;
        box(x,0,0,.012,.106,.416,j%2?teal:white,3,.005);
      }
      towel();
    }
    cyl(.352,.973,0,.186,.147,hull,7,24,.214);
    for(let j=0;j<21;j++)rod([.196*cos(j*tau/21)+.352,1.011,.196*sin(j*tau/21)],
      [.254*cos(j*tau/21)+.352,1.279,.254*sin(j*tau/21)],.014,hull,7,6);
    line(t=>[.352+.253*cos(t*tau),1.269,.253*sin(t*tau)],32,.019,teal,7);
    for(let i=0;i<5;i++)ball(.342+.114*sin(i*2.4),1.247,.082*cos(i*2.4),.108,.079,.104,i%2?hull:rose,3);
    e();
    camera([-1.844,1.362,2.954],[-.363,1.391,-1.318],51.9);
    camera([1.529,1.741,2.366],[1.527,1.245,1.299],46.32);
  };
  function earthenware(g,x,y,z,r,h,shape,c,raw=false){
    const {turn,rod,cyl,line}=g,end=turn(x,y,z);
    const width=t=>shape===0?.658+.346*sin(PI*t):
      shape===1?.61+.46*Math.sqrt(t):
      shape===2?.683+.34*sin(t*4.813):
      shape===3?.934+.082*t:.46+.32*t+.371*sin(4.929*t);
    const lip=t=>1+(raw?.06*sin(t*3)+.029*sin(5*t):0);
    for(const s of [-1,1])g.b.grid(26,14,c,raw?4:14,(u,v)=>{
      const a=tau*u,t=s>0?v:1-.939*v;
      const q=width(t)-(s<0?.107:0)+(raw?.015*sin(47*t)+.01*sin(7*t+2*a):0);
      const m=(width(t+.002)-width(Math.max(0,t-.002)))*r/(.004*h);
      return [[r*q*sin(a),t*h*lip(a),r*q*cos(a)],[s*sin(a),-s*m,s*cos(a)]];
    });
    cyl(0,.053*h,0,r*width(.057),h*.106,c,4,24);
    line(t=>[r*(width(1)-.054)*sin(t*tau),h*lip(t*tau),r*(width(1)-.054)*cos(t*tau)],26,r*.062,c,14,7);
    if(shape===3)line(t=>[r*(.993+.616*sin(t*PI)),h*(.541+.283*cos(PI*t)),0],12,r*.108,c,14);
    end();
  }
  T.pottery=g=>{
    const {camera,box,cyl,rod,sign,rnd,pick,oak,eggshell,teal}=g;
    room(g,0xdeccb4,0xa67b54,[1.164,1.079,.99]);
    const glazes=[0x8f9c86,0x9c462e,0xe9d5ae,0xb87751,0x3e6c7e,0x975e3e,0x773828];
    for(let j=-2;j<=2;j++){
      box(j*1.391,1.131,-1.927,.062,2.26,.344,oak,2);
      if(j===2)continue;
      for(let k=0;k<4;k++){
        const y=.417+.527*k;
        box((j+.5)*1.391,y,-1.913,1.366,.059,.507,oak,2);
        for(let m=0;m<4;m++){
          const q=(m+k+j*5+10)%5,h=q===1?.118:q===3?.204:.247+.179*rnd();
          earthenware(g,1.391*j+.189+.332*m,y+.031,-1.871,.102+rnd()*.028,h,q,pick(glazes));
        }
      }
    }
    sign(.136,2.558,-2.311,2.672,.438,'陶 芸 教 室',0x385553,eggshell,false,0,true);
    for(const x of [-1.96,1.96]){
      box(x,.763,-.371,1.599,.069,.922,0xc19360,2);
      for(const a of [-1,1])for(const b of [-1,1])box(x+.646*a,.376,-.37+.377*b,.055,.759,.055,oak,2);
      for(let j=0;j<3;j++)earthenware(g,x+(j-1)*.421,.801,-.174,.138,.15+.097*j,j,0xb5764f,true);
      cyl(x,.517,.694,.236,.074,0x935533,2);
      for(let j=-1;j<=1;j++)rod([x+.2*cos(j*2.09),0,.69+.2*sin(j*2.09)],[x,.512,.69],.036,oak,2);
    }
    box(0,.333,.814,1.113,.669,.981,teal,7,.045);
    box(0,.709,.814,1.229,.089,1.066,0xdcb588,2,.022);
    cyl(0,.783,.762,.398,.089,0x495866,7,43);
    cyl(0,.836,.762,.363,.048,0xadbcc2,7,42);
    for(let j=0;j<5;j++)cyl(0,.861+.002*j,.762,.341-.048*j,.002,j%2?0xabb2b4:0x97a2a2,4,43);
    cyl(0,.874,.762,.153,.038,0x9d5937,4,28,.121);
    earthenware(g,0,.889,.762,.152,.237,1,0xb06a46,true);
    earthenware(g,-.457,.757,.505,.112,.221,3,0x657278);
    for(let i=-1;i<=1;i++)rod([-.457,.757,.505],[-.451+i*.083,1.18+.07*rnd(),.475],.011,oak,2,8);
    for(let j=0;j<3;j++)rod([.443+.037*j,.782,.668],[.414+.059*j,.782,1.103],.013,g.gold,2,6);
    camera([1.437,1.831,3.517],[.11,1.23,-.632],49.61);
    camera([.268,1.378,1.359],[0,.997,.763],44.9,{near:.035});
  };
  T.soda=g=>{
    const {camera,box,cyl,ball,orb,line,rod,turn,sign,pot,ground,house,tree,ink,brown,white,red,oak,eggshell}=g;
    g.light([0,1,0],6,.841);g.scene.inside=[1.232,1.031,.973];ground(63,0x815943,19);
    box(-2.133,1.637,0,.131,3.278,12,0x623331,2);
    box(1.397,3.284,0,7.64,.147,12,0x5e4237,2);
    box(1.397,.371,-1.279,7.64,.741,.189,0x493334,2);
    box(1.397,2.967,-1.279,7.64,.807,.189,0x493334,2);
    box(1.397,.784,-1.279,7.64,.136,.41,0xaa7346,2);
    for(let j=-1;j<=4;j++)box(j*1.201-.481,1.684,-1.317,.062,1.991,.086,0x583932,2);
    box(0,0,-9.45,46,.099,16,0x978788,1);
    for(let j=-2;j<=2;j++)house(j*5.715,0,-8.748,5.688,8.612,3,j%2?0xd4c6a1:0xd7b5a7);
    for(let j=0;j<7;j++)tree(g.rnd()*17-7,0,-4.62,4.924,g.leaves);
    const claret=0x782b39,walnut=0x532412;
    for(let i=0;i<2;i++){
      const x=2.926*i;
      for(const s of [-1,1]){
        box(x+s*.871,.276,-.379,.618,.55,1.419,walnut,2,.026);
        box(x+s*.818,.483,-.379,.596,.166,1.431,claret,3,.069);
        box(x+s*1.124,.872,-.379,.249,.911,1.498,claret,3,.106);
        for(let j=0;j<7;j++)box(x+s*1.002,.944,-.94+j*.2,.024,.683,.012,0x491f23,2);
        box(x+s*1.124,1.347,-.379,.256,.067,1.531,oak,2,.017);
      }
      cyl(x,.396,-.308,.071,.799,ink,7);
      box(x,.809,-.311,.891,.078,1.173,walnut,2,.023);
      box(x,.835,-.311,.875,.036,1.165,0x975239,14,.016);
      cyl(x,2.818,-.286,.011,.931,brown,7);
      cyl(x,2.287,-.286,.336,.302,0x24604d,14,21,.071);
      orb(x,2.109,-.286,.092,0xffcc79,6,16);
      cyl(x,2.114,-.286,.331,.031,0xf2b349,6,22);
    }
    pot(-1.596,.863,-1.238,.693);
    const f=turn(.208,.856,-.729,-.29,0,1,.081);
    box(0,.159,0,.258,.335,.051,oak,2);
    sign(0,.159,.031,.226,.293,'喫 茶|ソーダ|珈 琲',eggshell,brown,false,0,true);f();
    const cup=turn(0,.854,-.049,.144);
    cyl(0,.007,0,.131,.013,eggshell,3,30);
    cyl(0,.017,0,.081,.013,0x799399,14,24);
    cyl(0,.052,0,.026,.074,0xc6dae0,14,20,.022);
    cyl(0,.106,0,.038,.053,0x4da988,14,29,.068);
    cyl(0,.208,0,.067,.156,0x1fc785,14,31,.088);
    cyl(0,.29,0,.089,.019,0x86eb9e,14,31);
    line(t=>[.088*cos(t*tau),.296,.088*sin(t*tau)],32,.004,white,7,6);
    for(let i=0;i<70;i++){
      const a=g.rnd()*tau,t=g.rnd(),r=.067+.02*t;
      orb(r*sin(a),.133+.146*t,r*cos(a),.0014+.003*g.rnd(),0xadffe1,6,5);
    }
    ball(-.012,.313,0,.077,.077,.076,0xffe9b6,3,26);
    for(let j=0;j<15;j++)orb(.065*sin(j*2.4)-.012,.306,.064*cos(j*2.4),.013,0xffecca,3,8);
    orb(.022,.394,.027,.031,0xc51f23,14,16);
    line(t=>[.022+.071*t*t,.413+.073*t,.027-.01*t],10,.003,0x376943,2);
    rod([.064,.253,-.027],[.101,.416,-.054],.007,white,17,9);
    rod([.101,.416,-.054],[.166,.435,-.06],.007,red,17,9);cup();
    camera([.912,1.471,2.371],[-.071,1.289,-.383],54.5,{glow:[[0,2.116,-.278,.21,0xffd392]]});
    camera([-.173,1.276,.624],[.026,1.091,-.062],41.872,{near:.023});
  };
})();
