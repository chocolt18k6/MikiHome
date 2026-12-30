'use strict';
(()=>{
  const {PI,tau,cos,sin}=Apt,T=Apt.destinations;
  function clock(g,x,y,z,r,yaw=0){
    const {rod,turn,gold,ink,eggshell}=g,end=turn(x,y,z,yaw,0,r);
    for(const [i,c] of [ink,gold,eggshell].entries())rod([0,0,i*.046],[0,0,(i+1)*.046],1-i*.064,c,i===2?0:7,48);
    const hand=(a,s,w,c,h)=>rod([-.12*sin(a),-.12*cos(a),h],[s*sin(a),s*cos(a),h],w,c,7,7,w*.61);
    for(let i=0;i<60;i++){
      const a=i*tau/60,p=i%5?.804:.669;
      rod([p*sin(a),p*cos(a),.141],[.844*sin(a),.844*cos(a),.141],i%5?.009:.028,ink,4,5);
    }
    const now=(g.shot.at+.39*g.shot.span)%720;
    hand(now*tau/720,.519,.052,ink,.167);hand(now*tau/60,.752,.034,ink,.195);
    g.orb(0,0,.208,.07,gold,7);end();
  }
  T.ginza=g=>{
    const {ground,towers,box,turn,person,camera,light,leaves,cyl,ball,orb,streetLamp,sign,tree,gold,glass,ink,white}=g;
    const wall=0xe4d2ae,rim=0x9d8768,roof=0x467779;
    light([0,10,0],29,2);
    ground(234,0x565461,11);towers(0,0,-32,156,17,15,42);
    for(const s of [-1,1]){
      const end=turn(s*5.16,0,5.16,s*.7854);
      box(s*12,.086,0,24,.17,7.9,0xb89f91,1);
      box(s*12,9,-6,24,18,12,wall,4);
      for(let j=0;j<10;j++)bay((j+.5)*s*2.4);
      for(const [y,h] of [[.56,.44],[3.93,.454],[14.94,.26],[17.14,.35],[17.65,.11],[18.1,.327]])
        box(12*s,y,.107,24.1,h,.49,rim,4);
      for(let j=0;j<7;j++)person((j*2+.741)*s,.18,1.26+g.rnd()*1.51,1,g.rnd()*6.28);
      for(let j=0;j<3;j++)streetLamp(s*(12*j+.12),.175,3.46,1.26);
      end();
    }
    function bay(x){
      box(x,9.713,.036,1.847,9.854,.124,rim,4);
      for(let j=0;j<3;j++){
        const y=6.43+j*3.379;
        box(x,y,.116,1.581,2.421,.152,0x46515e,5);
        for(const off of [-.302,.302])box(x+off,y,.202,.062,2.399,.062,rim,7);
        box(x,y+.419,.211,1.61,.048,.058,rim,7);
        box(x,y-1.319,.119,1.94,.125,.322,wall,4);
      }
      box(x+1.105,9.43,.159,.215,10.604,.273,wall,4);
      box(x,16.13,.029,1.322,1.173,.122,glass,5);
      box(x,2.2,.045,2.141,2.957,.128,0x282b37,5);
      for(const off of [-.9,.9])box(x+off,2.177,.158,.054,2.954,.137,gold,7);
      box(x,3.828,.438,2.42,.297,1.158,0x735a42,7);
    }
    cyl(0,.086,0,11.25,.17,0xb89f91,1,44);
    cyl(0,9,0,7.25,18,wall,4,64);
    for(let j=-2;j<=2;j++){const a=j*PI/10,e=turn(7.26*sin(a),0,7.26*cos(a),a);bay(0);e()}
    for(const [y,h] of [[.56,.44],[3.93,.454],[14.94,.26],[17.14,.35],[17.65,.11],[18.1,.327]])
      cyl(0,y,0,7.611,h,rim,4,64);
    const upper=turn(0,1.133,2.58);
    box(0,20.581,1,6,7.111,6,wall,4);
    for(let j=0;j<4;j++){
      const e=turn(0,0,1,j*PI/2);
      for(const s of [-1,1])for(let i=0;i<2;i++){
        cyl(s*(2.93-i*.534),21.164,3.029,.21,6.44,rim,4,10);
        box(s*(2.93-i*.534),24.32,3.04,.536,.293,.65,wall,4);
      }
      clock(g,0,21.332,3.19,2.069);e();
    }
    box(0,24.54,1,6.897,.441,6.897,0x857858,7);
    cyl(0,24.967,1,3.27,.47,roof,7,36);
    ball(0,25.119,1,3.1,1.941,3.1,roof,7,36);
    cyl(0,27.214,1,.419,.483,gold,7,16,.183);orb(0,27.498,1,.165,gold,7);
    upper();
    for(let j=0;j<13;j++){
      const x=j*.939-5.63;box(x,.037,16,.491,.047,6.911,0xebe8dc,0);
      if(j%3===0)person(x,.025,9.34);
    }
    for(const s of [-1,1]){
      const t=turn(9.631*s,0,11.5);
      cyl(0,3.031,0,.089,6.032,ink,7);
      box(0,5.974,0,2.341,.793,.373,ink,7,.11);
      for(let i=-1;i<=1;i++)orb(i*.752,5.989,.172,.296,[0x35ceb0,0x694934,0x662628][i+1],i<0?6:14);
      sign(0,4.815,.122,2.42,.75,'銀座四丁目',0xf7f4e8,0x304785);
      t();tree(16*s,0,1,6,leaves);
    }
    camera([-3.5,1.63,39.1],[0,11.87,0],47.5);
    camera([7.53,10.96,24.47],[0,22.49,5.57],31.8);
  };
  function awning(g,x,y,z,w,c){
    const {turn,box,white}=g,end=turn(x,y,z,0,0,1,.24);
    for(let j=0;j<15;j++){
      const a=-w/2+(j+.5)*w/15,t=j%2?white:c;
      box(a,0,0,w/15,.059,1.135,t,3);
      box(a,-.09,.549,w/15,.189,.06,t,3);
      g.ball(a,-.176,.55,w/30,w/60,.032,t,3,8);
    }
    end();
  }
  T.akiba=g=>{
    const {box,sign,towers,turn,ground,person,house,light,camera,orb,rod,white,red,ink,gold,rnd}=g;
    light([0,7,0],29,1.27);ground(156,0x575869,11);
    towers(0,0,-31,182,20,15,35);
    const adverts=['電気街','オーディオ','新作入荷','レトロゲーム','電脳商店','喫茶','パソコン','無線','ガチャ','カメラ'];
    const paints=[0xd63638,0x338bc7,0xf6b935,0x424885,0xe56994];
    for(const s of [-1,1]){
      const street=turn(s*10,0,0,-s*PI/2);
      box(0,.073,1.77,72,.145,3.67,0xaea191,1);
      for(let j=-4;j<=4;j++){
        const i=j+4,h=13+Math.floor(rnd()*14),x=7.5*j,c=paints[i%5];
        house(x,0,0,7.48,h,Math.floor(h/3.12),i%3===1?white:c);
        sign(x,h-1.368,.18,7,2.275,adverts[i%5],paints[(i+2)%5],white,false,0,true);
        const e=turn(x+3,0,1.02,PI/2);
        box(0,9,0,2.277,10.25,.33,c,7);
        for(const a of [0,PI])sign(0,9,a?-.184:.184,2.163,10,adverts[9-i%5],c,white,true,a,true);
        e();
        if(j||s<0){
          box(x,1.736,.102,7.21,3.125,.237,ink,5);
          box(x,3.562,.433,7.453,.693,.943,paints[i%5],7);
          for(let k=-2;k<=2;k++)box(x+k*1.327,3.18,.691,1.079,.07,.142,0xffda8a,6);
          if(i%2)sign(x,7.871,.143,6.03,5.81,i===3?'8 BIT|GAME':'新作入荷',ink,gold,false,0,true);
        }
        for(let k=0;k<2;k++)person(x+rnd()*4-2,.147,2.19+rnd()*.945,1,1.57+(rnd()<.5?PI:0));
      }
      street();
    }
    for(let j=0;j<12;j++)box(0,.015,j*4-24,.11,.023,2.073,white);
    for(let j=-6;j<=6;j++)box(j*.961,.022,4,.499,.034,3.994,white);
    const shop=turn(10,.146,0,-PI/2);
    sign(0,2.567,.306,6.685,.775,'ガチャ  →  CAPSULES',red,white,false,0,true);
    for(let i=-4;i<=4;i++)for(let j=0;j<2;j++){
      const x=i*.68,y=.584+j*.949,c=paints[(4+i+2*j)%5];
      box(x,y,.51,.658,.943,.631,white,7);
      box(x,y+.145,.849,.61,.593,.061,ink,5);
      for(let u=0;u<4;u++)for(let v=0;v<3;v++){
        const a=x+(u-1.5)*.136+.019*(v%2),b=y-.071+v*.136+.018*rnd();
        orb(a,b,.89,.071,g.pick(paints),14,8);
        g.cyl(a,b,.89,.072,.021,white,7,8);
      }
      box(x,y+.424,.874,.65,.084,.102,c,7);
      box(x,y-.262,.861,.625,.301,.077,c,7);
      box(x+.144,y-.279,.921,.198,.16,.082,ink,0,.039);
      rod([x-.128,y-.246,.89],[x-.128,y-.246,.964],.117,white,7,16);
      box(x-.128,y-.246,.983,.063,.184,.037,ink,7);
    }
    shop();
    for(let j=0;j<7;j++)person(-4.19+j*1.32,.047,2.75+1.32*rnd(),.965,1.571+(j%2?PI:0));
    camera([-2.64,1.656,17.2],[2.71,7.93,-4.74],60);
    camera([7.084,1.256,1.43],[9.24,1.131,-.096],44);
  };
  T.yanaka=g=>{
    const {turn,ground,light,camera,box,cyl,ball,rod,orb,line,house,sign,person,leaves,rnd,pick,roof,pot,towers,white,brown,teal,eggshell,iron,ink,gold,oak}=g;
    light([0,2,0],19,1.01);
    ground(182,0xb7aaa0,11);
    towers(0,0,-52,130,21,6,13);towers(0,0,-84,150,17,13,25);
    const paint=[0xa03a2f,teal,0x595668,0xdd913c],titles=['お茶','花屋','惣菜','パン','青果','焼物'];
    for(const s of [-1,1]){
      for(let i=0;i<7;i++){
        const e=turn(3.31*s,0,-3.917-i*5.17,-s*PI/2);
        const c=paint[(i+(s>0?1:0))%4],h=6.11+rnd()*1.81;
        house(0,0,0,5.08,h,2,pick([eggshell,0xb2a99d,0xe8d1b9,0xb5c7c3]));
        roof(0,h,-1.85,5.27,4.46,1.032,0x535365);
        box(0,1.236,.122,4.83,2.444,.215,0x432f2b,2);
        for(let j=-2;j<=2;j++)box(j*.926,1.538,.263,.79,1.666,.11,0x554952,j%2?5:7);
        awning(g,0,2.689,.794,4.979,c);
        sign(0,3.321,.142,4.352,.773,titles[(i+(s>0?1:0))%6],eggshell,ink);
        pot(1.986,0,.703,1.027);person(.442,0,1.149,.964,rnd()*5.948);
        e();
      }
      cyl(2.854*s,2.461,-1.369,.109,4.921,teal,7);
      cyl(2.854*s,5.109,-1.369,.179,.311,gold,7,8,.041);
      house(s*5.41,.1,7.56,5.25,6.862,2,0xd9c2a7);
      g.spray(s*3.535,.35,3.15,7.84,leaves,.61);
      for(let i=0;i<3;i++){
        const x=s*(2.847+.31*i);
        line(t=>[x,8.235-.914*sin(PI*t*3),9-48*t],27,.022,ink,4,5);
      }
      for(let i=0;i<4;i++)cyl(s*3.102,4.381,9-16*i,.096,8.767,iron,4,8);
      rod([s*2.116,.889,.152],[s*2.116,3.614,6.312],.046,iron,7);
      for(let i=0;i<5;i++)cyl(s*2.116,i*.68+.455,i*1.54+.12,.041,.935,iron,7,8);
    }
    for(let j=0;j<17;j++)box(0,(j+1)*.081,j*.371+.18,5.65,(j+1)*.162,.381,0xcab5a1,1);
    box(0,1.377,8.828,5.6,2.754,5.09,0xcab5a1,1);
    for(const [h,r] of [[.315,4.122],[.346,4.68]])
      line(t=>[(t-.5)*5.704,r+h*sin(PI*t),-1.369],24,.057,teal,7,7);
    box(0,4.573,-1.369,4.511,.821,.116,oak,2);
    sign(0,4.573,-1.29,4.376,.754,'谷中ぎんざ',0xfad481,brown);
    for(let i=0;i<11;i++)person(rnd()*2.321-1.161,0,-2.897*i-.406,.913+.094*rnd(),i%2?PI:.15);
    for(let j=0;j<2;j++)person((j?1:-1)*1.092,(j*5+4)*.162,(j*5+3)*.371+.18,1,PI);
    const leave=turn(-1.33,2.754,6.792,.64);
    const fur=0xc16c30;
    ball(0,.144,0,.143,.153,.236,fur,3,20);
    ball(0,.168,.134,.128,.135,.132,white,3,20);
    ball(0,.298,.147,.154,.133,.141,fur,3,24);
    for(const a of [-1,1]){
      const ear=turn(.097*a,.397,.137,0,-.349*a);
      cyl(0,.037,0,.07,.125,fur,3,6,.007);cyl(0,.028,.026,.043,.092,0xffab92,3,6,.006);ear();
      ball(.056*a,.064,.202,.047,.041,.09,white,3);
      ball(.033*a,.262,.258,.063,.041,.042,white,3);
      ball(.073*a,.309,.265,.018,.022,.014,ink,7);
      orb(.077*a,.319,.278,.005,white,6);
      for(let j=0;j<3;j++)rod([a*.051,.242+.012*j,.291],[a*.194,.235+j*.023,.323],.00169,white,3,5);
      for(let j=0;j<2;j++)ball(a*.14,.283+j*.045,.192,.014,.011,.038,0x924423,3,8);
    }
    for(let i=-1;i<=1;i++)ball(.031*i,.384,.243,.01,.03,.009,0x924423,3);
    ball(0,.274,.296,.018,.012,.008,0x91473b,14);
    line(t=>[.178*sin(t*2.9)+.031,.058,.464*t-.232],16,.044,fur,3,8);
    leave();
    camera([.29,4.19,9.711],[0,2.484,-.228],54);
    camera([-.589,3.32,7.608],[-1.315,2.99,6.898],36.7);
  };
  T.meguro=g=>{
    const {light,camera,water,box,person,rail,turn,cyl,ball,house,towers,leaves,rnd,iron,eggshell,rose,ink,gold,cherry}=g;
    light([0,3,-4],22,1.389);
    water(0,0x578386,0,-10,26,190);
    towers(0,0,-77,148,18,11,29);
    for(const s of [-1,1]){
      const w=turn(4.862*s,2.56,-9,-s*PI/2);
      box(0,-1.494,-6,160,2.977,12,0x766b66,12);
      for(let j=0;j<11;j++)house((j-5)*6.84,0,-5.316,6.814,9.68+rnd()*8.66,4,0xddd0bb);
      rail(0,0,0,88,1.056,0x515f5a,42,3);
      for(let j=-4;j<=4;j++){
        const x=j*5.9;
        g.spray(x,0,-1.48,6.55+rnd()*1.693,leaves,1.363);
        if(j%2===0)person(x+1.1,0,-.609,.98,1.46);
      }
      if(cherry){
        for(let j=0;j<10;j++)cyl(-24+j*5,1.315,.047,.036,2.633,iron,7,8);
        for(let i=0;i<45;i++){
          const x=i-24,y=2.61-.322*sin(PI*(i%5)/5);
          g.rod([x,y,.052],[x+1,2.61-.322*sin(PI*((i+1)%5)/5),.052],.016,ink,4,5);
          cyl(x,y-.219,.052,.222,.396,i%2?rose:0xffdbd4,17,6,.11);
          cyl(x,y-.451,.052,.222,.057,ink,7,6);
          cyl(x,y-.451,.052,.156,.068,eggshell,6,6);
        }
      }
      w();
    }
    box(0,2.276,-8.291,10.209,.647,3.219,0x365d64,7);
    for(const z of [-9.75,-6.83]){
      rail(0,2.594,z,9.92,.962,0xba3931,25,2);
      for(let i=-4;i<=4;i++){
        box(i*1.117,3.054,z,.092,1.082,.118,0x943637,7);
        ball(i*1.117,3.662,z,.092,.123,.092,gold,7,8);
      }
    }
    for(let i=0;i<6;i++)person(g.rnd()*7.22-3.61,2.599,-8.15,.994,g.rnd()*tau);
    if(cherry)for(let i=0;i<273;i++)ball(rnd()*8.96-4.48,.023,rnd()*22-9,.042,.014,.068,
      i%2?0xffd1db:0xf2a7bb,17,5);
    camera([.8,4.656,8.21],[-.09,3.585,-7.227],55.9);
    camera([3.41,4.475,4.313],[4.23,4.633,-.584],55.3);
  };
  T.jimbo=g=>{
    const {light,camera,house,towers,box,ground,person,sign,turn,pot,pick,rnd,ink,eggshell,white,brown,oak,gold}=g;
    const twill=0x396456,maroon=0x9c3d37;
    light([0,2,0],8.25,.753);
    ground(95,0x9b9595,11);towers(0,0,-15,97,12,8,16);
    for(let i=-2;i<=2;i++){
      const a=8.52*i,c=[0xedceac,0x94847a,0x664037,0xd3b174,0xc7c2b4][i+2];
      house(a,0,0,8.488,i?10+rnd()*7:10.05,i?4:3,c);
      if(!i)continue;
      awning(g,a,3.453,.592,8.34,i>0?maroon:0x497979);
      sign(a,4.289,.176,7.672,.925,i<0?'文房具':'喫 茶 室',i>0?maroon:0x497979,eggshell);
      person(a*.67,.128,1.757,.99,PI);pot(a*.58,.15,1.16,1.27);
    }
    box(0,.069,2.41,56,.14,4.83,0xc9ae98,1);
    box(0,2,.206,8.418,4.133,.341,brown,2);
    for(const s of [-1,1]){
      box(s*.449,1.545,.39,.846,2.837,.062,0x483c3b,5);
      for(const d of [.223,.417,2.476])box(.451*s,d,.433,.874,.056,.038,oak,2);
      box(s*.108,1.19,.486,.049,.423,.064,gold,7);
      pot(s*3.91,.141,1.359,.936);
    }
    awning(g,0,3.403,.811,8.477,twill);
    sign(0,4.278,.334,8.173,1.255,'古 書　風 見 堂',0x653c31,0xf9ddac);
    const label=turn(-3.89,0,.722,0,-.029);
    box(0,5.54,0,.894,3.972,.195,twill,7);
    sign(0,5.54,.11,.791,3.877,'古書買取',twill,white,true);label();
    const spines=[maroon,twill,0xe7c6a2,0xc9895d,0xeab642,ink,0x704545,0x467894,0xcab58e,eggshell];
    function row(x,y,z,w,tall){
      box(x,y-.031,z,w,.063,.372,oak,2);
      let a=x-w*.489;
      while(a<x+w*.459){
        const d=.045+.062*rnd(),h=tall*(.737+.27*rnd()),c=pick(spines),v=z+rnd()*.039;
        box(a+d/2,y+h/2,v,d-.005,h,.203,c,3);
        box(a+d/2,y+h*.783,v+.104,d*.857,.028,.008,c===eggshell?ink:eggshell,4);
        box(a+d/2,y+.04,v+.104,d*.713,.012,.008,gold,7);
        a+=d;
      }
    }
    for(const s of [-1,1]){
      for(let i=0;i<7;i++)row(2.489*s,.244+i*.411,.595,2.896,.34);
      for(let j=0;j<3;j++)box(s*(1.025+1.442*j),1.528,.579,.062,2.867,.363,oak,2);
      for(const x of [s*1.344,s*3.534])for(const z of [1.477,2.143])box(x,.574,z,.059,.912,.071,g.iron,7);
      box(s*2.44,1.015,1.801,2.258,.081,.801,oak,2);
      row(s*2.44,.402,1.981,2.185,.402);row(s*2.44,1.069,1.623,2.166,.285);
      for(let k=0;k<5;k++){
        const a=turn(s*2.44+(k-2)*.411,1.059,1.966,(rnd()-.5)*.139);
        for(let j=0;j<4;j++){
          const c=pick(spines);box(0,j*.051+.022,0,.236,.044,.316,eggshell,4);
          box(0,j*.051+.046,0,.25,.008,.324,c,3);box(-.119,j*.051+.022,0,.019,.055,.325,c,3);
          if(j===3)box(0,.21,.038,.129,.006,.041,gold,7);
        }
        a();
      }
      sign(s*2.411,.958,2.238,.539,.232,'一冊 百円',0xffde83,ink);
    }
    camera([-4.387,1.756,8.815],[0,2.546,.218],48);
    camera([1.936,1.611,3.027],[2.394,1.023,1.921],47);
  };
  T.haneda=g=>{
    const {light,camera,turn,ground,box,ball,rod,cyl,orb,panel,towers,rail,white,ink,iron,gold,red}=g;
    light([0,6,0],35,4.7);ground(850,0x96999f,11);
    towers(0,0,-167,475,19,9,22);
    for(let i=-1;i<2;i++){
      box(i*80,.019,0,80,.023,.3,gold);
      box(0,.033,i*40-26,265,.061,19.61,0x535866,11);
      for(let j=-11;j<=11;j++)box(j*8,.11,i*40-26,4.03,.055,.37,white,4);
    }
    for(let i=-20;i<=20;i++)orb(i*4,.151,-17,.118,0xfdea74,6,7);
    cyl(-31,11.5,-58,2.519,23,0xd0d4d4,4,12);
    cyl(-31,23.6,-58,3.68,2.339,iron,7,12,5);
    cyl(-31,26,-58,4.21,2.652,0x294c67,5,12,4.97);
    cyl(-31,27.6,-58,5.079,.671,white,7,12);
    cyl(-31,29.615,-58,.141,3.594,iron,7);orb(-31,31.477,-58,.233,red,6);
    for(const x of [-68,35,82]){
      box(x,4,-78,41,8,24,0xcad0d4,4);
      box(x,6.219,-65.83,40,2.449,.417,0x426385,5);
      box(x,8.145,-78,43,.53,25.97,white,7);
    }
    function jet(x,y,z,yaw,roll,size,c){
      const e=turn(x,y,z,yaw,roll,size);
      const tube=(z,w,r,t,color)=>rod([0,3.716,z],[0,3.716,z+w],r,color,14,32,t);
      tube(-11.41,22.821,1.979,1.979,white);ball(0,3.716,11.4,1.98,1.979,4.122,white,14,28);
      rod([0,3.716,-11.391],[0,4.418,-17.397],1.979,white,14,24,.376);
      for(const s of [-1,1]){
        for(let i=0;i<26;i++)ball(s*1.936,4.139,i*.829-10.29,.095,.25,.163,ink,5,8);
        box(s*1.951,3.42,.4,.081,.294,22.458,c,7);
        for(let j=0;j<3;j++){
          const a=.157+j*.276;
          const v=turn(s*1.92*sin(a),4.43,11.548+3.584*cos(a),s*a*1.343);
          box(0,0,0,.707,.598,.292,0x1a3148,5,.083);v();
        }
        const d=[s*16,4.124,-4.431];
        panel([s*1.313,3.377,4.683],[s*1.313,3.312,-3.09],[s*16,4.117,-5.782],d,0xd5dce2,7);
        rod([s*1.524,3.377,4.683],d,.271,0xa0b1c6,7,8,.101);
        panel(d,[s*16,4.117,-5.782],[s*16.58,5.81,-6.12],[s*16.58,5.831,-5.669],c,7);
        panel([s*.633,4.6,-11.872],[s*.538,4.781,-16.614],[s*6,5.551,-17.632],[s*6,5.552,-16.35],white,7);
        orb(s*16.578,5.83,-5.773,.126,s>0?red:0x58ffc8,6,7);
        const t=turn(s*5.495,2.294,2.026);
        rod([0,0,-2.646],[0,0,1.641],1.031,c,7,23,1.337);
        for(const [z,r,tint] of [[1.61,1.339,white],[1.817,1.174,ink],[1.898,.315,iron]])
          rod([0,0,z],[0,0,z+.179],r,tint,7,24);
        for(let i=0;i<15;i++){
          const a=i*tau/15;rod([.253*cos(a),.253*sin(a),2],[1.048*cos(a+.267),1.048*sin(a+.267),2],.064,0x677281,7,5);
        }
        t();rod([s*5.439,3.055,2],[s*5.495,3.619,1],.291,iron,7);
        for(const [a,b] of [[.35,10.828],[2.69,-1.782]]){
          rod([s*a,3,b],[s*a,.542,b],.134,iron,7,8);
          rod([s*(a-.181),.586,b],[s*(a+.181),.586,b],.581,ink,4,12);
        }
      }
      panel([0,5,-9],[0,5,-17],[0,10.318,-17.253],[0,10.318,-15.49],c,7);
      panel([.04,6,-12.256],[.04,7.19,-13.304],[.04,9.717,-17],[.04,8.227,-17],gold,7);
      orb(0,5.694,2,.123,red,6);e();
    }
    jet(0,0,0,-1.058,0,1,0x21638e);
    jet(18.3,16.6,-72,1.267,.156,.749,0xbd4939);
    rail(0,5.972,34,54,1.233,iron,18,4);
    camera([-6.2,12.63,40.73],[0,6.23,-.65],53.747);
    camera([-16.822,6.34,21.457],[-9.539,3.698,5.104],32.17);
  };
})();
