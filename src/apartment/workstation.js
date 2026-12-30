'use strict';
// All coordinates are local to the desk or the seat. The player and the
// companion use the same desk surface, seat cushion and key positions.
Apt.workstation=b=>{
  const {PI,tau,cos,sin,material:M}=Apt;
  const {metal,linen,wood,indicator}=M;
  const {at,skin,shell,cord}=Apt.form(b);
  const box=b.box.bind(b),ball=b.ball.bind(b),rod=b.rod.bind(b),cyl=b.cyl.bind(b);
  const pair=[-1,1],ink=0x151621,graphite=0x252638,carbon=0x34374a,slate=0x66647d,
    alloy=0x979aab,ice=0x86cbd4,orchid=0xc484dd,cyan=0x54ccd1,navy=0x273147,teal=0x306963;
  const disc=(x,y,z,r,h,c,m=metal,n=20,r2=r)=>rod([x,y,z],[x,y,z+h],r,c,m,n,r2);
  function ring(x,y,z,r,w,c,m=metal,n=32){
    b.grid(n,5,c,m,(u,v)=>{
      const a=tau*u,d=tau*v,R=r+w*cos(d);
      return [[x+R*cos(a),y+R*sin(a),z+w*sin(d)],[cos(a)*cos(d),sin(a)*cos(d),sin(d)]];
    });
  }
  function speaker(x,right){
    at(x,.7725,-.089,0,()=>{
      box(0,.134,-.004,.096,.249,.116,0x473338,wood,.009);
      box(0,.133,.052,.09,.242,.014,graphite,metal,.006);
      box(0,.004,0,.081,.008,.099,ink);
      // Small fabric dome and a recessed copper mid-bass cone.
      disc(0,.196,.058,.031,.003,ink);
      ring(0,.196,.062,.024,.0032,slate,metal,24);
      ball(0,.196,.062,.014,.014,.008,0x89808d,linen,14);
      disc(0,.105,.058,.042,.005,ink,metal,32);
      ring(0,.105,.063,.036,.0035,0x444350);
      disc(0,.105,.062,.013,.005,0xc88b55,metal,32,.032);
      ring(0,.105,.067,.033,.0012,0xefbc85);
      ball(0,.105,.066,.013,.013,.007,ink,metal);
      for(const i of pair)for(const j of pair)disc(i*.034,.105+.035*j,.059,.002,.0017,alloy,metal,6);
      if(right){
        disc(0,.036,.058,.014,.01,ink);
        disc(0,.036,.068,.012,.0018,slate);
        box(.003,.043,.069,.0014,.006,.001,0xf0e2cf);
        disc(.026,.033,.059,.0022,.0016,ice,indicator,8);
      }else box(0,.034,.059,.04,.005,.001,0xb68f6c,metal);
      for(const s of pair)box(s*.048,.126,-.006,.001,.183,.036,0x382c30,wood);
    });
  }
  function fan(y,color){
    disc(0,y,.181,.067,.004,ink,metal,40);
    ring(0,y,.186,.066,.0035,slate,metal,40);
    ring(0,y,.189,.059,.0038,color,indicator,40);
    for(let i=0;i<9;i++){
      skin(6,3,i%2?0x464459:0x595675,metal,(u,v)=>{
        const a=tau*i/9+u*u*.51+(v-.5)*.667;
        const r=.013+.041*u*(1-.12*(1-v)**3);
        return [r*cos(a),y+r*sin(a),.191+.004*sin(u*PI)-.006*v];
      });
    }
    disc(0,y,.19,.019,.007,graphite,metal,24);
    disc(0,y,.197,.012,.002,slate,metal,24);
    ring(0,y,.199,.008,.0013,color,indicator,18);
    for(const s of pair)for(const t of pair)disc(.059*s,y+.057*t,.18,.0024,.003,slate,metal,8);
  }
  function tower(){
    at(.782,.773,-.026,0,()=>{
      for(const i of pair)for(const j of pair)cyl(.085*i,.011,.158*j,.024,.022,ink,metal,12);
      box(0,.247,-.009,.245,.456,.382,0x262538,metal,.014);
      box(0,.248,.18,.183,.446,.014,0x151622,metal,.007);
      for(const [i,c] of [cyan,0x899add,orchid].entries())fan(.108+.14*i,c);
      for(const s of pair){
        box(s*.101,.248,.181,.029,.449,.03,carbon,metal,.009);
        for(let i=0;i<14;i++)box(s*.102,.061+i*.029,.196,.016,.009,.002,ink);
      }
      // Chamfered lid with a vent, I/O ports and two-pin power switch.
      box(0,.475,0,.244,.014,.393,carbon,metal,.006);
      box(0,.483,-.034,.198,.003,.253,ink);
      for(let i=0;i<18;i++)box(0,.485,-.149+.013*i,.194,.002,.006,graphite,metal);
      cyl(.074,.484,.158,.013,.004,ice,indicator,20);
      cyl(.074,.486,.158,.01,.004,graphite,metal,20);
      for(let i=0;i<2;i++)box(-.081+i*.031,.483,.157,.019,.004,.009,ink);
      // Board, heat spreaders, card, coolant lines and a tinted side window.
      // The inner components are recessed between the side frame rails.
      at(-.123,.252,-.013,-PI/2,()=>{
        box(0,0,0,.35,.399,.005,0x191a2d,M.screen);
        for(const s of pair){
          box(.173*s,0,.008,.014,.41,.016,carbon,metal);
          box(0,.199*s,.008,.346,.014,.016,carbon,metal);
          for(const k of pair)disc(.172*s,k*.194,.015,.005,.004,alloy,metal,8);
        }
        for(let i=0;i<9;i++)box(-.147+i*.014,.139,.004,.006,.076,.005,carbon,metal);
        for(let i=0;i<3;i++){
          box(.055+.025*i,.099,.009,.018,.14,.01,slate,metal);
          box(.055+.025*i,.116,.016,.008,.101,.006,i===0?cyan:i===1?ice:orchid,indicator);
        }
        disc(-.051,.079,.004,.051,.011,graphite,metal,32);
        disc(-.051,.079,.015,.039,.003,0x343145,M.screen,28);
        ring(-.051,.079,.019,.038,.0035,0xa394da,indicator);
        ring(-.051,.079,.02,.013,.002,0x6686ac,metal,18);
        for(const s of pair)cord(t=>[-.071+.011*s-.14*t*(1-.63*t),.103+.08*t-.006*s,.021+.003*sin(t*PI)],
          11,.0052,0x56536c,metal);
        box(-.019,-.032,.011,.277,.062,.012,0x393952,metal,.005);
        box(-.019,-.027,.017,.225,.028,.005,ink);
        box(-.024,-.041,.022,.211,.003,.003,cyan,indicator);
        for(let i=0;i<13;i++)box(-.112+i*.014,-.026,.021,.005,.014,.004,slate,metal);
        for(let i=0;i<3;i++)cord(t=>[.121+.026*sin(t*PI)+i*.006,-.026-t*.116,.014],8,.0034,carbon,metal,5);
        box(0,-.152,.011,.334,.076,.019,graphite,metal);
        for(let i=0;i<16;i++)box(-.14+.017*i,-.155,.022,.008,.036,.003,ink);
      });
    });
  }
  function gamingChair(){
    const piping=0x68adb0,edge=0x395776;
    // Twin casters rotate in different directions around a five-spoke base.
    for(let i=0;i<5;i++)at(0,0,0,i*tau/5,()=>{
      rod([0,.126,0],[0,.088,.241],.026,carbon,metal,8,.014);
      rod([0,.151,0],[0,.101,.237],.008,0x53707b,metal,6,.003);
      at(0,0,.241,i*.85-.23,()=>{
        cyl(0,.078,0,.016,.047,graphite,metal,12);
        box(0,.058,.007,.021,.025,.037,slate,metal,.006);
        for(const s of pair){
          rod([s*.007,.042,.014],[s*.023,.042,.014],.03,ink,metal,20);
          rod([s*.023,.042,.014],[s*.024,.042,.014],.02,carbon,metal,16);
          rod([s*.024,.042,.014],[s*.025,.042,.014],.009,slate,metal,12);
        }
      });
    });
    cyl(0,.166,0,.046,.179,graphite,metal,20,.037);
    cyl(0,.249,0,.04,.014,0x567e89,metal);
    cyl(0,.305,0,.025,.104,alloy,metal);
    box(0,.361,0,.274,.061,.258,carbon,metal,.024);
    rod([.116,.361,.038],[.217,.331,.102],.0074,slate,metal);
    box(.218,.332,.119,.034,.016,.082,graphite,metal,.008);
    box(0,.422,0,.474,.077,.46,navy,linen,.038);
    // The side of the chair is deliberately low. A raised armrest here
    // would occupy the thigh's swept path when sitting from the aisle.
    for(const s of pair){
      box(.212*s,.457,0,.054,.056,.389,teal,linen,.027);
      cord(t=>[s*.202,.4837,.332*t-.166],10,.0024,piping,linen);
      box(.182*s,.438,-.157,.08,.122,.126,graphite,metal,.031);
      rod([s*.221,.445,-.163],[s*.232,.445,-.163],.042,slate,metal,22);
      rod([s*.232,.445,-.163],[s*.236,.445,-.163],.032,carbon,metal,22);
      rod([s*.236,.445,-.163],[s*.237,.445,-.163],.013,piping,metal,16);
      rod([s*.183,.45,-.175],[s*.158,.657,-.226],.023,carbon,metal,10,.017);
    }
    // Curved shell and shaped lumbar pad. The two-layer upper section has
    // two actual strap openings underneath the detachable head pillow.
    const back=(rows,c,m=linen)=>shell(rows,c,m,36,.59,([x,y,z])=>[x,y,z+.98*x*x]);
    back([[.488,0,0,-.203],[.49,.152,.043,-.207],[.532,.182,.052,-.221],
      [.685,.172,.053,-.25],[.82,.179,.059,-.265],[.908,.209,.057,-.27],
      [.953,.219,.052,-.274],[.975,.19,.041,-.277],[.977,0,0,-.277]],navy);
    back([[1.038,0,0,-.282],[1.045,.162,.043,-.282],[1.077,.192,.052,-.286],
      [1.16,.171,.051,-.296],[1.192,.139,.038,-.301],[1.197,.104,.03,-.301],
      [1.197,0,0,-.301]],navy);
    box(0,1.011,-.279,.101,.119,.094,navy,linen,.027);
    for(const s of pair){
      box(s*.178,1.007,-.248,.055,.154,.094,navy,linen,.026);
      // Shoulder wings, side gussets, contrasting piping and narrow
      // harness rings with the centre left open on both sides.
      at(.168*s,0,0,0,()=>{
        const rows=[[.552,0,0,-.158],[.574,.026,.037,-.165],[.657,.036,.062,-.185],
          [.787,.034,.069,-.2],[.865,.046,.074,-.209],[.926,.053,.062,-.213],
          [.986,.037,.047,-.236],[1.058,.024,.042,-.25],[1.079,0,0,-.25]];
        const wing=([x,y,z])=>[x+s*.023*sin((y-.731)*9),y,z];
        shell(rows,teal,linen,20,.72,wing);
        cord(t=>{
          const [y,w,d,z]=rows[1+Math.round(t*5)];
          return wing([-s*w*sin(PI/10)**.72,y,z+d*cos(PI/10)**.72]);
        },5,.0027,piping,linen);
      });
      for(const face of pair){
        const curve=t=>{
          const x=.101+.057*Math.sign(cos(t))*Math.sqrt(Math.abs(cos(t)));
          return [s*x,1.008+.037*Math.sign(sin(t))*Math.sqrt(Math.abs(sin(t))),-.28+.95*x*x+face*.041];
        };
        cord(q=>curve(tau*q),32,.009,ink,metal);
        cord(q=>{const p=curve(tau*q);p[2]+=.009*face;return p},32,.0029,slate,metal,5);
      }
      for(const [y,z] of [[.728,-.199],[.81,-.205],[.879,-.21]])cord(t=>[s*t*.109,y+.021*t*t,z+.006*t*t],8,.0021,edge,linen,5);
      // A spine visible from the door supports the split back.
      cord(t=>[s*(.076+.056*t),.437+.459*t,-.159-.149*t**.62],13,.017,graphite,metal,8);
      cord(t=>[s*(.076+.056*t),.456+.445*t,-.183-.143*t**.62],13,.0029,piping,metal,5);
    }
    box(0,.629,-.169,.293,.143,.091,0x2d4259,linen,.045);
    box(0,1.124,-.217,.272,.11,.091,0x395e69,linen,.042);
    box(0,.795,-.318,.151,.186,.038,carbon,metal,.018);
    for(const y of [.733,.753,.773,.793])box(0,y,-.338,.108,.008,.004,ink);
    for(const [y,z,c] of [[1.124,-.171,ice],[1.134,-.344,piping]]){
      for(const s of pair)for(const t of pair){
        const p=[.006*s,y+.006*t,z];
        rod([.023*s,y,z],p,.0019,c,linen,6);
        rod([0,y+.022*t,z],p,.0019,c,linen,6);
      }
    }
    b.volumes.push([...b.point(0,.78,-.244),.095,.495,.34],
      [...b.point(0,1.112,-.279),.082,.155,.28]);
  }
  return {speaker,tower,gamingChair};
};
