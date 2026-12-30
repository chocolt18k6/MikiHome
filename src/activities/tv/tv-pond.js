'use strict';
// 笑翻一片荷叶 · A wayward bubble, two matching moustaches.
Apt.pondFilm=pen=>{
  const {PI,sin,cos,mix}=Apt;
  const {c,path,poly,oval,rect,fade,glow,at,alpha,star,step,pulse,loop,rand,reel,
    rod,between,blink,mote}=Apt.cels(pen);
  const ink='#293149',cool='#b4dcea',white='#fffff3',lemon='#ffdd42',honey='#ee961c';
  const pink='#ff9082',teal='#269996',leafInk='#164c5c';
  let t;
  function lily(x,y,k,a,flower=false){
    at(x,y,k,a,()=>{
      path('M42 8 L126 13 C95 46 -85 48 -122 13 C-168 -33 56 -55 121 -15 Q148 -3 126 7Z','#17545873');
      path('M23 1 L121 9 C86 41 -116 41 -129 2 Q-109 -45 73 -32 122 -10 Q137 -6 126 1Z','#269385',leafInk,2.5);
      path('M27 0 L119 7 C77 34 -111 32 -128 0 Q-85 -43 80 -31 121 -9 L128 -2Z',fade(-25,26,'#b6e765','#56be68'));
      for(const v of [-1,1])for(const w of [-101,-58,7,70])poly([-6,1,w,v*(23-.0013*w*w)],null,'#389a5b98',1.7);
      path('M-119 -4 Q-84 -25 -8 -26 M3 26 Q64 28 106 11',null,'#e9fa83',2);
      oval(-81,7,5,2.6,'#fcffda');oval(-94,3,2.1,1.4,'#fff');
      if(flower){
        for(let j=-3;j<=3;j++)at(0,0,.93,.457*j,()=>{
          path('M0 0 Q-21 -18 0 -49 Q24 -27 0 0',fade(-49,0,'#ff96ae','#fff2db'),'#be6478',1.45);
        });
        oval(3,-5,13,5,'#ffd556','#f39446',1.3);
      }
    });
  }
  function reed(x,y,k,mirror){
    at(x,y,k,.064*sin(.998*t+x),()=>{
      path('M0 0 Q-19 -93 4 -191 Q19 -108 0 0 M0 0 Q-3 -102 69 -136 Q17 -57 0 0 M0 0 Q-33 -67 -52 -75 Q-23 -29 0 0',
        fade(-167,3,'#82c545','#156a55'),leafInk,1.55);
      const a=[18,-169],b=[29,-222];
      rod([1,-1],a,4,'#569557',leafInk,1.6);rod(a,b,13,'#a3443e',ink,1.75);
      rod([15,-170],[25,-216],2,'#f49e5e',null);
    },mirror);
  }
  function pond(v=0){
    rect(0,0,640,360,fade(0,360,'#265a79','#97e0be','#63cace','#237681'));
    for(let i=0;i<40;i++){
      const x=loop(720*rand(i)-v*14,720)-40,y=rand(3.7*i)*74;
      oval(x,y,22+20*rand(i*.24),27, ['#387d769c','#57974477','#62c46095','#82ba5895'][i%4]);
    }
    glow(418,16,176,'#fffec5be');
    for(let i=0;i<66;i++){
      const x=rand(4.5*i)*650+9*sin(1.1*t+i),y=90+rand(i)*271;
      oval(x,y,5+14*rand(3*i),1.11,i%2?'#d9ffffa8':'#147f8b47');
      if(!(i%9))star(x,y,2.9+1.6*cos(2*t+i),t);
    }
    reed(16,130,.7,1);reed(594,138,.89,-1);
    lily(102,98,.44,-.066,true);lily(616,168,.451,.13);lily(500,113,.27,.06,true);
    for(let i=0;i<9;i++){
      const x=30+73*i;
      glow(x,rand(i)*137,10+rand(3*i)*13,'#fff9af99');
    }
    mote(t,14,'#fff7be',9);
  }
  function foreground(){
    reed(4,399,1.16,1);reed(613,415,1.11,-1);
    lily(59,372,.76,-.056,true);lily(593,357,.61,.09,true);
  }
  function glint(x,y,r){
    if(r<=0)return;
    oval(x,y,r,r,'#cdefff5a','#f8ffff',1.65);
    oval(x-r*.36,y-r*.44,r*.291,r*.135,'#ffffff',null,0,-.645);
    oval(x+r*.32,y+r*.5,r*.23,r*.116,'#76d5ec');
  }
  function drops(x,y,f,k=1){
    if(f<=0||f>=1)return;
    alpha(1-step(f,.55,1),()=>{
      for(let i=0;i<12;i++){
        const a=PI*(i+.42)/12;
        glint(x+cos(a)*f*(119+54*rand(i))*k,y+f*(f*128-sin(a)*(173+36*rand(i)))*k,3+4*rand(i*.31));
      }
    });
  }
  function eye(x,y,k,look,s,laugh){
    if(k>.12){
      oval(x,y,7.9+1.3*laugh,10.3*k,ink);
      oval(x-2+look*2,y-4*k,3.11,3.04*k,'#fff');
      oval(x+3+look,y+3*k,1.61,1.43*k,'#c1f7ff');
    }else at(x,y,1,0,()=>{
      path('M-6 2 Q0 -6 9 0 M1 -2 L8 -6',null,ink,3.6);
      if(laugh>.38)oval(11,1,4,2.7,'#8adeff',ink,1,-.56);
    },s);
  }
  function grin(y,wide,open){
    at(0,y,wide,0,()=>{
      if(open>.087){
        c.save();c.scale(1,.09+.91*open);
        path('M-15 -3 Q0 6 15 -3 Q12 19 0 19 Q-12 19 -15 -3Z','#8c3f60',ink,2.3);
        path('M-9 13 Q-4 6 8 11 Q6 17 0 17 Q-6 17 -9 13','#ff8792');
        c.restore();
      }else path('M-10 0 Q-7 5 0 1 Q8 6 11 0',null,ink,2.29);
    });
  }
  function foam(size){
    if(size<.02)return;
    for(const s of [-1,1])at(0,0,size,0,()=>{
      path('M0 1 Q10 -12 19 -3 Q26 4 35 -4 Q36 9 19 9 Q8 10 0 1Z','#f5fffb','#518d9e',1.5);
      oval(15,-1,6,4,'#c4e6f4');glint(18,-4,4.86);
    },s);
  }
  function animal(frog,x,y,k,a,o={}){
    const {laugh=0,eyes=1,yelp=0,look=frog?-1:1,air=0,fluff=0,lean=0,kick=0}=o;
    const phase=t*16.8+(frog?.2:1.94);
    const ha=laugh*(.56+.44*sin(phase)),shake=laugh*cos(phase);
    const body=frog?lemon:white,bottom=frog?honey:cool;
    at(x,y,k,a+.053*shake,()=>{
      if(!frog){
        at(-13,-14,1,-.144*sin(t*3.03)-.189*ha,()=>{
          path('M-7 5 C-95 27 -130 -46 -90 -92 C-64 -118 -34 -81 -68 -69 Q-49 -79 -53 -94 Q-25 -72 -64 -56 Q-91 -21 -12 -22Z',
            cool,ink,3.2);
          path('M-80 -97 Q-45 -103 -66 -73 C-94 -69 -99 -30 -58 -10 Q-90 -12 -102 -50 Q-102 -83 -80 -97Z',white);
          path('M-89 -52 Q-84 -28 -68 -22 M-93 -60 L-91 -67',null,'#77acc7',3.3);
        });
        if(air>.01){
          for(const s of [-1,1])at(0,-55,air,0,()=>{
            path('M18 -8 L81 -34 Q62 -3 48 43 Q19 26 11 35Z',cool,ink,2.36);
            path('M17 -8 L75 -30 Q44 0 47 29 L13 17Z',white);
          },s);
        }
      }
      for(const s of [-1,1]){
        const boot=(s===1?1:-1)*kick*sin(phase*.62);
        at((28+air*19)*s,-6-7*ha-14*kick-boot*13,1,.25*s+boot*.63,()=>{
          if(frog){
            oval(-5,-17,14,18,honey,ink,2.5);
            path('M-5 6 Q-19 -4 -6 -8 L14 -8 Q33 0 18 5Z',lemon,ink,2.3);
            for(let j=0;j<3;j++)oval(13+5*j,2-j*3,4,3.5,lemon);
          }else{
            oval(0,-3,13,10,body,ink,2.52);oval(2,-3,7,5,pink);
          }
        },s);
      }
      oval(0,-37,39+3*ha,37+3*ha,bottom,ink,3);
      oval(1,-33,34+3*ha,31+ha,frog?'#fff5b3':white);
      if(!frog){
        path('M-31 -66 Q0 -56 31 -66 L30 -49 Q10 -41 -34 -51Z',teal,ink,2);
        oval(-17,-49,8,6,'#5ee5c6',ink,1.37);
        path('M-22 -48 L-39 -36 L-26 -35 L-29 -22 L-16 -44Z',teal,ink,1.67);
      }
      const h=-83+ha*8-4*yelp;
      at(lean*8,h,1,lean*.17+.13*shake,()=>{
        if(frog){
          path('M-50 13 Q-58 -8 -39 -16 C-42 -56 -10 -58 -3 -33 L6 -33 C16 -58 49 -53 42 -14 Q60 5 45 19 Q20 37 -20 31 Q-44 28 -50 13Z',body,ink,3);
          oval(1,12,45,17,'#fff2a3');
          oval(-1,-23,5.2,3,'#efa62d');
          for(const s of [-1,1]){
            oval(23*s,-23,16.4,18.4,'#fffef1');
            eye(23*s+look*3,-20,eyes*(1-laugh),look,s,laugh);
            oval(s*5,-4,1.6,2,ink);oval(s*36,7,9,4.6,pink);
          }
          grin(6,1.43,.52*yelp+ha);
          foam(fluff);
        }else{
          for(const s of [-1,1]){
            oval(s*31,-30,13,16,cool,ink,2.7,s*.41);
            oval(s*31,-30,8,11,pink);
          }
          path('M-47 9 Q-48 -31 -8 -34 L-10 -41 L0 -35 L10 -44 L14 -33 Q45 -30 47 9 L53 14 L45 16 Q37 34 1 34 Q-28 34 -44 20 L-52 20Z',body,ink,2.76);
          for(const s of [-1,1]){
            oval(30*s,13,7,4.4,'#ffa4a0');
            eye(s*22+look*2,1,1.32*eyes*(1-laugh),look,s,laugh);
          }
          oval(0,6,4.8,3.3,ink);
          grin(11,.85,yelp+ha);
          foam(fluff);
        }
      });
      for(const s of [-1,1]){
        const paw=between([s*(34-21*laugh+3*shake),-29-9*laugh+5*ha],[82*s,-84],air);
        rod([s*31,-50],paw,12,body,ink,2.32);
        oval(...paw,9,7.3,body,ink,1.97,-.5*s);
        if(frog)for(let j=-1;j<=1;j++)oval(paw[0]-6*s,paw[1]+4*j,3,3,body,ink,1);
        else poly([paw[0]-4*s,paw[1]-1,paw[0]-8*s,paw[1]],null,'#6895ae',1);
        if(laugh>.3){
          const q=loop(t*2.78+.16*s);
          glint(s*(49+q*20),h+q*q*33-q*27,3.6*(1-q));
          poly([s*47,-24+6*shake,s*57,-27+6*shake,s*53,-17+6*shake],null,'#fffbd6',2.8);
        }
      }
    });
  }
  function pair(u,v){
    const laugh=step(t,21.57,22.58)*(1-step(t,35.52,38));
    const roll=step(t,31.94,34.18);
    pond(v);
    for(let i=0;i<2;i++){
      const side=i?1:-1,jump=sin(PI*step(t,33.71,34.71)),bounce=sin(t*12+i*PI*.6)*laugh;
      const x=i?440:198,y=277+6*bounce;
      under(x,y,side*.067*bounce);
      if(t>31) drops(x,y,step(t,34,35),.69);
      const k=1.29-.12*roll;
      const tick=step(t,18.72,20.73)-step(t,21,22.2);
      animal(!!i,x-side*50*roll,y-6-21*jump-38*roll,k,side*roll*1.24,{
        eyes:blink(t,i),look:-side,laugh,kick:roll,lean:side*tick,
        fluff:1-step(t,19.99,21.07),yelp:.12*tick
      });
    }
    foreground();
    if(roll>0)glint(332+22*sin(u*1.8),350-108*(u-1.87),15*roll);
  }
  function under(x,y,a=0){
    oval(x,y+10,151,37,'#246a846e');
    lily(x,y,1.096,a);
    oval(x,y-2,53,8,'#13594363');
  }
  const play=reel('pond',[
    [0,(u,v)=>{
      pond(v);
      const land=step(u,.54,3.56),squash=sin(PI*step(u,3.5,4.52));
      under(194,263+19*squash,-.17*squash);
      under(441,247,.057*sin(t*4));
      animal(true,446,245,1.13,.08*sin(u*3),{eyes:blink(t),yelp:.62*land});
      const x=-135+349*land,y=39+223*land-51*sin(PI*land);
      animal(false,x,y+17*squash,1.2,-.24*(1-land),{air:1-step(u,3.11,3.7),eyes:1-.95*squash});
      drops(202,257,step(u,3.42,4.75));foreground();
    }],
    [5,(u,v)=>{
      pond(v);under(429,287);under(159,281);
      animal(false,176,276,1.29,-.13,{lean:-.45,eyes:blink(t,.22)});
      animal(true,429,281,1.458,.049*sin(t*2),{eyes:blink(t),look:-.21,yelp:.183});
      const fall=step(u,.41,2.362),x=350+79*fall;
      path('M132 -1 Q257 -15 354 48 Q184 46 132 -1Z','#6fbd55',leafInk,2.6);
      glint(x,55+82*fall-33*sin(PI*step(u,2.36,3.54)),16+4*fall);
      if(u>2.246)drops(429,147,step(u,2.28,3.293),.49);
      foreground();
    }],
    [10,(u,v)=>{
      pond(-v);
      const aa=step(u,2.21,2.892),pop=step(u,3.117,3.56),q=step(u,3.317,4.63);
      const h=459+23*aa-43*pop;
      animal(true,354,h,3.2,0,{eyes:1-pulse(u,2.12,2.558,3.851,4.44),yelp:aa,look:.04,fluff:pop});
      if(pop<1)glint(352,h-318,43+6*sin(t*5));
      drops(347,142,step(u,3.12,4.12));
      glint(345-394*q,146-69*sin(PI*q)+89*q,32*pop);
    }],
    [15,(u,v)=>{
      pond(v);under(186,283);under(448,283);
      const hit=step(u,.977,1.383),bounce=sin(PI*step(u,.977,1.98));
      animal(true,448,276,1.54,-.097,{fluff:1,yelp:.3,eyes:blink(t)});
      animal(false,193,278,1.51,-.191*bounce,{eyes:1-pulse(u,.887,1.116,1.97,2.393),fluff:hit,lean:-.68*bounce});
      const q=step(u,0,1.06);
      if(hit<1)glint(363-170*q,156-50*sin(PI*q),17);
      drops(192,162,step(u,1,1.729),.61);foreground();
    }],
    [20,pair],
    [26,(u,v)=>{
      pond(v);
      const j=sin(PI*v);
      animal(false,192+4*sin(15*t),347+7*sin(t*12),2.21,-.28-.22*j,{laugh:1,kick:.43});
      animal(true,461,349+6*cos(t*12),2.186,.23+.22*j,{laugh:1,kick:.44});
      for(let i=0;i<12;i++)glint(loop(i*241+22*sin(i+t),628),351-loop(t*46+i*122,389),4+5*rand(i));
    }],
    [32,pair]
  ]);
  return time=>{t=time;play(t)};
};
