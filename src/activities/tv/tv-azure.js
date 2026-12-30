'use strict';
// 早安，晴蓝 · A machinist gives her blue-haired desktop assistant a body.
Apt.azureFilm=pen=>{
  const {PI,sin,cos,mix}=Apt;
  const {c,path,poly,oval,rect,fade,glow,at,alpha,star,step,pulse,rand,loop,
    reel,rod,ray,arm,hand,hair,face,skin,ink,mote,between,hinge}=Apt.cels(pen);
  const shell='#f1ffff',ice='#accde2',night='#26314e',cyan='#71ffff',sea='#2075ad',ochre='#c06740';
  const maker={style:'pony',hair:'#242236',low:'#181831',light:'#454258',accent:'#ffaf39',iris:'#b45535',pin:'bar'};
  const ai={style:'bob',hair:'#239cfc',low:'#18458e',light:'#6be4ff',accent:'#ffc654',iris:'#11a8cc'};
  let t;
  const line=(a,b,w,col)=>rod(a,b,w,col,null);
  const dot=(x,y,r=2)=>{oval(x,y,r,r,cyan);glow(x,y,r*4,'#00e6f99e')};
  function diamond(x,y,d,k,col=cyan){
    at(x,y,d,0,()=>{
      poly([0,-16,12,-2,0,15,-12,-2],night,ink,2.1);
      poly([0,-12,8,-2,0,10,-8,-2],col);
      poly([0,-11,0,9,-7,-2],'#fff6f790');
      if(k>0)alpha(k,()=>{glow(0,0,31,'#56ffffcc');star(0,-3,6,t,'#fff')});
    });
  }
  function workshop(dawn=0){
    rect(0,0,640,360,fade(0,360,'#201937','#344660','#282640'));
    for(let x=-88;x<640;x+=28){
      rect(x,0,1.15,359,'#7787d91c');
      if(x>0)rect(0,x,640,1.15,'#95abee11');
    }
    const view=(day)=>{
      rect(123,9,401,239,day?fade(0,221,'#559cdb','#fdb4b3','#fff0bd'):fade(5,247,'#234776','#585fac','#e69189'));
      const sun=day?171:59;
      glow(399,sun,105,'#ffde987e');oval(399,sun,21,21,'#fff7ce');
      for(let i=0;i<28;i++){
        const x=124+i*14,y=141+58*rand(i*2+1);
        rect(x,y,19,247-y,day?'#967e9f':'#473e6c');
        for(let j=0;j<6;j++)rect(x+4,y+5+9*j,9,2.8,j%3?'#ffdc97':'#bc8f93');
      }
    };
    view(false);alpha(dawn,()=>view(true));
    for(const y of [7,86,240])rect(117,y,411,8,ink);
    for(const x of [117,235,407,519])rect(x,4,9,245,ink);
    for(const x of [0,531])for(const y of [41,96,151,206,261]){
      rect(x,y,109,5,'#182335');
      for(let j=0;j<3;j++){
        const u=x+j*35+3,k=rand((u+y)*.577);
        rect(u,y-16-19*k,30,16+19*k,j===2?'#677aa0':'#494d74');
        rect(u+7,y-14,16,7,'#d8cabc');rect(u+10,y-12,8,2,'#996a65');
        if(k>.48)dot(u+27,y-5,1.3);
      }
    }
    path('M0 5 C104 159 135 -56 279 61 Q353 125 390 0 M376 0 Q439 109 557 0',null,ink,4.4);
    path('M4 8 Q82 133 194 0',null,'#c57455',3.64);
    for(const [x,y] of [[151,48],[555,38]]){
      rect(x-3,0,6,y,night);
      pathLamp(x,y);
    }
    rect(0,245,640,115,fade(236,362,'#40516b','#1c213f'));
    for(let j=0;j<8;j++)poly([j*100,245,j*119-91,360],null,'#acc9ff14',1.47);
    mote(t,20,'#ffedb799',8);
    if(dawn)alpha(dawn,()=>glow(443,146,280,'#f7bf8087'));
  }
  function pathLamp(x,y){
    poly([x-17,y-5,x+17,y-5,x+33,y+17,x-33,y+17],'#b96c38',ink,2);
    oval(x,y+17,33,6,'#ffdf86',ink,2);
    glow(x,y+18,85,'#ffbd5f7a');
  }
  function head(blue,x,y,k,nod,o={}){
    const h=blue?ai:maker;
    at(x,y,k,nod,()=>{
      hair(h,t,.03*cos(t*2));
      face(h,t,{...o,seed:blue?.9:1.84,detail:()=>{
        if(blue){
          for(const s of [-1,1]){
            oval(s*36,7,6.8,12.7,night,ink,1.8);
            oval(s*37,6,4,8,shell,ink,1);
            rect(s*37-1,1,2,9,cyan);
            if(s>0)rod([37,-1],[43,-23],3,ice,ink,1.4);
          }
          diamond(28,-17,.613,.35,'#ffbd5c');
          path('M-21 19 L-17 22 L-15 22 M25 19 L21 23 L20 25',null,'#bd7e82',1.1);
        }else{
          path('M-37 -10 Q2 -44 37 -15',null,ink,8);
          for(const s of [-1,1])at(s*17,-29,.96,s*.15,()=>{
            oval(0,0,16,12,'#cd7930',ink,2.6);
            oval(0,0,12,9,'#153b5d',ink,1.4);
            path('M-10 0 Q-9 -8 4 -7 L-4 5 L-10 3Z M4 2 L8 -3 L8 0Z','#5bb2bf');
          });
          rect(-6,-30,12,4,'#f79c33');
        }
      }});
    });
  }
  function joint(a,b,w,active=false){
    rod(a,b,w,night,ink,1.64);
    rod(between(a,b,.144),between(a,b,.827),w+2.7,ice,ink,1.57);
    rod(between(a,b,.18),between(a,b,.72),w*.676,shell,null);
    oval(...a,w*.57,w*.57,night,ink,1.43);
    oval(...a,w*.279,w*.279,active?cyan:ice);
    if(active)glow(...a,w,'#55fcffaa');
  }
  function roboArm(s,target,on,open=0,k=1){
    const root=[s*28,-63],elbow=hinge(root,target,37,35,s);
    if(k<1){
      root[0]+=s*(1-k)*25;
      elbow[0]+=s*(1-k)*25;
      target=[target[0]+s*25*(1-k),target[1]];
    }
    joint(root,elbow,12,on);joint(elbow,target,10,on);
    hand(...target,Math.atan2(target[1]-elbow[1],target[0]-elbow[0]),1.08,open,1,shell);
  }
  function machine(u={}){
    const {on=0,wave=0,reach=0,snap=1,plate=1}=u;
    for(const s of [-1,1]){
      const p=[s*13,4],q=[s*17,48],r=[s*18,89];
      joint(p,q,17,on);joint(q,r,14,on);
      at(...r,1,0,()=>path('M-6 -7 L9 -6 L16 2 L16 7 L-8 7Z',shell,ink,2.13),s);
    }
    path('M-20 -46 L19 -46 L17 -18 L25 0 L18 13 L-17 13 L-23 0 L-17 -17Z',night,ink,2);
    for(const y of [-29,-19,-9])rect(-13,y,26,3,on?cyan:ice);
    path('M-25 -67 L-10 -74 L9 -74 L25 -65 L22 -41 L0 -28 L-22 -42Z',shell,ink,2.6);
    path('M-22 -56 L0 -38 L22 -57 L20 -41 L0 -30 L-21 -42Z',sea);
    path('M-18 -16 L0 -8 L17 -16 L24 5 L-24 5Z',ice,ink,2.12);
    path('M-25 -4 L19 1 L24 6 L-25 6Z',sea);
    oval(0,-51,14,14,ink);
    if(plate)diamond(0,-51,.87,on,on?cyan:'#4281a6');
    const waving=ray([28,-63],68-24*wave,1.4-wave*1.94+wave*.13*sin(5*t));
    const held=ray([-28,-63],65,1.744+reach*1.352);
    roboArm(1,waving,on,wave,snap);
    roboArm(-1,held,on,reach);
    head(true,0,-108+6*(1-on),1.01,-.096*on,u);
  }
  function makerBody(o={}){
    const {reach=0,handAt=[35,0],detail}=o;
    for(const s of [-1,1]){
      rod([13*s,0],[18*s,83],19,night);
      rod([13*s,0],[17*s,51],11,'#384366',null);
      oval(21*s,88,15,8,'#58415a',ink,2.21);
    }
    path('M-24 -67 Q0 -77 22 -67 L20 -24 L28 9 L-28 9 L-21 -27Z',maker.accent,ink,2.36);
    path('M-23 -51 L-11 -31 L21 -18 L27 9 L-27 9Z','#e58038');
    path('M-14 -66 L0 -40 L16 -67 L7 -20 L-14 -28Z',night,ink,1.5);
    rect(-26,-9,53,9,ink);rect(-21,-7,10,9,'#ddb069');
    rect(-4,-9,11,11,'#78889d');
    arm([-23,-60],[-26,-3],14,maker.accent,ochre,1);
    hand(-26,-3,1.76,.96);
    head(false,0,-106,1.018,o.tilt||0,o);
    const p=reach?ray([23,-57],58+4*reach,1.36-1.41*reach):handAt;
    const elbow=hinge([23,-57],p,36,33,1);
    arm([23,-57],p,16,maker.accent,ochre,1,elbow);
    hand(...p,Math.atan2(p[1]-elbow[1],p[0]-elbow[0]),1.11,reach);
    if(detail)detail(p);
  }
  function display(x,y,k,active,wave=0){
    at(x,y,k,0,()=>{
      rect(-8,50,16,34,ink);rect(-53,76,106,9,ink);
      rect(-94,-69,188,137,ink);rect(-91,-66,182,130,metalColor);
      rect(-87,-62,174,121,fade(-66,66,'#112742','#206e95'));
      for(let j=-5;j<=5;j++)rect(j*16,-61,.75,120,'#91ffff35');
      for(let j=-3;j<=3;j++)rect(-87,j*16,174,.75,'#91ffff35');
      alpha(active,()=>{
        path('M-38 59 L-31 33 Q0 17 25 31 L36 59Z',shell,ink,2);
        diamond(-4,47,.67,1);
        head(true,-4,-6,1.1,-.057*cos(2*t),{look:-1,smile:.92,mouth:.19+.29*(.5+.5*sin(t*9))});
        if(wave>.01)hand(-58,36-28*wave,1.42+.17*sin(t*8),1.39,.94,-1,shell);
      });
      for(let j=0;j<4;j++)rect(49,37+j*5,12+5*sin(t*3+j),2,cyan);
      dot(83,61,1.75);
      glow(0,-5,113,'#7effff2c');
    });
  }
  const metalColor='#648099';
  function bench(y){
    rect(0,y,640,80,fade(y,y+69,'#d58b59','#884c50'));
    for(let j=1;j<6;j++)rect(0,y+11*j,640,2,'#5e304762');
    rect(0,y+31,640,8,'#683547');
    for(const x of [31,601]){
      oval(x,y,23,4,'#3f2a3f98');
      for(let j=0;j<3;j++){
        const p=[x,y-13],q=ray(p,44,-1.92+j*.36);
        rod(p,q,4,ice,ink,1.3);rod(between(p,q,.76),q,8,j%2?'#fcab50':'#db6256',ink,1.55);
      }
      rect(x-18,y-26,36,28,night);rect(x-13,y-25,26,6,'#667d9c');
    }
  }
  function blueprint(u,v){
    rect(0,0,640,360,fade(0,360,'#153461','#11679a'));
    for(let i=0;i<40;i++)rect(i*17,0,.81,360,'#c7ffff38');
    for(let i=0;i<22;i++)rect(0,i*17,640,.81,'#c7ffff38');
    for(let i=0;i<5;i++){
      const y=51+i*23;
      rect(35,y,81+31*sin(i*3.42),7,'#72d5fa92');
      rect(36,y,step(u,.43*i,1+.43*i)*74,7,cyan);
    }
    for(let j=0;j<3;j++){
      const x=489+j*36;oval(x,69,14,14,null,cyan,1.74);
      if(v>.22+j*.22)poly([x-8,69,x-1,77,x+9,61],null,cyan,3);
    }
    at(264,213,1.217,0,()=>{
      const alphaOn=step(u,1.74,5.13);
      alpha(.25+.75*alphaOn,()=>machine({lids:0,snap:step(u,2.78,4.084)}));
      oval(0,1,124,17,null,cyan,1.77);
      const scan=85-218*step(u,0,4.841);
      rect(-94,scan,187,2.4,cyan);glow(36,scan,72,'#68ffffa6');
    });
    const p=[375+45*cos(v*PI*2),202+48*sin(v*PI*2)];
    oval(...p,11,11,null,cyan,2.5);
    const q=[p[0]+93,p[1]+58];
    rod([633,381],q,65,maker.accent,ink,4);
    rod(p,[q[0]+12,q[1]+8],10,night,ink,3);dot(...p,4);hand(...q,-2.72,4.03);
    head(false,50,282,2,-.166,{look:1,smile:.4});
  }
  function attach(u,v){
    workshop(.06);
    const k=step(u,.72,2.98),tighten=pulse(u,3.22,3.97,5.12,5.82);
    const jointX=343+115*(1-k);
    // Seat the keyed shoulder, then turn a driver about the mounted bolt.
    at(0,0,1,0,()=>{
      path('M0 52 L178 52 L335 114 L313 252 L144 344 L0 304Z',shell,ink,5.45);
      path('M0 181 L147 256 L317 172 L313 252 L144 344 L0 304Z',sea,ink,4);
      diamond(148,171,3.7,.21,'#4589b6');
      rod([260,154],[366,154],49,metalColor);
      for(let j=0;j<6;j++)rect(292+12*j,128,4,51,night);
      joint([jointX,155],[jointX+91,306],64,false);
      oval(jointX,155,56,56,night,ink,4);oval(jointX,155,46,46,ice,ink,3);
      oval(jointX,155,32,32,sea,ink,4);
      at(jointX,155,1,tighten*4.71,()=>{
        oval(0,0,18,18,ink);rect(-11,-3,22,6,ice);rect(-3,-11,6,22,ice);
      });
      const q=[jointX+72,232];
      rod([712,305],q,55,maker.accent,ink,4);hand(...q,-2.311,4.4);
      const b=step(u,2.691,3.753)-step(u,5.091,5.96);
      const end=[343+97*(1-b),155-201*(1-b)];
      const grip=ray(end,153,-.69+.203*sin(8*t)*tighten);
      rod(end,grip,13,ice,ink,3.5);rod(between(end,grip,.458),grip,32,ochre,ink,4);
      rod([654,-23],grip,59,maker.accent,ink,4);hand(...grip,2.28,4.12);
      if(u>4.49)dot(jointX-39,154,6);
      if(k===1&&u<3.41)star(309,126,9,t);
    });
  }
  function table(u,v){
    workshop(.117);
    at(402,217,1.234,0,()=>machine({lids:0,snap:1}));
    display(518,124,.784,1);
    const fit=step(u,1.333,4.416);
    const handAt=[50+23*fit,-18-29*fit];
    at(224,224,1.345,0,()=>makerBody({
      look:1,down:.29,smile:.276,tilt:.097,handAt,
      detail:q=>{const p=between(q,[133,-52],.49+.46*fit);rod(q,p,7,night,ink,1);dot(...p,2.7)}
    }));
    bench(284);mote(t,24,'#92ffffa3');
    path('M510 190 C519 270 436 244 418 174',null,ink,7);
    path('M510 190 C519 270 436 244 418 174',null,cyan,1.36);
  }
  function transfer(u,v){
    workshop(.25);
    const pass=step(u,.55,4.85),charge=step(u,4.424,5.842);
    display(155,151,1.323,1-step(u,1.13,3.635),1);
    const route=f=>[211+273*f,227+74*sin(PI*f)-60*f];
    const pts=Array.from({length:56},(_,i)=>route(i/55)).flat();
    poly(pts,null,ink,12);poly(pts,null,'#2b96b5',6);
    at(489,182,2.76,0,()=>{
      path('M-44 20 L-51 -30 L-24 -54 L23 -54 L52 -31 L41 33 L16 49 L-24 48Z',shell,ink,2.2);
      path('M-46 12 L-2 32 L44 11 L39 34 L0 54 L-42 34Z',sea,ink);
      oval(0,0,32,32,night,ink,2.25);
      for(let j=0;j<12;j++){
        const a=j*PI/6;
        line(ray([0,0],25,a),ray([0,0],29,a),3.34,charge>j/12?cyan:metalColor);
      }
      diamond(0,0,1.56,charge,charge>.11?cyan:'#396d97');
    });
    for(let j=0;j<13;j++){
      const f=pass-.014*j;
      if(f<0)break;
      const [x,y]=route(f);glow(x,y,20-j,'#6efefebb');
      oval(x,y,5-j*.33,5-j*.33,'#e2ffff');
    }
    alpha(charge,()=>{glow(489,178,171,'#6fffffa6');star(486,176,28+10*sin(t*4),t,'#defcff')});
  }
  function wake(u,v){
    workshop(v*.84);
    const fadeIn=step(u,.79,1.36),reach=step(u,2.11,4.324);
    const look=-step(u,4.156,5.394),smile=step(u,4.93,5.98);
    at(291,413,2.411-.246*v,0,()=>machine({
      on:fadeIn,look,lids:fadeIn*(1-pulse(u,3.22,3.318,3.46,3.578)),wave:reach,smile,
      alert:1-smile,mouth:.264*fadeIn
    }));
    glow(375,98,171,'#98fdff42');mote(t,45,'#6ceeedbd',18);
  }
  function hello(u,v){
    workshop(1);
    const q=step(t,39.384,42.324)-step(t,48.262,49.624);
    const happy=step(t,42.16,43.132);
    const close=t>=45;
    const k=close?1.27:1.647+.211*v;
    const x=320-k*90;
    at(x,close?222:289,k,0,()=>makerBody({
      reach:q,look:1,smile:.98,tilt:.087+.096*happy,joy:happy*.98,mouth:.22+.21*sin(6*t)*happy
    }));
    at(320+k*90,close?222:289,k,0,()=>machine({
      on:1,reach:q,look:-1,smile:.68*happy,joy:step(t,45,46.1),wave:step(t,48.1,49.41),mouth:.411*happy
    }));
    const y=close?146:289-60*k;
    alpha(pulse(t,42.186,42.604,44.778,46.23),()=>{glow(320,y,88,'#fff292ce');star(320,y,8+3*cos(t*5),t)});
    mote(t,35,'#ffeebb',19);
    if(close)glow(373,47,174,'#ffd96c4d');
  }
  const play=reel('azure',[
    [0,(u,v)=>{
      workshop();const greet=step(u,.628,2.289);
      display(435,151,1.364+.134*v,1,greet);
      at(169,251,1.51,0,()=>makerBody({look:1,handAt:[48,-29-42*greet],smile:.267+.534*greet,tilt:-.085}));
      bench(278);glow(374,149,189,'#82efff46');
    }],
    [6,blueprint],[12,attach],[18,table],[25,transfer],[32,wake],[39,hello],[45,hello]
  ]);
  return time=>{t=time;play(t)};
};
