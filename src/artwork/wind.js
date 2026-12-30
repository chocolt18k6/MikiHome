'use strict';
Apt.keyArt.frost=k=>{
  const {paper,path,rect,rule,dot,text,track,down,star,profile,random,meta,credits}=k;
  const ice='#dbe8ef',snow='#fcfcf0',winter='#33577a',blue='#527e9e',red='#b62e43';
  paper('#7494af','#d8e7ea','#fff3d9');
  dot(283,411,274,'#ffefd6');
  // Roof lines under the snow seen from a hill.
  for(let j=0;j<3;j++)for(let i=-1;i<7;i++){
    const x=146*i+random()*67,y=500+j*66+random()*35;
    const wall=['#a3b8c7','#819ab3','#637da1'][j];
    rect(x,y,98,79,wall);rect(x+85,y-50,9,58,wall);
    for(let w=0;w<3;w++)rect(x+14+21*w,y+8,12,23,w===2?'#ffd8a1':'#6e87a1');
    path('M'+(x-14)+' '+y+'l60 -50l69 46Z',snow,wall,1);
  }
  path('M0 744Q110 671 277 718Q575 658 700 742V990H0Z',snow);
  for(let i=0;i<113;i++){
    const x=random()*700,y=606+246*random();
    if(i%3===1)rule(x,y,x+4,y-42,'#6291b388',1.2);
    dot(x,y,1+random()*7,'#6a8cac49',1.3);
  }
  // A short bob and wide scarf. The negative space on the left belongs
  // to the sound of the snow, with one red mitten on the railing.
  path('M279 730Q306 575 390 487L612 450Q715 563 757 899L436 921Z',winter);
  profile(468,325,1.098,-.104,[winter,blue,'#fff5e1','#cb876e','#a5cee0','#69a4c1'],false,true,true);
  path('M292 451Q409 484 536 440L649 460Q649 538 525 584L397 602Q311 547 292 451Z',red);
  path('M315 471Q423 517 579 456L544 508Q473 556 343 522ZM569 556Q639 514 690 554L712 675Q640 653 578 597Z','#d74c55');
  path('M331 508Q468 585 613 481M343 524Q469 599 624 497',null,'#ffba95',3);
  path('M478 572Q534 528 633 520L677 781L557 893L499 662L409 614Z',blue);
  path('M540 596L629 526L568 663L655 690L533 885Z','#709cba');
  rule(0,701,415,701,winter,13);rule(0,694,393,694,ice,7);
  path('M226 699C211 667 238 638 261 656Q285 646 291 682L315 697L297 728L262 707Q241 731 226 699Z',red);
  path('M274 707L305 677Q426 719 493 648L591 767L486 872L321 790Z',winter);
  rule(289,721,318,689,ice,5);dot(340,732,6,'#fff4cc');dot(361,741,6,'#fff4cc');
  path('M0 869Q259 891 484 850Q613 826 703 853V990H0Z',snow);
  for(let i=0;i<181;i++){
    const x=random()*700,y=random()*888;
    if(x>265&&x<398&&y>276&&y<454)continue;
    dot(x,y,random()**4*9+1,random()<.6?'#ffffffdf':'#f6fdfda1');
  }
  down(meta.title,119,126,73,'#153a5a',86,k.serif,500);
  down(meta.copy,207,99,17,winter,22);
  track(meta.en,207,52,13,16,snow,k.roman,500);
  star(122,467,12,red,.28);
  text('劇場長編アニメーション',70,864,13,winter,k.sans,500,'left');
  credits(939,winter,red);
};

// A green courier and a high street full of copper roofs.
Apt.keyArt.broom=k=>{
  const {at,paper,path,rect,rule,dot,track,text,down,cloud,star,random,meta}=k;
  const teal='#123f45',sea='#228374',sky='#95ddba',white='#fff7cb',gold='#f9b83d',poppy='#d65237';
  paper('#3aa89a',sky,'#fff4c9');
  dot(346,397,233,'#ffef9b');
  cloud(461,488,1.86,white,'#f5d589');cloud(6,433,1.2,white,'#efd999');
  cloud(621,262,.85,white,'#c1e8bc');cloud(-173,290,.8,white,'#e9eda9');
  function house(x,y,w,col,roof){
    rect(x,y,w,330,col);
    path('M'+(x-5)+' '+y+'l'+(w*.44)+' '+(-w*.72)+'l'+(w*.65)+' '+(.72*w)+'Z',roof);
    rect(x+.71*w,y-.61*w,.1*w,w*.38,roof);
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){
      const u=x+w*(.126+i*.282),v=y+w*(.176+j*.32);
      rect(u,v,.11*w,.168*w,teal);dot(u+.055*w,v,.055*w,teal);
      rule(u,v+.03*w,u+.11*w,v+.03*w,col,1.8);
    }
  }
  at(0,720,1,-.09,()=>{
    for(let q=0;q<2;q++)for(let x=-70;x<760;x+=68){
      house(x,140*q+random()*90,72,q?'#d9944b':'#edf0ab',q?'#a14a34':'#629472');
    }
    house(495,-3,80,white,teal);house(67,65,132,'#cf7044',teal);
    house(392,94,116,white,poppy);house(631,-49,114,'#efaa55',poppy);
    rect(227,21,87,374,white);rect(275,21,39,371,'#d3af60');
    path('M210 20L272 -136L330 20Z',sea);rule(272,-109,272,-162,teal,4);
    path('M273 -162L313 -147L273 -137Z',poppy);dot(270,67,32,teal);dot(270,67,26,white);
    rule(270,67,270,46,teal,3);rule(270,67,287,76,teal,3);
    for(let i=0;i<4;i++)rect(237+19*i,141,9,112,teal);
  });
  // A witch on mail duty. A rolled map and parcel are strapped to her
  // broom, with a small flock of folded envelopes in her wake.
  at(381,426,.914,-.202,()=>{
    rule(-221,94,214,46,teal,11);
    path('M-183 78Q-263 36 -333 89L-299 91L-352 132Q-296 118 -258 144L-182 111Z',teal);
    for(let i=0;i<4;i++)rule(-264,84+i*12,-198,88+i*6,sea,4);
    rule(-199,74,-191,114,gold,9);rule(-188,75,-180,109,poppy,4);
    path('M-124 59Q-86 10 -64 -12Q-33 -58 6 -66L51 -42L70 -12L26 5L13 40L143 69L78 142L34 190L22 172L69 92L-28 92L-111 75L-152 101Z',teal);
    path('M17 85L7 145L-65 201L-38 206L36 157L55 96Z M44 -50Q85 -20 118 35L169 39L167 55L99 55L41 11Z',teal);
    path('M-6 -59L-18 -97Q-41 -164 38 -145Q70 -125 64 -101L75 -85L61 -87L52 -65L23 -68L24 -44Z',teal);
    path('M54 -104L66 -93L73 -85L59 -84L52 -67L32 -82Z','#ffc885');
    path('M-18 -108Q-70 -117 -88 -89Q-116 -64 -135 -96Q-124 -34 -78 -61Q-97 -40 -131 -42Q-43 -11 -4 -78Z',teal);
    path('M-25 -137Q-42 -216 -110 -174L-79 -233Q8 -262 52 -121Q123 -103 115 -79L-113 -140Z',teal);
    path('M-43 -170L38 -143L46 -125L-32 -149Z',poppy);
    path('M-22 -60L44 -48L33 -28L-22 -41Q-105 -1 -164 -41Q-112 -13 -60 -53Z',poppy);
    path('M20 31Q-24 60 -96 45L-30 -15Z',sea);
    rect(-150,10,97,70,'#a43b28');rect(-156,19,105,19,poppy);
    rule(-103,12,-103,76,gold,7);star(-103,28,13,white);
    dot(25,-139,13,gold);star(25,-139,10,teal);
  });
  for(let i=0;i<7;i++)at(18+random()*194,420+random()*179,.32+.59*random(),random()*1.4-.6,()=>{
    rect(-30,-18,60,36,white);path('M-30 -18L0 3L30 -18',null,poppy,2);dot(0,2,4,poppy);
  });
  text('劇場アニメーション',347,38,14,white,k.sans,600);
  track(meta.title,350,115,96,114,teal,k.sans,900);
  track(meta.en,350,199,14,18,teal);
  down(meta.copy,639,249,18,teal,22);
  dot(131,854,94,teal);dot(131,854,86,gold);dot(131,854,83,teal);
  text('5.4',130,842,64,white,k.roman,700);
  text('全国公開',131,898,17,gold,k.sans,600);
  rect(326,939,355,34,teal);
  text('M I K I   H O M E     /     魔法郵便局　製作部',504,956,12,white,k.sans,500);
};

Apt.keyArt.run=k=>{
  const {at,paper,path,rect,rule,dot,track,text,meta,random,credits}=k;
  const ink='#1f2133',scarlet='#e63227',lemon='#ffcf38',white='#fff4ce';
  paper(lemon);
  dot(399,467,289,white);
  path('M-19 845L738 457V1010H-9Z',scarlet);
  for(let i=0;i<76;i++){
    const x=700*random(),y=171+random()*566,w=42+random()*459;
    rule(x,y,x-w,y+.32*w,i%3?scarlet:ink,.3+random()**5*3.2);
  }
  for(let j=0;j<4;j++)rule(-90,851+j*65,714,489+j*34,white,2.2);
  function runner(x,y,s,col,top,trim,number){
    at(x,y,s,-.06,()=>{
      // Hip, forward knee, trailing foot, two oppositely driven arms.
      path('M-21 -26L100 -24Q142 -30 137 9L104 128L135 154L127 168L75 145L81 108L94 23L-11 35Z',col);
      path('M13 13L-98 118L-228 129L-256 153L-269 148L-249 87L-236 91L-230 103L-117 81L-55 -4Z',col);
      path('M-15 -14L82 -6L65 37L15 45L-42 87L-89 53L-37 -12Z',top);
      path('M-40 -4L-82 59L-66 70L-20 19L10 15Z',trim);
      path('M62 -149Q-3 -143 -67 -124L-99 -44L-119 -34L-115 -14L-86 -18L-50 -103L14 -102Z',col);
      path('M60 -154L104 -125L76 -59L18 -13L-58 0L-30 -67L19 -136Z',col);
      path('M19 -141L61 -152L75 -134Q25 -126 52 -87L81 -82L67 -57L8 -7L-55 -7L-43 -44Z',top);
      path('M4 -122L-35 -33L-26 -31L18 -125ZM51 -76L32 -39L6 -28L33 -80Z',trim);
      path('M60 -130L108 -72L176 -153L197 -151L207 -170L180 -184L156 -161L110 -118L81 -151Z',col);
      path('M48 -148L81 -175Q64 -206 96 -229Q139 -256 169 -211L161 -185L165 -171L155 -174L143 -150L116 -159L82 -124Z',col);
      path('M137 -190L161 -193L166 -210L177 -210Q155 -255 114 -241Q63 -246 51 -205L85 -222L64 -189L81 -194L75 -180L96 -192L106 -202L123 -181Z',col);
      path('M112 -224L160 -209L164 -194L106 -208Q55 -218 24 -189Q-43 -171 -86 -243Q-32 -200 17 -211Q68 -240 112 -224Z',top);
      rule(66,-149,85,-140,trim,5);rule(-245,112,-249,129,trim,4);rule(82,142,105,154,trim,4);
      text(number,26,-65,24,trim,k.latin,900);
    });
  }
  runner(119,541,.75,'#893733','#cf472a',white,'6');
  runner(361,545,1.375,ink,scarlet,white,'4');
  path('M0 534Q189 565 355 464Q579 358 700 348L700 369Q583 380 366 490Q168 589 0 571Z','#fff6ddc9');
  at(355,125,1,-.104,()=>{
    k.c.transform(1,0,-.19,1,0,0);
    track(meta.title,0,0,98,103,ink,k.sans,900);
    track(meta.en,-142,79,15,16,ink,k.latin,900);
  });
  text(meta.copy,350,826,21,white,k.sans,700,'right');
  text('6.30',631,824,88,lemon,k.latin,900,'right');
  text('劇 場 公 開',628,870,15,white,k.sans,700,'right');
  rect(0,902,700,95,ink);
  track('M I K I H O M E',155,947,18,12,lemon);
  text('劇場アニメーション「光速よりも」製作委員会',649,947,15,white,k.sans,500,'right');
};
