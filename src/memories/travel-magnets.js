'use strict';
// Enamel keepsakes are real shallow reliefs. Both hit testing and the
// moving mesh use the fridge door's local frame, including its hinge.
(()=>{
  const {PI,tau,sin,cos,rotation,times}=Apt;
  Apt.magnetSlots=[
    [.132,1.716,.139,.055],[.289,1.616,-.101,.058],
    [.16,1.472,-.065,.062],[.298,1.322,.184,.056],
    [.086,1.274,-.202,.051],[.237,1.121,.084,.059]
  ];
  const cream=0xffefc9,ink=0x283b4e,navy=0x33557b,blue=0x73bbd7,red=0xd24435,
    gold=0xf4b43f,leaf=0x468268,pink=0xee93a3,teal=0x408e96,plum=0x69558f,brick=0xaf573d;
  const grounds=[teal,ink,navy,teal,navy,pink,teal,brick,blue,leaf,red,teal,
    ink,plum,navy,ink,red,blue,brick,teal,navy,leaf,brick,navy,
    navy,leaf,red,teal,navy,plum,teal,blue,brick,navy,blue,teal,leaf,navy,plum,navy,teal,leaf,
    brick,teal,navy,pink,navy,red,teal,brick];
  Apt.tripBadge=(b,id,[x,y,a,r])=>{
    const save=b.frame,hinge=rotation(PI,x,-.0345);
    hinge[13]=y;
    b.frame=times(save,times(hinge,[r*cos(a),r*sin(a),0,0,-r*sin(a),r*cos(a),0,0,0,0,r,0,0,0,0,1]));
    const i=Object.keys(Apt.tripPlaces).indexOf(id),c=grounds[i],n=i%3===0?36:i%3===1?12:8;
    const dot=(x,y,r,c,z=.185,h=.041,count=16)=>b.rod([x,y,z-h],[x,y,z],r,c,14,count);
    const tile=(x,y,w,h,c,z=.185,r=0)=>b.box(x,y,z-.022,w,h,.044,c,14,r);
    const oval=(x,y,w,h,c,z=.175)=>b.ball(x,y,z,w,h,.042,c,14,16);
    const line=(x,y,u,v,r,c,z=.171)=>b.rod([x,y,z],[u,v,z],r,c,14,7);
    const ring=(x,y,r,w,c,z=.172,count=24)=>{
      for(let k=0;k<count;k++){
        const a=k*tau/count,p=(k+1)*tau/count;
        line(x+r*cos(a),y+r*sin(a),x+r*cos(p),y+r*sin(p),w,c,z);
      }
    };
    const sides=[-1,1];
    dot(0,0,1,0x534638,.049,.05,n);
    dot(0,0,.994,0xd49852,.085,.046,n);
    dot(0,0,.956,cream,.121,.042,n);
    dot(0,0,.887,c,.139,.021,n);
    if(id==='shiba'||id==='sumida'){
      const tower=id==='shiba',m=tower?red:cream;
      for(const s of sides){
        line(s*(tower?.51:.241),-.563,.089*s,.183,.074,m);
        line(.087*s,.183,0,.547,.061,m);
        line(.316*s,-.566,.089*s,-.298,.053,cream);
      }
      tile(0,-.243,tower?.511:.342,.089,cream,.225);
      tile(0,.085,tower?.581:.498,.159,cream,.247);
      tile(0,.092,.432,.082,ink,.264);
      tile(0,.491,.246,.102,tower?cream:gold,.207);
      tile(0,.589,.071,.277,m,.197);
      dot(-.476,.43,.143,gold);
    }else if(id==='gate'){
      oval(0,0,.535,.631,red,.185);
      for(const s of sides){
        tile(0,.606*s,.545,.161,gold);
        tile(0,.532*s,.738,.127,ink,.215);
      }
      for(const y of [-.331,-.145,.149,.344])tile(0,y,.494,.039,cream,.239);
      for(const s of sides)tile(.179*s,0,.049,.701,cream,.248);
      tile(0,.092,.067,.496,cream,.249);tile(0,-.047,.379,.041,cream,.252);
    }else if(id==='crossing'){
      for(let k=-2;k<=2;k++){
        line(-.411+k*.138,.186+k*.139,.171+k*.138,-.401+k*.139,.059,cream);
      }
      tile(.303,.461,.62,.23,ink,.237);
      for(let j=-1;j<=1;j++)dot(.309+.181*j,.466,.071,[red,gold,leaf][j+1],.276);
    }else if(id==='station'||id==='kawagoe'){
      const clock=id==='kawagoe';
      tile(0,-.157,clock?.632:1.191,.776,clock?ink:brick);
      if(!clock)oval(0,.325,.452,.258,ink);
      for(const s of sides)tile((clock?.269:.496)*s,-.169,.052,.782,cream,.217);
      for(const v of [-.501,-.17,.197])tile(0,v,clock?.683:1.242,.044,cream,.238);
      if(clock){
        for(const s of sides){
          line(.451*s,.391,0,.683,.059,ink);tile(s*.223,.283,.048,.352,cream);
        }
        dot(0,.351,.113,gold,.239);tile(0,.286,.274,.048,gold,.249);
      }else{
        for(const j of [-1,0,1])tile(j*.317,-.046,.121,.167,navy,.255);
        dot(0,.339,.139,cream,.252);tile(0,.384,.026,.113,ink,.27);
      }
    }else if(id==='harajuku'){
      b.rod([0,-.648,.186],[0,.142,.186],.034,gold,14,14,.375);
      for(const s of sides)dot(.185*s,.244,.192,cream,.266);
      dot(0,.399,.196,red,.296);tile(0,.584,.224,.084,leaf,.309);
      dot(0,.028,.142,pink,.475);
    }else if(id==='odaiba'){
      tile(0,-.167,1.499,.117,cream);
      for(const s of sides){
        tile(s*.393,.051,.103,.921,cream);
        line(s*.727,-.142,s*.394,.431,.038,gold);
        line(.382*s,.436,0,.052,.038,gold);
        tile(s*.185,.011,.041,.42,cream);
      }
      tile(0,-.474,1.024,.05,blue);
    }else if(['tram','enoden','takao'].includes(id)){
      tile(0,0,.982,1.117,cream,.201,.021);
      tile(0,-.286,.993,.361,id==='enoden'?leaf:id==='tram'?gold:teal,.223);
      tile(0,.481,.724,.158,id==='takao'?gold:ink,.217);
      for(const s of sides){
        tile(.207*s,.13,.348,.403,navy,.235);
        dot(s*.304,-.276,.072,cream,.262);
        tile(s*.277,-.579,.223,.129,ink);
      }
    }else if(id==='swan'){
      oval(-.087,-.276,.501,.251,cream);
      tile(.308,.042,.183,.613,cream,.199);
      dot(.302,.367,.202,cream,.203);
      dot(.364,.398,.048,ink,.244);
      tile(.561,.303,.236,.113,gold,.24);
      oval(-.191,-.227,.288,.144,teal,.225);
    }else if(id==='lotus'||id==='glasshouse'){
      if(id==='lotus'){
        for(let j=-2;j<=2;j++)oval(.24*j,.119-.067*j*j,.166,.344-.047*Math.abs(j),j%2?pink:cream,.172+.013*(2-Math.abs(j)));
        oval(0,-.241,.234,.159,gold,.249);
      }else{
        tile(0,-.099,.079,1.197,cream);
        for(const s of sides)for(let k=0;k<3;k++)oval(.235*s,.399-.302*k,.214,.129,k%2?cream:0x93b877);
      }
      tile(0,-.536,.576,.067,gold,.214);
    }else if(id==='cats'){
      oval(-.114,-.262,.298,.367,cream);
      for(const s of sides)b.rod([-.113+s*.24,.361,.174],[-.112+s*.297,.641,.174],.137,cream,14,9,.021);
      dot(-.113,.201,.369,cream,.193);oval(.361,-.061,.134,.302,cream);
      dot(.381,.218,.154,cream,.206);
      for(const s of sides)dot(-.113+.133*s,.218,.046,ink,.226);
      dot(-.113,.114,.046,red,.223);tile(-.113,-.166,.528,.069,red,.243);
      dot(-.113,-.219,.087,gold,.288);
    }else if(id==='dome'){
      for(const s of sides){
        line(-.377*s,-.487,.342*s,.43,.096,s<0?blue:pink,s<0?.229:.323);
        line(.29*s,-.433,.152*s,-.241,.104,cream,.335);
      }
      for(let k=0;k<8;k++)line(0,.476,cos(k*PI/4)*.144,.476+sin(k*PI/4)*.144,.024,gold);
    }else if(id==='live'){
      dot(-.203,-.24,.323,red,.228);dot(.029,-.03,.244,red,.229);
      line(-.259,-.277,.444,.501,.071,cream,.281);dot(.39,.451,.099,gold,.286);
      dot(-.141,-.137,.099,ink,.327);
    }else if(id==='jelly'){
      for(const i of [-1,0,1]){
        line(.246*i,.111,.271*i+.049,-.284,.046,cream);
        line(.271*i+.049,-.284,.211*i-.062,-.557,.046,cream);
      }
      oval(0,.262,.487,.289,blue,.228);tile(0,.147,.86,.107,cream,.262);
      for(const i of [-1,0,1])dot(.211*i,.332,.054,pink,.282);
    }else if(id==='stars'){
      let last;
      for(const p of [[-.588,.244],[-.382,.003],[-.142,.146],[.043,.068],[.517,.287],[.466,-.17],[.12,-.266],[.043,.068]]){
        if(last)line(...last,...p,.022,cream);
        dot(...p,.071,gold,.218);last=p;
      }
      dot(-.303,-.438,.039,cream);dot(.239,.531,.049,cream);
    }else if(id==='library'){
      for(const s of sides){
        tile(.286*s,0,.534,.809,cream);
        for(let j=-2;j<=2;j++)tile(.286*s,.126*j,.334,.029,teal,.214);
      }
      tile(.307,.363,.133,.406,gold,.248);
    }else if(id==='post'){
      tile(0,.051,.624,.926,red);tile(0,-.497,.332,.274,red);
      tile(0,.531,.758,.123,red);tile(0,.263,.46,.096,ink,.216);
      for(const y of [0,.121])tile(0,y,.327,.051,cream,.218);
      tile(0,-.103,.056,.221,cream,.219);
    }else if(id==='market'){
      oval(0,-.13,.65,.347,cream);
      for(let j=0;j<3;j++)tile(-.028,.043+.127*j,.827-.061*j,.141,gold,.226+.024*j,.021);
      line(.248,.147,.614,-.218,.037,0xc7873a,.201);
    }else if(id==='pool'){
      ring(0,0,.468,.139,cream,.194,32);
      for(const s of sides){
        tile(s*.472,0,.281,.186,red,.343);tile(0,s*.472,.186,.281,red,.343);
      }
    }else if(id==='bay'){
      for(let k=0;k<12;k++){
        const a=k*PI/6,p=.531*cos(a),q=.531*sin(a)+.062;
        line(0,.062,p,q,.017,cream);dot(p,q,.079,[red,gold,blue][k%3],.235);
      }
      ring(0,.062,.521,.028,cream);
      for(const s of sides)line(0,.062,.203*s,-.658,.052,teal,.234);
      dot(0,.062,.116,gold,.293);
    }else if(id==='ginza'){
      tile(0,-.138,.892,.833,gold);
      oval(0,.339,.397,.264,teal);
      line(-.505,.286,.505,.286,.056,cream,.21);
      dot(0,-.116,.364,cream,.208);
      for(let j=0;j<12;j++)dot(.307*cos(j*PI/6),-.116+.307*sin(j*PI/6),.026,ink,.234);
      line(0,-.116,.083,.128,.027,ink,.25);line(0,-.116,-.184,-.15,.027,ink,.25);
    }else if(id==='meiji'){
      for(const s of sides){
        line(s*.394,-.551,.321*s,.349,.079,brick);tile(s*.378,-.472,.19,.129,ink,.266);
        line(s*.417,.38,s*.641,.472,.071,cream,.19);
      }
      tile(0,.363,.958,.171,cream,.198);
      tile(0,.062,1.047,.099,brick,.224);tile(0,.185,.17,.239,gold,.263);
    }else if(['panda','nezu','yanaka'].includes(id)){
      const rust=id==='panda',cat=id==='yanaka',fur=rust?brick:cat?gold:cream;
      for(const s of sides){
        if(rust){dot(.417*s,.319,.202,cream);dot(.417*s,.319,.129,ink,.223)}
        else line(s*.263,.163,s*.451,.451,.117,fur);
      }
      oval(0,-.044,.527,.411,fur,.253);
      oval(0,-.426,.374,.108,red,.197);
      for(const s of sides){
        if(rust)oval(.318*s,-.118,.138,.197,cream,.322);
        dot(s*.217,.026,.057,ink,.388);
        if(cat)for(const y of [-.141,-.219])line(.293*s,y,.641*s,y+.054,.021,ink,.38);
      }
      oval(0,-.187,.216,.129,cream,.339);oval(0,-.145,.073,.043,ink,.396);
      if(!cat)dot(0,-.51,.092,gold,.271);
    }else if(id==='akiba'){
      tile(0,-.303,.812,.449,red);dot(0,.178,.444,cream);
      for(let j=0;j<6;j++)dot(.254*cos(j*PI/3),.178+.241*sin(j*PI/3),.112,[blue,red,gold][j%3],.244);
      tile(0,-.131,.827,.094,brick,.259);dot(-.146,-.342,.121,cream,.226);
      tile(.179,-.346,.186,.115,navy,.273);tile(-.145,-.342,.042,.161,ink,.267);
    }else if(id==='meguro'){
      line(0,.453,0,.712,.018,cream);
      oval(0,.069,.397,.462,pink,.198);
      for(const y of [-.323,.429])tile(0,y,.477,.088,ink,.254);
      for(let j=0;j<5;j++)dot(.149*cos(tau*j/5),.057+.149*sin(tau*j/5),.079,cream,.269);
      dot(0,.059,.066,gold,.284);
      for(let j=0;j<3;j++)tile(.072*j-.072,-.497,.032,.256,red);
    }else if(id==='jimbo'){
      for(let j=0;j<3;j++){
        const x=j===1?-.085:.079,y=.241*(j-1);
        tile(x,y,1.037,.235,[red,navy,leaf][j],.185,.044);
        tile(x+.042,y,.851,.147,cream,.222,.024);
        tile(x+.031,y,.823,.015,gold,.265);
      }
      tile(.289,.065,.116,.363,red,.282);
    }else if(id==='haneda'){
      line(-.444,-.461,.384,.453,.119,cream,.23);dot(.422,.491,.098,cream,.244);
      line(-.464,-.216,-.249,-.469,.066,gold,.194);
      line(-.554,.213,.121,.088,.086,cream,.192);
      line(.121,.088,.281,-.501,.086,cream,.192);
      dot(.235,.289,.057,blue,.401);
    }else if(id==='hama'){
      oval(0,-.295,.474,.15,navy);oval(0,-.062,.472,.327,cream,.218);
      oval(0,.134,.471,.186,gold,.254);oval(0,.136,.419,.153,leaf,.313);
      for(let j=0;j<3;j++)line(-.166+.136*j,.397,-.112+.136*j,.605,.024,cream,.213);
    }else if(id==='wisteria'){
      for(let j=-1;j<=1;j++){
        line(j*.26,.326,.136*j,.554,.038,cream);
        for(let k=0;k<(j?4:6);k++)oval(j*.26,.274-.157*k,.128-k*.011,.106,j?0xe0c1ff:0xb18deb,.214+.023*k);
      }
      oval(-.137,.477,.212,.094,leaf,.29);
    }else if(id==='tochou'){
      tile(0,-.227,.981,.637,cream);
      for(const s of sides){
        tile(.281*s,.183,.419,.811,cream);
        for(let j=-1;j<=1;j++)tile(.281*s+.111*j,.139,.071,.766,navy,.239);
        for(let i=0;i<3;i++)tile(.281*s,i*.212,.356,.036,gold,.257);
      }
    }else if(id==='showa'){
      line(.069,-.613,0,.367,.029,cream);
      for(let j=-5;j<=5;j++){
        const a=j*.18;
        if(j)line(0,-.334,.59*sin(a),.921*cos(a)-.45,.094,gold);
      }
    }else if(id==='sumo'){
      tile(0,-.308,.117,.58,ink);oval(0,.203,.419,.456,cream);
      oval(0,.203,.345,.392,red,.239);dot(0,.221,.176,gold,.289);
      tile(0,-.508,.278,.083,gold,.227);
      for(const s of sides)line(0,-.513,s*.115,-.686,.041,red);
    }else if(id==='orchestra'){
      oval(0,-.243,.34,.296,gold);oval(0,.123,.27,.229,gold);
      tile(0,.348,.097,.641,ink,.225);tile(0,.619,.219,.104,gold,.245);
      for(const s of sides)line(s*.188,-.286,s*.152,-.042, .028,brick,.282);
      tile(0,-.228,.048,.501,cream,.274);
    }else if(id==='cinema'){
      tile(0,-.154,.721,.713,red);
      for(let j=-2;j<=2;j++)tile(j*.143,-.152,.067,.717,cream,.221);
      for(let j=-2;j<=2;j++)dot(j*.179,.225,.139,gold,.26);
      for(let j=-1;j<=1;j++)dot(j*.209,.351,.172,cream,.296);
    }else if(id==='fossil'){
      dot(0,.032,.544,gold);
      for(let j=0;j<41;j++){
        const a=j*.303,r=.052+j*.011,x=r*cos(a),y=r*sin(a)+.028;
        dot(x,y,.035+j*.0017,cream,.216+.001*j);
        if(!(j%3))line(x,y,x*1.095,y*1.095,.025,brick,.297);
      }
    }else if(id==='baseball'){
      dot(0,0,.553,cream);
      for(const s of sides)for(let j=-4;j<=4;j++){
        const y=j*.094,x=s*(.206+y*y);
        line(x-.043,y+.023*s,x+.042,y-.019*s,.024,red,.244);
      }
    }else if(id==='bakery'){
      for(let j=-4;j<=4;j++){
        const a=j*.329,r=.242-.034*Math.abs(j);
        oval(.497*sin(a),.188-.581*(1-cos(a)),r,r*1.094,j%2?0xf09736:gold,.289-.018*Math.abs(j));
        line(.497*sin(a)-.043,.194-.581*(1-cos(a))+r*.794,.497*sin(a)+.037,.196-.581*(1-cos(a))-r*.797,.016,cream,.36);
      }
    }else if(id==='laundry'){
      tile(0,0,.963,1.116,cream,.196,.087);
      dot(0,-.069,.371,navy,.242);dot(0,-.069,.289,blue,.272);
      oval(0,-.189,.194,.075,cream,.294);
      tile(-.166,.398,.371,.117,teal,.235);dot(.255,.398,.064,red,.238);
    }else if(id==='pottery'){
      oval(0,-.138,.397,.424,0xdd8a51,.184);
      tile(0,.321,.413,.457,0xdd8a51);
      oval(0,.534,.31,.076,cream,.248);oval(0,.535,.212,.038,brick,.296);
      for(const y of [-.241,-.061,.112])tile(0,y,y<0?.796:.698,.06,cream,.26);
    }else if(id==='soda'){
      tile(0,-.373,.065,.419,cream);oval(0,-.556,.259,.063,cream);
      for(let i=0;i<8;i++)tile(0,.152-i*.055,.658-.037*i,.065,i?0x33be9b:cream);
      line(.114,.159,.295,.552,.034,red);
      dot(-.032,.235,.21,cream,.233);
      dot(.096,.481,.109,red,.299);
      line(.104,.536,.238,.667,.025,leaf,.312);
    }else if(id==='enoshima'){
      for(const s of sides)line(.159*s,-.518,.325*s,.33,.031,cream);
      tile(0,-.152,.109,.921,blue);tile(0,.289,.688,.193,cream,.24);
      tile(0,.473,.48,.153,teal,.25);tile(0,.553,.564,.052,gold,.264);
      for(let j=0;j<3;j++)tile(0,.109-.207*j,.613-j*.069,.037,cream,.238);
      oval(0,-.556,.477,.101,gold);
    }else if(id==='chinatown'){
      oval(0,.108,.432,.346,cream);
      for(let j=-1;j<=1;j++)line(.112*j,.224,0,.493,.034,gold,.246);
      tile(0,-.192,1.128,.34,0xdb8b43,.229);
      for(const y of [-.334,-.186,-.032])tile(0,y,1.174,.052,gold,.269);
      oval(0,-.404,.531,.07,brick,.193);
    }else if(id==='daibutsu'){
      oval(0,-.269,.565,.12,leaf);
      for(let j=-2;j<=2;j++){
        const x=.235*j;
        line(0,-.207,x,.298-.046*j*j,.117,j%2?pink:cream,.218+.012*j);
        dot(x,.298-.046*j*j,.115,j%2?pink:cream,.257);
      }
      dot(0,-.061,.112,gold,.389);
    }else if(id==='railway'){
      tile(0,.047,.806,.784,ink);tile(0,.46,.968,.11,cream);
      dot(0,.128,.371,cream,.216);dot(0,.128,.303,ink,.245);dot(0,.266,.083,gold,.292);
      tile(0,-.253,1.063,.143,red,.287);
      for(const s of sides)dot(s*.318,-.409,.14,ink,.237);
    }
    b.frame=save;
  };
  Apt.tripMagnets=gl=>{
    let draw,key='';
    return collection=>{
      if(!collection?.pins.length)return;
      const pins=collection.pins.slice(0,Apt.magnetSlots.length);
      const ids=pins.map(s=>s.id).join('/');
      if(key!==ids){
        const b=new Apt.Batch();
        pins.forEach(({id},i)=>Apt.tripBadge(b,id,Apt.magnetSlots[i]));
        if(draw)draw.replace(b);else draw=b.upload(gl,'replaceable');
        key=ids;
      }
      draw();
    };
  };
})();
