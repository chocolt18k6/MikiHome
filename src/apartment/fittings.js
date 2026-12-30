'use strict';
// Built around the original placement, seat height and lighting coordinates.
Apt.fittings=b=>{
  const {PI,tau,cos,sin,material:M}=Apt;
  const {metal,ceramic,linen,wood,shade,glow}=M;
  const box=b.box.bind(b),cyl=b.cyl.bind(b),ball=b.ball.bind(b),rod=b.rod.bind(b);
  const {at,skin,shell,cord}=Apt.form(b);
  const pair=[-1,1],bronze=0x886039,brass=0xd7a65c,oak=0xa36b46,walnut=0x795036,
    shadow=0x332820,sage=0x4f7973,ivory=0xfff1dc,porcelain=0xf6f3e9,steel=0xb7babc,slate=0x575556;
  function lamp(x,y,z,h,r){
    const floor=r>.2;
    b.lamp(x,y+h-.15,z,floor?1.45:1.02,floor?3.55:2.36);
    at(x,y,z,0,()=>{
      const neck=h-.236;
      if(floor){
        shell([[0,.011],[0,.153],[.006,.158],[.018,.158],[.023,.151],[.027,.055],[.038,.041]],shadow,metal,48);
        cyl(0,.02,0,.157,.004,brass,metal,48);
        cyl(0,.061,0,.041,.057,bronze,metal,32,.037);
        shell([[.079,.038],[.094,.035],[.286,.031],[.8,.022],[neck-.14,.016],[neck,.021]],walnut,wood);
        cyl(0,neck-.027,0,.022,.157,brass,metal);
        cyl(0,.287,0,.0313,.009,brass,metal);
        cord(t=>[.113+1.025*t,.004,-.063-.285*sin(t*PI)+.115*t],19,.0034,shadow,0);
      }else{
        cyl(0,.009,0,.072,.018,bronze,metal,36);
        shell([[.014,.068],[.021,.073],[.042,.082],[.083,.086],[.115,.077],[.135,.063],
          [.154,.039],[.176,.029],[.202,.029]],sage,ceramic,72,1,([x,y,z],a)=>{
          const f=1+.016*cos(a*24);return [x*f,y,z*f];
        });
        cyl(0,.205,0,.032,.014,brass,metal,28);
        cyl(0,.238,0,.014,.061,bronze,metal);
      }
      // A folded silk bell on the night tables, a taller fluted linen dome
      // by the sofa. Both have open hems and a separate lower diffuser.
      const bottom=h-(floor?.354:.247),sides=floor?156:120;
      const profile=floor?[[0,.94],[.029,1],[.078,.996],[.167,.95],[.254,.811],[.302,.655],[.327,.502],[.345,.344]]:
        [[0,1],[.035,.911],[.077,.81],[.153,.702],[.218,.652],[.247,.647]];
      const folds=(a,i)=>1+(floor?.012:.023)*Math.cos(a*sides/2)*(i===0||i===profile.length-1?.65:1);
      shell(profile.map(([v,w])=>[bottom+v,r*w]),floor?0xffd9a2:0xffe5b7,shade,sides,1,
        ([x,y,z],a,i)=>[x*folds(a,i),y,z*folds(a,i)]);
      for(const i of [0,profile.length-1]){
        const [v,w]=profile[i];
        cord(t=>[r*w*cos(t*tau),bottom+v,r*w*sin(t*tau)],48,.0044,floor?bronze:brass,metal);
      }
      const y0=bottom+.025;
      cyl(0,y0,0,r*.93,.011,0xffe1b8,shade,48);
      cyl(0,y0-.006,0,r*.189,.016,bronze,metal,24,.022);
      cyl(0,(neck+y0)/2,0,.021,Math.abs(neck-y0)+.022,brass,metal);
      ball(0,y0+(h-y0)*.49,0,.053,.072,.053,0xffd699,glow);
      for(let i=0;i<3;i++){
        const a=i*tau/3,rim=r*profile.at(-1)[1];
        rod([0,h-.037,0],[rim*cos(a),h-(floor?.009:0),rim*sin(a)],.0027,bronze,metal,6);
      }
      cyl(0,h-.081,0,.004,.117,brass,metal,10);
      ball(0,h-.033,0,.009,.009,.009,brass,metal,10);
      // Short weighted pull, clear of the tabletop.
      const chain=r*.58;
      cyl(chain,bottom-.034,0,.0016,.128,bronze,metal,6);
      ball(chain,bottom-.097,0,.007,.014,.007,brass,metal,10);
    });
  }
  function nightstand(x,z){
    at(x,0,z,PI/2,()=>{
      for(const side of pair)for(const end of pair){
        const foot=[side*.193,.013,end*.207];
        rod(foot,[side*.175,.154,end*.195],.015,walnut,wood,12,.025);
        cyl(foot[0],.019,foot[2],.016,.016,bronze,metal,12);
      }
      box(0,.337,-.011,.47,.365,.478,walnut,wood,.018);
      box(0,.524,0,.484,.042,.524,oak,wood,.015);
      box(0,.333,.229,.438,.321,.012,shadow,wood);
      for(const s of pair){
        const y=.333+s*.079;
        box(0,y,.239,.429,.15,.024,s>0?0xb27a51:0xae754c,wood,.008);
        for(const k of pair)rod([.062*k,y+.016,.249],[.062*k,y+.016,.268],.007,bronze,metal,12);
        rod([-.068,y+.016,.267],[.068,y+.016,.267],.006,brass,metal,12);
      }
      lamp(.008,.545,-.047,.513,.161);
      // A little oval ring tray on the free edge.
      at(-.138,.546,.156,-.17,()=>{
        shell([[0,.01,.01],[.002,.061,.036],[.016,.081,.047],[.019,.08,.046],
          [.018,.075,.043],[.006,.061,.033],[.006,0,0]],ivory,ceramic,26);
        for(const k of pair)cord(t=>[.018*k+.011*cos(t*tau),.009,.011*sin(t*tau)],14,.0016,brass,metal);
      });
    });
  }
  function slippers(){
    for(const side of pair)at(-1.393+side*.077,.008,4.116+.006*side,.107*side,()=>{
      b.volumes.push([...b.point(0,.035,.044),.087,.061,.141]);
      const sole=([x,y,z])=>[x*(1+.92*z)+side*(.005-.43*z*z),y+.009*(z/.138)**6,z];
      shell([[0,.023,.065],[0,.052,.13],[.004,.055,.136],[.012,.055,.136],[.016,.053,.131]],
        0x91674e,linen,40,.72,sole);
      shell([[.012,.055,.136],[.018,.054,.134],[.022,.05,.127],[.024,.036,.099],[.021,0,0]],
        0xe1c4a1,linen,40,.72,sole);
      // The vamp is an arch with an open throat and a closed, rounded toe.
      const vamp=(u,v)=>{
        const a=u*PI,z=-.027+.158*v-(.019-.023*sin(a))*(1-v)**2;
        const w=.0542*Math.sqrt(1-Math.max(v-.58,0)**2*5.59)*(1+.71*z);
        const h=(.066-.018*v)*Math.sqrt(1-v**4);
        return sole([w*cos(a),.015+h*sin(a)**.76,z]);
      };
      skin(18,16,sage,linen,vamp);
      cord(t=>vamp(t,0),20,.0052,0xc9d2b6,linen);
      for(const i of [.081,.108])cord(t=>vamp(t,i),16,.00145,0x9fbfa1,linen,5);
      for(const a of [0,1])cord(t=>vamp(a,t),12,.0024,0x6f9481,linen);
      for(const j of [-1,0,1]){
        const u=.5+j*.039;
        cord(t=>vamp(u+.022*t,.365-.062*t),3,.00165,0xe8ca93,linen,5);
      }
    });
  }
  function toilet(x,z){
    at(x,0,z,0,()=>{
      b.volumes.push([...b.point(0,.237,0),.344,.46,.535],[...b.point(0,.67,.282),.415,.427,.19]);
      // A skirted washlet. The lid is closed because this is also a seat
      // in the walk-through. Leave the load surface exactly at y=.475.
      const body=[[.008,.147,.217,.032],[.019,.171,.245,.042],[.053,.172,.25,.044],
        [.157,.166,.253,.033],[.222,.173,.265,.02],[.294,.192,.289,.005],
        [.344,.203,.303],[.365,.205,.305],[.376,.202,.302],[.381,.187,.285],[.381,0,0]];
      shell(body,porcelain,ceramic,48,.78);
      shell([[.379,.194,.27,-.025],[.388,.198,.275,-.025],[.409,.198,.275,-.025],
        [.415,.186,.266,-.025],[.415,0,0,-.025]],0xe8e5dc,ceramic,48,.85);
      shell([[.415,.187,.251,-.059],[.421,.205,.264,-.059],[.448,.204,.264,-.059],
        [.459,.199,.261,-.059],[.47,.17,.23,-.059],[.475,.095,.149,-.059],[.475,0,0,-.059]],
        porcelain,ceramic,48,.9,([x,y,z])=>[x*(1+.29*(z+.059)),y,z]);
      box(0,.426,.209,.406,.099,.126,0xe1e0d7,ceramic,.044);
      for(const s of pair)rod([s*.095,.451,.184],[s*.161,.451,.184],.023,porcelain,ceramic,20);
      box(.164,.455,.163,.028,.004,.008,sage,metal);
      box(.169,.424,.146,.009,.003,.005,0x7ce098,M.indicator);
      // A tank-top hand wash basin, recessed around its drain.
      at(0,0,.284,0,()=>{
        shell([[.442,.1,.059],[.468,.196,.106],[.513,.223,.11],[.855,.239,.107],
          [.862,.232,.102],[.865,0,0]],porcelain,ceramic,36,.43);
        shell([[.861,.231,.106],[.868,.239,.109],[.903,.24,.11],[.916,.231,.105],
          [.917,.203,.082],[.91,.188,.075],[.889,.163,.068],[.877,.11,.05],[.874,.02,.02],[.874,0]],
          0xf8f6ee,ceramic,40,.55);
        cyl(0,.875,0,.02,.003,steel,metal,20);
        cyl(0,.877,0,.011,.003,slate,metal,16);
        cyl(0,.916,.084,.022,.016,steel,metal,24);
        cord(t=>[0,.921+.101*sin(t*PI*.57),.084-.09*t**3],12,.013,steel,metal,10);
        cyl(0,1.011,-.006,.014,.022,slate,metal,16);
        rod([.213,.818,-.038],[.246,.818,-.038],.022,steel,metal,16);
        box(.249,.811,-.071,.014,.023,.084,steel,metal,.007);
      });
      // Wall-mounted controls with tactile keys.
      at(-.513,1.06,-.5,PI/2,()=>{
        box(0,0,0,.256,.106,.028,porcelain,ceramic,.012);
        for(let i=0;i<4;i++){
          const x=-.092+i*.05;
          rod([x,.007,.013],[x,.007,.018],.018,i===0?0xe6af91:i===1?0x84b8c2:0xbab9b2,ceramic,16);
          box(x,-.025,.014,.02,.003,.002,slate);
        }
        box(.09,.015,.015,.046,.036,.004,slate,M.screen);
        for(const s of pair)box(.09+.012*s,-.024,.016,.019,.014,.006,steel,ceramic);
      });
    });
  }
  function bathtub(x,z){
    at(x,0,z,0,()=>{
      b.volumes.push([...b.point(0,.071,0),1.51,.14,.841]);
      for(const s of pair)b.volumes.push([...b.point(0,.321,.39*s),1.54,.572,.079],
        [...b.point(s*.739,.323,0),.092,.562,.79]);
      // A single continuous rolled rim, sculpted back support, sloping
      // apron and deep floor. Nothing is capped by a flat sheet of blue.
      const section=[[.008,.742,.39,0,.14],[.046,.745,.396,0,.14],[.067,.781,.423,0,.14],
        [.108,.785,.426,0,.14],[.548,.787,.428,0,.14],[.559,.778,.42,0,.14],
        [.567,.787,.426,0,.14],[.579,.796,.441,0,.14],[.611,.796,.441,0,.14],
        [.625,.785,.433,0,.14],[.627,.738,.4,0,.24],[.618,.711,.363,0,.43],
        [.595,.703,.35,0,.44],[.526,.69,.342,0,.45],[.439,.666,.329,0,.48],
        [.353,.624,.318,0,.5],[.211,.557,.302,0,.51],[.17,.531,.286,0,.52],
        [.149,.496,.259,0,.52],[.139,.424,.218,0,.52],[.138,.24,.14,0,.62],[.138,0,0]];
      shell(section,0xf7eee2,ceramic,64,1,([x,y,z],a,i)=>[x+(i>12?-.16*(.595-y):0),y,z]);
      // Narrow anti-slip texture, stopper, overflow and push-to-drain button.
      for(let j=-4;j<=4;j++)ball(-.08,.138,j*.041,.256-.005*j*j,.0016,.008,0xe0d9cd,ceramic,16);
      cyl(-.414,.143,0,.042,.008,slate,metal,32);
      cyl(-.414,.148,0,.039,.006,steel,metal,32);
      cyl(-.414,.152,0,.031,.002,0x9da6a6,metal,24);
      cyl(-.638,.626,-.379,.028,.006,steel,metal,32);
      cyl(-.638,.63,-.379,.022,.004,0xdce0df,metal,28);
      rod([-.238,.494,.342],[-.238,.494,.321],.049,steel,metal,32);
      rod([-.238,.494,.32],[-.238,.494,.316],.04,0x838a88,metal,32);
      for(let i=-4;i<=4;i++)box(-.238+.0065*i,.494,.315,.0027,.051-.0016*i*i,.004,slate);
      // Low interior grab grip on the far apron.
      for(const k of pair)rod([.17*k+.249,.52,.352],[.17*k+.249,.52,.292],.023,steel,metal,16);
      rod([.061,.52,.294],[.437,.52,.294],.018,0xc8c7bd,metal,20);
      // Two taps and a short arc spout beneath the shelf.
      for(const s of pair){
        const x=.435+s*.085;
        rod([x,.757,.448],[x,.757,.362],.027,steel,metal,20);
        rod([x,.757,.363],[x,.757,.333],.036,porcelain,ceramic,20);
        rod([x,.757,.335],[x,.757,.33],.018,s>0?0x9ec0c7:0xd2997e,ceramic,20);
      }
      rod([.35,.757,.394],[.52,.757,.394],.024,steel,metal,20);
      cord(t=>[.435,.756+.034*sin(PI*t)-.045*t**5,.395-.192*sin(t*PI*.5)],13,.014,steel,metal,12);
      cyl(.435,.715,.203,.017,.024,slate,metal,18);
    });
  }
  return {lamp,nightstand,slippers,toilet,bathtub};
};
