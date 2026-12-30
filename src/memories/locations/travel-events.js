'use strict';
(()=>{
  const {PI,tau,cos,sin}=Apt,T=Apt.destinations;
  T.tochou=g=>{
    const {light,camera,box,towers,ground,tree,person,sign,turn,rod,cyl,ink,iron,white,rnd,leaves}=g;
    const granite=0xacadb2;
    light([0,39,0],69,5.04);
    ground(875,0xbaafa5,1);
    towers(0,0,-99,355,20,18,53);
    box(0,27,0,43,54,18,granite,10);
    box(0,6,12,55,12,9,granite,4);
    box(0,8,16.637,30,5,.393,0x456884,5);
    for(let i=-8;i<=8;i++)box(3.18*i,5.9,16.965,1.134,11.744,1.121,granite,4);
    sign(0,10.99,17.647,11,.883,'東京都庁　第一本庁舎',iron,white);
    for(const s of [-1,1]){
      const f=turn(s*13.1,0,0);
      box(0,65,0,16.21,29.37,16.88,granite,10);
      for(const side of [-1,1]){
        for(const t of [-1,1]){
          const e=turn(side*6.95,0,t*6.842,PI/4);
          box(0,40,0,6.482,80.836,6.482,granite,10);
          for(let j=-1;j<=1;j++)box(3.281,41,j*2.319,.087,77.688,.15,granite,7);
          e();
        }
        box(side*5.093,40,10.119,.593,77.431,.761,granite,4);
      }
      box(0,46.341,9.016,8.35,66.874,1.098,0x455769,10);
      for(let j=-2;j<=2;j++)box(j*1.957,46.471,9.76,.461,67.469,.626,granite,4);
      for(let j=0;j<23;j++)box(0,13.737+2.879*j,9.596,8.743,.261,.283,granite,4);
      box(0,80.361,0,11.586,2.57,11.585,0x808386,4);
      cyl(s*2,84.641,.52,.165,6.745,iron,7);
      f();
      for(let j=0;j<7;j++)tree(s*29,0,23+j*6,8.146,leaves);
      const a=turn(47*s,0,28,-s*.664);
      box(0,10,0,41,20,11.51,granite,10);a();
    }
    for(let j=0;j<17;j++)person((rnd()-.5)*42,0,24+rnd()*30,1,rnd()*6.2);
    camera([4.061,2.107,83.59],[0,37.2,1.367],59);
    // The observation room faces the low-rise western horizon.
    const floor=turn(0,73,-14,PI);
    box(0,-.142,-2,21,.282,11,iron,1);
    for(let j=-4;j<=4;j++){
      box(2.624*j,1.938,2.644,.119,4.726,.213,ink,7);
      box(j*2.624,1.878,2.553,.043,4.666,.067,0xa1a6b2,7);
    }
    box(0,.369,2.316,24,.732,.921,iron,7);
    box(0,.773,2.316,24,.064,1.057,0xc9c0b8,7);
    rod([-9,1.019,1.918],[9,1.019,1.918],.038,ink,7);
    for(let j=-4;j<=4;j++)cyl(j*2.624,.881,1.918,.027,.218,ink,7);
    for(let j=0;j<9;j++)towers(0,-73,56+j*36,435,29,9,j<3?63:39);
    for(const s of [-1,1]){
      box(s*17,-44,36,15,61,12,0x8a9ba7,10);
      box(s*18,-11.806,36,9,5.138,8,0xa8a19a,4);
    }
    g.hill(0,-73,413,841,104,0x7b95b2);
    for(const upper of [false,true])g.b.grid(95,1,upper?0xf6ebdf:0x8495b2,0,(u,v)=>{
      const k=u*2-1,t=Math.abs(k),h=112-98*Math.max(0,t-.058)**.705;
      const ice=Math.min(h,91+3*sin(k*93)-4*cos(k*46));
      return [[-49+k*168,-73+(upper?v?h:ice:v?ice:0),382],[.05,.395,-1]];
    });
    floor();
    camera([1.02,74.936,-15.343],[1.16,73.574,-20.34],55.6);
  };
  T.sumo=g=>{
    const {light,camera,box,roof,ground,turn,rod,cyl,person,tree,sign,towers,line,rail,orb,rnd,ink,red,white,teal,gold,oak,brown}=g;
    light([0,6,0],28,1.632);ground(289,0xb9aba0,1);
    towers(0,0,-42,171,19,13,32);
    box(0,4.537,0,34,9.091,28,0xf4e4c4,4);
    roof(0,9.417,0,39.72,34,8.427,0x38665e);
    for(let j=-8;j<=8;j++)box(j*2,6.383,14.102,1.584,4.127,.166,0x714539,2);
    box(0,1.957,14.113,25,3.819,1.18,0x423438,5);
    for(let i=-6;i<=6;i++)box(i*2,1.943,14.75,.162,3.916,.259,oak,2);
    roof(0,4.156,14,31.22,5.45,1.408,0x49625b);
    sign(0,5.993,14.258,5.026,1.737,'國 技 館',0x4e3023,gold);
    const flags=['大相撲','東京場所','青嶺','花錦','風の海','東ノ山','朝の龍','白波'];
    for(const s of [-1,1])for(let i=0;i<8;i++){
      const u=(s>0?7-i:i),x=s*(3.455+i*1.147),z=22.83-.591*i,c=[red,teal,0x443776,gold,0xcf557e,0x39588e][u%6];
      cyl(x,4.071,z,.049,8.149,oak,2);
      rod([x,7.585,z],[x+s*1.053,7.585,z],.034,oak,2,6);
      const e=turn(x+s*.51,4.791,z,(rnd()-.5)*.341);
      box(0,0,0,.921,5.431,.046,c,3);
      sign(0,0,.026,.781,5.293,flags[u],c,white,true,0,true);e();
      person(s*(2.513+rnd()),0,z+1.463,.935+rnd()*.121,rnd()*6);
      if(i%3===0)tree(x+s*8,0,z-1,7.432,g.leaves);
    }
    camera([-1.07,1.497,33.53],[0,6.7,11.91],57.39);
    // A separate, lit view into the arena with the suspended roof.
    box(0,1.061,0,30,2,25,0x563938,2);
    box(0,2.32,0,6.67,.631,6.682,0xc99e71,4);
    for(let j=0;j<4;j++){
      const e=turn(0,0,0,j*PI/2);
      for(let r=0;r<8;r++){
        const h=2.31+r*.444;
        box(0,h-.238,-6-r*.798,12+1.57*r,.421,.798,0x913330,3);
        for(let k=-6-r;k<=6+r;k++){
          box(k*.787,h,-6-r*.798,.688,.078,.681,0xa14958,3);
          if((k+6)%4===0)box(k*.787,h+.058,-6-r*.798,.041,.337,.039,ink,7);
        }
      }
      rail(0,5.679,-11.91,23,.371,ink);
      for(let i=0;i<3;i++)box(2.23,2.339-i*.096,3.473+i*.203,1.062,.529-i*.192,.241,0xbb8756,4);
      for(let i=-2;i<=2;i++)box(i*1.331,2.555,3.326,1.327,.058,.064,0xe8c782,3);
      e();
    }
    cyl(0,2.65,0,2.274,.051,0xe2ba86,4,51);
    line(t=>[2.328*cos(t*tau),2.685,2.328*sin(t*tau)],50,.072,0xf6d795,3,8);
    for(let k=0;k<32;k++){
      const a=tau*k/32,t=turn(2.325*sin(a),2.684,2.325*cos(a),a);
      cyl(0,.071,0,.082,.063,0xe9c77d,3,8);
      for(const h of [-1,1])box(h*.168,.042,0,.018,.098,.17,0xa38248,3);
      t();
    }
    for(const s of [-1,1])box(s*.432,2.691,0,.076,.017,.919,white);
    roof(0,6.877,0,7.63,7.72,1.722,0x38554c);
    for(let j=0;j<4;j++){
      const e=turn(0,0,0,j*PI/2),c=[red,white,teal,ink][j];
      box(0,6.584,3.447,6.946,.414,.153,0x593473,3);
      cyl(3.451,5.791,3.458,.219,1.069,c,3,12,.063);orb(3.451,6.319,3.458,.155,c,3,9);
      rod([2.847,7.484,2.934],[2.847,8.969,2.934],.035,ink,7);
      for(let i=-4;i<=4;i++)box(i,8.145,7.778,.666,.081,.477,0xffecaf,6);
      e();
    }
    camera([4.926,5.88,9.547],[0,4.83,0],47.9,{inside:[1.084,.959,.929]});
  };
  function cello(g,x,y,z){
    const {turn,b,box,rod,cyl,ball,orb,line,ink,brown,gold}=g,d=turn(x,y,z,.256,-.061);
    const width=t=>{
      const c=(t-.498)*2,k=Math.sqrt(Math.max(0,1-c*c));
      return .012+k*(.202+.043*cos(t*PI)-.084*Math.exp(-((t-.523)**2)/.012)+.02*cos(t*PI*3));
    };
    const wood=0xa84a19;
    b.grid(41,73,wood,14,(u,v)=>{
      const a=u*tau,w=width(v);
      return [[w*sin(a),.137+.751*v,.106*cos(a)],[sin(a),4*(width(v-.004)-width(v+.004)),cos(a)]];
    });
    rod([0,0,0],[0,.197,0],.011,ink,7,8);
    box(0,.989,0,.042,.769,.042,wood,2);
    box(0,.942,.084,.059,.742,.026,ink,2);
    box(0,.39,.119,.086,.029,.036,0xf2ca75,2);
    rod([0,.149,.1],[0,.319,.12],.019,ink,7,8,.039);
    for(let j=0;j<4;j++){
      const p=(j-1.5)*.01;
      rod([p,.272,.139],[p,1.327,.099],.00139,gold,7,4);
      rod([0,1.198+j*.042,.04],[j%2?.068:-.068,1.198+j*.042,.04],.011,ink,7,7);
      ball(j%2?.069:-.069,1.198+j*.042,.04,.014,.021,.017,ink,3,10);
    }
    for(const s of [-1,1]){
      const pt=t=>[s*(.082+.011*sin(t*tau)),.356+.157*t,.13-.036*t];
      line(pt,13,.0049,0x371b1a,7);for(const t of [0,1])orb(...pt(t),.009,ink,7,6);
    }
    ball(0,1.387,.014,.045,.058,.058,wood,14,15);d();
  }
  T.orchestra=g=>{
    const {light,camera,box,ground,turn,cyl,orb,rail,ink,gold,iron}=g;
    light([0,4,0],16,1.084);g.scene.inside=[1.237,1.019,.881];ground(58,0x75503c,2);
    const walnut=0x713b26,panel=0xb16839,seat=0x87323e,glow=[];
    box(0,.53,-3,22,1.06,14,0xd89e59,19);
    box(0,6.616,-10,32,16,1.187,panel,2);
    box(0,8.531,-9.289,16.502,9.95,.431,0x563429,2);
    for(let i=-24;i<=24;i++){
      const a=Math.abs(i),x=i*.306,h=3.2+4.951*(.5+.5*cos(a*PI/8));
      const y=4.899+1.26*Math.min(1,Math.max(0,(a-16)/8));
      cyl(x,y+h/2,-8.744,.119,h,i%4?0xd9c3a0:0xd99a51,7,12);
      cyl(x,y-.497,-8.744,.054,.989,gold,7,9,.108);
      box(x,y+.143,-8.614,.166,.098,.02,0x56372b,7);
      if(!(i%8))box(x,8.763,-8.123,.109,10.416,.317,panel,2);
    }
    for(const s of [-1,1]){
      const a=turn(11.8*s,0,2.746,-PI/2*s);
      box(0,7,0,31,15,.424,walnut,2);
      for(let j=-9;j<=9;j++){
        box(1.488*j,8.558,.461,1.254,12.517,.551,panel,2);
        box(1.488*j,10.376,.796,.028,7.097,.03,0xffc875,6);
      }
      for(let i=0;i<2;i++){
        box(0,4.187+i*3.449,1.645,31,1.167,3.352,0xa56a3b,2);
        rail(0,4.879+i*3.449,3.319,30,.353,ink);
        box(0,3.688+i*3.449,3.343,29,.044,.114,0xffce8a,6);
      }
      a();
    }
    box(0,14.686,0,28,.374,38,0x56392c,2);
    for(let i=-5;i<=5;i++){
      const x=i*1.797,y=11.749+Math.abs(i)*.234;
      cyl(x,y,0,.273,.33,ink,7,12);orb(x,y-.171,0,.17,0xffe9be,6);
      glow.push([x,y-.171,0,.848,0xffe4b7]);
    }
    for(let r=0;r<4;r++){
      const z=.755-r*2.1;
      box(0,1.01+.09*r,z,15,.184*r+.1,1.931,0xcc8c50,19);
      for(let i=-4;i<=4;i++){
        if(i===0&&r<2)continue;
        const f=turn(i*1.64,1.066+.186*r,z+i*i*.031,-i*.148);
        for(const a of [-1,1])for(const b of [-1,1])box(a*.236,.256,b*.199,.028,.517,.032,ink,7);
        box(0,.491,0,.544,.078,.471,ink,3);box(0,.761,-.217,.545,.504,.074,ink,3);
        cyl(.163,.609,.63,.022,1.189,iron,7,7);cyl(.163,.041,.63,.163,.043,iron,7);
        const k=turn(.163,1.096,.63,0,0,1,.337);
        box(0,0,0,.681,.431,.034,ink,7);
        for(const s of [-1,1])box(s*.155,0,.026,.301,.384,.011,0xffefd3,4);
        for(let j=0;j<11;j++)box(0,.161-j*.03,.034,.538,.007,.004,iron,4);
        k();f();
      }
    }
    cello(g,-1.212,1.061,1.588);
    box(0,1.167,2.409,1.349,.203,1.153,walnut,2);
    for(let r=0;r<10;r++){
      const y=r*.329,z=5.337+r*1.204;
      box(0,y-.11,z,21,.241,1.254,walnut,2);
      for(let i=-13;i<=13;i++)if(Math.abs(i)>1){
        box(i*.662,y+.618,z,.599,.952,.157,seat,3);
        box(i*.662,y+1.098,z,.641,.077,.192,walnut,2);
      }
    }
    camera([1.046,5.821,15.386],[0,5.697,-3.292],45.41,{glow});
    camera([-.473,1.857,3.446],[-1.281,1.784,1.657],45.714);
  };
  T.cinema=g=>{
    const {light,camera,box,ball,orb,turn,rod,cyl,sign,rnd,pick,white,ink,eggshell}=g;
    light([0,2,3],10,.72);g.scene.inside=[.842,.731,.966];
    box(0,7.95,4.713,17,.19,21,0x21152e,3);
    for(let j=0;j<7;j++){
      box(0,7.682,2.339*j-2.819,16,.379,.653,0x39243a,3);
      for(const s of [-1,1])box(4.155*s,7.456,2.339*j-2.822,1.363,.084,.173,0xffaa67,6);
    }
    const glow=[],velvet=0x9f2938;
    box(0,2.6,-5.121,18,12,1,0x32273b,3);
    box(0,3.862,-4.523,12.816,6.093,.269,0x130f22);
    // Handbuilt sunset on the screen, with paper-cut waves and a boat.
    const color=(a,b,t)=>Apt.rgb(a).map((x,j)=>x*(1-t)+Apt.rgb(b)[j]*t);
    for(let i=0;i<40;i++){
      const t=i/40,c=t<.228?color(0x314a72,0xb594a0,t/.228):color(0xffb281,0x5c6696,(t-.228)/.773);
      box(0,1.191+.136*i,-4.289,11.964,.139,.043,c,17);
    }
    ball(1.355,3.615,-4.23,.948,.948,.029,0xffe8ba,6,36);
    for(let j=0;j<64;j++){
      const x=rnd()-.5,y=1.25+rnd()*1.089;
      box(1.285+x*2,y,-4.217,.108+rnd()*.485,.016+rnd()*.011,.011,0xffb87b,17);
    }
    for(let j=0;j<2;j++){
      g.b.grid(64,1,j?0x273252:0x4a4565,17,(u,v)=>{
        const x=11.948*(u-.5);
        return [[x,2.349+v*(Math.max(0,Math.abs(x*.47)-1.066-j*.462)+.187+.117*sin(3*x+j)+.137*cos(2*x+j)),-4.157-.045*(1-j)],[0,0,1]];
      });
    }
    box(-1.634,2.197,-4.09,1.525,.122,.056,ink,17);
    box(-1.701,3.2,-4.09,.045,1.959,.041,ink,17);
    g.panel([-1.632,2.418,-4.089],[-.857,2.418,-4.089],[-1.632,4.156,-4.089],[-1.632,4.156,-4.089],eggshell,17);
    for(const s of [-1,1]){
      for(let j=0;j<9;j++)g.cyl(s*(6.229+j*.264),3.38,-4+.098*sin(3*j),.248,11.913,velvet,3);
      box(7.796*s,3,6,.133,13.567,24,0x38243c,3);
      for(let i=0;i<5;i++){
        const pos=[s*7.651,3.923+i*.256,i*3.165-1];
        ball(...pos,.061,.246,.159,0xffbb74,6,8);glow.push([...pos,.679,0xff9e72]);
      }
    }
    for(let row=0;row<10;row++){
      const z=1.342+1.136*row,h=.212*row;
      box(0,h-.1,z,16,.21,1.145,0x382337,3);
      for(let i=-9;i<=9;i++)if(Math.abs(i)!==5){
        const x=i*.762;
        box(x,h+.513,z,.696,.79,.161,velvet,3);
        ball(x,h+.883,z,.342,.173,.094,velvet,3,9);
        box(x,h+.292,z-.258,.674,.196,.54,velvet,3);
        box(x+.351,h+.554,z-.162,.09,.15,.613,0x301e33,7);
      }
    }
    camera([-.293,3.969,11.8],[0,2.752,-3.385],48.4,{glow});
    const tray=turn(.317,.212*6+.785,1.342+6*1.136-.384,.107);
    box(0,.021,0,.491,.048,.25,ink,7,.016);
    const candy=turn(-.073,.056,0);
    cyl(0,.113,0,.081,.222,eggshell,3,30,.139);
    for(let j=0;j<13;j++){
      const e=turn(0,0,0,tau*j/13);
      g.panel([-.011,0,.082],[.011,0,.082],[.019,.223,.14],[-.019,.223,.14],0xef383b,17);e();
    }
    cyl(0,.222,0,.142,.016,white,17,36);
    for(let j=0;j<154;j++){
      const a=j*2.4,r=.128*Math.sqrt(rnd()),x=r*sin(a),z=r*cos(a),y=.233+.064*(1-r/.144)+rnd()*.018;
      const c=pick([0xe8b766,0xffda87,0xffebbd,white]);
      ball(x,y,z,.021,.019,.017,c,17,7);
      if(j%2)orb(x+.012,y+.006,z,.013,eggshell,17,6);
    }
    sign(0,.129,.133,.163,.08,'POP!',0xc13741,eggshell,false,0,true);candy();
    cyl(.159,.138,0,.044,.188,0x4eb1bc,17,24,.067);
    cyl(.159,.241,0,.072,.016,white,17,24);
    rod([.155,.244,0],[.175,.337,0],.005,white,17,7);
    tray();
    camera([.471,2.696,8.464],[.26,2.288,7.76],46.7,{near:.04});
  };
  T.fossil=g=>{
    const {light,camera,ground,box,turn,rod,ball,cyl,orb,line,rail,sign,ink,iron}=g;
    light([0,2,0],10,.826);g.scene.inside=[1.108,1.017,.95];
    ground(30,0x6c6268,1);
    box(0,6.798,2.524,29,.143,22,0x2d2b36,4);
    for(const s of [-1,1])box(s*12,3.126,2.453,.368,7.148,23,0x3a3c52,4);
    for(let i=-3;i<=3;i++){
      box(i*2.844,6.401,0,.195,.579,14,iron,7);
      for(let j=-1;j<=1;j++){
        cyl(i*2.844,6.047,j*3,.119,.314,ink,7,8);
        cyl(i*2.844,5.866,j*3,.114,.046,0xffdd9e,6,8);
      }
    }
    sign(-3.85,4.171,-5.292,5.263,.853,'地 球 の 記 憶',0x242437,0xf5d5a7);
    box(0,3.647,-5.639,26,9,.483,0x353443,4);
    for(let i=-7;i<=7;i++){
      box(i*1.622,3.253,-5.341,.123,8.76,.137,0xa67956,7);
      box(i*1.622,5.78,-5.204,.64,.038,.06,0xffdd97,6);
    }
    box(0,.229,0,11.641,.467,2.848,0x8d857c,4,.123);
    rail(0,0,2.017,12,.934,iron,9,2);
    const bone=0xcfad79,dark=0x9a7950;
    const spine=t=>[(t-.5)*10.84,1.009+1.804*Math.sin(Math.min(1,t*1.222)*2.52)+2.677*t**9,
      .189*sin(t*7)];
    for(let i=0;i<55;i++){
      const t=i/55,p=spine(t),q=spine(t+1/55),r=.045+.103*sin(PI*t);
      rod(p,q,r,dark,4,8,r*.61);
      orb(...p,r,bone,4,9);
      rod(p,[p[0]-.047,p[1]+r*(t>.29&&t<.687?2.17:1.423),p[2]],r*.432,bone,4,7,.023);
      if(t>.458&&t<.735)for(const s of [-1,1]){
        const w=Math.max(.366,Math.sin((t-.459)*10.677)),h=.648+.58*w;
        line(a=>[p[0]-.212*a,p[1]-h*(1-cos(a*PI))*.5,p[2]+s*(.123+.387*w)*sin(.194+a*2.612)],10,.043,bone,4,7);
      }
      if(i===8||i===45)cyl(p[0],.5*p[1],p[2],.031,p[1],iron,7,8);
    }
    for(const side of [-1,1])for(const j of [0,1]){
      const z=.388*side,x=(j?2.361:-.688)+.164*side,y=j?2.271:2.596;
      ball(x,y,z,.422,.511,.131,bone,4);
      const leg=[[x,y,z],[x+(j?-.237:.251),1.486,z],[x-.186,.806,z],[x,.615,z]];
      for(let k=0;k<3;k++){
        rod(leg[k],leg[k+1],k===0?.143:.105,bone,4,9);
        orb(...leg[k+1],k===0?.189:.149,bone,4,11);
      }
      for(let k=-2;k<=2;k++)rod([x,.621,z],[x+.297-.034*k*k,.537,z+.066*k],.066,bone,4,8,.042);
    }
    const e=turn(...spine(1),-.427,-.083);
    ball(.267,0,0,.481,.273,.23,bone,4,17);
    ball(.644,-.074,0,.282,.115,.177,bone,4,15);
    ball(.482,-.267,0,.416,.064,.141,dark,4,14);
    for(const s of [-1,1]){
      ball(.224,.052,.198*s,.112,.101,.045,0x4b3a30,4,13);
      ball(.68,-.053,.151*s,.046,.034,.038,0x4b3a30,4,11);
      for(let i=0;i<12;i++)cyl(.327+.044*i,-.197,.096*s,.009,.072,0xf0d7a6,4,6,.021);
    }
    e();
    const fossil=turn(-3.968,1.24,2.198,.346,.025);
    box(0,-.659,0,1.092,1.333,.257,0x313036,4);
    box(0,.07,0,1.031,1.031,.254,0x463e39,2,.047);
    ball(0,.12,.147,.451,.447,.097,0x806147,4,24);
    for(let j=0;j<132;j++){
      const t=j/131,a=6.544*PI*t,r=.019*Math.exp(2.798*t);
      const f=turn(r*cos(a),.12+r*sin(a),.229+r*.173,0,a);
      ball(0,0,0,.405*r+.011,.199*r+.006,.291*r+.011,j%3?bone:dark,4,10);
      f();
    }
    sign(0,-.415,.143,.632,.127,'アンモナイト',ink,0xffefc9);
    fossil();
    camera([4.881,2.193,10.622],[.879,2.609,0],56.841,{highlight:[5.535,4.723,.256]});
    camera([-3.541,1.443,3.754],[-3.961,1.322,2.358],42);
  };
  T.baseball=g=>{
    const {camera,light,box,turn,towers,ground,rail,cyl,rod,ball,orb,line,sign,rnd,pick,ink,white,iron,gold,red,teal}=g;
    const grass=0x43865a,seat=0x346699,clay=0xb05d37;
    ground(405,grass,8);
    light([0,3,0],56,3.741);
    towers(0,0,-92,260,20,14,38);
    for(let j=0;j<5;j++){
      const a=turn(0,.019,0,(j%2?0:.05));
      box(0,0,20*j-40,76,.011,10,.5>rnd()?0x3f8853:0x408758,8);a();
    }
    const d=turn(0,0,0,PI/4);
    box(0,.063,0,24.91,.029,24.91,clay,4);
    box(0,.094,0,20.019,.027,20.019,grass,8);
    for(const x of [-1,1])for(const z of [-1,1]){
      cyl(x*12.17,.126,z*12.17,2.184,.082,clay,4,32);
      box(x*12.144,.209,z*12.144,.571,.076,.571,white,4);
    }
    d();cyl(0,.132,1,2.897,.207,clay,4,39);
    box(0,.261,1,.641,.066,.236,white);
    for(const s of [-1,1])rod([0,.179,17.318],[s*55,.195,-37.721],.097,white,3,6);
    const lamps=[];
    for(let i=-8;i<=8;i++){
      const a=i*.221,x=62*sin(a),z=7-62*cos(a),f=turn(x,0,z,-a);
      box(0,1.625,.593,14.05,3.246,.941,0x245862,7);
      for(let row=0;row<8;row++){
        const h=3.391+row*.649;
        box(0,h,-row*1.136,13.868+row*.24,.487,1.209,seat,0);
        for(let k=-7;k<=7;k++)if(rnd()>.265){
          const x=k*.885,y=h+.528,z=-row*1.136;
          ball(x,y,z,.198,.312,.141,pick([white,teal,red,gold,0x4486c2]),3,5);
          orb(x,y+.366,z,.135,ink,3,5);
        }
      }
      if(Math.abs(i)===3||Math.abs(i)===6){
        for(const s of [-1,1])box(s*2.1,15,-8,.39,22,.53,iron,7);
        box(0,25,-8,9.719,4.927,.871,ink,7);
        for(let j=-4;j<=4;j++)for(let k=-2;k<=2;k++)orb(j*1.019,25+k*.905,-7.452,.368,0xfff6ce,6,7);
        lamps.push([...Apt.transform(g.b.frame,[0,25,-7.331]),4.2,0xfbeaf4]);
      }
      f();
    }
    for(const s of [-1,1])cyl(s*12,8,-65,.295,15.99,iron,7,8);
    box(0,14.26,-65,28,10.292,.485,0x13403d,7);
    sign(0,14.246,-64.69,25.371,8.681,'     1  2  3  4  5  6  7 |  青  0  1  0  0  0  2  0 |  白  1  0  0  0  1  0   ・',0x193a37,0xf1f6da);
    for(let i=0;i<5;i++)personOnField(i*14%23-10,i*9%32-19);
    function personOnField(x,z){g.person(x,.143,z,1.09,rnd()*tau,white)}
    for(let j=0;j<6;j++){
      const y=.876+j*.57,z=23.414+j*1.149;
      box(0,y,z,43,.631,1.186,iron,7);
      for(let u=-17;u<=17;u++){
        box(u,y+.691,z,.96,.138,.759,seat,7);
        box(u,y+.955,z+.407,.911,.624,.121,seat,7);
      }
    }
    rail(0,1.201,22.615,46,1.427,iron);
    const e=turn(2.086,4.914,29.157,.324,-.051,1.56);
    const leather=0x8f4824,thread=0xe6b47a;
    ball(0,.093,0,.167,.042,.122,leather,14,25);
    for(let j=0;j<4;j++){
      const f=turn((j-1.428)*.066,.117,-.028,(j-1.58)*-.136,(1.437-j)*.19,1,-.481);
      ball(0,.062,0,.049,.142,.046,leather,14,17);
      line(t=>[.034*cos(PI*t),.139+.04*sin(t*PI),.028],7,.0037,thread,3,5);
      f();
    }
    const thumb=turn(-.145,.161,.047,.182,.41,1,.39);
    ball(0,0,0,.054,.122,.061,leather,14,17);thumb();
    for(let i=0;i<6;i++){
      const y=.154+i*.017;
      rod([-.156,y,.047],[-.108,y+.01,-.072],.012,i%2?0x633017:0xb07742,3,8);
    }
    const v=turn(.015,.183,.052,.172,.571);
    orb(0,0,0,.066,0xfff7db,4,32);
    const seam=t=>{
      const a=t*tau,b=.58*cos(2*a);
      return [.0665*sin(a)*cos(b),.0665*sin(b),.0665*cos(a)*cos(b)];
    };
    line(seam,84,.0014,red,3);
    for(let j=0;j<72;j++){
      const a=seam(j/72);
      rod(a.map((v,i)=>v+(i===1?.0032:0)),a.map((v,i)=>v-(i===1?.0032:0)),.00074,red,3,5);
    }
    v();e();
    camera([-.125,7.138,31.484],[0,6.338,-18.522],64,{glow:lamps});
    camera([2.392,5.873,29.879],[2.092,5.156,29.201],43.12,{near:.047});
  };
})();
