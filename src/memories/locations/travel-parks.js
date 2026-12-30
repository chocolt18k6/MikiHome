'use strict';
(()=>{
  const {PI,tau,cos,sin}=Apt,T=Apt.destinations;
  function swanBoat(g,x,z,a=0,trim=0x427b94){
    const {turn,box,cyl,ball,orb,line,rod,ink,white,eggshell,iron}=g;
    const end=turn(x,0,z,a);
    ball(0,.231,0,.879,.431,1.713,trim,7,26);
    ball(0,.399,0,.891,.34,1.627,white,14,22);
    box(0,.704,-.238,1.232,.142,1.967,0x95adaf,7,.068);
    box(0,.929,-.969,1.267,.506,.229,trim,3,.076);
    for(const s of [-1,1]){
      ball(.741*s,.627,-.183,.203,.417,1.218,white,14,16);
      for(let j=0;j<3;j++)ball(.71*s,.809+j*.091,-.693+j*.139,.173,.171,.876,eggshell,14,12);
      for(const q of [-1,1])cyl(.717*s,1.331,-.213+q*.742,.044,1.381,white,7,8);
    }
    ball(0,2.007,-.233,.975,.303,1.151,white,14,26);
    ball(0,1.931,-.233,.983,.155,1.162,trim,7,24);
    g.b.grid(20,24,white,14,(u,t)=>{
      const a=tau*u,r=.193+.053*cos(t*tau),dy=.181*tau*cos(t*tau)/1.703;
      return [[r*sin(a),.504+t*1.703,1.317+.181*sin(t*tau)+r*cos(a)],[sin(a),-dy*cos(a),cos(a)]];
    });
    ball(0,2.279,1.375,.309,.367,.391,white,14,24);
    ball(0,2.211,1.756,.227,.109,.375,0xf9a642,14,18);
    for(const s of [-1,1]){
      orb(s*.253,2.339,1.541,.072,ink,14,12);
      orb(s*.289,2.369,1.569,.019,white,14,8);
    }
    for(let i=0;i<3;i++){
      const a=.195+i*.082;
      line(t=>[1.061*cos(a+t*1.947),.013+i*.002,-1.563-i*.327-1.031*sin(PI*t)],
        9,.009,0x9fcad1,0,5);
    }
    end();
  }
  T.swan=g=>{
    const {camera,light,water,box,cyl,rod,ball,tree,leaves,rail,sign,turn,person,ink,brown,oak,white,teal,rose}=g;
    light([0,1,-2],21,1.118);water(0,0x337a82);
    for(let i=0;i<24;i++){
      const a=PI*(i/19-.124),x=22*cos(a),z=-18*sin(a)-3;
      ball(x,.211,z,4.62,1.726,3.319,0x577444,8,10);
      tree(x,.926,z,5.97+g.rnd()*5.894,i%5?leaves:g.greens,1.17);
    }
    box(-8.441,.325,-1.842,6.058,.74,12.648,oak,19);
    for(let j=0;j<=7;j++)cyl(-5.381,.418,-8.061+j*1.736,.108,1.586,brown,2,8);
    rail(-8.417,.697,-7.517,5.891,.963,teal);
    box(-8.22,2.126,-5.316,3.248,2.858,3.051,0xe48058,2);
    g.roof(-8.22,3.612,-5.316,4.234,4.154,.84,teal);
    sign(-8.216,3.071,-3.762,2.751,.694,'ボート乗場',0x225a6d,white,false,0,true);
    box(-8.224,2.103,-3.749,2.726,.884,.068,ink);
    person(-6.177,.696,-3.215,.956,1.209);
    for(let j=0;j<4;j++)swanBoat(g,-3.623,-5.628+2.173*j,PI/2+.119*cos(j),[teal,0xc68d41,rose,0x3f7195][j]);
    swanBoat(g,3.243,-1.712,.863);swanBoat(g,8.346,-8.144,-1.164,rose);
    swanBoat(g,.785,-7.615,-.437,0xd6a631);
    for(let j=0;j<127;j++){
      const x=g.rnd()*22-9,z=g.rnd()*17-13;
      if(j%3===0||g.cherry||g.fall)ball(x,.017,z,.036+g.rnd()*.071,.009,.033,g.pick(leaves),0,6);
    }
    camera([.776,1.991,8.177],[.739,1.969,-2.59],61.514);
    camera([1.616,1.466,3.46],[-3.754,1.629,-1.567],46.021);
  };

  T.lotus=g=>{
    const {camera,light,water,towers,tree,rod,ball,cyl,orb,turn,box,sign,rail,ink,white,red,teal,gold,rose}=g;
    light([0,3,0],24,1.272);
    water(0,0x446e6d);towers(0,0,-66,163,18,16,29);towers(-27,0,-123,295,21,21,53);
    for(let i=0;i<20;i++){
      const x=(i-9.5)*3.616;
      tree(x,.34,-26,6.071+g.rnd()*4,g.leaves);
      tree(x,.323,-21,5.177+g.rnd()*3);
    }
    box(0,.294,-26,86,.901,10.759,0x787459,4);
    cyl(0,.331,-6,9.243,1.243,0x807d73,4,26,8.729);
    for(let i=0;i<13;i++){
      const a=(i-6)*.393;
      if(Math.abs(a)>.99)tree(7.166*sin(a),.878,-6+6.919*cos(a),4.706+g.rnd()*2.941);
    }
    cyl(0,1.462,-6,6.847,1.035,0xc0afa3,4,8);
    cyl(0,4.041,-6,5.611,4.218,red,2,8);
    for(let k=0;k<8;k++){
      const face=turn(0,0,-6,(k+.5)*PI/4);
      box(0,3.899,5.231,3.427,3.364,.125,0x5d3635,2);
      for(let i=-7;i<=7;i++)box(.229*i,3.694,5.344,.057,2.964,.084,ink,2);
      for(let i=-1;i<=1;i++)cyl(2.233*i,4.199,5.234,.184,4.568,red,2,12);
      for(const y of [2.459,4.666,5.461,5.981])box(0,y,5.267,4.72,.189,.427,y>5.83?white:red,2);
      rail(0,1.983,6.167,5.324,.977,red,5);
      face();
    }
    const patina=0x388478;
    for(const [y,r,h] of [[6.23,7.951,2.981],[9.817,4.717,2.566]]){
      cyl(0,y-.224,-6,r,.366,ink,2,8);
      cyl(0,y,-6,r+.047,.149,patina,7,8);
      cyl(0,y+h*.5,-6,r,h,patina,9,8,r*.441);
      for(let j=0;j<8;j++){
        const a=j*PI/4;
        rod([r*sin(a),y,-6+r*cos(a)],[r*.441*sin(a),y+h,-6+r*.441*cos(a)],.131,teal,7,8);
      }
    }
    cyl(0,9.314,-6,3.36,.91,red,2,8);cyl(0,12.672,-6,2.144,.684,patina,7,8,.522);
    cyl(0,14.036,-6,.114,2.561,gold,7,8);
    for(let j=0;j<7;j++)cyl(0,13.271+.211*j,-6,.554-.044*j,.095,gold,7);
    orb(0,14.987,-6,.231,gold,7);
    const bridge=turn(-6.731,0,5.262,-.477);
    box(0,.571,0,2.644,1.14,9.31,0xa59e91,4);
    for(const s of [-1,1]){
      const leave=turn(1.249*s,1.139,0,PI/2);
      rail(0,0,0,9.306,.983,0x938d7f,9,1);
      for(let i=0;i<10;i++){
        const x=4.65-i*1.033;
        box(x,.504,0,.218,1.085,.214,0xab9f91,4);box(x,1.049,0,.314,.114,.31,0x998d7d,4);
      }
      leave();
    }
    bridge();
    // Pads, buds and open flower cups collect in the shallows.
    const blooming=g.month>=6&&g.month<=9;
    function lotus(x,z,s,flower){
      const back=turn(x,0,z,g.rnd()*tau,0,s);
      const h=.148+g.rnd()*.276;
      cyl(0,h*.5,0,.015,h,teal,8,6);
      const end=turn(0,h,0,0,.36*g.rnd()-.18);
      const tone=g.pick([0x729441,0x408764,0x859e43,0x468452]);
      cyl(0,0,0,.084,.046,tone,8,14,.293);
      if(flower){
        cyl(.235,.255,0,.014,.59,0x53843b,8,6);
        for(let k=0;k<14;k++){
          const petal=turn(.235,.5,0,2.396*k,k<7?.927:.481);
          ball(0,.105,0,.061,.156,.071,k<7?0xda7395:0xffc5da,3,8);
          petal();
        }
        orb(.235,.638,0,.066,gold,3,8);
      }
      end();back();
    }
    for(let j=0;j<(blooming?348:94);j++){
      const z=3.64+g.rnd()*10.836,x=g.rnd()*19-8;
      if(x< -4&&z<10||x<2&&x> -4&&z<10.3)continue;
      lotus(x,z,.67+.64*g.rnd(),blooming&&g.rnd()<.095);
    }
    if(blooming)lotus(2.291,12.023,1.649,true);
    camera([1.291,1.603,16.215],[-.076,4.65,1.373],52.121);
    camera([-9.117,2.676,8.725],[1.668,4.553,-1.414],64.87);
  };

  T.cats=g=>{
    const {camera,light,ground,tree,roof,turn,box,cyl,rod,orb,ball,line,sign,ink,brown,white,eggshell,oak,gold,red}=g;
    light([.35,1.63,0],4.88,.635,[.427,.746,.61]);
    ground(52,0x9b9383,4);
    for(let k=0;k<17;k++)tree(13*cos(k*.21),0,-12*sin(k*.21),5.93+g.rnd()*4.622,g.leaves);
    for(let j=0;j<3;j++){
      const r=5.2-j*.826,x=2.753,z=-5.19,y=2.656+j*2.409;
      box(x,y-1.314,z,r*.747,2.63,r*.747,0x944a31,2);
      box(x,y-1.223,z+r*.374,r*.604,1.638,.043,ink,2);
      for(let k=-6;k<=6;k++)box(x+k*.201,y-1.082,z+r*.383,.066,2.017,.145,oak,2);
      roof(x,y,z,r,r,1.125);
    }
    cyl(2.753,9.14,-5.19,.083,1.546,gold,7,10);
    for(let k=0;k<9;k++)cyl(2.753,8.687+k*.131,-5.19,.337-.019*k,.054,gold,7);
    box(-1.379,1.832,-1.591,3.048,3.662,1.397,0x673f31,2);
    roof(-1.379,3.73,-1.591,4.816,2.679,1.374);
    sign(-.323,2.469,-.882,.356,1.139,'招福殿',ink,gold,true,0,true);
    tree(-2.412,0,1.369,4.871,g.leaves);
    // The local ceramic cats hold up a bare paw and wear a red collar.
    const cat=(x,y,z,size,yaw,detail)=>{
      const end=turn(x,y,z,yaw,0,size),n=detail?20:10;
      const glaze=g.pick([0xfff8e5,0xfff9e9,0xfff5e1,0xfcf1dd]);
      ball(0,.186,0,.151,.194,.146,glaze,14,n);
      for(const s of [-1,1]){
        ball(.097*s,.073,.094,.074,.069,.097,glaze,14,n);
        const restore=turn(.105*s,.493,-.006,0,-s*.274);
        cyl(0,.055,0,.067,.136,glaze,14,10,.014);
        cyl(0,.056,.017,.047,.105,0xd95544,3,10,.009);restore();
      }
      cyl(0,.294,0,.132,.049,red,14,n);
      orb(0,.268,.144,.037,gold,7,8);
      ball(0,.416,0,.19,.15,.149,glaze,14,n);
      ball(.091,.176,.109,.065,.113,.072,glaze,14,n);
      ball(-.179,.343,.101,.057,.155,.064,glaze,14,n);
      ball(-.177,.454,.119,.063,.059,.059,glaze,14,n);
      for(const s of [-1,1]){
        orb(.079*s,.431,.137,.017,ink,0,8);
        if(detail){
          orb(.075*s,.439,.152,.004,white,6,6);
          for(const i of [-1,0,1]){
            rod([.102*s,.384+i*.009,.123],[.15*s,.383+i*.026,.096],.003,ink,0,5);
            rod([-.177+.019*i,.441,.175],[-.177+.02*i,.461,.179],.0031,roseTint,0,5);
          }
          line(t=>[.048*s*t,.387-.012*sin(t*PI),.149-.005*t],6,.004,ink,0,5);
        }
      }
      ball(0,.396,.152,.018,.011,.009,0xce392b,0,8);
      end();
    };
    const roseTint=0xdba08d;
    for(let k=0;k<4;k++){
      const z=.843-k*.385,y=.739+k*.293;
      box(0,y-.064,z,4.117,.128,.393,oak,2);
      for(let j=0;j<11;j++){
        const x=-1.857+j*.369;
        const s=(j===6&&k===0)?.303:(.556+g.rnd()*.272);
        cat(x,y,z+g.rnd()*.07-.02,s,-.211+g.rnd()*.377,k<2&&j>3&&j<9);
      }
      for(const x of [-1.903,0,1.903])box(x,y*.5,z,.086,y,.091,brown,2);
    }
    camera([1.463,1.376,3.809],[.206,1.569,.201],55.194);
    camera([.596,1.098,1.452],[.366,.897,.851],45.681,{near:.026});
  };

  T.glasshouse=g=>{
    const {b,camera,light,ground,box,turn,line,rod,cyl,ball,orb,pot,bush,rail,greens,iron,white,rose,eggshell,teal}=g;
    light([0,2.815,0],12,.898,[.5,.897,.421]);
    ground(60,0x536249,4);
    box(0,.013,0,2.344,.111,53,0xc6ab85,19);
    for(const s of [-1,1]){
      const edge=turn(s*1.285,0,0,PI/2);
      rail(0,.041,0,44,.746,teal,31,1);edge();
      for(let j=0;j<12;j++){
        bush(s*(1.94+g.rnd()),.313,9.84-j*1.918,1.483,greens);
        bush(s*5.06,.138,12-j*2.718,1.611,greens);
      }
    }
    // Light steel barrel roof with individual painted glass panes.
    for(let j=-12;j<=10;j++){
      const z=j*1.909;
      const arch=t=>[6.651*cos(PI*t),2.121+6.441*sin(PI*t),z];
      line(arch,32,.052,eggshell,7,6);
      for(let i=0;i<=16;i++){
        const p=arch(i/16);rod(p,[p[0],p[1],z+1.909],.046,white,7,6);
        if(i%4===0)rod(p,[0,6.833,z],.029,white,7,6);
      }
      for(const s of [-1,1])cyl(6.65*s,1.058,z,.083,2.121,white,7,8);
    }
    b.grid(48,1,0xa5c6cc,5,(u,v)=>{
      const t=PI*u;return [[6.721*cos(t),2.121+6.557*sin(t),-22.917+45.909*v],[-cos(t),-sin(t),0]];
    });
    box(0,3.818,-21.61,12.618,7.632,.137,0x85b29b,5);
    for(let j=-6;j<=6;j++)box(j,3.817,-21.432,.074,7.627,.072,white,7);
    function frond(x,y,z,a,s,split){
      const back=turn(x,y,z,a,0,s);
      const v=t=>.594*sin(t*2.78)-.533*t;
      line(t=>[t*1.813,v(t),0],11,.023,0x7c962b,8);
      const color=g.pick([0x277358,0x308144,0x4b9b53,0x5aa748,0x6c9d36,0x2d7355]);
      for(const sign of [-1,1]){
        const n=split?13:7;
        for(let k=0;k<n;k++){
          const start=k/n,reach=1.01-start;
          b.grid(2,4,color,8,(u,j)=>{
            const t=Math.min(1,start+(u*(split?.47:.921)+(split?.51:.091)*j)/n);
            const w=(split?.487:.634)*Math.sqrt(Math.max(0,sin(PI*t)))*j;
            return [[1.812*t+w*(split?.51:.33),v(t)-.52*w*w-.053*j*(u-.5),sign*w],[.26,1,sign*(.24+j*.661)]];
          });
          if(!split)rod([1.81*start,v(start)+.01,0],
            [1.81*start+.194*Math.sqrt(sin(PI*start)),v(start)-.206*sin(PI*start)+.013,sign*.634*Math.sqrt(sin(PI*start))],.009,0x93ba56,8,5,.002);
        }
      }
      back();
    }
    for(let j=0;j<11;j++){
      const h=2.61+g.rnd()*3.03,x=(j%2?1:-1)*(3.116+1.938*g.rnd()),z=6.647-1.988*j;
      cyl(x,h*.5,z,.141,h,0x726347,2,10,.092);
      for(let k=0;k<8;k++)frond(x,h+(k%3)*.053,z,k*2.397,1+g.rnd()*.625,true);
    }
    for(let j=0;j<17;j++){
      const x=(j%2?1:-1)*(1.648+g.rnd()),z=6.38-j*1.213,h=.89+g.rnd()*.809;
      for(let k=0;k<4;k++)frond(x,h+.094*k,z,k*2.4+j*3.08,.348+.453*g.rnd(),false);
    }
    for(let j=0;j<37;j++){
      const x=(j%2?1:-1)*(1.331+g.rnd()),z=5.913-13*g.rnd(),h=1.185+.686*g.rnd();
      cyl(x,h*.5,z,.014,h,teal,8,6);
      const c=g.pick([0xfb928e,0xd55a9b,0xfbb33a,0xf9eab9]);
      for(let k=0;k<6;k++){
        const end=turn(x,h,z,g.rnd()*.114,PI*k/3);
        ball(.068,0,0,.071,.045,.026,c,3,8);end();
      }
      orb(x,h,.026+z,.041,0xf0ac3b);
    }
    frond(1.996,1.414,4.08,PI+.399,.782,false);
    camera([.109,1.342,7.079],[-.47,3.373,.271],65.359);
    camera([-.202,2.626,5.397],[1.293,1.568,3.974],46.36);
  };
})();
