'use strict';
// Small objects that can be examined from either side. Models are shared
// by the direct, reflected and shadow passes. All dimensions are in metres.
(()=>{
  const {PI,tau,sin,cos,rotation,unit,times,material:M}=Apt;
  const {linen,metal,ceramic,wood,glow}=M;
  const gold=0xeeb75c,cream=0xffedc9,ivory=0xfff7e7,red=0xc73e35,ink=0x312732;
  const green=0x35715d,teal=0x30737c,brown=0x78442a;
  // Small embroidered borders travel with the duvet's material coordinates.
  // Keep the pale turn-down and the original hem binding through all seasons.
  Apt.linenPattern={spring:1,summer:2,autumn:3,winter:4,newyear:5,christmas:6,valentine:7,birthday:8,qixi:9,lunar:10};
  Apt.bedLinen=`
    uniform int bedding;
    float thread(float dist, float width, float aa){
      return 1.-smoothstep(width-aa,width+aa,abs(dist));
    }
    vec3 embroider(vec3 cloth,vec2 uv){
      vec3 dye=bedding==1?vec3(.772,.588,.574):bedding==2?vec3(.423,.639,.637):
        bedding==3?vec3(.693,.471,.338):bedding==5?vec3(.598,.276,.293):vec3(.419,.562,.591);
      vec3 yarn=bedding==5?vec3(1.,.822,.476):bedding==3?vec3(.997,.794,.549):vec3(1.,.944,.865);
      if(bedding>=6){
        dye=bedding==6?vec3(.245,.446,.371):bedding==7?vec3(.811,.513,.573):
            bedding==8?vec3(.667,.588,.775):bedding==9?vec3(.285,.332,.569):vec3(.653,.263,.213);
        if(bedding!=7)yarn=vec3(1.,.866,.545);
      }
      vec2 fw=fwidth(uv);
      float aa=max(.005,max(fw.x*5.,fw.y*6.));
      float side=uv.x<.525?.238:.817;
      vec2 p=(vec2(uv.x-side,uv.y)*vec2(8.65,10.));
      p.y=fract(p.y)-.5;
      if(uv.x<.159)return mix(cloth,dye*.937,.83);
      if(uv.x<.174||uv.x>=.894)return cloth;
      if(uv.x>=.886)return dye*.699;
      vec3 base=mix(cloth,dye,.865);
      float border=thread(abs(uv.x-side)-.042,.00149,max(.00026,.51*fw.x));
      float mark=0.;
      if(abs(p.x)<.34&&aa<.23){
        float r=length(p);
        if(bedding==1){
          // Five cherry petals and a contrasting heart.
          float angle=atan(p.y,p.x+.00001);
          float petal=cos(5.*angle);
          mark=smoothstep(.046-aa,.046+aa,r)*(1.-smoothstep(.193-aa,.193+aa,r-.057*petal+.027*pow(max(petal,0.),14.)));
          mark=max(mark,thread(r,.018,aa));
        }else if(bedding==2){
          // Linked ripples.
          float ripple=length(vec2(p.x+.116,p.y));
          mark=max(thread(ripple-.216,.016,aa),thread(ripple-.323,.016,aa))*smoothstep(-.136,-.11,p.x);
          mark=max(mark,thread(length(vec2(p.x-.174,abs(p.y)-.5))-.309,.016,aa)*(1.-smoothstep(.165,.196,p.x)));
        }else if(bedding==3){
          // Two curved leaves, with a narrow central vein.
          vec2 q=mat2(.8,.6,-.6,.8)*p;
          float leaf=length(vec2(abs(q.x)+.148,q.y));
          mark=(1.-smoothstep(.269-aa,.269+aa,leaf))*(1.-.88*thread(q.x,.011,aa));
          mark=max(mark,thread(length(p-vec2(.132,.16)),.047,aa));
        }else if(bedding==4){
          vec2 q=abs(p);
          float axis=abs(.5*q.x-.8660254*q.y);
          q=vec2(1.732*q.x>q.y?.8660254*q.x+.5*q.y:q.y,min(q.x,axis));
          mark=max(thread(q.y,.016,aa),thread(q.x-q.y-.121,.018,aa)*(1.-smoothstep(.053,.075,q.y)));
          mark*=1.-smoothstep(.241-aa,.241+aa,r);
        }else if(bedding==6){
          // Three little overlapping fir boughs.
          float h=p.y+.161;
          float b=h-.105*clamp(floor(h/.105),0.,2.);
          mark=(1.-smoothstep(.201-aa,.201+aa,abs(p.x)+.523*h+.514*b))
               *smoothstep(-aa,aa,h);
          mark=max(mark,thread(p.x,.024,aa)*thread(p.y+.192,.054,aa));
        }else if(bedding==7){
          vec2 q=vec2(abs(p.x),p.y);
          mark=1.-smoothstep(.18-aa,.18+aa,length(vec2(q.x,q.y+.047-.225*sqrt(3.1*q.x))));
        }else if(bedding==8){
          vec2 q=abs(p);
          float ribbon=max(q.x-.216,q.y-.103*q.x-.096);
          mark=(1.-smoothstep(-aa,aa,ribbon))*max(thread(p.x,.022,aa),thread(p.y,.018,aa));
          mark=max(mark,thread(ribbon,.015,aa));
          mark=max(mark,thread(length(vec2(q.x-.069,p.y-.165))-.062,.018,aa));
        }else if(bedding==9){
          vec2 q=abs(p);
          mark=1.-smoothstep(.475-aa,.475+aa,sqrt(q.x)+sqrt(q.y*.86));
          mark=max(mark,thread(length(p-vec2(.127,.205)),.034,aa));
          mark=max(mark,thread(length(p+vec2(.135,.204)),.022,aa));
        }else if(bedding==10){
          float d=abs(p.x)+abs(p.y);
          mark=max(thread(d-.241,.023,aa),thread(d-.132,.018,aa));
          mark=max(mark,thread(r,.053,aa));
        }else{
          // Interlocking gold loops.
          mark=max(thread(length(p-vec2(.088,0.))-.143,.019,aa),
                   thread(length(p+vec2(.088,0.))-.143,.019,aa));
          mark=max(mark,thread(abs(p.y)-.319,.016,aa)*thread(p.x,.016,aa));
        }
      }
      float stitch=thread(abs(p.y)-.436,.02,aa)*thread(p.x,.018,aa);
      float visibility=1.-smoothstep(.055,.182,aa);
      return mix(base,yarn,.45*max(.68*border,visibility*max(mark,stitch)));
    }
  `;
  const branch=(b,pos)=>{const old=b.frame;b.frame=times(old,pos);return ()=>{b.frame=old}};
  const roll=a=>[cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1,0,0,0,0,1];
  const place=(x,y,z,a=0)=>{const m=rotation(a,x,z);m[13]=y;return m};
  function petal(b,x,y,z,w,h,a,c,depth=.002,material=linen){
    const leave=branch(b,times(place(x,y,z),roll(a)));
    b.ball(0,0,0,w,h,depth,c,material,8);leave();
  }
  function disc(b,x,y,z,r,c,d=.001,m=0,n=20){
    b.rod([x,y,z-d],[x,y,z],r,c,m,n);
  }
  function blossom(b,x,y,z,r,tint){
    for(let j=0;j<5;j++){
      const a=tau*j/5+x*53;
      petal(b,x-r*.55*sin(a),y+r*.55*cos(a),z,r*.42,r*.58,a,tint,r*.24);
    }
    b.ball(x,y,z+r*.184,r*.281,r*.28,r*.17,gold,metal,8);
  }
  function leaf(b,x,y,z,r,a,c){
    for(let j=-2;j<=2;j++){
      const rad=a-j*.63,q=r*(1-.099*Math.abs(j));
      petal(b,x-q*.45*sin(rad),y+q*.45*cos(rad),z,q*.22,q*.581,rad,c,q*.094);
    }
    b.rod([x+.47*r*sin(a),y-.47*r*cos(a),z],[x,y,z],.0009,0xb05c29,wood,5);
  }
  function star(b,x,y,z,r,c,m=metal){
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      b.rod([x,y,z],[x+r*sin(a),y+r*cos(a),z],r*.41,c,m,5,.0002);
    }
  }
  function knot(b,x,y,z,r,color){
    for(const s of [-1,1])for(let j=0;j<12;j++){
      const loop=i=>[x+s*r*(1-cos(i*PI/6)),y+r*(.27-.27*cos(i*PI/6)+.53*sin(i*PI/6)),z];
      b.rod(loop(j),loop(j+1),r*.123,color,linen,5);
      if(!j)b.rod([x,y,z],[x+s*r*.96,y-r*1.3,z],r*.134,color,linen,5);
    }
    b.ball(x,y,z,r*.32,r*.27,r*.34,cream,linen,8);
  }
  function fruit(b,x,y,z,r){
    b.ball(x,y,z,r,.845*r,r,0xf37926,ceramic,14);
    b.rod([x,y+.79*r,z],[x,y+1.1*r,z],.0022,green,wood,6);
    petal(b,x+.51*r,y+1.01*r,z,.29*r,.72*r,-1.26,green);
  }
  // Each scene fits on the narrow top of the television cabinet, below
  // the bezel. A warm inlay and turned feet make the five plinths a set.
  function stage(b,tint){
    for(const x of [-.147,.147])for(const z of [-.054,.054])
      b.cyl(x,.005,z,.013,.01,brown,wood,10,.017);
    b.box(0,.019,0,.37,.021,.16,brown,wood,.007);
    b.box(0,.025,0,.368,.002,.161,gold,metal);
    b.box(0,.032,0,.35,.006,.15,tint,linen,.002);
  }
  function rabbit(b,x,y,z){
    const leave=branch(b,place(x,y,z,-.236));
    b.ball(0,.031,0,.029,.036,.025,ivory,linen,12);
    b.ball(0,.065,0,.034,.03,.031,ivory,linen,14);
    b.ball(.025,.023,-.014,.012,.012,.012,ivory,linen,10);
    for(const s of [-1,1]){
      petal(b,.016*s,.102,0,.0098,.028,-s*.134,ivory,.008);
      petal(b,.016*s,.104,.0059,.0057,.021,-s*.134,0xf6a49a,.0028);
      b.ball(.014*s,.066,.027,.0036,.0047,.0028,ink,0,10);
      b.ball(.021*s,.058,.023,.0052,.0029,.0035,0xf49f97,0,10);
      b.ball(.018*s,.01,.012,.013,.009,.02,ivory,linen,10);
    }
    b.ball(0,.06,.031,.0027,.0019,.0024,0x974833,0,8);
    b.cyl(0,.045,0,.029,.009,red,linen,20);
    b.ball(0,.043,.029,.005,.005,.005,gold,metal,10);
    leave();
  }
  function spring(b){
    stage(b,0x7c9b7d);
    const tree=[[-.115,.036,.006],[-.109,.093,.001],[-.079,.147,-.015],[-.096,.193,-.01]];
    for(let j=1;j<tree.length;j++)b.rod(tree[j-1],tree[j],.014-.002*j,brown,wood,9,.012-.002*j);
    for(let j=0;j<9;j++){
      const x=-.161+.026*j,y=.146+.073*sin(j*.396)+.018*sin(7.71*j),z=.029*cos(j*2.29);
      b.rod(tree[j%3+1],[x,y,z],.0048,brown,wood,7,.002);
      for(let i=0;i<4;i++){
        const h=j*4+i;
        const dx=.017*cos(i*1.59),dy=.015*sin(i*1.59);
        blossom(b,x+dx,y+dy,z+.009*sin(h*3.7),.0147+.002*cos(h*1.53),
          [0xffd2d5,0xf596a5,0xffe6d9,0xef7e95][h%4]);
      }
    }
    for(let i=0;i<15;i++)b.ball(-.157+.018*i,.036,.051*sin(i*2.053),.005,.001,.003,0xffc3cf,linen,6);
    rabbit(b,.101,.035,.009);
    b.cyl(.006,.041,.013,.047,.01,cream,ceramic,20,.051);
    for(let j=0;j<3;j++){
      b.ball(-.019+.023*j,.057,.027,.013,.013,.013,[0x94ac67,ivory,0xed93a1][j],linen,10);
    }
    b.rod([-.047,.057,.027],[.037,.057,.027],.0014,brown,wood,6);
  }
  function summer(b){
    stage(b,0x6ca4a1);
    // A Nambu-style hanging bell and a goldfish in a shallow basin.
    b.cyl(-.095,.046,0,.049,.023,ink,metal,24,.034);
    b.rod([-.095,.046,0],[-.095,.224,0],.0035,brown,wood);
    const hoop=i=>[-.065-.03*cos(i*PI/13),.224+.029*sin(i*PI/13),0];
    for(let i=0;i<13;i++)b.rod(hoop(i),hoop(i+1),.0033,brown,wood,8);
    b.rod(hoop(13),[-.035,.197,0],.0014,ink,linen,6);
    b.ball(-.035,.188,0,.036,.025,.036,teal,metal,18);
    b.cyl(-.035,.176,0,.038,.02,teal,metal,24,.035);
    b.cyl(-.035,.166,0,.041,.004,gold,metal,24);
    b.cyl(-.035,.206,0,.009,.014,gold,metal,12);
    for(let i=0;i<12;i++)b.ball(-.035+.036*cos(i*PI/6),.178,.036*sin(i*PI/6),.0026,.003,.0026,cream,0,8);
    b.cyl(.097,.057,.012,.047,.042,0x234960,ceramic,32,.069);
    b.cyl(.097,.077,.012,.071,.006,cream,ceramic,32);
    b.cyl(.097,.081,.012,.064,.003,0x52bdc4,ceramic,32);
    for(const side of [-1,1]){
      const x=.093+.028*side;
      b.ball(x,.084,.006,.01,.006,.018,0xf76c37,ceramic,12);
      for(const k of [-1,1])b.ball(x+.006*k,.083,.006+.021*side,.006,.002,.009,0xffac63,0,8);
    }
    for(let j=0;j<5;j++){
      const x=.056+.026*j,y=.162+.018*sin(2*j);
      b.rod([.104,.036,-.045],[x,y,-.042],.0018,green,wood,5);
      petal(b,x-.009,y-.024,-.041,.009,.023,.62,0x3c945d,.003);
      blossom(b,x,y,-.04,.021,j%2?0x6262bf:0x9e8bdc);
    }
  }
  function autumn(b){
    stage(b,0x993f30);
    disc(b,.049,.173,-.047,.068,0xf8b94a,.008,glow,44);
    disc(b,.049,.173,-.046,.062,0xfed781,.003,glow,44);
    b.cyl(-.119,.068,-.01,.021,.066,teal,ceramic,20,.026);
    for(let j=0;j<7;j++){
      const x=-.16+.019*j,y=.168+.049*sin(1.25+j*.537)+.018*sin(8*j);
      b.rod([-.119,.086,-.012],[x,y,-.022],.0017,brown,wood,6);
      leaf(b,x,y,-.022,.035,.48-j*.35,[0xd14e29,0xf09427,0xec6c39][j%3]);
    }
    rabbit(b,.125,.035,.018);
    b.box(-.015,.052,.026,.051,.035,.045,0xce9258,wood);
    b.box(-.015,.071,.026,.098,.01,.077,0xe8b977,wood,.004);
    for(let j=0;j<3;j++)for(let i=0;i<3-j;i++)for(let k=0;k<3-j;k++)
      b.ball(-.015+.025*(i-1+.5*j),.088+.021*j,.026+.023*(k-1+.5*j),.013,.013,.013,ivory,linen,10);
  }
  function winter(b){
    stage(b,0xd3e6e4);
    for(const [x,h] of [[-.099,.199],[.124,.144]]){
      b.cyl(x,.061,-.025,.012,.051,brown,wood,8);
      for(let k=0;k<3;k++){
        const y=.081+h*.26*k,r=h*(.34-.057*k);
        b.cyl(x,y+h*.198,-.025,r,h*.396,green,linen,12,.0021);
        b.cyl(x,y+h*.241,-.025,r*.845,h*.34,ivory,linen,12,.0011);
        for(let i=0;i<7;i++)b.ball(x+r*.905*sin(i*tau/7),y+.002,-.025+r*.905*cos(i*tau/7),
          .004,.004,.004,i%3?0xffbf62:red,i%3?glow:metal,8);
      }
      star(b,x,.086+h*.908,-.025,.018,gold,glow);
    }
    b.ball(.027,.077,.018,.049,.049,.045,ivory,linen,16);
    b.ball(.027,.14,.019,.041,.04,.037,ivory,linen,16);
    for(const s of [-1,1]){
      b.ball(.027+.015*s,.145,.054,.004,.005,.004,ink,0,8);
      b.ball(.027+.023*s,.137,.048,.007,.0034,.004,0xf99b8c,0,8);
      b.rod([.027+.041*s,.082,.019],[.027+.065*s,.11,.031],.0034,brown,wood,7);
      b.ball(.027+.065*s,.11,.031,.01,.012,.01,red,linen,10);
    }
    b.rod([.027,.138,.054],[.019,.136,.075],.006,0xf18c38,0,8,.001);
    b.cyl(.027,.111,.018,.041,.016,red,linen,24);
    b.box(.047,.092,.062,.016,.053,.008,red,linen,.004);
    for(const y of [.073,.081])b.box(.047,y,.066,.016,.003,.001,cream,linen);
    b.cyl(.027,.178,.018,.039,.022,0x2e5675,linen,20,.03);
    b.ball(.027,.185,.018,.031,.023,.03,0x2e5675,linen,16);
    b.ball(.027,.21,.018,.012,.012,.012,cream,linen,12);
    for(const y of [.066,.086])b.ball(.021,y,.063,.004,.004,.003,ink,0,8);
  }
  function newyear(b){
    stage(b,red);
    b.box(0,.057,.017,.084,.044,.068,0xd59964,wood,.005);
    b.box(0,.084,.017,.133,.016,.093,0xefbc83,wood,.004);
    b.box(0,.094,.017,.113,.004,.116,ivory,linen);
    b.ball(0,.118,.017,.058,.029,.051,ivory,linen,18);
    b.ball(0,.157,.017,.041,.021,.036,ivory,linen,18);
    fruit(b,0,.19,.017,.019);knot(b,0,.141,.063,.017,red);
    for(const s of [-1,1]){
      const x=.118*s;
      b.cyl(x,.065,0,.037,.059,0xb68243,wood,24,.041);
      for(let j=0;j<22;j++)b.cyl(x+.039*sin(j*tau/22),.065,.039*cos(j*tau/22),.004,.056,0xd49551,wood,6);
      for(let i=0;i<3;i++){
        const h=[.072,.121,.091][i],p=x+(i-1)*.024;
        b.cyl(p,.092+h/2,-.018,.012,h,0x569554,wood,14);
        b.cyl(p,.091+h,-.018,.0125,.006,cream,wood,14);
        b.cyl(p,.0942+h,-.018,.008,.002,green,wood,14);
        b.cyl(p,.114,-.018,.013,.004,0x94b655,wood,14);
      }
      for(let i=0;i<15;i++){
        const q=(i-7)/7;
        petal(b,x+.029*q,.126+.009*sin(i*2.1),.018,.006,.043,-q*.87,i%2?green:0x7db757,.005);
      }
      b.cyl(x,.076,0,.043,.009,red,linen,24);
      knot(b,x,.075,.046,.013,gold);blossom(b,x,.108,.044,.016,0xff746d);
    }
  }
  Apt.festivalModels?.({branch,roll,place,petal,disc,blossom,leaf,star,knot,fruit,stage,rabbit});
  const displays={spring,summer,autumn,winter,newyear};
  const accents={spring:0xec8299,summer:0x50b0b7,autumn:0xc9662c,winter:0x5d86ad,newyear:red};

  function pendant(b,key){
    const tint=accents[key];
    b.rod([0,.382,0],[0,.108,0],.0016,brown,0,6);
    b.ball(0,.112,0,.008,.008,.008,tint,ceramic,10);
    for(let i=0;i<40;i++){
      const ring=k=>[.103*cos(tau*k/40),.103*sin(tau*k/40),0];
      b.rod(ring(i),ring(i+1),.002,gold,metal,6);
    }
    if(key==='spring')blossom(b,0,0,0,.066,0xffacbb);
    if(key==='summer'){
      b.ball(0,.008,0,.045,.044,.045,teal,metal,16);
      b.cyl(0,-.014,0,.052,.032,teal,metal,24,.04);
      b.cyl(0,-.028,0,.053,.006,gold,metal,24);
      for(let j=0;j<9;j++)b.ball(.047*sin(j*tau/9),-.014,.047*cos(j*tau/9),.004,.004,.004,cream,0,8);
    }
    if(key==='autumn')leaf(b,-.006,-.012,0,.075,-.202,tint);
    if(key==='winter')for(let j=0;j<6;j++){
      const leave=branch(b,roll(j*PI/3));
      b.rod([0,0,0],[0,.079,0],.0045,ivory,ceramic,7);
      for(const s of [-1,1])b.rod([0,.037,0],[.021*s,.057,0],.0044,ivory,ceramic,7);
      leave();
    }
    if(key==='newyear')knot(b,0,0,0,.039,red);
    b.rod([0,-.104,0],[0,.106,0],.0017,gold,metal,6);
    b.ball(0,-.114,0,.01,.01,.01,tint,ceramic,12);
    for(let i=-3;i<=3;i++)b.rod([0,-.122,0],[i*.006,-.212,0],.003,tint,linen,6);
  }

  // Opposite place setting. The little biscuit is hand-iced to match the
  // cat from the paper-plane film. The handle points towards the empty seat.
  const setting=place(3.993,.787,.9,.671);
  Apt.spareTeaPosition=Apt.transform(setting,[-.028,.1135,0]);
  function placeSetting(b){
    const glaze=0x397a7a,tea=0xaa6334;
    b.cyl(-.028,.004,0,.073,.007,cream,ceramic,40,.08);
    b.cyl(-.028,.009,0,.081,.003,gold,metal,40);
    b.cyl(-.028,.011,0,.078,.003,ivory,ceramic,40);
    b.local(-.028,0,-.18,()=>{
      b.cyl(0,.016,0,.032,.009,glaze,ceramic,28);
      b.rod([0,.02,0],[0,.111,0],.032,glaze,ceramic,40,.047,false);
      b.rod([0,.111,0],[0,.094,0],.043,ivory,ceramic,40,.041,false);
      b.cyl(0,.111,0,.047,.003,ivory,ceramic,40);
      b.cyl(0,.1126,0,.043,.0013,tea,ceramic,40);
      for(let i=0;i<13;i++){
        const p=k=>[-.039-.034*sin(k*PI/13),.069+.032*cos(k*PI/13),0];
        b.rod(p(i),p(i+1),.0056,glaze,ceramic,8);
      }
      for(const y of [.03,.102])b.cyl(0,y,0,.033+.166*(y-.02),.003,gold,metal,40);
      for(let j=0;j<21;j++){
        const a=tau*j/21,y=.069+.014*sin(3*a),r=.032+.165*(y-.02);
        b.ball(r*cos(a),y,r*sin(a),.0026,.0026,.0026,cream,linen,8);
      }
      for(let i=0;i<6;i++){
        const t=i*PI/3;
        b.local(.014*sin(t),.014*cos(t),t,()=>b.ball(0,.1133,0,.006,.00055,.012,0xffe1aa,0,10));
      }
      b.cyl(0,.1135,0,.0046,.001,ivory,0,12);
      for(let j=0;j<12;j++)b.cyl(.038*sin(2.4*j),.1134,.038*cos(2.4*j),.0008+.00053*(j%3),.0006,0xffd099,0,7);
    });
    b.local(.087,.019,.38,()=>{
      b.box(0,.002,0,.081,.004,.118,0xffd9a7,linen,.002);
      for(const z of [-.047,-.041,.041,.047])b.box(0,.0042,z,.081,.0007,.002,red,0);
      b.ball(0,.012,0,.033,.009,.027,0xd48847,linen,20);
      for(const s of [-1,1]){
        b.ball(.022*s,.012,-.02,.009,.007,.014,0xd48847,linen,12);
        b.ball(.022*s,.017,-.023,.005,.002,.007,0xf29072,linen,10);
        b.ball(.012*s,.021,-.002,.0023,.0016,.0027,ink,0,10);
        b.ball(.006*s,.021,.007,.007,.002,.0058,ivory,0,10);
      }
      b.ball(0,.023,.004,.0031,.0017,.0022,brown,0,10);
    });
  }

  // Foil stamps and vignettes are shared between the book in her hands
  // and the closed copy left on furniture. The covers face local +Z.
  function vignette(b,i,c){
    if(i===0){
      disc(b,.023,.021,.001,.01,c);
      for(let j=0;j<3;j++)for(let k=0;k<13;k++){
        const p=t=>[-.039+.006*t,-.022-.004*j+.0024*sin(t*1.5+.55*j),.0013];
        b.rod(p(k),p(k+1),.00077,c,0,5);
      }
      b.box(-.01,-.002,.001,.011,.031,.001,c);
      b.box(-.01,.015,.001,.018,.003,.001,c);
      b.box(-.01,.02,.001,.011,.008,.001,c);
      b.rod([-.01,.024,.001],[-.01,.031,.001],.01,c,0,6,.0003);
    }else if(i===1){
      disc(b,0,0,.001,.022,c);
      for(let j=0;j<6;j++)star(b,.035*cos(j*PI/3),.032*sin(j*PI/3),.0006,.004,c);
    }else{
      for(let j=0;j<3;j++){
        const x=.026*(j-1);
        b.rod([x,-.03,.001],[x,.026,.001],.0009,c,0,5);
        for(let k=0;k<5;k++)petal(b,x+(k%2?-.005:.005),-.022+.011*k,.001,.004,.01,k%2?.65:-.65,c,.0004,0);
      }
    }
  }
  function cover(b,i,front){
    const {cloth,foil,ink}=Apt.memoryBooks[i];
    b.box(0,0,0,.158,.224,.0011,cloth,linen);
    for(const s of [-1,1]){
      b.box(.063*s,0,.0008,.0012,.192,.0006,foil);
      b.box(0,.096*s,.0008,.127,.0012,.0006,foil);
    }
    if(front){
      b.box(0,.019,.0009,.105,.097,.0009,foil);
      b.box(0,.019,.0014,.101,.093,.0008,ink);
      const leave=branch(b,place(0,.018,.0016));vignette(b,i,foil);leave();
      for(let j=0;j<2;j++)b.box(0,-.052-.01*j,.0009,.074-.026*j,.0026,.001,foil);
      for(let j=0;j<=i;j++)disc(b,(j-i*.5)*.011,.081,.0014,.0026,foil);
    }else{
      star(b,0,.013,.001,.014,foil);
      for(let j=0;j<4;j++)b.box(0,-.014-.008*j,.0009,.077-.012*(j%3),.0014,.0007,foil);
    }
  }
  function page(b,i){
    const {ink}=Apt.memoryBooks[i];
    b.box(0,0,0,.138,.091,.0008,0xffefc9);
    b.box(0,.002,.0007,.109,.071,.0005,ink);
    vignette(b,i,cream);
  }
  function numeral(b,n){
    const segments=['012456','25','02346','02356','1235','01356','013456','025','0123456','012356'];
    for(const j of segments[n]){
      const k=+j,x=(k===1||k===4?-1:k===2||k===5?1:0)*.002;
      b.box(x,(1-Math.floor((k+2)/3))*.004+(x?.002:0),0,x?.00087:.004,x?.004:.00087,.00029,0x563d32);
    }
  }
  function ribbon(b,i){
    const {ink,foil}=Apt.memoryBooks[i];
    b.box(0,-.008,0,.009,.043,.0011,ink,linen);
    b.rod([0,-.029,0],[0,-.038,0],.0009,foil,metal,6);
    star(b,0,-.041,0,.0061,foil);
  }

  Apt.buildMemories=build=>{
    for(const [key,buildScene] of Object.entries(displays)){
      build('season-'+key,buildScene);
      build('pendant-'+key,b=>pendant(b,key));
    }
    if(Apt.festivalPendant)for(const key of Object.keys(Apt.festivals))
      build('pendant-'+key,b=>Apt.festivalPendant(b,key));
    build('summer-strip',b=>{
      b.rod([0,0,0],[0,-.035,0],.0013,red,linen,6);
      b.box(0,-.065,0,.021,.064,.001,ivory,linen);
      for(let j=0;j<4;j++)disc(b,.003*sin(4*j),-.046-.012*j,.0015,.004,j%2?teal:red);
    });
    build('paired-tea',placeSetting);
    for(let i=0;i<Apt.memoryBooks.length;i++){
      build('jacket-'+i,b=>cover(b,i,true));build('back-'+i,b=>cover(b,i,false));
      build('vignette-'+i,b=>page(b,i));build('bookmark-'+i,b=>ribbon(b,i));
    }
    for(let j=0;j<10;j++)build('folio-'+j,b=>numeral(b,j));
  };
  Apt.drawBookBoard=(hero,show,s,board,fold=0)=>{
    const state=hero.life.memory;
    if(!state)return;
    const {volume,spread}=state;
    // The mark moves along the bottom margin as the book progresses.
    const fraction=spread/(Apt.memoryBooks[volume].spreads-1);
    const page=s>0&&state.turning?Math.min(spread+1,Apt.memoryBooks[volume].spreads-1):spread;
    show((s>0?'jacket-':'back-')+volume,times(board,place(s*.081,0,.0154)));
    if(s>0){
      show('bookmark-'+volume,times(board,place(.031+.094*fraction,-.107,.006)));
      const art=(volume+Math.floor(page/4))%Apt.memoryBooks.length;
      if(fold<.98)show('vignette-'+art,times(board,place(.079,.05,-.0107,PI)));
    }
    if(fold>=.98)return;
    const n=String(2*page+(s>0?1:2));
    for(let i=0;i<n.length;i++){
      const x=s*.111-(i-(n.length-1)*.5)*.0067;
      show('folio-'+n[i],times(board,place(x,-.096,-.0101,PI)));
    }
  };
  Apt.drawMemories=(hero,show,located)=>{
    const {life}=hero,state=life.memory;
    if(!state)return;
    const {season}=state,t=life.seconds;
    const stand=located([.612,.44,-3.501],PI/2);
    if(displays[season])show('season-'+season,stand);
    if(season==='summer'){
      const hang=times(stand,located([-.035,.165,0]));
      show('summer-strip',times(hang,roll(.118*sin(t*2.084)+.039*sin(t*2.91))));
    }
    const sway=.11*sin(t*.531)+.047*sin(t*.997);
    const ring=located([-.809,2.32,-4.419],-.29+sway);
    show('pendant-'+season,ring);
    if(state.tea)show('paired-tea',setting);
    if(!life.hidden){
      const book=life.props.find(p=>p.id==='book');
      if(book)for(const s of [-1,1])Apt.drawBookBoard(hero,show,s,times(book.model,rotation(-s*.26)));
    }
  };
})();
