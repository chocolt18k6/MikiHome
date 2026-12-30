'use strict';
// 星灯渡口 · A stranded light, a walk along the sea wall and a returning sky whale.
Apt.lanternFilm=pen=>{
  const {c,path,poly,oval,rect,fade,glow,at,alpha,star,sky,step,pulse}=pen;
  const {PI,sin,cos,mix}=Apt,ink='#302441',skin='#ffddb8',blush='#f49881';
  const cream='#fff3d7',sea='#6fe0e4',sun='#ffcc63';
  let t;
  // The arm and ankle tracks are endpoints, in the character's own space.
  // An elbow or knee bends between them, so the sleeves stay articulated.
  function joint(x,y,u,v,length,sign){
    const dx=u-x,dy=v-y,r=Math.hypot(dx,dy)||1;
    const d=sign*Math.sqrt(Math.max(0,length*length-r*r/4))/r;
    return [(x+u)/2-dy*d,(y+v)/2+dx*d];
  }
  function girl(red,x,y,s,opt={}){
    const {walk=0,run=0,reach=0,lift=0,wave=0,smile=0,look=0,nod=0,tilt=0,flip=1}=opt;
    const tone=red?'#ee4c4e':'#2670d4',shadow=red?'#992e4c':'#243e94';
    const trim=red?'#ff9674':'#69c8ff',hair=red?'#88452f':'#181831';
    const low=red?'#502738':'#10142d',hi=red?'#c47746':'#384372';
    const p=t*(run?10.3:7.1)+(red?1.82:0),stride=walk*sin(p);
    const bob=walk*(run?8:4)*Math.cos(2*p)+1.8*sin(t*2.6);
    const wind=sin(t*4.6+(red?.37:1.1));
    at(x,y,s,0,()=>{
      // Socks, shoes and swinging satchel.
      for(const side of [-1,1]){
        const a=stride*side,b=walk*Math.max(0,side*cos(p));
        const u=side*12+(run?40:32)*a-7*b,v=103-b*(run?29:16);
        const [kx,ky]=joint(side*11,43+bob,u,v,31,-1);
        const line=[side*11,43+bob,kx,ky,u,v];
        poly(line,null,ink,18);poly(line,null,side<0?'#e1a08c':skin,13);
        poly([mix(kx,u,.31),mix(ky,v,.31),u,v],null,cream,14);
        at(u,v,1,.43*b-.16*a,()=>{
          path('M-8 -3 L6 -4 Q22 -1 20 8 L-9 8 Z',shadow,ink,2.6);
          poly([-8,6,18,6],null,cream,3);
          poly([6,-1,10,2],null,cream,2);
        });
      }
      at(0,bob,1,tilt+run*.117+.016*wind,()=>{
        const flutter=wind*4-walk*10;
        if(!red){
          // Four overlapping tapered locks; their ends lag the head.
          path('M-53 -69 C-68 -6 -56 30 -72 49 Q-34 76 21 39 L42 -59 Z',low,ink,3);
          for(let i=0;i<4;i++){
            const u=-52+i*13+flutter+5*sin(t*3.1+i*.71);
            c.beginPath();c.moveTo(-42+i*12,-70);
            c.bezierCurveTo(-63+i*10,-12,u+6,36,u-20,54-i*4);
            c.quadraticCurveTo(u+10,55,u+22,-6);
            c.lineTo(-12+i*9,-61);c.closePath();
            c.fillStyle=hair;c.fill();
            if(i===1)poly([u-2,11,u-3,30,u-10,42],null,hi,2.6);
          }
        }
        function sleeve(side){
          const back=side===-1;
          let u=side*30-side*stride*(run?33:26),v=32-walk*(run?22:8);
          const offer=back?reach*.48:reach;
          u=mix(u,back?19:70,offer);v=mix(v,-10-22*lift,offer);
          if(back){
            u=mix(u,-61+10*sin(7*t),wave);v=mix(v,-44-8*cos(t*7),wave);
          }
          const root=side*20,k=-9;
          const [a,b]=joint(root,k,u,v,25,side);
          const line=[root,k,a,b,u,v];
          poly(line,null,ink,25);poly(line,null,back?shadow:tone,20);
          poly([a,b,u,v],null,back?tone:trim,14);
          poly([mix(u,a,.13),mix(v,b,.13),u,v],null,cream,19);
          oval(u,v,8,8,skin,ink,2);oval(u+3,v-5,4,4,skin);
        }
        sleeve(-1);
        path('M-24 -14 Q-6 -31 22 -15 Q22 18 36 48 Q0 66 -40 46 C-27 21 -29 2 -24 -14Z',tone,ink,3);
        path('M-24 -11 L-10 -6 Q-13 25 -22 43 Q-1 51 34 44 L36 48 Q1 62 -38 46 Q-24 9 -24 -11',shadow);
        path('M-31 43 Q-3 54 32 44',null,trim,3);
        path('M-27 -13 L0 7 L23 -12 L17 -22 L-19 -22Z',cream,ink,2);
        path('M-12 -5 Q-2 -10 0 -4 Q7 -10 13 -7 L9 2 L2 1 L5 17 L-5 17 L-1 1 L-10 3 Z',red?'#ffbf43':'#40dbdc',shadow,1.8);
        for(const yy of [24,34])oval(1,yy,2.35,2.35,sun);
        path('M-17 -10 Q4 15 28 28',null,ink,5);
        path('M-17 -10 Q4 15 28 28',null,'#d1854b',3);
        path('M10 19 L32 16 L38 36 L14 40Z','#b86445',ink,2);
        path('M10 19 L32 16 L34 25 L13 29Z','#f9b464',ink,1.8);
        oval(22,27,2.4,2.4,cream);
        // Face, short bob / long fringe, separate animated eyelids.
        at(0,-60,1,nod+sin(t*2.1+(red?2:0))*.038,()=>{
          if(red){
            path('M-46 -24 Q-24 -66 18 -51 Q60 -44 50 1 Q48 25 61 33 Q49 38 45 34 L51 43 Q-1 56 -56 37 L-51 29 L-65 32 Q-49 11 -54 -3Z',hair,ink,3);
          }else{
            oval(-5,-6,53,53,hair,ink,3);
          }
          path('M-38 -17 Q-26 -47 20 -38 Q54 -22 47 12 Q41 39 8 44 Q-24 41 -39 14Z',skin,ink,2.8);
          path('M-39 -9 Q-19 -30 8 -25 Q22 -14 46 -16 L45 -32 L1 -46 L-40 -30Z','#f1ab87');
          for(const a of [-19,29]){
            const b=a+3,blink=sin(t*2.22+(red?1.46:0))>.991||smile>.88;
            oval(b-1,23,10,4,'#fd9c8096');
            if(blink){
              path(a<0?'M-27 14 Q-17 4 -7 13':'M22 13 Q31 4 40 14',null,ink,3);
            }else{
              oval(b,10,9,12,cream);
              const u=b+2.1*look,v=10+nod*10;
              oval(u,v,7.8,11,ink);
              oval(u,v+4.7,6.1,5,red?'#c77137':'#368ab1');
              oval(u+2.7,v-4,3.4,3.7,'#fffef2');oval(u-3,v+3,1.6,1.6,cream);
              path(a<0?'M-27 8 Q-21 -5 -7 2 M-24 4 L-30 1':'M22 3 Q33 -5 40 6 M38 4 L43 1',null,ink,3.3);
            }
          }
          if(smile>.42||opt.talk&&sin(17*t)>.1){
            path('M1 26 Q8 28 15 25 Q13 36 7 35 Q2 34 1 26Z','#c6636b',ink,1.6);
            oval(8,32,4.4,2,'#ffad99');
          }else if(smile<-.3)oval(9,29,3.7,4.9,'#a95253',ink,1.6);
          else path('M3 28 Q8 32 14 27',null,ink,2.2);
          path(red?
            'M-54 2 Q-65 -55 -13 -57 Q-12 -65 -18 -67 Q-5 -68 2 -59 Q53 -56 53 -8 L47 -2 Q31 -7 20 -26 L22 -12 Q7 -17 1 -27 Q-9 -7 -22 -6 L-21 -16 Q-33 1 -29 24 L-43 34 Q-54 19 -54 2Z':
            'M-54 5 Q-67 -48 -18 -59 Q29 -71 47 -32 Q55 -20 48 -4 L36 -9 L31 -26 L29 -10 L5 -13 L1 -29 L-1 -12 L-19 -10 L-23 -16 L-25 16 L-36 40 Q-55 4 -54 5Z',
            hair,ink,3);
          path('M-45 -24 Q-22 -55 14 -44 L2 -40 L9 -34 L-17 -36 L-20 -28 L-27 -32 Z',hi);
          path('M24 -41 L36 -33 L34 -29 L25 -32Z',hi);
          if(red){
            for(const h of [-12,-5])poly([-47,h,-35,h-4],null,'#ffda73',4.8);
            path('M-42 -33 Q-70 -38 -56 -54 Q-48 -56 -40 -44 Q-44 -67 -29 -63 Q-16 -57 -35 -38Z',tone,ink,2.6);
            oval(-40,-39,5.6,6,sun,ink,2);
          }else{
            oval(-41,-7,10,10,'#239fad',ink,2.5);
            star(-41,-7,9,t,cream);
            poly([-41,3,-41,17],null,sun,2.4);
            oval(-41,19,3,4,sea);
          }
        });
        sleeve(1);
      });
    },flip);
  }
  function coast(night,track=0){
    rect(-1,-1,642,362,fade(0,248,'#3a488f','#d589ac','#ffd090'));
    alpha(night,()=>{
      rect(0,0,640,360,fade(0,282,'#191841','#2d5091','#55bfd2'));
      sky(t,108);
    });
    const mx=462-track*.1;
    glow(mx,69,75,'#ffc58a6a');
    oval(mx,69,30,30,'#fff2c3');
    for(let j=0;j<9;j++){
      const x=(j*142+1180-t*3-track*.21)%900-115,y=j*37%160+22;
      at(x,y,.54+(j%3)*.25,0,()=>{
        path('M-110 0 Q-90 -9 -51 -8 Q-30 -33 5 -19 Q14 -23 26 -16 Q70 -12 94 -2 Q50 6 -110 0',night>.7?'#c5a4d53d':'#fff2db75');
        path('M-78 9 Q-24 6 37 10 Q-1 12 -78 9','#ffd4d454');
      });
    }
    path('M0 204 Q91 146 151 183 Q184 162 222 197 Q280 162 352 202 L501 221 L560 167 L640 140 L640 277 L0 277Z','#424783');
    rect(-1,215,642,146,fade(214,360,night>.7?'#528fb4':'#da98a0','#29608d','#162c65'));
    for(let i=0;i<96;i++){
      const x=(i*89.13+20*sin(2*t+i)+780-track*.32)%712-37,y=218+(i*23.34)%143;
      const glint=Math.abs(mx-x)<40+(y-216)*.37;
      rect(x,y,(14+11*cos(i*5+t*1.1))*(glint?2:1),1.9,glint?'#ffe1a1af':'#9cf5ff47');
    }
  }
  function town(track=0){
    for(let i=0;i<20;i++){
      const x=((i*63+2268-track)%1260)-90,y=149+26*sin(i*1.9);
      rect(x,y,62,275-y,'#303466');
      rect(x,y,46,275-y,['#775879','#64679a','#b2696f'][i%3]);
      poly([x-6,y,x+19,y-21,x+48,y-21,x+68,y,x+37,y], '#282748');
      for(let j=0;j<4;j++)rect(x+7+22*(j%2),y+11+Math.floor(j/2)*25,12,15,(i+j)%3?'#ffcc82':'#3d325c');
      if(i%3===2){
        rect(x+24,y-76,4,76,ink);rect(x+14,y-70,23,3,ink);
        at(x+26,y-69,1,0,()=>path('M0 0 Q100 40 189 0',null,ink,2));
      }
    }
  }
  function pier(track=0){
    rect(-1,276,642,86,fade(276,358,'#9384a5','#4b4264'));
    for(let j=0;j<17;j++){
      const x=(j*67-track+2278)%1139-160;
      poly([x,277,320+(x-320)*1.27,366],null,'#4b3d64',2.6);
    }
    rect(0,224,640,5,'#2d2349');
    for(let j=0;j<8;j++){
      const x=(j*126+2016-track)%1008-78;
      rect(x,205,14,74,ink);rect(x-3,204,20,5,'#584767');
      rect(x-1,204,15,3,'#ebba81');
      poly([x,280,x+14,278,x+65,302,x+42,303],'#3024496a');
    }
  }
  function tower(x,y,s,lit){
    at(x,y,s,0,()=>{
      path('M-36 0 L-18 -153 L18 -153 L36 0Z','#ffe4bb',ink,3);
      path('M1 -152 L18 -153 L35 0 L9 0Z','#897992');
      path('M-24 -101 L24 -101 L28 -70 L-28 -70Z','#ca4d50',ink,2);
      path('M-14 0 L-14 -27 Q0 -49 14 -27 L14 0Z',ink);
      for(const a of [-53,-123])oval(-4,a,6,8,'#342e52',ink,3);
      rect(-27,-200,54,49,'#202047');
      for(let i=-1;i<=1;i++)rect(i*17-7,-198,14,39,i===0?'#517898':'#3c4669');
      rect(-35,-155,70,9,ink);
      path('M-34 -199 L0 -226 L34 -199Z','#c65353',ink,3.6);
      poly([0,-226,0,-240],null,ink,4);
      oval(0,-241,4,4,sun);
      alpha(lit,()=>{
        for(let i=-1;i<=1;i++)rect(i*17-7,-198,14,39,'#ffda75');
        glow(0,-178,97,'#ffda64f7');oval(0,-178,14,14,'#fff9b3');
        star(0,-178,32,t,cream);
      });
    });
  }
  function light(x,y,s,angle=0){
    at(x,y,s*(1+.09*sin(5*t)),angle,()=>{
      glow(0,0,76,'#ffac59d2');
      const p=[];
      for(let i=0;i<10;i++){
        const r=i%2?11:24;p.push(r*sin(i*PI/5),-r*cos(i*PI/5));
      }
      poly(p,'#ffdb56','#fff6b7',2.6);
      poly([-3,0,0,-19,7,-8,18,-6],cream);
      for(const x of [-5,5])oval(x,2,1.6,2.4,'#90554d');
      for(let i=0;i<7;i++){
        const a=i*2.3+t*.5,r=25+15*sin(i*17+t*4);
        star(cos(a)*r,sin(a)*r,2.8+1.3*cos(i*2+t*4),t);
      }
    });
  }
  function whale(x,y,s,a){
    at(x,y,s,a,()=>{
      at(-87,6,1,.23*sin(3*t),()=>{
        path('M7 -4 Q-56 -7 -93 -62 Q-108 -27 -89 -13 Q-119 -17 -143 4 Q-108 32 -77 6 Q-43 27 10 15Z','#3269aa',ink,3);
        path('M-78 4 Q-45 18 3 9 L8 16 Q-30 30 -78 4',sea);
      });
      path('M-102 0 C-47 2 -60 -66 48 -65 C153 -63 160 26 91 53 Q17 81 -51 36 Q-75 23 -105 18Z',fade(-62,46,'#69dfee','#3f68c4','#273e8c'),ink,3);
      path('M-68 24 Q26 3 76 29 Q121 28 130 -1 Q137 54 52 60 Q3 69 -68 24','#aefff1');
      path('M90 32 Q112 29 124 13 M47 29 Q70 49 92 45 M9 27 Q34 49 58 53',null,'#3daabc',2.5);
      oval(79,3,7,9,ink);oval(81,0,3,3,cream);
      at(-5,11,1,.33*sin(t*2),()=>{
        path('M7 -7 Q-63 -18 -77 38 Q-20 42 7 4','#3665b0',ink,3);
        path('M2 3 Q-31 35 -70 34 Q-21 30 -4 0','#69e3e9');
      });
      for(const [u,v,r] of [[-27,-19,9],[3,-33,5],[49,-30,13],[93,-20,6]])star(u,v,r,t);
      for(let j=0;j<10;j++)oval(j*13-29,-48+18*cos(2+j*.39),3.6,2.3,'#ffffdf85');
    });
  }
  return seconds=>{
    t=seconds;
    const night=step(t,6,31);
    if(t<6){
      // Meeting at low tide. A glint between two eroded stones.
      coast(0);tower(520,218,.62,0);pier();
      const a=step(t,0,3.91),b=step(t,.75,4.61);
      for(const u of [-31,669])oval(u,326,124,70,'#2e2b4d');
      girl(false,80+142*a,211,.93,{walk:1-step(t,3.4,4.2),nod:.18*a,look:1,smile:-a});
      girl(true,556-136*b,216,.9,{walk:1-step(t,3.96,4.86),nod:.23*b,look:1,flip:-1});
      oval(313,305,45,13,ink);oval(350,310,24,12,'#494165');
      light(315,294-52*step(t,3,5.6),.34+.31*step(t,2.5,4.65),.32*cos(t*3));
    }else if(t<11){
      // Its reflection breaks into ripples as it stirs.
      rect(0,0,640,360,fade(0,360,'#444987','#578fa6','#182046'));
      const rise=step(t,7.4,10.9),y=170+7*cos(t*4)-74*rise,x=315+24*sin(t*2);
      for(let k=0;k<10;k++){
        const u=(t*.6+k*.13)%1;
        oval(319,221,45+295*u,6+64*u,null,'#aae0e862',3.5*(1-u));
      }
      for(const dir of [-1,1]){
        const a=dir<0?1:-1;
        at(320+dir*245,58,1,-a*.33,()=>{
          path('M-72 -144 L61 -143 L61 -14 Q88 32 0 33 Q-80 24 -72 -144',cream,ink,6);
          path('M-67 -18 Q-24 2 58 -31 Q106 -23 109 24 Q56 68 -82 50Z',dir<0?'#234487':'#b8314e',ink,6);
          poly([-73,37,32,36,99,23],null,cream,8);
        },a);
      }
      alpha(.53,()=>glow(x,245+27*rise,81,'#ffcf5dcc'));
      for(let k=0;k<5;k++)rect(x-34+sin(t*4+k)*9,224+8*k,61-4*k,3,'#ffec94bd');
      light(x,y,2.17+.43*rise,-.24+.29*sin(t*3));
    }else if(t<18){
      coast(night);const up=step(t,12.3,16.5),pose=step(t,11.5,14);
      const x=320+10*sin(2*t),y=230-82*up+4*sin(3*t);
      girl(false,168,249,2.13,{reach:pose,lift:up,nod:.19-.25*up,look:1,smile:up*.59,talk:t<13});
      girl(true,476,254,2.08,{reach:pose,lift:up,nod:.12-.21*up,look:1,flip:-1,smile:up*.97,talk:t>14.5});
      light(x,y,1.37,.19*Math.sin(t*4));
    }else if(t<25){
      const p=(t-18)/7;
      coast(night,830*p);town(651*p);pier(950*p);
      const x=147+90*p+6*cos(t*3),y=212;
      for(const u of [x,x+157])oval(u,317,63,9,'#3527467e');
      girl(false,x,y,.97,{walk:1,run:1,look:1,nod:-.2,smile:.6});
      girl(true,x+157,y+.5,.96,{walk:1,run:1,look:1,nod:-.22,smile:.5});
      light(423+98*p,125+42*sin(2.5*t),1,.22*sin(6*t));
      for(let j=0;j<5;j++){
        const u=(p*4+j*.21)%1;rect(686-u*963,337,17,30,ink);
      }
    }else if(t<36){
      // The unlit tower. Follow the light from outstretched hands to the lens.
      const lift=step(t,27.6,30.7),flight=step(t,30.28,35.41);
      coast(night);tower(475,298,1.21,step(t,35.25,35.88));
      pier();
      const push=step(t,25,28);
      girl(false,72+41*push,225,.91,{walk:1-step(t,26.9,28),nod:-.26,reach:lift,lift,look:1});
      girl(true,210+41*push,233,.89,{walk:1-step(t,26.9,28),nod:-.29,reach:lift,lift,look:1,talk:t<27});
      const point=f=>[317+158*f+46*sin(PI*f*2),195-18*lift-94*f+14*sin(PI*f*2)];
      for(let k=1;k<=12;k++){
        const [x,y]=point(Math.max(0,flight-k*.015));star(x,y,4.7*(1-k/13),t);
      }
      const [x,y]=point(flight);light(x,y+6*sin(t*3)*(1-flight),.85+.3*flight,t*.33);
    }else if(t<40){
      coast(1);tower(458,556,2.3,1);
      const a=t-36;
      poly([460,141,-20,450-a*123,-20,139-a*131],'#ffe49f75');
      glow(454,140,175,'#fffad6e0');star(458,140,55+7*sin(t*4),t,cream);
      for(let i=0;i<38;i++){
        const u=(.33*a+i*.271)%1;
        star(451-520*u,139+(159-99*a)*u+89*u*cos(i*3.7),5*sin(u*PI),t);
      }
    }else if(t<46.5){
      const p=(t-40)/6.5;coast(1);
      tower(116,246,.71,1);
      poly([116,120,645,-70,645,149],'#fcf5bf35');
      const x=-118+p*912,y=289-194*sin(PI*p*.87);
      for(let i=0;i<56;i++){
        const u=(p*4+i*.357)%1;
        star(x-u*370,y+(64*sin(i*17)+98)*u,5*sin(u*PI),t);
      }
      whale(x,y,1.26+.45*p,-.68*cos(p*PI));
    }else{
      // Wave from the pier. Sea and sky meet on the same moving horizon.
      const out=(t-46.5)/7.5;
      coast(1);
      whale(18+674*out,57+23*sin(t*1.58),.53-.31*out,.18*cos(t*1.58));
      const wave=pulse(t,46.6,47.54,51.5,53.2),smile=.94*wave;
      girl(false,173,285,1.82,{nod:-.23,look:1,wave,smile});
      girl(true,468,292,1.76,{nod:-.22,look:1,flip:-1,wave,smile:wave*.61});
      star(312,82,6+2*cos(4*t),t);
      glow(312,82,53,'#ffd88481');
    }
    // A brief soft navy dissolve at the seam, never a white flash.
    alpha(.82*(1-pulse(t,0,.62,53.32,54)),()=>rect(0,0,640,360,'#222342'));
  };
};
