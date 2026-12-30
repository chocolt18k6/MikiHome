'use strict';
// 风把羊铃吹远了 · An errant straw hat leads a shepherd to her missing lamb.
Apt.woolFilm=pen=>{
  const {sin,cos,PI,mix,clamp}=Apt;
  const {c,ink,skin,path,poly,oval,rect,fade,glow,at,alpha,star,step,pulse,loop,rand,
    reel,rod,hand,arm,between,hair,face,blink,mote}=Apt.cels(pen);
  const hill='#4caa76',fir='#195f58',sun='#ffd275',wool='#fff9da',toast='#955441',rose='#c14149';
  const child={style:'braid',hair:'#904634',low:'#602f35',light:'#ce7243',iris:'#598e70',accent:rose};
  let t;
  function cloud(x,y,s){
    at(x,y,s,0,()=>{
      path('M-112 0 Q-98 -20 -67 -16 Q-56 -44 -32 -34 C-26 -80 39 -84 43 -28 Q68 -32 73 -14 Q99 -14 112 0Z','#e3f3ec');
      path('M-92 -3 Q-80 -13 -51 -10 C-40 -30 -22 -13 -9 -25 Q6 -46 25 -22 Q46 -26 57 -15 L87 -5Z','#fffbed');
    });
  }
  function mill(x,y,k){
    at(x,y,k,0,()=>{
      oval(0,0,53,7,'#23594454');
      path('M-21 0 L-13 -80 L14 -80 L25 0Z','#fbe0aa','#6d5550',1.66);
      path('M-15 -78 L-6 -78 L-4 0 L-21 0Z','#d99d78');
      path('M-24 -79 L0 -116 L23 -79Z',rose,'#654344',2.31);
      rect(-3,-17,11,17,toast);
      for(let j=0;j<2;j++)rect(-1,-44-19*j,6,10,fir);
      at(0,-69,1,.51*t,()=>{
        for(let j=0;j<4;j++)at(0,0,1,j*PI/2,()=>{
          poly([0,-62,12,-62,11,-15,0,-10],'#fffad5',toast,1.4);
          rect(-2,-66,4,66,toast);
          for(let v=0;v<4;v++)rect(2,-58+v*12,8,1.8,'#c68260');
        });
        oval(0,0,6,6,toast);
      });
    });
  }
  function meadow(scroll=0,evening=0){
    rect(0,0,640,360,fade(0,235,'#3e9adc','#80d7ef','#fffacb'));
    const sx=451-scroll*.087,sy=63+128*evening;
    alpha(evening,()=>rect(0,0,640,240,fade(0,195,'#52418e','#f58987','#ffe791')));
    for(let j=0;j<6;j++)cloud(loop(j*173-t*4-scroll*.16,1019)-159,86+43*cos(j*3),.684+.38*rand(j));
    glow(sx,sy,140,'#fffab39e');oval(sx,sy,36-3*evening,36-3*evening,'#fffabd');
    const ridge=(base,curve,color,move)=>{
      const p=[];
      for(let x=-10;x<=656;x+=11)p.push(x,base+curve(x+scroll*move));
      poly([...p,663,361,-15,361],color);
    };
    ridge(161,x=>22*sin(x*.02)+14*cos(x*.056)+7*sin(.116*x),'#66a4a2',.22);
    ridge(168,x=>25*sin(.009*x)+4*cos(.07*x),'#419272',.31);
    const low=x=>17*cos(.012*x);
    ridge(183,low,'#93c35a',.35);
    for(let j=0;j<36;j++){
      const x=loop(33*j-scroll*.35,1128)-10;
      if(x>653)continue;
      const y=185+low(x+scroll*.35),h=12+rand(j*3.78)*26;
      poly([x-8,y,x,y-h,x+10,y],j%3?'#29705e':'#428254');
      line([x,y],[x,y+4],1.47,toast);
    }
    const mx=loop(591-scroll*.44+95,1060)-95;
    mill(mx,188+17*cos((mx+scroll*.35)*.012),.65);
    for(let j=0;j<4;j++){
      const x=mx-61-39*j;
      if(x< -34)continue;
      const y=176+low(x+scroll*.35);
      rect(x-13,y,26,19,'#f9d793');
      poly([x-17,y,x-5,y-11,x+9,y-11,x+17,y],rose);
      rect(x-4,y+5,7,11,toast);
    }
    ridge(206,x=>26*sin(.008*x+.49),fade(183,262,'#ebea72','#7fc45c'),.5);
    ridge(241,x=>28*cos(.011*x+.3),fade(210,356,'#8ccb5e','#51984a'),.7);
    path('M-12 274 Q135 247 262 270 T652 247 L652 309 Q480 311 353 315 Q227 324 -12 305Z',fade(251,324,'#dfbc70','#fcdf8a'));
    for(let j=0;j<135;j++){
      const x=loop(rand(j*2)*722-scroll*.91,722)-39,y=213+rand(4*j)*131;
      if(y>264&&y<310)rect(x,y,2+rand(j)*11,1.66,'#b08e585e');
      else oval(x,y,1+.006*y,1.43,j%3?'#edfeb588':'#f9ca4988');
    }
    if(evening>0)alpha(evening,()=>rect(0,145,640,215,fade(145,340,'#ff9f5500','#902e5382')));
    for(let i=0;i<4;i++){
      const x=loop(173+t*11.72+i*21,779)-73,y=53+i*5+9*sin(i);
      const a=2+3*cos(5*t+i);
      poly([x-5,y-a,x,y,x+5,y-a*.74],null,'#3f6474',1.82);
    }
  }
  function line(a,b,w,col){rod(a,b,w,col,null)}
  function meadowEdge(scroll,night=0){
    const stalk=night?'#3f564a':'#296e49';
    for(let j=0;j<89;j++){
      const x=loop(11*j-scroll*1.49,948)-26;
      if(x>669)continue;
      const h=19+42*rand(j*24),q=8*sin(t*2.5+j*.377)+21;
      poly([x-7,360,x+q,365-h,x+3,360],j%3?stalk:night?'#627445':'#61ad47');
      if(j%6===0){
        const p=[x+q*.66,362-h];
        line([x,367],p,2.47,stalk);
        for(let k=0;k<5;k++)oval(p[0]+4*cos(k*1.257),p[1]+4*sin(k*1.257),3,3,j%2?wool:'#feacc0');
        oval(...p,2.78,2.77,sun);
      }
    }
    mote(t,19,'#fffdeb',7);
  }
  function hat(x,y,k,a,wind=0){
    at(x,y,k,a,()=>{
      path('M-34 0 Q-41 -38 -5 -34 Q29 -36 33 -4 L38 6 L-37 6Z',sun,toast,2.28);
      path('M-24 -26 Q-8 -16 25 -25 M-31 -19 Q-8 -8 27 -17',null,'#d48c42',1.31);
      rect(-33,-11,66,12,rose);
      oval(0,2,54,9,'#e99845',toast,2.33);oval(0,0,50,5,sun);
      at(-32,-7,1,.22*sin(t*3)+wind,()=>{
        path('M0 0 L-23 -15 L-18 2 L-29 25 L-8 14 L0 3 L13 11 L12 -8Z',rose,ink,1.83);
        oval(0,0,4,5,'#ff7662',ink,1.37);
      });
    });
  }
  function sheep(x,y,k,phase,flip=1,baby=false,o={}){
    const {stride=1,high=0,wear=0,sleep=0}=o;
    const tick=9.22*t+phase,run=sin(tick)*stride,bounce=3*Math.abs(run);
    oval(x,y+3,45*k,5.37*k,'#505a315e');
    at(x,y,k,-.042*run,()=>{
      for(let i=0;i<4;i++){
        const a=i<2?-23:16;
        const dx=(i%2?1:-1)*8;
        const p=[a+dx+(i===1||i===2?-1:1)*run*7,-2-Math.max(0,cos(tick+i%2*PI))*stride*6];
        rod([a+dx,-26],p,6,'#80525b',ink,1.8);
        oval(p[0]+1,p[1],5.2,3.6,ink);
      }
      at(0,-37-bounce,1,0,()=>{
        oval(-42,-1,11,8,wool,ink,2.22,-.277-.2*run);
        path('M-32 6 Q-48 -9 -30 -17 Q-34 -28 -15 -26 Q-4 -37 7 -29 Q24 -35 25 -21 Q43 -22 40 -8 Q52 4 37 15 Q32 31 13 24 Q0 33 -10 25 Q-26 32 -30 19 Q-43 16 -32 6Z',wool,ink,2.56);
        path('M-30 9 Q-26 20 -13 14 Q-1 27 11 15 Q29 19 32 7 Q37 22 14 21 Q0 31 -9 22 Q-27 27 -30 9Z','#e9c895');
        path('M-25 -8 Q-24 -15 -17 -12 Q-12 -15 -9 -10 M-5 3 Q0 -5 8 0',null,'#e9c288',2.13);
        at(32,-9+14*high,baby?1.27:1,.14*run+.211*high,()=>{
          if(baby){
            path('M-16 12 Q-6 24 12 21',null,rose,6);
            oval(0,26,7.7,8.2,sun,ink,1.91);rect(-5,27,10,2,toast);
          }
          for(const s of [-1,1])oval(20*s,-4,10,5.7,'#895559',ink,1.64,s*.57);
          oval(3,3,18.3,19.6,'#684450',ink,2.31);
          for(const s of [-1,1]){
            if(sleep>.37||blink(t,phase)<.27)poly([s*9,7,s*9+3,5,s*9+6,7],null,ink,2.1);
            else{oval(3+s*9,4,3.9,5.1,ink);oval(2+s*9,2,1.5,1.5,white)}
          }
          oval(6,13,8.1,5.6,'#d89387');
          path('M2 12 L9 12 L6 15Z',ink);
          path('M-17 -4 Q-30 -14 -15 -20 Q-9 -31 3 -24 Q12 -30 18 -17 Q30 -3 14 -5 Q3 -11 -1 -6 Q-7 -5 -17 -4Z',wool,ink,2.24);
          if(wear>.001)hat(1,-15,wear*.73,-.166);
        });
      });
    },flip);
  }
  const white='#fff';
  function shepherd(x,y,k,o={}){
    const {move=0,wind=0,happy=0,pat=0,reaching=0,hatOn=true,worry=0}=o;
    const swing=sin(8*t)*move,drop=pat*41;
    oval(x,y+2,44*k,6*k,'#4a563558');
    at(x,y,k,0,()=>{
      for(const s of [-1,1]){
        const ankle=[12*s+19*s*swing,-6-7*move*Math.max(0,s*cos(8*t))];
        rod([14*s,-62+drop],ankle,14,toast,ink,1.9);
        oval(ankle[0]+4,ankle[1],13,6,toast,ink,2);
      }
      at(0,-67+drop-4*Math.abs(swing),1,.092*move+.136*pat,()=>{
        const head=fn=>at(pat*7,-78,1,.057*swing+.153*pat-.161*worry,fn);
        head(()=>hair(child,t,wind*.169));
        path('M-22 -46 Q0 -56 21 -45 L17 -21 Q27 10 42 28 Q4 46 -42 28 Q-22 -2 -16 -19Z',wool,ink,2.53);
        path('M-23 -46 L-12 -46 L-9 -31 L11 -32 L11 -48 L21 -46 L17 -15 Q17 -1 40 23 Q-1 42 -39 23 L-16 -16Z',rose,ink,1.93);
        path('M-25 -3 Q-34 18 -36 20 Q-18 32 2 27 Q-12 17 -13 -7Z','#8e3c48');
        path('M-15 -15 L15 -15 L25 19 Q-6 27 -23 18Z','#ffe9b8',toast,1.38);
        rect(-21,-20,41,5,'#633e44');oval(4,-17,4,4,sun);
        const left=[-38-7*move,-19+6*swing];
        arm([-18,-41],left,14,wool,'#d5a776',1,[-32,-28]);
        at(...left,1,.09*cos(5*t)+.06*wind,()=>{
          path('M0 84 L0 -79 C0 -106 -32 -98 -29 -79 Q-26 -70 -20 -75',null,ink,9);
          path('M0 84 L0 -79 C0 -106 -32 -98 -29 -79 Q-26 -70 -20 -75',null,toast,5);
          rect(-4,-55,8,12,'#f39046');
        });
        hand(...left,1.32,.96);
        const p=between([39,-10+9*swing],[53,-52+3*sin(5*t)],pat);
        const right=between(p,[47,-91],reaching);
        arm([18,-42],right,14,wool,'#cf9264',1,[38,-28-33*reaching]);
        hand(...right,-.071-1.237*reaching,.976,Math.max(pat,.713*reaching));
        head(()=>{
          face(child,t,{look:1,smile:(.58+.35*happy)*(1-worry),joy:happy,down:pat,
            mouth:worry*.87+happy*.39,alert:worry});
          if(hatOn)hat(-3,-31,1.07,-.073+wind*.118,wind*.2);
        });
      });
    });
  }
  function gate(x){
    at(x,0,1,0,()=>{
      for(let i=0;i<4;i++){
        const k=i*105;
        rect(k,221,93,11,toast);rect(k,223,93,3,'#e7a559');
        rect(k,254,93,10,toast);
        poly([k-7,280,k-7,207,k,198,k+8,207,k+8,281],'#bd7951',ink,1.47);
      }
    });
  }
  function lamb(u,v){
    meadow(201+71*v);
    const b=.5+.5*sin(t*2.37);
    sheep(182+91*v,289,2.29,1.6,1,true,{stride:1-step(u,1.457,2.564),high:b*.32});
    at(371+136*v,121-59*v+18*sin(4*t),1.45,0,()=>{
      for(const side of [-1,1]){
        const k=.78+.38*cos(t*16);
        oval(8*side*k,-6,7*k,11,sun,ink,1.42,side*.774);
        oval(8*side*k,4,5*k,6,rose,ink,1.32,side*.54);
      }
      oval(0,1,2,7,ink);
    });
    for(let i=0;i<4;i++)star(301+91*v+17*i+11*cos(4*t),240-15*i,3+2*b,t);
    meadowEdge(v*71);
  }
  function found(u,v){
    meadow(331);
    const reach=step(t,29.84,31.374)-step(t,34.68,36.52);
    const show=step(t,24.173,25.29);
    const rise=step(t,29.642,31.224);
    const x=148+137*rise;
    const descent=step(t,24,26.483);
    const k=t<30?1.16:1.49;
    at(320,192,k,0,()=>{
      c.translate(-320,-192);
      sheep(437,263,1.29,1.042,-1,true,{stride:.083,wear:descent===1?1:0,sleep:reach});
      if(descent<1)hat(233+163*descent,-28+207*descent,.964,1.18*(1-descent)+.157);
      shepherd(x,279,1.074,{pat:reach,happy:step(t,26.73,28.27),hatOn:false,worry:1-show,move:sin(PI*rise)});
      for(let i=0;i<7;i++){
        const h=loop(t*.43+i*.138);
        star(336+56*sin(i*32),219-91*h,4.7*sin(h*PI),t,'#fffaae');
      }
    });
    meadowEdge(v*47);
  }
  function flock(u,v){
    const late=t>36?step(t,36,44):0;
    const f=t<6?u:t-36;
    const x=(t<6?391:346)+f*19;
    meadow((t<6?-.2:1)*158+f*45,late);
    for(let j=0;j<5;j++)sheep(x-136-97*j,237+8*sin(j),.76,2.4*j,1,false);
    for(let j=0;j<6;j++){
      sheep(x-88-103*j+7*sin(t*1.5+j),294+10*sin(j*9.46),1.04,j*.87,1,false);
    }
    sheep(x+66,289,.797,1.075,1,true,{wear:late>0?1:0});
    shepherd(x,284,1.184,{move:.744,wind:.342,happy:.93*step(t,41.82,43.106),hatOn:t<6});
    meadowEdge(f*83,late>.55);glow(420,131,207,late? '#ffa2706a':'#fff7c43a');
  }
  const play=reel('wool',[
    [0,flock],
    [6,(u,v)=>{
      meadow(155);gate(307);
      shepherd(144,289,1.392,{reaching:pulse(u,.24,1.117,4.692,5.46),worry:step(u,4.2,5.338)});
      for(let j=0;j<4;j++){
        const q=(u-j*1.136)/2.4;
        if(q<-.43||q>1.32)continue;
        const lift=Math.max(0,sin(clamp(q)*PI));
        sheep(228+438*q,294-99*lift,1.216,1.832*j,1,false);
      }
      meadowEdge(0);
    }],
    [12,lamb],
    [18,(u,v)=>{
      meadow(155+441*v);const q=step(u,1.38,6.21);
      const x=132+163*v;
      shepherd(x,287,1.19,{hatOn:u<1.38,wind:1.1,move:.982*step(u,1.53,2.671),worry:1,reaching:pulse(u,.349,1.722,4.116,5.857)});
      if(u>=1.38)hat(x+11+321*q,84-66*sin(PI*q)+9*sin(t*4),1.28,.232+q*4.77);
      for(let j=0;j<12;j++){
        const x=loop(t*248+98*j,888)-211,y=64+15*j+8*cos(t*4+j);
        poly([x,y,x+37,y-9,x+66,y-7],null,'#fff6c083',2);
      }
      meadowEdge(277*v);
    }],
    [24,found],[30,found],[36,flock],[41,flock]
  ]);
  return time=>{t=time;play(t)};
};
