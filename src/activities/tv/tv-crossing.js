'use strict';
// 新宿零点一分 · A halfling courier turns a giant's blow into a blast of light.
Apt.crossingFilm=pen=>{
  const {PI,sin,cos,clamp,mix}=Apt;
  const {c,ink,skin,path,poly,oval,rect,fade,glow,at,alpha,star,step,pulse,rand,
    loop,reel,rod,hand,ray,between,sky,mote}=Apt.cels(pen);
  const dark='#16152c',edge='#493570',violet='#ba70f9',spark='#fbd3ff',orange='#ff8850';
  const mint='#6bfddb',pine='#167367',cape='#31bc8f',sand='#ffcb67',iron='#bcd5de';
  let t;
  const line=(a,b,w,col)=>rod(a,b,w,col,null);
  function station(x,y,w){
    at(x,y,w/187,0,()=>{
      rect(-3,-3,193,49,dark);
      rect(0,0,187,42,'#d6f9f8');
      rect(0,37,187,5,'#38b492');rect(4,8,30,23,'#259d8f');
      path('M8 16 L19 9 L30 16 L30 27 L22 27 L22 19 L16 19 L16 27 L8 27Z','#fff5db');
      c.textAlign='left';c.font='bold 24px "Yu Gothic", "Microsoft YaHei", sans-serif';
      c.fillStyle='#163656';c.fillText('新宿駅',39,29);
      c.font='bold 10px sans-serif';c.fillText('SHINJUKU',125,25);
    });
  }
  function sign(x,y,word,color,w=1){
    at(x,y,w,0,()=>{
      const h=word.length*20+11;
      rect(-1,-1,28,h+2,dark);rect(1,1,24,h-2,color);
      rect(3,3,20,h-6,'#241e4e');
      c.fillStyle=color;c.textAlign='center';c.font='bold 17px "Yu Gothic", "Microsoft YaHei", sans-serif';
      for(let i=0;i<word.length;i++)c.fillText(word[i],13,21+i*20);
      glow(14,h/2,h*.6,color+'39');
    });
  }
  function city(d=0,lost=0){
    rect(0,0,640,360,fade(0,273,'#121638','#342d68','#8b4d86','#ff9876'));
    sky(t,67,0);
    const u=-.13*d;
    at(419+u,202,.81,0,()=>{
      // The west skyline. Two spires and the diagonal ribs of the cocoon.
      for(const x of [-39,7]){
        rect(x,-174,32,176,'#29325c');rect(x+9,-181,15,11,'#2f3565');
        rect(x+1,-172,4,162,'#8895cb');rect(x+18,-172,4,162,'#8895cb');
        for(let j=0;j<19;j++)rect(x+3,j*8-169,26,2,j%3?'#384571':'#82b0cc');
        oval(x+17,-181,2,2,'#ff8c8c');
      }
      rect(-12,-108,24,118,'#303158');
    });
    at(270+u,212,.95,-.074,()=>{
      path('M-20 6 Q-56 -112 -4 -184 Q43 -136 21 4Z',fade(-185,0,'#8397cf','#383b6e'),dark,2);
      for(let j=0;j<8;j++){
        const y=-153+j*18,w=17+9*sin(j*.38);
        poly([-w,y,w,y+37],null,'#bdd3ff9c',1.64);
        poly([w,y,-w,y+46],null,'#b7cdff99',1.47);
      }
      path('M-19 0 Q-6 -76 -4 -183 M20 -1 Q-1 -92 -5 -184',null,'#c9c3f7',2.29);
    });
    for(let j=0;j<34;j++){
      const x=loop(j*29-.33*d,960)-26,y=143-42*rand(j);
      rect(x,y,30,252-y,j%2?'#2f2550':'#36416b');
      for(let i=0;i<11;i++){
        rect(x+5,y+6+i*8,6,3,i%3?iron:'#5455a8');
        rect(x+18,y+6+i*8,6,3,rand(j*5+i)>.48?'#d99899':'#584779');
      }
    }
    for(const s of [-1,1])at(s<0?0:640,0,1,0,()=>{
      poly([-1,4,96,33,96,212,203,212,203,266,-1,269],dark);
      poly([99,76,149,88,149,224,97,244],'#25214a');
      for(let i=0;i<10;i++){
        rect(8,48+i*15,77,6,i%3?'#564174':'#5a8ba8');
        rect(102,101+i*13,43,5,i%2?'#6e4778':'#493f68');
      }
      rect(6,187,84,53,'#eb77a4');rect(9,190,79,47,'#402f74');
      oval(44,210,18,18,'#e78ed6');
      rect(58,198,26,8,'#fff2cb');
    },-s);
    sign(21,49,'東口',mint,1.42);sign(85,91,'喫茶',sand);
    sign(578,68,'新宿',spark,1.47);sign(530,103,'夜空',orange);
    path('M0 108 C133 160 196 65 269 0 M399 0 Q474 132 642 121',null,dark,3);
    rect(116,193,411,74,dark);rect(131,205,381,46,edge);
    for(let i=0;i<12;i++)rect(139+31*i,211,23,28,i%4?'#8a739d':'#ffcf9b');
    rect(0,251,640,109,fade(251,360,'#222348','#312647','#141732'));
    for(let j=0;j<11;j++){
      const x=64*j,dx=(x-320)*.22;
      poly([x,257,x+34,257,x+46+dx,303,x+dx,303],'#857196');
      rect(x+2,309,27,3,'#ae7c9677');
    }
    for(let j=0;j<34;j++){
      const x=638*rand(7*j),y=249+105*rand(j);
      rect(x,y,5+34*rand(j*17),1.6,j%3?'#ffb2aa56':'#57ebef95');
    }
    station(127-d*.33,178,158);
    glow(103,140,170,'#fa3f9672');glow(591,167,154,'#5e90fa75');
    alpha(lost,()=>rect(0,0,640,360,'#84193547'));
    mote(t,18,'#ffd8a3b2',17);
  }
  function seal(x,y,k,a,col){
    at(x,y,k,a,()=>{
      for(const r of [68,74,86])oval(0,0,r,r,null,col,1.72);
      for(let j=0;j<8;j++){
        const theta=PI*j/4;
        line(ray([0,0],66,theta),ray([0,0],66,theta+PI*.75),1.76,col);
        star(79*cos(theta),79*sin(theta),5,t,col);
      }
      glow(0,0,89,col+'52');
    });
  }
  function courier(x,y,k,act={}){
    const {strike=0,guard=0,run=0,up=0,squint=0,relief=0,aim=0}=act;
    const s=sin(14*t)*run,wind=.09*sin(6*t)+.267*guard;
    at(x,y,k,.027*s+.19*run-.238*guard,()=>{
      at(-12,-42,1,.313+wind+.4*run,()=>{
        path('M0 0 Q-24 18 -61 14 Q-35 34 -58 50 Q-26 40 -5 52 L6 30Z',pine,dark,2.13);
        path('M1 4 Q-33 27 -51 18 L-27 34 L-3 43Z',cape);
        path('M-4 32 Q-25 36 -40 42',null,sand,2.2);
      });
      for(const f of [-1,1]){
        const p=[f*(11+guard*8+s*14),-6-9*up*(1+f*.6)-Math.max(0,s*f)*11];
        rod([f*9,-22],p,11,'#513545',dark,2.23);
        at(...p,.81,f*.117*s,()=>{
          path('M-11 -11 L7 -11 L10 -4 Q20 -8 21 6 L-12 6Z','#884443',dark,2.46);
          rect(-10,-8,19,4,sand);
        });
      }
      path('M-17 -46 L14 -46 L21 -17 L-21 -17Z',pine,dark,2.6);
      path('M-11 -46 L11 -43 L13 -16 L-12 -16Z',cape);
      rect(-20,-25,39,6,'#6c3532');rect(2,-26,8,7,sand);
      const reach=[30+15*strike,-36-26*aim+18*run*sin(t*14)];
      rod([12,-41],reach,10,'#71464a',dark,2);
      at(...reach,.94,-1.06+.69*strike+1.78*aim,()=>{
        path('M-17 -2 L-17 2 L2 2 L9 6 L47 3 L61 0 L47 -5 L5 -5Z',iron,dark,2.1);
        poly([6,0,60,0,49,3,6,5],whiteBlue);rect(3,-9,4,19,sand);
        line([9,0],[49,0],1.88,cyan);
      });
      hand(...reach,-.3,.8);
      at(0,-65,1,-.09+relief*.173,()=>{
        for(const f of [-1,1])at(22*f,6,1,0,()=>path('M0 -7 L20 -11 L11 3 L2 7Z',skin,dark,1.92),f);
        path('M-22 2 Q-22 -22 4 -24 Q26 -19 25 9 Q24 23 4 25 L-16 18Z',skin,dark,2.1);
        path('M-26 10 L-34 2 L-28 -4 L-36 -15 L-25 -16 L-21 -27 L-14 -26 Q-6 -39 3 -27 Q17 -33 19 -23 Q34 -24 30 -11 L37 -6 L25 -2 L17 -11 L19 -4 L2 -9 L-12 -2 L-8 -8 L-18 2 L-15 12Z','#a44c36',dark,2.15);
        path('M-27 -13 L-10 -22 L-12 -17 L8 -25 L5 -19 L22 -18 L12 -15 L-9 -14Z',orange);
        for(const f of [-1,1]){
          if(squint>.6)line([f*10-1,4],[f*10+9,5],2.4,dark);
          else{
            oval(f*10+6,4,4.72,6.24,whiteBlue);
            oval(f*10+7,4,3.14,5.21,ink);oval(f*10+8,2,1.11,1.11,whiteBlue);
          }
          line([f*6+4,0],[f*15+4,-3+relief*4],2.7,ink);
        }
        path('M-13 13 Q0 12 2 16 Q4 13 14 14 L9 18 L2 17 L-6 19Z','#843935');
        line([4,19],[9,19-relief*3],1.77,ink);
      });
      path('M-22 -45 Q-4 -38 17 -45 L15 -37 L-5 -31 L-21 -38Z','#e6723c',ink,1.9);
      const p=[-10+36*guard+11*strike,-31-11*guard+7*s];
      rod([-16,-40],p,12,pine);
      oval(...p,14,17,night,sand,2.5,.17);
      star(...p,9,t,mint);
      if(guard>.01&&!act.close)alpha(guard,()=>seal(p[0]+12,p[1],.58,t,mint));
    });
  }
  const cyan='#92fbff',whiteBlue='#effcfc',night='#21404b';
  function helm(v=1){
    path('M-41 10 L-57 -38 L-25 -16 L-7 -34 L4 -27 L16 -45 L32 8 L12 44 L-31 27Z',dark,ink,3.22);
    path('M-40 -27 L-24 -7 L-13 -12 L-32 -38 L-15 -27 L7 -21 L26 4 L6 11 L11 22 L-22 32 L-37 19 L-25 7Z',edge,ink,2.37);
    path('M-43 -38 L-22 -17 L-7 -22 L-23 -8Z M13 12 L24 4 L9 -14 L26 -4Z','#75519a');
    path('M-43 -5 L-26 -3 L9 -11 L-21 11 L-35 7Z',dark);
    alpha(v,()=>{
      path('M-35 -2 L-21 2 L1 -7 L-16 8 L-26 8Z','#ff499c');
      glow(-19,3,27,'#ff2786b5');star(-22,4,5,t);
    });
    path('M-31 11 L-23 15 L-4 7 L-18 17 L-20 25 L-28 21Z','#9677bd');
  }
  function giant(x,y,k,smash=0,load=0){
    at(x,y,k,-.089*smash,()=>{
      for(const s of [-1,1]){
        const knee=[54*s,-76],boot=[67*s,-18];
        rod([21*s,-98],knee,37,dark);
        rod(knee,boot,41,edge,dark,3);
        poly([boot[0]-27,-23,boot[0]+18,-25,boot[0]+27,-4,boot[0]-39,-4],dark);
        poly([knee[0]-18,-76,knee[0]+16,-89,knee[0]+8,-57,knee[0]-11,-56],'#625188',dark,2);
      }
      const far=[79,-89+21*smash];
      rod([39,-135],far,43,edge,dark,4.3);
      oval(...far,33,27,dark);
      path('M-57 -160 L54 -177 L37 -94 L-35 -88 L-70 -119Z',edge,dark,4.24);
      path('M-51 -153 L-3 -125 L43 -143 L9 -108 L-24 -99 L-51 -116Z',dark);
      path('M-30 -135 L-16 -122 L28 -141 L-15 -112Z',violet);
      at(-21-10*smash,-176+15*smash,1,-.283*load,()=>helm());
      const elbow=[-96+18*load,-107-77*load-22*smash];
      const fist=[-122-48*smash+8*load,-67-174*load-12*smash];
      rod([-49,-139],elbow,28,dark);rod(elbow,fist,42,edge,dark,4);
      oval(...elbow,26,26,night,dark,4);oval(...elbow,13,13,violet);
      for(let i=0;i<4;i++){
        const p=between(elbow,fist,.11+.21*i);
        oval(...p,26,16,'#564476',dark,2.25,-smash*.57);
      }
      at(...fist,1,-smash*.39,()=>{
        path('M-31 -26 L10 -38 L33 -12 L20 28 L-18 37 L-41 6Z',dark,ink,2.6);
        for(let j=-1;j<=1;j++){
          rect(-36,-6+14*j,31,11,edge);rect(-32,-5+14*j,18,2,violet);
        }
        oval(10,-1,19,21,edge,ink,2.36);star(9,-1,14,t,violet);
        glow(9,-1,51,'#b64cffa2');
      });
    });
  }
  function burst(x,y,k,age){
    // Separate the shock front, hot centre, rising ash and ground roll.
    // Sizes vary continuously, with no full-frame white strobe.
    if(k<=0)return;
    at(x,y,k,0,()=>{
      const h=step(age,0,4.51);
      for(let j=0;j<3;j++){
        const r=280+76*j+74*age;
        oval(0,31,r,r*.211,null,'#fff197ae',4.67);
      }
      glow(0,-87,385,'#ff612ff0');
      for(let i=0;i<15;i++){
        const a=-PI*(.042+.906*rand(i+.73)),p=ray([0,0],202+179*rand(i+.89),a);
        poly([-31,0,...p,17,5],i%2?'#ff7833':'#ffd363');
      }
      for(let j=0;j<3;j++)for(let i=0;i<19;i++){
        const a=-PI*(i/19),u=rand(i+19*j);
        const x=(175-37*j)*cos(a);
        const y=(147-37*j)*sin(a)-82*h-31*u+50*j;
        const k=55+51*rand(i+38.6*j)+6*sin(age*3+i);
        const col=['#8c3656','#ff5e35','#ffa936'][j];
        oval(x,y,k,k*.93,col);
        oval(x,y+14,k*.86,k*.711,['#ff563c','#ffad36','#ffe768'][j]);
      }
      path('M-165 31 Q-94 2 -161 -99 Q-79 -70 -91 -167 L-15 -72 L7 -208 Q49 -57 89 -142 Q87 -44 169 -106 L106 -9 L163 69 L-159 88Z','#ffe87e');
      glow(0,-66,142,'#fffee6ed');
    });
  }
  function embers(){
    for(let i=0;i<86;i++){
      const x=loop(677*rand(i)+t*33*sin(i*32),660)-12;
      const y=loop(470*rand(i*6.32)-t*(34+27*rand(i)),390)-12;
      oval(x,y,1+rand(2*i),2+1.7*rand(i),i%3?sand:'#ff6728',null,0,t+i);
    }
  }
  function smoke(v){
    for(let i=0;i<19;i++){
      const x=i*47-126+33*cos(t*.92+i),y=337+24*v-62*rand(2*i);
      const r=22+47*rand(i-.382);
      oval(x,y,r,r,fade(y-r,y+22,'#834260','#312747'));
      oval(x,y+22,r*.86,r*.873,'#342544');
    }
  }
  function impact(u,v){
    city(0,.857);giant(558,312,1.22,1);courier(198,287,1.404,{strike:1});
    seal(308,191,.643+v*.64,2.96*t,mint);
    seal(363,191,.432+v*1.21,-2.44*t,violet);
    const k=step(u,0,3.834);
    glow(330,188,88+172*k,'#fee08cca');star(325,185,25+59*k,t);
    for(let j=0;j<26;j++){
      const a=j*2.44,p=loop(u*1.178+rand(j));
      line(ray([330,191],p*257,a),ray([330,191],p*310,a),1.68,j%2?sand:cyan);
    }
    burst(326,204,step(u,4.09,5.721),.16);
  }
  const play=reel('crossing',[
    [0,(u,v)=>{
      city(33*v);
      const x=83+134*step(u,-.77,4.8);
      courier(x,295+2.1*cos(t*7),1.14,{run:.449*(1-step(u,2.8,4.44))});
      const k=step(u,1.928,5.882);
      seal(462,114,k*1.43,t*.43,violet);
      alpha(k,()=>giant(513,495-205*k,.937));
    }],
    [6,(u,v)=>{
      city(36,.4);
      const q=step(u,.35,3.116);
      giant(482-18*q,355,1.327,0,q);
      courier(142,312,1.027,{guard:step(u,3.167,5.13)});
      glow(471,97,115,'#d670f15f');
    }],
    [12,(u,v)=>{
      city(72*v);
      const k=step(u,.24,1.367),dodge=pulse(u,.476,1.35,2.12,3.02);
      giant(543,317,1.21,k,1-k);
      courier(204-133*dodge+62*step(u,2.34,5.683),288-64*sin(PI*dodge),1.163,{run:1,up:dodge,guard:step(u,4.52,5.69)});
      if(k===1){
        const n=step(u,1.169,3.843);
        for(let i=1;i<27;i++){
          const x=336+427*(rand(i)-.54)*n,y=263-166*sin(PI*n)*rand(i)+98*n;
          at(x,y,.7+rand(i),i+t*4,()=>poly([0,-6,11,-1,1,7,-4,1],dark));
        }
      }
    }],
    [18,(u,v)=>{
      city(70,.52);
      const k=pulse(u,.614,1.857,4.154,5.657);
      giant(811-122*k,327,1.81,1);
      courier(198-86*k,302,2.324,{guard:1,squint:k,close:true});
      seal(361-91*k,191,1.027,t*1.73,mint);mote(t,42,cyan,65);
      star(448-104*k,201,12+5*cos(t*12),t);
      glow(366,183,136,'#a761ff72');
    }],
    [24,(u,v)=>{
      city(-122*v,.27);giant(525,328,1.324,1-v);
      const f=step(u,1.143,5.836);
      courier(83+256*f,305-128*sin(f*2.48),1.42,{up:f,run:1-f,aim:.562*sin(f*PI),strike:step(f,.475,.998)});
      const a=step(u,2.84,5.894);
      alpha(a,()=>{glow(393,148,85,'#88ffd994');seal(395,155,.76*a,4*t,mint)});
    }],
    [30,impact],
    [35,(u,v)=>{
      city(0,1);
      burst(320,216,.68+.681*step(u,0,1.276),u);
      alpha(step(u,2.134,5.79),()=>rect(0,0,640,360,fade(0,360,'#27213c','#cb5352','#e88544')));
      embers();smoke(v);
    }],
    [41,(u,v)=>{
      city(0,.5);
      alpha(1-step(u,0,4.84),()=>rect(0,0,640,360,fade(0,360,'#27213c','#cb5352','#e88544')));
      at(477,262,1.19,.367,()=>helm(0));smoke(v);
      courier(220+55*v,318,1.627,{relief:step(u,1.714,3.663),squint:pulse(u,.16,.52,1.65,2.13)});
      embers();
    }]
  ]);
  return time=>{t=time;play(t)};
};
