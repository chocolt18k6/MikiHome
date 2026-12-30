'use strict';
// Summer mail. The warm postbox and the red scarf pick up the single
// scarlet letter in the title.
Apt.keyArt.sea=k=>{
  const {at,paper,path,rect,rule,dot,wash,track,text,down,cloud,fade,walker,random,meta,credits}=k;
  const ink='#163549',white='#fffbea',red='#df493e';
  paper('#3a9daf','#9cdfd1','#fde6bb');
  cloud(600,399,2.79,white,'#f7e4b6');
  cloud(-27,496,1.58,'#fff8df','#f3deb6');
  cloud(351,552,1.26,white,'#fbdaae');
  cloud(17,224,.48,'#e1f4de','#e1f4de');
  rect(0,569,700,238,wash(568,780,'#2fa8b3','#3a777e'));
  path('M0 504L77 489L123 506L211 549L299 556L356 579L0 579Z M700 503L637 521L603 546L549 565L482 573L449 580H700Z','#64969a');
  for(let i=0;i<165;i++)rect(random()*700,587+random()*135,1+random()*32,1+random()*1.8,'#a8e6cc');
  for(let i=0;i<51;i++)rect(342+random()*117,580+random()*143,5+random()*22,1+random()*2.4,white);
  for(const [x,y,s] of [[208,315,1],[296,290,.55],[238,391,.48],[540,226,.48]])
    at(x,y,s,0,()=>path('M-39 -6Q-24 -19 0 -5Q18 -21 43 -14Q18 -12 1 2Q-21 -10 -39 -6Z',ink));
  // A two-car seaside electric railway high above the water.
  at(-72,608,1,-.04,()=>{
    for(let j=0;j<2;j++)at(j*246,0,1,0,()=>{
      rect(0,0,239,75,'#fcdb9e');rect(0,54,239,13,'#ba5342');
      rect(0,5,239,3,'#ae7459');rect(-1,-4,241,6,ink);
      for(let i=0;i<10;i++){
        const x=7+23*i;
        if(i===1||i===8){rect(x-1,6,23,65,'#83a5a4');rect(x+10,6,1,64,ink)}
        rect(x,14,18,27,'#255269');rect(x+1,16,12,14,'#85c9ba');
        if(i%3===0)dot(x+12,28,4,ink,6);
      }
      for(const x of [42,204])dot(x,75,11,ink);
      path('M42 -4L59 -24L80 -6M52 -24H76',null,ink,3);
    });
    rect(-2,80,477,12,ink);rect(0,98,463,3,ink);
  });
  path('M0 788Q120 771 283 784L700 754V990H0Z',ink);
  for(let i=-1;i<8;i++)rule(48+102*i,735,48+102*i,806,ink,6);
  rule(0,737,700,714,ink,6);rule(0,752,700,729,ink,2);
  path('M579 780L594 320L601 318L596 782Z',ink);
  rule(550,356,647,352,ink,6);rule(572,352,573,331,ink,6);
  path('M573 333Q313 519 -8 505M598 340Q482 489 -11 535M598 344L721 267',null,ink,2.3);
  rule(150,446,150,682,ink,5);rule(123,458,176,458,ink,4);
  at(506,763,1,0,()=>{
    rect(-13,-37,23,38,ink);rect(-24,-119,47,91,red);
    rect(-25,-126,49,11,'#b84739');rect(-28,-129,56,5,ink);
    rect(-15,-107,29,5,ink);rect(-12,-71,22,13,white);
    text('〒',0,-86,17,white,k.sans,800);
  });
  walker(421,772,1.18,ink,white,red);
  at(479,646,1,-.3,()=>{
    rect(-11,-8,22,16,white);path('M-11 -8L0 0 11 -8',null,red,1.6);
  });
  for(let i=0;i<112;i++){
    const x=random()*700;
    if(x>294&&x<521)continue;
    const h=22+random()*73;
    rule(x,802,x+random()*34-17,800-h,ink,4);
    dot(x,800-h*.8,2.8,random()<.48?'#f1bd55':'#598671',6,.5);
  }
  text('劇場アニメーション',75,64,15,white,k.sans,500,'left');
  [...meta.title].forEach((ch,i)=>text(ch,130+i*81,137,i===2?63:74,i===2?red:white,k.serif,700));
  track(meta.en,330,209,13,13.7,ink);
  down(meta.copy,652,58,18,ink,22);
  text('手紙のゆくえを、ふたりはまだ知らない。',350,865,21,'#f6dca8',k.serif,500);
  credits(945,'#c4dfd6','#ffa579');
};

// A glowing crossing of two worlds. The whale has no hard outline in
// front of the moon. Its flukes disappear into the first constellation.
Apt.keyArt.blue=k=>{
  const {at,paper,path,rect,rule,dot,wash,track,text,down,star,stars,skyline,walker,random,meta,credits,halo}=k;
  const white='#fffce4',aqua='#89faec',night='#10183b';
  paper('#0c1232','#233172','#377fb1','#8ee8d8');
  dot(310,377,368,halo(310,377,367,'#59d5f5','#3568c833','#3954e700'));
  stars(470,665,'#c5f5ff');
  dot(284,382,208,wash(164,604,'#fff9dc','#9fe4e0'));
  for(let i=0;i<17;i++){
    const r=150+42*random(),a=random()*6.28;
    dot(284+Math.cos(a)*r,382+Math.sin(a)*r,5+random()*9,'#7097b11c');
  }
  at(344,364,1,-.219,()=>{
    path('M-388 -6C-318 -21 -355 -117 -149 -99C-66 -95 66 -14 157 -19Q211 -22 257 -58Q205 -66 205 -157Q229 -145 263 -131Q301 -120 309 -92Q353 -118 421 -69Q351 -68 286 -35C195 66 126 55 46 45C-60 63 -99 141 -274 103Q-349 81 -388 -6Z',night);
    path('M-341 57Q-238 103 -90 24Q-50 12 14 45C-127 85 -110 148 -274 103Z','#364289');
    path('M-90 13Q-13 36 86 141Q-27 135 -126 47Z',night);
    path('M49 45Q141 50 176 18Q133 75 48 47ZM-378 -29Q-348 -102 -211 -98L-149 -92Q-336 -85 -378 -29Z','#4eb8cb');
    path('M-201 42Q-242 63 -309 54M-152 44Q-216 84 -301 74M-121 51Q-190 95 -264 90M-106 62Q-153 98 -223 101',null,'#60a9c9',2.1);
    dot(-276,-4,4.1,aqua);dot(-275,-4,2.1,white);
    for(let i=0;i<68;i++){
      const x=-273+random()*361,y=-61+(x+273)*.176+random()*33;
      dot(x,y,random()*1.89+.32,'#656ebe');
    }
    star(-189,-43,13,white);star(-41,14,7,white);
  });
  for(let i=0;i<26;i++){
    const a=5.23+i*.24,x=363+342*Math.cos(a),y=402+244*Math.sin(a);
    if(y>385)at(x,y,.4+random()*.46,a+1.57,()=>{
      path('M-13 0Q-4 -9 11 -2L16 -6L16 6L11 2Q-4 9 -13 0',i%3?aqua:white);
    });
  }
  skyline(839,199,'#4a70a6','#aeedd6',39);
  skyline(900,216,'#223965','#67b1c3',52);
  skyline(945,212,night,'#f9bd77',62);
  rect(0,892,700,104,night);
  rect(101,788,248,19,night);rect(118,802,217,119,night);
  for(let i=0;i<7;i++)rule(117+i*36,731,117+i*36,798,night,3);
  rule(112,729,342,729,night,5);rule(112,739,342,739,night,2);
  walker(273,788,.622,night,white,'#fc8375');
  down(meta.title,588,456,74,white,82,k.serif,500);
  down(meta.copy,61,46,17,white,20.5);
  text('劇場版',576,71,18,white);
  track(meta.en,343,99,15,14.5,white,k.roman,500);
  star(590,390,13,aqua);star(558,775,11,aqua);star(608,819,4,white);
  credits(945,'#b5cfef',aqua);
};
Apt.keyArt.cello=k=>{
  const {at,paper,path,rect,rule,dot,track,text,down,gusts,petal,profile,random,meta,credits,fade}=k;
  const plum='#402740',pink='#df6d80',pale='#fff2de',rose='#f6beb5';
  paper('#fffcf0','#ffe8d6','#ef8891');
  dot(393,470,260,'#e8838e');
  for(let i=0;i<5;i++)rule(-35,167+i*22,736,96+i*22,'#eecaba',1.6);
  gusts(80,['#ffefe8','#fcacb1','#f099a7']);
  // Cellist caught in a pause. The instrument curves across the lower
  // half of the page while the bow sets a diagonal through the title.
  at(316,441,.935,.207,()=>{
    path('M-264 600L-254 321Q-222 195 -68 143L72 170Q212 226 227 371L265 610Z',plum);
    profile(-3,-34,1,0,[plum,'#603550','#ffe5d1','#e49986','#d57288','#622b5d'],true,false);
    path('M-134 141L-14 214L47 167L124 219L20 449L-41 252L-166 210Z',pale);
    path('M-39 239Q-131 168 -156 258Q-164 328 -30 269L-118 400L-53 380L0 275L62 352L58 268Q137 292 92 231Q72 205 -39 239Z','#ac304e');
    path('M-104 240L-30 247L-76 224Z M-17 253L72 241L38 260Z',pink);
  });
  // Cello belly, fingerboard and pegbox.
  at(492,787,.98,.251,()=>{
    path('M-113 144Q-195 99 -185 29Q-181 -33 -115 -65Q-61 -119 -118 -176Q-167 -229 -96 -267Q-68 -290 0 -280Q68 -290 96 -267Q167 -229 118 -176Q61 -119 115 -65Q181 -33 185 29Q195 99 113 144Z','#b05343',plum,7);
    path('M0 -274Q86 -282 113 -239Q143 -206 97 -157Q55 -112 113 -59Q194 22 153 87Q139 117 94 133L0 134Z','#d87654');
    path('M-13 -466L12 -466L32 -86L-32 -86Z',plum);
    for(const s of [-1,1]){
      path('M'+(81*s)+' -89 q'+(-53*s)+' 37 '+(-23*s)+' 61q'+(14*s)+' 19 '+(-12*s)+' 42',null,plum,6);
      for(let i=0;i<2;i++){
        rule(0,-433+23*i,s*28,-433+23*i,plum,6);dot(s*31,-433+i*23,8,plum,11);
      }
      for(let i=0;i<2;i++)rule(s*(3+4*i),-446,s*(6+12*i),103,'#f9c897',1.4);
    }
    rect(-42,14,84,6,pale);dot(0,-474,17,plum,23);dot(0,-477,9,'#884655');
  });
  rule(88,988,728,590,plum,8);rule(100,990,740,592,pale,4);
  rect(0,885,700,105,'#fff2e6');
  for(let i=0;i<29;i++)petal(random()*700,320+random()*625,3+random()*15,random()*6.28,['#fff6e8','#fbacb2','#ee6f85'][i%3]);
  down(meta.copy,654,43,18,plum,24);
  text('劇場アニメーション',58,55,15,plum,k.sans,500,'left');
  track(meta.title,284,133,80,94,'#9e284b',k.serif,600);
  track(meta.en,501,60,13,14,plum,k.roman,500);
  credits(937,plum,'#c63d61');
};
