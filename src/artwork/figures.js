'use strict';
// Original figures cut with a few colours like the silhouettes on the
// studio monitor. The profile has separate bangs, lashes, light and scarf.
Apt.posterCast=k=>{
  const {at,path,rule,dot,fade}=k;
  k.profile=(x,y,s,a,colors,long=false,eyes=true,flip=false)=>{
    const [ink,hair,skin,shade,glint,iris]=colors;
    at(x,y,flip?-s:s,a,()=>{
      if(long){
        path('M-82 -72 Q-248 -60 -289 134Q-341 290 -497 262Q-432 315 -278 218Q-382 347 -630 341C-338 554 -72 281 16 220Q-46 385 -154 427C26 407 82 240 91 107Z',ink);
        path('M-173 -1Q-241 36 -269 144Q-302 244 -397 279Q-258 255 -190 133Q-215 318 -484 364Q-187 374 -66 178Z',hair);
        path('M-98 142C-261 417 -482 427 -606 328M-151 28Q-270 30 -366 213Q-439 311 -556 262',null,hair,3);
        path('M-111 149C-224 337 -313 378 -425 414M-67 193Q-97 332 -253 409',null,glint,2.2);
      }
      // Nape and neck leading into the profile. Negative space separates
      // the nose, upper lip, chin and the eyelash from the forehead.
      path('M-65 30L-78 162L-142 206L-59 303L109 299L50 213L32 125L111 153Q127 156 130 137L135 116L146 106L143 99L153 87L149 71L177 61Q183 57 175 50L146 17L146 -2Q172 -76 104 -137Q5 -227 -95 -128Q-181 -22 -65 30Z',skin);
      path('M-65 5L-75 157L-111 183L-2 224L32 125L109 152L69 122Q4 104 -2 46Z',shade);
      path('M143 98Q132 98 124 93L138 99L126 103L145 104Z',shade);
      path('M122 94Q128 99 143 99',null,ink,1.4);
      path('M156 66L148 71L155 73',shade);
      path('M146 17L175 50Q183 57 177 61L149 71L153 87L143 99L146 106L135 116L130 137Q127 156 111 153',null,shade,1.75);
      path('M67 -15Q91 -42 128 -31Q108 -43 66 -21Z',ink);
      if(eyes){
        path('M62 10Q100 -11 126 7Q126 37 81 41Z','#fffbec');
        dot(104,20,16,ink,21);
        dot(104,25,12,iris,15);dot(108,17,6,ink,13);
        dot(113,10,4.4,'#fffef4');dot(99,33,2,'#fffef4');
        path('M60 12Q76 -3 116 -2L137 -10L129 4L135 1L124 12Q92 0 60 12Z',ink);
      }else path('M62 15 Q97 32 130 12L139 15L130 19L136 20Q103 39 62 15',ink);
      fade(.72,()=>{for(let i=0;i<8;i++)rule(58+i*6,49,54+i*6,58,shade,2)});
      path('M-169 132C-222 66 -224 -75 -147 -151Q-75 -220 51 -193Q136 -173 163 -75L174 -27L135 -82Q147 -40 131 -18L96 -72L108 -25L90 -36Q83 -52 61 -63Q73 -7 126 67Q56 15 31 -35Q29 28 69 97Q26 65 -3 13Q-39 74 -16 148L-40 136L-45 188L-69 168Q-91 193 -114 199L-105 150L-139 181L-129 136L-156 163L-152 123Z',ink);
      path('M-183 81C-214 -65 -128 -166 -28 -178Q-158 -127 -129 18Q-112 -83 -24 -126Q-86 -73 -92 96L-113 63L-127 114L-142 75L-162 107L-155 12Z',hair);
      path('M-36 -178Q116 -198 149 -88L101 -125L110 -98L67 -132Q72 -104 81 -89L18 -145L20 -117L-13 -133L-59 -106Z',hair);
      path('M-160 -60L-145 -108L-136 -102L-97 -141L-116 -108L-94 -113L-126 -87L-127 -96Z M-64 -145L-15 -158L-40 -144L-45 -150Z M56 -142L82 -128L77 -140Z',glint);
      path('M-169 -114Q-118 -216 5 -199Q117 -188 172 -50M56 -113Q75 -41 163 -8M34 -59Q34 15 114 82M-107 44Q-97 174 -172 216',null,ink,3.3);
      path('M-36 10Q-75 -24 -84 19Q-91 51 -42 72Q-19 67 -36 10Z',skin);
      path('M-71 25Q-68 -2 -42 23Q-53 26 -54 52Q-70 42 -71 25Z',shade);
      path('M-36 -22Q-62 49 -7 112L-14 60L7 91Q-3 41 5 11Z',ink);
      dot(-43,67,5,glint);rule(-43,69,-43,99,glint,1.8);dot(-43,101,4,glint,8);
    },s);
  };
  // A walking silhouette, with a separate wind-blown coat and satchel.
  k.walker=(x,y,s,col,light,scarf,flip=false)=>{
    at(x,y,s*(flip?-1:1),0,()=>{
      path('M-14 -73L-17 -43L-39 -11L-49 -9L-44 -3L-28 -4L-29 -10L-4 -37L5 -71ZM1 -67L12 -41L18 -8L15 -1L42 -1Q43 -7 28 -9L24 -43L16 -77Z',col);
      path('M-10 -157Q-7 -175 11 -173Q28 -169 24 -151L29 -145L24 -144L20 -135L11 -135L10 -124L-3 -126Z',col);
      path('M-6 -170Q-18 -159 -18 -139Q-25 -132 -33 -138Q-31 -131 -19 -129L-29 -125Q-11 -120 4 -141L9 -158L24 -152Q31 -170 7 -175Z',col);
      path('M-9 -130L11 -130L25 -105L18 -85L29 -63Q-2 -48 -43 -61Q-29 -74 -24 -111Z',col);
      path('M-19 -110L-29 -89L-23 -71L-20 -85L-10 -97ZM14 -120L32 -98L46 -110L51 -104L31 -86L19 -93Z',col);
      path('M2 -127L17 -113L21 -106L12 -111L7 -97L2 -114L-10 -124Z',light);
      path('M-13 -136Q-1 -130 16 -132L14 -124L-11 -126L-28 -118L-61 -120L-85 -111Q-71 -125 -48 -126Z',scarf);
      path('M-23 -81L-51 -92L-58 -64L-30 -56Z',col);
      rule(-37,-79,5,-126,scarf,2);
      path('M20 -145L24 -144L20 -135L11 -135L8 -138Z M25 -151L11 -158L16 -140Z',light);
      rule(21,-72,26,-64,light,1.6);
    },s);
  };
};
