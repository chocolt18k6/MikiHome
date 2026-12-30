'use strict';
// 双轨突围 · Two pilots break off a duel to protect the ring station.
Apt.orbitFilm=pen=>{
  const {c,path,poly,oval,rect,fade,glow,alpha,star,sky,step,pulse,at}=pen;
  const {PI,sin,cos,mix}=Apt,ink='#10152e',gun='#353e64',rim='#acbbdc';
  const white='#ecf8ff',gray='#899abb',ice='#51eafa',gold='#ffd175';
  const red={coat:'#df3843',shade:'#832344',trim:'#ff7351',beam:'#ff7c3a',glow:'#ffb056',eye:'#e56032'};
  const blue={coat:'#2965df',shade:'#1a3192',trim:'#48b5ff',beam:'#17d9ff',glow:'#7ffaff',eye:'#0d86b2'};
  let t;
  function space(track=0){
    rect(0,0,640,360,fade(0,374,'#0e0c2a','#222151','#3d4378'));
    glow(470,81,370,'#8b3ca25f');glow(42,220,230,'#386bdb5f');
    sky(t*.41,133);
    // City lights and the glow on the upper atmosphere.
    at(295-track,1170,1,-.084,()=>{
      oval(0,0,1049,1049,'#2b83e036');
      oval(0,0,1027,1027,'#3fbcff75');
      oval(0,0,1018,1018,fade(-1016,-810,'#49cfef','#2d5bb1','#222755'),'#c8f9ff',5);
      for(let i=0;i<30;i++){
        const x=i*34-501,y=-992+x*x*.00056+72*(.5+.5*sin(24*i));
        oval(x,y,48,5+4*cos(i*19),'#b1f5ff44',null,0,x*.001);
        for(let j=0;j<3;j++)rect(x+18*j,y+40+11*sin(j*7+i),6,4,'#ffdd8593');
      }
    });
  }
  function station(x,y,s,a){
    at(x,y,s,a,()=>{
      // Several decks of an orbital habitat, with spokes and two solar wings.
      for(const i of [-1,1])at(0,0,1,0,()=>{
        for(let d=0;d<2;d++){
          const v=d*19-16;
          rect(82,v,124,16,ink);rect(85,v+2,118,12,'#3851ae');
          for(let j=0;j<11;j++)rect(87+11*j,v+2,1.4,12,'#92acfb');
        }
        poly([0,0,117,0],null,gun,18);
        poly([0,0,112,-2],null,white,7);
        poly([0,0,35,-31,25,-104,-16,-117,-36,-33,-31,27,-26,123,25,98,32,44],gun,ink,3);
        rect(-16,-112,14,199,rim);rect(-6,-105,3,211,white);
      },i);
      oval(0,0,131,46,null,ink,23);
      oval(0,-4,131,46,null,gray,16);
      oval(0,-8,131,46,null,white,7);
      for(let i=0;i<28;i++){
        const a=PI*i/14;
        rect(129*cos(a)-6,46*sin(a)-3,11,5,i%3?gold:ice);
      }
      oval(0,0,27,25,gray,ink,4);oval(0,0,18,17,gun,white,3);
      oval(0,0,9,9,ice);glow(0,0,44,'#44edff9a');
    });
  }
  function visor(size,col){
    for(let k=0;k<3;k++){
      c.strokeStyle=col;c.lineWidth=k===1?3:1.2;c.beginPath();
      c.arc(0,0,size+7*k,t*.37+(k-1)*2.1,t*.37+(k-1)*2.1+1.5);c.stroke();
    }
    for(const dir of [-1,1]){
      const v=size*dir;
      poly([v-8*dir,-26,v,-21,v,21,v-8*dir,26],null,col,2);
      poly([v*1.12,0,v*.82,0],null,col,1);
    }
  }
  function pilot(hot,x,y,s,arm,alarm,smile=0){
    const {coat,shade,trim,glow:led,eye}=hot?red:blue;
    const hair=hot?'#ffcc4d':'#814328',shadow=hot?'#c25927':'#431f2b';
    const skin=hot?'#ffd2a5':'#f4b387',skinLow=hot?'#cf7464':'#ba6255';
    at(x,y,s,0,()=>{
      // Seat shell, chest harness and two independent gimballed levers.
      path('M-87 -115 L-60 -159 L60 -159 L87 -115 L136 108 L-136 108Z',gun,ink,6);
      rect(-59,-145,118,144,'#19203e');
      for(const d of [-1,1])at(0,0,1,0,()=>{
        poly([104,-146,175,-179,143,-30,183,173,107,132,85,-22],gun,ink,5);
        poly([103,-124,124,-143,109,-52,94,-26],'#8a9ec9');
        for(let j=0;j<5;j++)rect(113,-12+13*j,21,6,j<4?led:ink);
        poly([77,6,114,19,149,83,108,134,80,72],coat,ink,4);
        path('M94 18 L115 27 L135 65 L118 68Z',trim);
      },d);
      path('M-69 16 L-27 0 L-32 -60 L28 -60 L26 0 L66 15 L63 57 L-60 57Z',skinLow,ink,4);
      path('M1 31 L38 -3 L88 3 L106 44 L83 164 L-85 164 L-104 43 L-82 2 L-45 -11Z',coat,ink,5);
      path('M-31 -2 L4 12 L34 -10 L20 56 L0 73 L-24 48Z',ink);
      for(const d of [-1,1])at(0,0,1,0,()=>{
        path('M8 48 L33 -17 L61 -17 L43 29 L17 62Z',shade,ink,3);
        poly([16,40,41,-8,52,-8,37,23],trim);
        poly([69,3,34,130],null,ink,21);
        poly([69,3,34,130],null,gun,11);
        poly([43,58,64,63,58,84,38,78],gray,ink,3);
      },d);
      poly([-15,62,0,76,16,62,9,84,0,89,-10,84],led,ink,2);
      // Full adult jaw, directional eyes and a moving mouth. Angular
      // fringe and earpieces keep the silhouettes legible in split-screen.
      at(0,-68+4*arm+2*sin(t*2.4),1,-.054+.066*arm+.021*cos(2*t),()=>{
        path('M-56 -17 Q-69 -40 -47 -61 L41 -70 Q66 -56 48 20 L15 45 L-46 36Z',shadow,ink,3);
        path('M-46 -29 L-28 -55 L21 -50 L47 -34 L51 1 L43 32 L17 57 L3 57 L-31 34 L-45 8Z',skin,ink,3.4);
        path('M-42 -23 L-22 4 L-20 24 L8 51 L29 46 L17 56 L4 56 L-32 33 L-41 5Z',skinLow);
        path('M-32 -12 L-25 -38 L40 -46 L48 -22 L24 -28 L30 -18 L4 -24 L-11 -6 L-8 -20Z',skinLow);
        path('M15 -2 L21 14 L15 17 L11 15',null,'#823f48',2.3);
        poly([10,25,15,19,22,20,19,21],'#fff2cb8f');
        if(smile>.5)path('M-4 30 Q17 33 33 25 Q22 40 6 38Z',white,ink,1.9);
        else if(alarm>.4&&cos(t*13)>.06)path('M-3 34 Q9 25 29 31 L25 40 L3 40Z','#812e44',ink,2);
        else path('M1 33 L13 30 L28 32',null,ink,2.5);
        const blink=sin(t*3.9+(hot?3:0))>.996;
        for(const d of [-1,1]){
          at(d<0?-10:33,0,d<0?1:.78,0,()=>{
            if(!blink){
              path('M-15 -6 L14 0 L10 7 Q-6 8 -15 -6Z',white,ink,1.9);
              const u=hot?d<0?4:-2:d<0?7:-3;
              oval(u,1,5.7,6,eye,ink,1.7);
              oval(u,1,2.3,4,ink);oval(u+2,-2,1.7,1.7,white);
            }
            path('M-18 -7 L15 0',null,ink,3);
            at(0,-7*alarm,1,0,()=>path('M-21 -20 L-12 -19 L16 -6 L13 -4 L-14 -13Z',shadow,ink,1.8));
          },-d);
        }
        if(hot){
          path('M-55 31 L-68 7 L-62 -7 L-78 -6 L-61 -32 L-77 -45 L-59 -47 L-53 -68 L-35 -67 L-40 -83 L-1 -75 L18 -92 L23 -79 L62 -75 L49 -64 L69 -50 L53 -44 L57 -19 L36 -32 L41 -17 L13 -40 L21 -22 L-4 -34 L-13 -15 L-22 -26 L-32 5 L-41 -6Z',hair,ink,3.7);
          poly([-65,-43,-38,-45,-49,-63,-14,-46,-30,-69,-5,-53,20,-67,15,-51,48,-59,28,-43,16,-45,-16,-37,-42,-29,-57,-1],shadow);
          poly([-39,-59,-54,-66,-36,-65,-12,-52,-24,-68,6,-62,17,-75,15,-59,44,-68,20,-51,0,-54,-3,-48],'#fff5a0');
        }else{
          path('M-56 26 Q-84 5 -68 -36 L-77 -38 Q-68 -58 -41 -62 L-48 -79 Q-28 -80 -6 -73 Q29 -95 48 -70 Q65 -65 63 -44 L74 -40 L62 -27 Q59 -11 47 -9 L42 -37 Q34 -17 19 -13 L29 -41 Q13 -14 -16 -11 L-8 -26 L-31 -13 L-37 18Z',hair,ink,3.7);
          path('M-61 -25 Q-44 -64 -3 -48 Q-26 -41 -33 -27 L-19 -29 L-40 -10 L-53 22 L-66 -6Z',shadow);
          path('M-41 -61 L-11 -67 L-19 -61 Q9 -77 35 -64 L16 -59 L30 -57 L-6 -52 L0 -58Z','#bf7441');
        }
        oval(-50,11,18,26,gun,ink,4);oval(-53,11,11,17,gray,ink,2);
        rect(-57,1,7,19,led);poly([-49,24,-32,39,-12,39],null,ink,4);rect(-17,35,12,8,gun);
        path('M-24 12 L-12 14 L-19 15Z',skinLow);
      });
      for(const d of [-1,1]){
        const h=arm*(d>0?1:-.55);
        at(d*(89-16*h),86-19*h,1,-d*(.28+.16*h),()=>{
          path('M-27 -9 L14 -25 L40 -2 L42 53 L-22 43Z',coat,ink,4);
          rect(-11,-45,16,118,ink);rect(-8,-40,9,28,gray);
          oval(-3,-42,12,8,led,ink,3);
          for(let i=0;i<4;i++){
            const y=-18+i*11;
            poly([-15,y,14,y-4,19,y+5,3,y+9,-17,y+9],gun,ink,2.6);
          }
        });
      }
      for(const d of [-1,1]){
        poly([d*27,156,d*116,92,d*178,91,d*226,202,d*92,202],ink);
        poly([d*57,147,d*114,104,d*165,111,d*169,154],shade,gray,2);
        for(let j=0;j<4;j++)rect(d*(104+j*13)-4,129,9,9,led);
      }
    },hot?1:-1);
  }
  function cockpit(section,hot,u,alarm=0,smile=0){
    const {glow:led}=hot?red:blue;
    c.save();
    if(section){
      const edge=hot?-120:764;
      c.beginPath();c.moveTo(edge,-1);c.lineTo(367,-1);c.lineTo(272,362);c.lineTo(edge,362);c.clip();
    }
    const x=section?hot?161:480:320;
    rect(0,0,640,360,fade(0,350,'#0c1233',hot?'#853b5b':'#244695'));
    for(let k=0;k<15;k++){
      const y=((k*167.4+150*t)%540)-89;
      poly([x-240+k*40,y-52,x-250+k*40,y+19],null,'#9ce7ff63',1.5);
    }
    const pull=step(u,.28,2.6),s=section?1.05+.13*pull:1.28+.37*pull;
    const bounce=alarm*4*sin(37*t);
    pilot(hot,x+bounce,(section?189:206)+23*pull+bounce,s,Math.sin(u*4)*.45+pull*.75,alarm,smile);
    alpha(.42,()=>{
      const cx=x+(hot?108:-108);
      at(cx,195,1,0,()=>visor(57,led));
      for(let k=0;k<8;k++)rect(cx-26,287+k*5,59+34*cos(k+12*t),2.2,led);
      poly([x-333,0,x-211,0,x+104,360,x+53,360],'#b8ffff34');
    });
    alpha(alarm,()=>{
      const xx=x+(hot?-112:112);poly([xx,52,xx-27,99,xx+27,99],null,'#ff865f',5);
      rect(xx-3,66,6,17,'#ffe3b4');rect(xx-3,88,6,5,'#ffc498');
    });
    c.restore();
  }
  function pilots(u,alarm=0,smile=0){
    cockpit(true,true,u,alarm,smile);cockpit(true,false,u,alarm,smile);
    poly([367,0,272,360],null,ink,7);poly([367,0,272,360],null,white,3);
  }
  // Deliberately different builds. The vermilion machine has a heavy round
  // reactor and piston pauldrons. The cobalt one has fins and a narrow visor.
  function robot(hot,x,y,s,a,thrust,strike,blade=0,recoil=0,direction=hot?1:-1){
    const {coat,shade,trim,beam,glow:led}=hot?red:blue;
    at(x,y,s,a,()=>{
      function jet(u,v,k,angle){
        at(u,v,k,angle,()=>{
          const len=(61+21*sin(41*t+u)+79*thrust);
          poly([0,-12,-len,0,0,12],beam+'9f');poly([0,-7,-len*.8,0,0,7],white);
          glow(0,0,31,beam+'b7');
          poly([0,-13,29,-16,32,17,0,13],gun,ink,3);rect(6,-12,4,24,rim);
        });
      }
      const back=-.26-.18*thrust;
      jet(-63,-9,.79+.39*thrust,back);
      jet(-57,18,.78+.37*thrust,back-.16);
      if(hot){
        poly([-51,-5,-62,-75,-40,-87,-30,-71,-15,-10],shade,ink,3.5);
        poly([-54,-64,-42,-69,-35,-39,-49,-34],gray);
      }else{
        poly([-28,-25,-109,-122,-66,-111,24,-36,-62,-24,-126,-57],shade,ink,4);
        poly([-38,-28,-96,-116,-74,-105,5,-39],white);
        poly([-24,-23,-94,-42,-101,-49],led);
      }
      // Paired hip, knee and ankle joints. Feet trail the thrust direction.
      for(const side of [1,-1]){
        const h=side===1;
        const thigh=(h?-.59:.32)+thrust*.53+.27*sin(t*3.5)*recoil;
        at(18*side,26,1,thigh,()=>{
          poly([-15,0,11,0,16,32,8,48,-14,43,-21,22],h?gray:white,ink,3.6);
          poly([-18,1,7,-4,-1,26,-17,18],h?shade:coat,ink,2);
          oval(3,44,12,12,gun,ink,3);
          at(3,43,1,(h?.97:.39)+thrust*.31+.13*sin(t*3.3+side),()=>{
            poly([-11,0,9,-7,19,26,9,58,-14,56,-21,23],h?shade:coat,ink,4);
            poly([-2,1,9,-1,16,24,11,39,0,17],h?rim:white,ink,2);
            poly([-18,-2,-2,-11,14,-4,5,14,-13,10],gun,ink,2);
            poly([-12,1,5,-3,0,3,-9,5],led);
            poly([-15,46,11,47,17,56,31,66,-14,66,-21,55],h?shade:coat,ink,3.5);
            poly([-13,62,25,62],null,ink,5);
          });
        });
      }
      // Off arm guarding the reactor.
      at(35,-34,1,-.58-.54*strike,()=>{
        poly([-15,0,13,-2,14,42,-18,49],rim,ink,4);
        poly([-18,33,9,31,30,50,21,78,-10,77,-24,61],shade,ink,3.4);
        rect(-7,62,20,22,ink);
        for(let j=0;j<3;j++)rect(-5+j*6,70,4,11,gray);
      });
      path('M-48 -42 L-19 -59 L24 -50 L50 -28 L38 2 L27 31 L-28 39 L-44 -1Z',coat,ink,4);
      poly([-38,-25,5,-4,39,-24,28,20,-5,26,-33,14],shade,ink,3);
      poly([-31,3,0,12,27,1,19,31,1,43,-22,35],gun,ink,4);
      poly([-30,13,20,18,15,25,-23,21],gray);
      poly([-35,-44,-3,-35,10,-25,37,-39,50,-29,6,-8,-41,-23],white,ink,3);
      if(hot){
        oval(11,-14,19,20,gun,ink,4);oval(12,-15,11,12,beam,white,3);oval(13,-17,6,5,white);
      }else poly([-9,-21,12,-18,36,-26,16,0],led,ink,3);
      // Optical unit, independent recoil.
      at(6,-62,1,-.13+.19*strike+.19*recoil,()=>{
        path('M-28 5 L-24 -22 L-6 -31 L20 -24 L30 -9 L23 14 L14 25 L-2 22 L-16 13Z',white,ink,3.5);
        poly([-27,4,-21,-20,-8,-30,18,-26,30,-11,-9,-6,-15,16],coat,ink,3);
        poly([-11,-4,29,-9,26,5,11,11,-11,7],ink);
        poly([-3,-2,27,-6,21,0,10,3],led);
        glow(15,-3,23,beam+'ac');
        poly([9,13,21,7,18,22,11,24,4,20],shade,ink,2);
        if(hot){
          poly([-21,-11,-36,-37,-18,-32,-6,-19],coat,ink,3);
          oval(-19,3,11,14,gun,ink,3);oval(-19,3,5,7,led);
        }else{
          poly([-18,-3,-48,-51,-23,-38,-4,-7],gray,ink,3);
          poly([-19,-15,-43,-45,-23,-35],led);
        }
      });
      // Leading arm. Aim the hilt and extend the blade on separate tracks.
      const ax=-31,ay=-33,hx=31+53*strike-22*recoil,hy=50-75*strike-17*recoil;
      const dx=hx-ax,dy=hy-ay,r=Math.hypot(dx,dy),h=Math.sqrt(Math.max(0,62*62-r*r*.25));
      const ex=(ax+hx)/2-h*dy/r,ey=(ay+hy)/2+h*dx/r;
      poly([ax,ay,ex,ey,hx,hy],null,ink,33);
      poly([ax,ay,ex,ey,hx,hy],null,gray,25);
      oval(ex,ey,16,16,gun,ink,4);oval(ex,ey,6,6,rim);
      at(ex,ey,1,Math.atan2(hy-ey,hx-ex),()=>{
        poly([0,-14,24,-21,46,-13,54,11,28,19,0,12],coat,ink,3);
        poly([5,-10,24,-17,45,-13,37,-6,15,0],white);
        poly([8,6,30,2,45,7,28,13],shade);
      });
      at(hx,hy,1,-1.38+.84*strike-.57*recoil,()=>{
        poly([-23,0,19,0],null,ink,13);
        rect(11,-21,11,42,gun);rect(19,-19,4,38,led);
        if(blade>0){
          const b=24+119*blade;
          poly([23,-12,b,-5,b+10,0,b,6,23,12],beam);
          poly([23,-6,b+6,0,23,6],white);
          glow(25,0,38,beam+'ab');
        }
        rect(-14,-13,26,28,ink);
        for(let j=0;j<3;j++)rect(-11+7.5*j,-10,6,20,gray);
      });
      at(ax,ay,1,-.25*strike,()=>{
        if(hot){
          path('M-27 24 L-45 -8 L-37 -28 L-12 -40 L19 -27 L24 6 L8 26Z',coat,ink,4);
          oval(-11,-6,21,22,gun,ink,3);
          oval(-11,-6,14,15,shade,white,3);oval(-11,-6,7,8,led);
          poly([-32,-26,-12,-36,15,-25,20,-10,9,-19,-13,-27],trim);
        }else{
          poly([-52,14,-40,-35,4,-44,22,-19,12,25,-28,6],coat,ink,4);
          poly([-50,9,-38,-30,1,-40,15,-25,-30,-19],white);
          poly([-40,6,-28,-14,11,-19,-14,0],shade);
          poly([-27,-1,-17,-10,4,-12],led);
        }
      });
    },direction);
  }
  function sparks(x,y,p,r,blueShot=false){
    if(p<=0||p>=1)return;
    const k=1-p,light=blueShot?ice:gold;
    alpha(k,()=>{
      for(let j=0;j<38;j++){
        const a=j*2.4+p*.64,d=r*(.4+.6*cos(5*j))*p,u=d*cos(a),v=d*sin(a);
        poly([x+u*.66,y+v*.66,x+u,y+v],null,j%3?light:white,2+(j%3));
      }
      glow(x,y,r*.58,blueShot?'#5ecaffdc':'#ff954adf');
      oval(x,y,r*.54*p,r*.54*p,null,light,3.6*k);
      star(x,y,r*.36*k,t,white);
    });
  }
  function trails(x,y,k){
    alpha(k,()=>{
      for(let i=0;i<48;i++){
        const a=i*2.39,r=124+((i*42.9+t*918)%298);
        poly([x+r*cos(a),y+r*sin(a),x+r*1.52*cos(a),y+r*1.52*sin(a)],null,i%3?'#dfefff5f':'#748fff86',1+i%4);
      }
    });
  }
  function asteroid(x,y,s,a,burning){
    at(x,y,s,a,()=>{
      path('M-99 -12 L-71 -75 L-47 -68 L-10 -103 L48 -82 L68 -52 L95 -31 L81 13 L91 43 L53 82 L-11 95 L-68 65 L-96 24Z','#473754',ink,4);
      poly([-95,-14,-69,-72,-38,-60,-20,-33,-32,-2,-65,12],'#826581');
      poly([-62,16,-28,-2,21,11,32,54,-3,90,-57,57],'#654f6d');
      poly([-36,-57,-10,-96,41,-77,54,-50,17,-16,-14,-29],'#b37373');
      poly([29,10,58,-30,93,-32,65,22,71,41,31,51],'#2d2848');
      poly([-70,-70,-44,-65,-11,-98,51,-80,69,-52],null,'#ffaa65',8);
      for(const [u,v,r] of [[-47,-27,14],[22,-54,18],[42,19,12],[-12,41,21]]){
        oval(u,v,r,r*.74,'#39283f','#985f6f',3,.54);
      }
      alpha(burning,()=>{
        poly([-65,-72,-32,-40,-29,-12,14,16,29,75],null,'#ffc362',6);
        poly([85,-21,23,-17,-5,4,-36,22,-61,19],null,'#ff7047',5);
        glow(0,0,91,'#ff6944a3');
      });
    });
  }
  function duel(u,exchange){
    const rise=step(u,0,1.62),kick=step(u,2.12,3.98);
    const k=rise-kick*.64,dist=411-260*rise+100*kick;
    const impact=step(u,1.41,1.59)*(1-step(u,1.6,2.1));
    const scale=1+.07*impact+.15*step(u,1.57,3.22);
    at(320+impact*4*cos(t*39),208+impact*4*sin(t*31),scale,exchange?.21:-.08,()=>{
      const a=exchange?.14:.113;
      const h=13*cos(t*3)*(1-k);
      robot(!exchange,exchange?dist:-dist,h,1,a,k,k,1,kick);
      robot(exchange,exchange?-dist:dist,-h,1,-a,k,k,1,kick);
      sparks(0,exchange?-79:-44,(u-1.198)/1.34,228,exchange);
    });
    trails(320,161,rise-kick);
  }
  return seconds=>{
    t=seconds;
    if(t<4){
      space(t*20);station(320,153,1.13-.108*t,-.27+t*.08);
      robot(true,-41+53*t,308-29*t,.63,.23,1,0);
      robot(false,691-53*t,111+19*t,.57,-.19,1,0);
    }else if(t<8){
      pilots(t-4);
    }else if(t<12.4){
      // Matched cut from the lever to each machine drawing its weapon.
      const hot=t<10.2,u=hot?t-8:t-10.2,p=step(u,0,2.2);
      space(126-155*p);trails(hot?24:621,247,p);
      robot(hot,hot?139+138*p:497-134*p,193+16*sin(t*4),1.18+.24*p,
        (hot?1:-1)*(.27-.24*p),.91,.35*p,step(u,.43,1.35));
    }else if(t<16.4){
      space(80);station(478,77,.43,-.17);duel(t-12.4,false);
    }else if(t<18.4){
      cockpit(false,true,t-16.4,.22);
    }else if(t<22.4){
      space(-91);station(103,91,.52,.14);duel(t-18.4,true);
    }else if(t<24.6){
      cockpit(false,false,t-22.4,step(t,22.98,23.5));
    }else if(t<28){
      // The pilots spot a collision course. The reticle is diegetic.
      const p=(t-24.6)/3.4;
      space(77*p);station(440,250,.86,.22);
      const x=95+193*p,y=34+113*p;
      poly([x,y,420,240],null,'#ff9c69ae',3);
      asteroid(x,y,.51+.36*p,p*.7,.22);
      at(x,y,1,0,()=>visor(78+15*p,'#ffc466'));
    }else if(t<31.5){
      pilots(t-28,1-step(t,28.4,30.2),step(t,29.81,30.4));
    }else if(t<35){
      const p=step(t,31.5,35);
      space(156*p);station(316,264,.81,.13);
      trails(318,310,.6);
      robot(true,14+178*p,342-164*p,.77,-.85+.41*p,1,.16,.64);
      robot(false,621-178*p,318-146*p,.77,.79-.38*p,1,.16,.64);
      asteroid(314,-21+103*p,.79,.11+t,.46);
    }else if(t<40.7){
      const p=step(t,35.1,37),r=step(t,37.66,39.85);
      space(-44);station(320,335,.61,-.13);trails(320,119,p-r);
      const k=.93*p;
      if(r<.004)asteroid(320,97+28*p,.99,.32*t,p);
      else for(let j=0;j<15;j++){
        const a=j*2.53,d=53+334*r;
        asteroid(320+d*cos(a),124-d*Math.abs(sin(a))+.21*d,.1+.17*(1-r),a+t*(j%2?2:-2),1-r);
      }
      robot(true,65+106*p-63*r,292-62*p+21*r,.89,-.34-.42*r,.6,k,1,r*.68);
      robot(false,575-106*p+63*r,292-62*p+21*r,.89,.34+.42*r,.6,k,1,r*.68);
      sparks(287,142,(t-36.46)/1.36,156);
      sparks(356,146,(t-36.57)/1.36,156,true);
      sparks(322,122,(t-37.46)/1.82,298);
    }else if(t<43.7){
      pilots(t-40.7,0,.86);
    }else{
      // Fly past the intact station together.
      const p=(t-43.7)/4.3;
      space(177*p);station(188+184*p,142+18*p,1.17,.12-.27*p);
      robot(true,89+659*p,304-252*p,.62-.4*p,-.21,1,.12);
      robot(false,-136+756*p,297-138*p,.72-.34*p,-.16,.88,.09,0,0,1);
      star(188+184*p,142+18*p,18+8*sin(t*4),t);
    }
    alpha(.82*(1-pulse(t,0,.51,47.38,48)),()=>rect(0,0,640,360,'#101226'));
  };
};
