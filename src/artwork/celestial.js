'use strict';
Apt.keyArt.rain=k=>{
  const {at,paper,path,rect,rule,dot,track,text,down,skyline,random,meta,credits,wash,halo,walker,fade}=k;
  const ink='#101933',pink='#ff5887',neon='#7bf4f2',white='#f7efdf',blue='#214069';
  paper('#171537','#4565a1','#ec7b89','#2d4472');
  dot(331,493,286,halo(331,493,286,'#ffc68e','#ff9c9077','#ec6c9200'));
  skyline(594,237,'#735879','#ffdcb4',44);
  skyline(612,206,blue,'#73b9da',61);
  for(const s of [-1,1])at(s<0?0:700,0,-s,0,()=>{
    rect(-12,0,107,710,ink);rect(72,s>0?101:247,90,450,blue);
    rect(157,307,41,346,ink);
    for(let i=0;i<18;i++){
      const h=90+31*i;
      rect(-22,h,103,11,i%3===1?blue:s>0?'#bb5376':'#3586a3');
      if(i>6)rect(104,h,43,15,i%3?ink:'#fdcf88');
    }
    for(let i=0;i<6;i++)rect(180,391+i*38,11,22,i%2?pink:blue);
    path('M-10 495L210 543L252 638L-10 731Z',ink);
    rule(-10,516,209,557,neon,7);rule(-10,530,214,566,pink,3);
    rule(0,617,219,596,pink,8);
  },1);
  for(const [x,y,w,h,c,txt] of [[106,187,51,228,pink,'夜間喫茶'],[640,256,65,233,neon,'流星ビル'],[529,351,27,127,pink,'シネマ']]){
    rect(x-w*.5-6,y-5,w+12,h+10,ink);rect(x-w*.5,y,w,h,c);rect(x-w*.5+4,y+4,w-8,h-8,ink);
    down(txt,x,y+h*.157,w*.61,c,h*.209,k.sans,600);
  }
  // Wet road. Painted trapezoids and broken reflections fan out toward
  // the viewer and frame the two people instead of cutting across them.
  path('M-39 733L285 586H420L746 709V993H-39Z',wash(594,991,'#7ca7c2','#345c8d','#172341'));
  for(let j=0;j<8;j++){
    const y=608+j*j*4.7;
    rect(0,y,700,1+j*1.7,j%3===0?'#b5faff88':'#b597c866');
  }
  for(let i=0;i<275;i++){
    const y=620+random()*304,side=i%2?1:-1;
    const x=334+side*(143+random()*54)*(1+(y-633)/298);
    rect(x-33,y,random()*94,1+random()*6,side>0?'#7cefeb77':'#fd518b99');
  }
  rule(8,881,146,759,ink,6);rule(568,735,688,805,ink,3);
  for(const j of [0,1]){
    const x=[303,400][j],s=j?1.21:1.04,y=720;
    fade(.38,()=>at(x,y,1,0,()=>walker(0,0,s,ink,blue,blue),-.91));
    if(!j)walker(x,y,s,ink,'#f5be9f',pink);
    else at(x,y,s,0,()=>{
      path('M-13 0L-14 -101L-23 -65L-47 -89L-43 -98L-27 -93L-22 -133L-8 -146Q-29 -165 -7 -182Q15 -192 18 -171Q22 -149 10 -146L26 -130L31 -54L21 -54L30 -3L11 -3L7 -73L-1 -1Z',ink);
      path('M-14 -146L-4 -139L-6 -123L-18 -129Z',neon);
    });
  }
  rule(354,444,354,623,ink,4);
  path('M155 520Q204 422 346 413Q503 412 557 521Q504 503 456 524Q402 503 353 525Q295 500 249 523Q203 499 155 520Z',pink);
  path('M155 520Q204 422 346 413Q267 439 249 523Q203 499 155 520ZM344 414Q448 443 456 524Q402 503 353 525Z','#cd365f');
  path('M155 519Q205 418 346 413Q501 413 557 522M346 413Q273 446 249 523M346 413L353 525',null,'#ffae98',3);
  rule(346,406,346,415,pink,5);
  for(let i=0;i<486;i++){
    const x=random()*700,y=random()*913;
    rule(x,y,x-4,y+random()*40,i%3?'#91e8fd5c':'#fffad886',random()*.9+.42);
  }
  rect(0,887,700,104,ink);
  track(meta.title,335,136,105,113,white,k.serif,500);
  track(meta.en,337,234,15,19,neon);
  text(meta.copy,350,827,22,white,k.serif,500);
  credits(943,white,pink);
};

// Pilot and small companion satellite, screened in lilac and warm orange.
Apt.keyArt.orbit=k=>{
  const {at,paper,path,rect,rule,dot,clip,text,track,down,star,stars,profile,wash,meta}=k;
  const space='#211e42',silver='#dcd2ea',purple='#6558a2',coral='#f65d48',amber='#ffc777',white='#fffbe8';
  paper('#170f32','#432972','#8777c4');
  stars(369,971,'#e7ceef');
  dot(625,675,204,wash(472,870,amber,coral));
  path('M688 95Q525 268 0 482L0 519Q434 352 688 95Z','#f2a6c4');
  path('M0 543Q427 380 668 134',null,amber,2.3);
  // Torso shell, seals and a little mission patch.
  path('M-57 926L49 646L232 556L397 619L480 745L521 1024L-66 1044Z',silver,space,9);
  path('M-12 679L76 559L139 548L232 677L42 929L-33 1024Z',coral,space,9);
  path('M291 568L468 611L515 722L429 796L419 929L366 759L243 741Z',space);
  path('M-25 849Q24 634 170 669Q332 682 326 979L-51 995Z',white,space,9);
  path('M-3 817L84 758L166 764L242 859L187 777L251 780L278 838L297 928L164 956L-22 935Z',silver);
  for(let i=0;i<6;i++)rule(369+18*i,705+i*4,386+i*18,673+i*4,purple,8);
  dot(133,853,75,space);dot(133,853,59,coral);dot(133,853,48,space);
  star(133,853,51,amber,.27);star(155,857,20,white,.27);
  // Pressure helmet and visor.
  dot(324,417,246,space);dot(324,417,235,white);
  dot(350,415,211,space);dot(350,415,203,wash(217,617,'#413968','#9673a8','#ea8894'));
  clip('M553 415a203 203 0 1 1 -406 0a203 203 0 1 1 406 0Z',()=>{
    at(330,425,.949,-.174,()=>{
      profile(0,0,.99,0,[space,purple,'#ffd39b','#ed7866','#e398a4','#ba5774'],false,true);
      path('M-194 117Q-238 -25 -120 -138Q-37 -207 47 -166Q-151 -174 -117 65L-42 172L-154 201Z',purple);
      path('M-153 82Q-52 129 127 168L77 300H-224Z',coral);
      path('M19 -27Q126 -43 152 73Q97 -11 61 13ZM30 -86Q78 -80 159 -3L108 -35L63 -40Z',space);
    });
    path('M275 204L581 491L599 395L347 194Z M123 312L317 220L295 259L142 346Z','#fff7fa19');
    path('M386 230Q514 259 539 384Q499 277 410 259Z','#fff6da9d');
    star(503,352,31,white);star(479,287,12,amber);
    path('M178 529Q326 446 566 519Q452 458 178 529Z','#fff6e538');
  });
  dot(149,435,93,space);dot(149,435,80,silver);dot(149,435,68,coral);dot(149,435,54,space);
  dot(149,435,34,purple);dot(149,435,22,space);dot(149,435,10,amber);
  for(const a of [-1,1])rect(136,423+a*60,22,19,space);
  path('M91 423Q20 550 163 689L141 711Q-48 539 76 395Z',purple,space,7);
  at(606,664,.9,.49,()=>{
    rule(-62,0,62,0,space,6);
    for(const j of [-1,1]){
      const x=46*j;
      rect(x-25,-27,50,54,space);
      for(let i=0;i<3;i++)rect(x-19+i*14,-21,11,41,purple);
    }
    rect(-17,-30,34,63,white);rect(-17,-24,34,9,coral);dot(0,12,10,space);dot(0,12,4,amber);
    rule(0,-27,0,-67,space,4);dot(0,-67,6,coral);
  });
  at(355,107,1,-.054,()=>{
    k.c.transform(1,0,-.13,1,0,0);
    track(meta.title,0,0,71,83,white,k.sans,900);
    track(meta.en,10,54,15,19,amber,k.latin,800);
  });
  down(meta.copy,645,148,18,white,20,k.sans,500);
  text('12.6',651,825,69,white,k.roman,700,'right');text('劇場公開',649,863,22,space,k.sans,800,'right');
  rect(0,941,700,49,space);track('M I K I H O M E    /    S P A C E    C I N E M A',350,965,13,12,white);
};

// Soda, citrus, clouds, and a pair of summer friends half the height of
// the cherry. A deliberately playful, sun-bleached print for the last film.
Apt.keyArt.soda=k=>{
  const {at,paper,path,rect,rule,dot,wash,clip,text,track,star,cloud,walker,fade,meta,random,credits}=k;
  const marine='#154b70',berry='#ee5260',lemon='#ffc54b',white='#fff7de';
  paper('#9ce5d8','#56b9cf','#f5e5a6');
  cloud(601,388,1.63,white,'#ebdcb9');cloud(-68,524,1.27,white,'#d4ebdb');
  for(let j=0;j<18;j++)rule(0,648+j*12,700,648+j*12,j%2?'#77cdc9':'#55b9c7',13);
  rect(0,765,700,227,white);
  dot(339,802,284,'#f8c878',27);dot(337,803,203,'#f4a563',17);
  // A striped straw, a lemon wheel and the glass.
  rule(374,534,531,218,white,22);
  for(let j=0;j<11;j++)rule(393+13*j,518-26*j,376+13*j,503-26*j,berry,9);
  at(235,445,1,.43,()=>{
    dot(0,0,127,lemon);dot(0,0,114,white);
    for(let i=0;i<9;i++)at(0,0,1,i*Math.PI*2/9,()=>{
      path('M7 3L105 3Q104 36 83 64Z',lemon);
      dot(41,14,8,white,3.2,.37);
    });
  });
  path('M175 427H541L488 712Q460 785 374 765L394 790L460 804H239L299 787L329 767Q235 768 218 703Z','#f8fce9ba',marine,5);
  const glass='M190 472L524 472L473 703Q422 778 271 728Q232 718 226 678Z';
  clip(glass,()=>{
    rect(163,447,419,347,wash(450,778,'#72ede5','#249dcc','#0b69ae'));
    for(let i=0;i<18;i++)at(230+random()*279,502+random()*184,26+random()*33,random()*2,()=>{
      path('M-.9 -.71L-.39 -1L.89 -.91L1 .4L.66 .96L-.82 1Z','#c7fff562','#a9f3f7',.035);
      path('M-.83 -.72L-.42 -.93L.62 -.85L-.19 -.64L-.6 -.05Z',white);
    });
    for(let j=0;j<143;j++)dot(200+random()*314,457+random()*279,random()**3*5+.9,'#f7ffedd1');
  });
  dot(358,453,178,marine,42);dot(358,449,174,white,41);
  dot(354,440,114,white,99);dot(390,445,115,white,45);dot(297,432,78,white,55);
  path('M251 465Q306 494 451 463Q379 500 259 478Z','#b9ebcf');
  // Red cherry against the sky.
  dot(351,332,48,berry);dot(337,314,11,white,5,-.67);
  path('M355 309Q352 246 386 211',null,marine,6);
  path('M365 254Q306 252 298 213Q343 210 365 254Z',marine);
  walker(227,448,.57,marine,white,berry);
  walker(452,439,.63,marine,white,lemon,true);
  path('M252 521L263 665L286 687L282 543Z M467 545L450 636L463 615L480 526Z','#ffffffbd');
  for(let i=0;i<49;i++){
    const x=random()*691,y=227+random()*472;
    if(x>115&&x<533)continue;
    if(i%3)dot(x,y,2+random()*6,'#fffbda96');else star(x,y,6+random()*11,white,.237);
  }
  text('夏の長編アニメーション',350,47,18,marine,k.sans,600);
  at(355,128,1,-.083,()=>{
    k.c.transform(1,0,-.18,1,0,0);
    for(const [x,y,col] of [[5,7,marine],[0,0,white]])track(meta.title,x,y,92,111,col,k.sans,900);
  });
  text('S O D A    D A Y S',172,233,17,marine,k.latin,800);
  text(meta.copy,350,872,24,berry,k.sans,700);
  credits(942,marine,berry);
};
