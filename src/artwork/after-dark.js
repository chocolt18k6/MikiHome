'use strict';
Apt.keyArt.axis=k=>{
  const {at,path,paper,rect,dot,rule,star,text,track,down,random,stars,credits,meta}=k;
  const black='#15172d',blue='#344068',steel='#9fbbcd',white='#fff2d7',
    flint='#667896',red='#f13e27',oxide='#ab2022',flash='#6cfff6';
  paper('#141532','#202544','#164365');
  stars(198,789,'#83a1c2');
  dot(440,357,272,red);
  path('M-8 639Q261 115 759 107Q277 110 -8 603Z',white);
  for(let i=0;i<66;i++){
    const x=random()*732,y=88+random()*654,len=6+random()**6*143;
    rule(x,y,x-len,y+.45*len,i%3?steel:white,.61+random()*1.9);
  }
  at(362,396,1.1,-.24,()=>{
    // The pilot slot is cut into a deep, angled visor. Offset jaw
    // plates and a very large shoulder shield break up the silhouette.
    path('M-390 -169L-183 -99L-172 -264L-116 -298L-88 -153L70 -183L138 -141L182 -19L139 80L91 115L-3 180L-226 115Z',black);
    path('M-166 -268L-124 -290L-101 -125L-156 -76L-163 -121Z',flint);
    path('M-140 -243L-127 -250L-119 -181L-133 -163Z',flash);
    path('M-113 -88L-90 -153L-5 -173L70 -183L146 -133L171 -54L86 -62L13 -37Z',white);
    path('M-96 -138L-118 -72L-49 -53L9 -38L-14 -122L70 -183L-6 -172Z',steel);
    path('M-86 -134L-43 -145L-25 -81L-75 -92Z M84 -165L128 -137L142 -96L114 -97Z',red);
    path('M28 -161L81 -99L189 -90L169 -61L83 -58L20 -74Z',black);
    path('M36 -149L80 -94L70 -65L48 -76Z',flint);
    path('M-101 -10L-41 -57L103 -37L172 -54L155 -5L57 17L-1 1L-67 59Z','#070d21');
    path('M-23 -31L86 -25L169 -44L153 -21L80 -3L38 -8Z',flash);
    path('M7 -25L121 -27L71 -14Z M85 -26L283 -80L141 -31Z',white);
    star(124,-29,19,white);
    path('M-67 50L-17 6L43 28L155 4L137 51L84 120L-5 149L-52 108Z',flint);
    path('M44 33L158 1L141 54L85 121L57 109L76 56Z',white);
    path('M89 65L140 40L112 91L89 107L71 89Z',red);
    for(let i=0;i<4;i++)rule(-10+i*12,49+i*2,5+i*12,93+i*2,black,5);
    dot(-104,-4,66,black);dot(-104,-4,53,flint);dot(-104,-4,39,steel);dot(-104,-4,29,blue);
    dot(-104,-4,16,black);dot(-104,-4,8,flash);
    path('M-74 126L3 144L133 111L161 182L210 403L-298 428Z',black);
    path('M-68 139L-8 164L120 137L143 181L-7 233L-71 198Z',oxide);
    path('M-52 142L-8 158L133 122L136 143L-7 187L-61 158Z',red);
    path('M-334 144L-207 29L-93 68L-6 186L-122 341L-455 307Z',black);
    path('M-364 146L-214 43L-96 75L-39 168L-167 261L-359 236Z',red);
    path('M-179 46L-74 146L-40 169L-99 75Z M-355 160L-192 163L-123 219L-169 266L-382 237Z',oxide);
    path('M-315 132L-211 62L-138 141Z M-36 190L11 212L-44 286L-103 265Z',white);
    path('M189 112L335 15L407 129L217 304L98 250Z',blue);
    path('M194 124L337 35L376 90L216 227L126 232Z',steel);
    path('M212 120L297 66L230 137L177 149Z',white);
    text('07',-191,185,41,white,k.latin,900);
    for(let i=0;i<7;i++)rule(184+13*i,187-8*i,192+13*i,192-8*i,black,5);
  });
  path('M0 770L700 578V994H0Z',black);
  path('M-10 754L681 572L725 548L715 588L-8 782Z',red);
  down(meta.copy,645,46,18,white,23,k.sans,700);
  text('劇場版',54,62,19,white,k.sans,700,'left');
  text('PROJECT    /    07',54,91,13,flash,k.latin,700,'left');
  canted();
  function canted(){
    at(349,780,1,-.113,()=>{
      k.c.transform(1,0,-.17,1,0,0);
      text('紅蓮',-163,4,133,white,k.sans,900);
      text('の',-7,2,65,red,k.serif,900);
      text('軌道',158,4,133,white,k.sans,900);
      track(meta.en,0,99,17,29,flash,k.latin,900);
    });
  }
  credits(946,steel,white);
};

// Late-night café, black cat in a glowing window.
Apt.keyArt.cafe=k=>{
  const {at,paper,path,rect,rule,dot,wash,clip,text,track,star,stars,skyline,meta,credits,random}=k;
  const ink='#24223a',brown='#71373a',gold='#f4b957',cream='#ffe6a7',milk='#fff6d6';
  paper('#472737','#872f35','#c85b38');
  for(let i=0;i<47;i++)rect(i*16,0,1.4,990,'#38152344');
  const arch='M71 720L71 415A279 279 0 0 1 629 415L629 720Z';
  clip(arch,()=>{
    rect(30,49,650,704,wash(129,671,'#272449','#515481','#d48668'));
    stars(141,645,milk);
    dot(473,307,75,cream);dot(449,282,73,'#393659');
    skyline(689,219,'#454464',cream,77);
    skyline(750,157,'#2a2544','#ffa84a',81);
    for(const x of [200,553])rect(x,150,9,604,ink);
    rect(60,386,600,9,ink);
    path('M0 226Q111 443 393 387T740 326',null,ink,3);
    for(let j=0;j<63;j++)rule(random()*700,310+j*7,6+random()*700,310+j*7,'#f4c78c14',.8);
    // Hanging shade and warm pool of light.
    rule(299,110,299,244,ink,5);rect(284,233,30,47,ink);
    dot(299,301,44,cream);
    path('M208 317Q223 246 299 239Q375 246 390 317Z',ink);
    rule(208,317,390,317,gold,5);
    path('M209 324L383 324L632 734L-70 734Z','#fecc7523');
  });
  path(arch,null,gold,6);
  path('M56 722V414A294 294 0 0 1 644 414V722',null,'#fea85b',1.5);
  rect(0,727,700,85,brown);rect(0,722,700,9,gold);rect(0,732,700,34,'#eb9351');
  dot(368,744,270,'#703d39',19);
  // Cat, curled tail and bell.
  path('M271 704Q206 642 294 547Q266 518 279 470L284 408L338 450Q364 442 394 451L451 413L449 489Q469 554 422 577Q473 616 456 698Q471 709 450 729H281Q253 722 271 704Z',ink);
  path('M408 717Q511 698 568 636Q617 566 576 532Q540 501 510 544Q504 564 521 578Q537 588 552 565Q571 566 561 604Q542 668 406 677Z',ink);
  path('M291 431L322 462L293 469Z M438 440L408 467L437 474Z','#ba674b');
  for(const s of [-1,1]){
    dot(365+39*s,504,17,gold,24,.18*s);dot(366+39*s,505,6,ink,21);
    dot(370+39*s,494,3,milk);
    for(const i of [-1,0,1])rule(365+64*s,538+i*6,365+115*s,537+16*i,cream,1.8);
    path('M365 531q'+(14*s)+' 19 '+(23*s)+' 4',null,cream,2.1);
    dot(358+32*s,710,25,'#323047',16);
  }
  path('M357 525H373L365 534Z',cream);
  path('M310 573Q366 590 417 575L413 591Q353 605 312 587Z','#dc543c');
  dot(365,597,13,gold);rect(362,598,6,11,brown);
  // Coffee and saucer. Fine lines give the steam room to disappear.
  at(149,723,.92,0,()=>{
    dot(0,0,104,cream,13);dot(0,-3,72,'#e5aa63',8);
    path('M63 -79C141 -118 145 -17 55 -35',null,milk,12);
    path('M-79 -92Q-77 -7 -30 -5H31Q75 -12 80 -92Z',milk);
    dot(0,-92,80,cream,18);dot(0,-91,72,brown,13);
    path('M-21 -118C-85 -175 56 -184 3 -258M12 -120Q-17 -145 23 -179Q48 -198 34 -230',null,'#ffeed6c4',4);
    star(0,-47,21,brown,.26);
  });
  rect(0,817,700,175,ink);
  text(meta.copy,350,863,24,cream,k.serif,500);
  track(meta.title,350,61,50,60,cream,k.serif,600);
  track(meta.en,350,110,11,13,gold,k.roman,500);
  credits(942,cream,gold);
};

// A path of lanterns leading to the other shore.
Apt.keyArt.lantern=k=>{
  const {at,paper,path,rect,rule,dot,wash,halo,text,track,down,star,stars,meta,credits,random}=k;
  const night='#191735',berry='#60223c',red='#c84034',cream='#ffdda1',light='#fff4c3';
  paper('#23193d','#74375c','#f67843','#fcc454','#362044');
  stars(192,481,'#edbfa4');
  dot(356,468,169,wash(295,632,'#ffedb7','#ff8c48'));
  for(let j=0;j<4;j++){
    const y=485+j*53;
    path('M-10 '+y+' Q93 '+(y-91-j*26)+' 253 '+(y+22)+'T730 '+(y-51-j*37)+'V889H0Z',
      ['#bd4646','#98354a','#652346','#351c3a'][j]);
  }
  function torii(x,y,s){
    at(x,y,s,0,()=>{
      for(const t of [-1,1]){
        path('M'+(132*t)+' 0 l'+(-15*t)+' -266 h'+(28*t)+' l'+(12*t)+' 266Z',red);
        rule(t*134,-224,t*146,0,berry,8);
        rect(t*143-16,-32,32,37,night);
      }
      rect(-179,-224,358,19,red);rect(-26,-251,52,33,berry);
      path('M-206 -285Q0 -252 206 -285L195 -251Q0 -226 -195 -251Z',red);
      path('M-226 -295Q0 -267 226 -295L213 -275Q0 -245 -213 -275Z',night);
      rule(-174,-221,174,-221,'#ed8052',3);
    });
  }
  rect(0,589,700,328,wash(586,926,'#bd4351','#311b3a',night));
  for(let i=0;i<142;i++){
    const y=590+random()*237;
    rect(323+(random()-.488)*(y-441),y,random()*68+.5,random()*3.4+.7,i%3===0?'#f7945c':'#ef535491');
  }
  torii(351,638,.87);
  path('M0 148Q12 303 155 424Q97 294 134 158Q78 393 212 492Q157 512 89 444L121 589L10 838L-5 833Z',night);
  for(let i=0;i<126;i++){
    const x=random()<.5?random()*138:700-random()*104,y=181+random()*487;
    dot(x,y,8+random()*40,i%3?night:'#311f3d',12+random()*23);
  }
  for(const s of [-1,1]){
    path('M'+(350+s*133)+' 614l'+(s*230)+' -17v348H'+(350+s*96)+'Z',night);
    for(let i=0;i<8;i++){
      const y=636+i*39,x=350+s*(157+20*i);
      rule(x,y,x,y+126,night,9);rule(x-s*17,y,x+s*13,y+47,berry,22);
    }
  }
  function lantern(x,y,r){
    dot(x,y,2.5*r,halo(x,y,2.5*r,'#ffc145c9','#ff5c3828','#ff6b4000'));
    dot(x,y,r,wash(y-r,y+r,'#d94c28','#ffb545','#fff691','#f87e26'),1.28*r);
    for(let i=-2;i<=2;i++)rule(x-.86*r,y+i*r*.37,x+.86*r,y+i*r*.37,'#d654304a',1.2);
    for(const s of [-1,1])rect(x-.5*r,y+1.14*r*s,.98*r,.17*r,night);
    rule(x,y+r,x,y+1.81*r,red,1.7);
  }
  for(let j=0;j<26;j++){
    const x=random()*690;
    lantern(x>460&&x<518?x+66:x,68+random()*254,random()*7+3);
  }
  for(const x of [101,579])for(let j=0;j<4;j++)lantern(x+sinus(j)*23,227+j*119,18+j*5);
  function sinus(i){return Math.sin(i*3.83)}
  path('M0 910L277 802H419L700 905V990H0Z',night);
  // Two festival-goers on the landing.
  at(324,824,.92,0,()=>{
    for(const s of [-1,1])at(48*s,-9,1,0,()=>{
      path('M-20 0L-26 -94L-47 -57L-59 -103L-26 -135L11 -146L35 -116L45 -61L31 -44L19 -71L31 0Z',night);
      dot(0,-160,29,night,32);
      if(s<0)dot(-13,-188,15,night);
      rect(-25,-98,51,24,s<0?'#ed8840':berry);
      path('M-20 -134L0 -104L21 -136M-26 -73L-25 -42M30 -104L44 -67',null,s<0?'#df5943':'#af5759',3);
    });
    dot(-31,-172,5,'#e85143');
    lantern(111,-74,17);
  });
  rect(0,908,700,82,night);
  rect(266,0,171,309,'#331732ee');
  down(meta.title,352,66,79,cream,87,k.serif,600);
  down(meta.copy,489,63,18,light,22);
  track(meta.en,352,339,12,12,night,k.roman,700);
  star(351,366,10,cream);credits(945,cream,'#ff7247');
};
