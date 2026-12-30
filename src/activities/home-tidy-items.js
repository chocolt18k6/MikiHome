'use strict';
(()=>{
  const {PI,material:M,cos,sin,rotation}=Apt;
  const teal=0x41746e,sage=0x8ba998,linen=0xf4e5c5,brass=0xd9ab64,steel=0xc9c6b9,ink=0x333745;
  Apt.tidyThings=build=>{
    build('sweeperGrip',b=>{
      b.box(0,0,0,.032,.04,.112,teal,M.metal,.012);
      b.cyl(0,-.029,.065,.034,.11,steel,M.metal,24);
      b.cyl(0,-.059,.065,.035,.035,teal,M.metal,24);
      b.cyl(0,-.042,.065,.035,.006,brass,M.metal,24);
      b.cyl(0,.023,.065,.035,.022,linen,M.ceramic,24,.028);
      b.box(-.002,.019,-.034,.016,.006,.019,brass,M.metal,.002);
    });
    build('sweeperTube',b=>{
      b.cyl(0,-.5,0,.0125,1,steel,M.metal,18);
      b.cyl(0,-.268,0,.015,.432,teal,M.metal,18);
      for(const y of [-.173,-.479,-.914])b.cyl(0,y,0,.017,.019,ink,M.metal,18);
    });
    build('sweeperHead',b=>{
      b.box(0,-.023,.049,.241,.042,.107,linen,M.ceramic,.016);
      b.box(0,-.013,.067,.236,.03,.055,sage,M.ceramic,.009);
      b.rod([-.112,-.024,.094],[.112,-.024,.094],.017,teal,M.metal,16);
      b.ball(0,0,.012,.032,.032,.041,ink,M.metal,20);
      for(const s of [-1,1])b.rod([s*.081,-.026,.016],[s*.098,-.026,.016],.019,ink,M.metal,10);
    });
    const cloth=(b,x,y,z,w,h,d,c,s)=>{
      b.box(x,y,z,w,h,d,c,M.linen,Math.min(.009,h*.46));
      if(s)for(const f of [-1,1])for(const a of [.007,.014]){
        b.box(x+f*(.5*w-a),y+h*.49,z,.0032,.001,d-.009,s,M.linen);
      }
    };
    build('wipe',b=>cloth(b,0,.003,0,.113,.009,.096,sage,linen));
    build('sponge',b=>{
      cloth(b,0,.002,0,.059,.008,.043,teal);
      cloth(b,0,.011,0,.061,.017,.046,0xf5bd59);
    });
    build('foldCenter',b=>cloth(b,0,0,0,.137,.008,.237,linen));
    build('foldEnd',b=>{
      cloth(b,0,0,0,.134,.008,.237,linen,teal);
      for(const side of [-1,1])b.box(.046*side,-.004,0,.006,.0006,.232,brass,M.linen);
    });
    build('linenPile',b=>{
      cloth(b,0,.009,0,.152,.018,.24,teal,linen);
      cloth(b,.005,.026,0,.148,.018,.234,sage,linen);
    });
    build('cleanPlate',b=>{
      b.cyl(0,.004,0,.082,.008,0xe7e1cf,M.ceramic,40);
      b.rod([0,.007,0],[0,.019,0],.08,0xe8e5d8,M.ceramic,40,.122,false);
      b.cyl(0,.019,0,.123,.003,teal,M.ceramic,40);
      b.cyl(0,.0201,0,.117,.002,0xf7edda,M.ceramic,40);
    });
    build('emptyCup',b=>{
      b.rod([0,-.068,0],[0,.066,0],.037,0x81b7b2,M.ceramic,28,.043,false);
      b.cyl(0,.062,0,.043,.008,0x81b7b2,M.ceramic,28);
      b.cyl(0,.066,0,.04,.001,0x356663,M.ceramic,28);
    });
    build('tapFlow',b=>{
      b.cyl(0,-.5,0,.0047,1,0xc1e3eb,M.metal,12,.004);
      b.cyl(.002,-.5,-.003,.0014,1,0xe3f5ec,M.ceramic,8);
    });
    build('soap',b=>{
      for(let j=1;j<24;j++){
        const r=.002+.006*(.5+.5*sin(j*1.16));
        b.ball(.042*cos(j*2.39)*sin(j),.008*sin(j*2.21),.032*sin(j*2.39),
          r,r,r,j%3?0xfffbea:0xaccbd2,M.ceramic,8);
      }
    });
    build('returnBin',b=>{
      // Small draining rack, over the near right-hand corner of the sink.
      for(let j=0;j<15;j++)b.rod([1.6+.016*j,.993,4.081],[1.6+.016*j,.993,4.315],.0032,steel,M.metal,8);
      for(const z of [4.086,4.31])b.rod([1.594,.99,z],[1.833,.99,z],.004,teal,M.metal,10);
      // The side rack carries the clean cup and spoon. Bridge the two
      // rims so nothing left to dry is suspended over the open bowl.
      for(let j=0;j<=10;j++){
        const x=1.167+.017*j;
        b.rod([x,.987,4.159],[x,.987,4.65],.003,steel,M.metal,8);
      }
      for(const z of [4.16,4.64])b.box(1.252,.978,z,.19,.015,.021,teal,M.metal,.004);
      for(const x of [1.603,1.82])for(const z of [4.097,4.167])
        b.cyl(x,.978,z,.007,.029,teal,M.metal,10);
      b.box(.953,1.021,4.221,.153,.109,.209,0xb8b7a4,M.metal,.012);
      b.box(.953,1.076,4.221,.151,.009,.206,teal,M.metal,.004);
      b.cyl(.953,1.081,4.209,.061,.002,ink,M.metal,24);
      for(let j=0;j<3;j++){
        const a=j*PI*2/3;
        b.rod([.953+.026*sin(a),1.022+.025*cos(a),4.115],
          [.953+.026*sin(a+1.63),1.022+.025*cos(a+1.63),4.115],.0027,teal,M.metal,8);
      }
    });
  };
  Apt.drawTidy=(hero,show,located)=>{
    const {life}=hero;
    show('returnBin',rotation(0));
    const job=life.task,traces=life.traces;
    if(traces?.drying){
      const {dryPlate,dryCup,drySpoon}=Apt.taskLanding;
      show('cleanPlate',located(dryPlate));
      show('emptyCup',located(dryCup));
      show('spoon',Apt.times(located(drySpoon,.096),Apt.pitch(-.029)));
    }
    if(traces?.washed)show('porcelain',located([1.714,1.057,4.183]),true);
    if(traces?.pantry)show(traces.pantry.where,located(Apt.taskLanding.pantry));
    if(traces?.folded){
      show('linenPile',located([3.301,.984,2.388]));
      for(const y of [1.021,1.029,1.037])show('foldEnd',located([3.301,y,2.388]));
    }
    if(!job)return;
    if(job.water>.01){
      const f=job.water;
      const surface=job.waterHit??.781;
      const m=located([1.49,1.206,4.343]);
      m[5]=(1.206-surface)*f;
      show('tapFlow',m);
      for(let i=0;i<3;i++){
        const a=life.age*2.4+i*2.06;
        const m=located([1.49+.03*cos(a),surface+.003+.004*sin(8*a),4.343+.014*sin(a)],a);
        m[0]*=f;m[5]*=f;m[10]*=f;
        show('soap',m);
      }
    }
    if(job.arrived&&!job.stage&&['snack','soda'].includes(job.kind)){
      const m=Apt.traceLanding(job);
      const can=job.kind==='soda';
      m[13]=can?.983:.638;
      const f=job.crumbs??1;
      if(f>.01){
        for(let i=0;i<12;i++)m[i]*=f;
        show(can?'waterRing':job.where==='cookies'?'cakeCrumbs':'crispCrumbs',m);
      }
    }
  };
})();
