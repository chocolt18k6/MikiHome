'use strict';
// Objects are full-room meshes, so the shelf, table, glass reflection,
// the close-up camera and the unwrapping pose all see the same souvenir.
(()=>{
  const {PI,sin,cos,times,material:M}=Apt;
  const milk=0xffedcb,clay=0xbd6d4e,ink=0x302d3c,teal=0x287570,sun=0xedab48;
  const metal=M.metal,pile=M.linen,glaze=M.ceramic;
  Apt.buildSouvenirs=build=>{
    const pair=[-1,1];
    for(const id of ['panda','kitten','seal'])build('gift-'+id,b=>{
      const panda=id==='panda',cat=id==='kitten',seal=id==='seal';
      const body=panda?0xffefcf:cat?0xeeb97f:0xb8d3d3,contrast=panda?ink:cat?0xb16438:0x73a8b4;
      const ball=(x,y,z,w,h,d,c,m=pile,n=14)=>b.ball(x,y,z,w,h,d,c,m,n);
      ball(0,.038,0,.047,.042,.041,body,pile,20);
      ball(0,.04,.026,.037,.033,.022,milk);
      for(const s of pair){
        ball(s*.036,.018,.025,.019,.019,.026,contrast);
        ball(s*.047,.043,0,.013,.021,.018,contrast);
        if(cat)b.cyl(.031*s,.124,0,.018,.04,contrast,pile,6,.001);
        if(panda){
          ball(.041*s,.12,0,.022,.021,.014,ink);
          ball(.041*s,.12,.008,.013,.013,.009,0x675050);
        }
      }
      ball(0,.092,0,.06,.046,.05,body,pile,24);
      for(const s of pair){
        if(panda)ball(.023*s,.094,.044,.014,.016,.006,ink);
        ball(.022*s,.095,panda?.049:.045,.006,.0067,.004,0x211e26,glaze);
        ball(.022*s-.001,.097,panda?.053:.048,.0019,.0019,.001,milk,glaze,8);
        ball(.035*s,.083,.039,.008,.005,.0025,0xf19583);
        ball(.008*s,.084,.048,.011,.008,.006,milk);
        b.rod([0,.083,.054],[s*.006,.08,.053],.0008,ink,0,6);
        if(seal||cat)for(const y of [.083,.079])
          b.rod([s*.018,y,.048],[s*.047,y+(y>.08?.004:-.004),.046],.00076,ink,0,6);
      }
      ball(0,.088,.055,.005,.0036,.0026,ink,metal);
      if(cat)for(let j=-1;j<=1;j++)ball(j*.012,.119,.037,.003,.01,.004,contrast);
      if(panda){
        b.rod([-.045,.026,.038],[.036,.066,.054],.003,0x688454,pile,9);
        ball(.038,.063,.054,.014,.004,.004,0x799458);
        ball(.022,.065,.055,.005,.008,.003,0x809c54);
      }else{
        b.cyl(0,.055,0,.048,.008,clay,pile,24);
        ball(0,.05,.047,.006,.007,.004,sun,metal);
      }
    });
    build('gift-tram',b=>{
      b.box(0,.039,0,.153,.061,.067,teal,metal,.006);
      b.box(0,.055,0,.154,.032,.068,milk,metal,.004);
      b.box(0,.072,0,.16,.01,.072,0xc6b79e,metal,.004);
      b.box(0,.078,0,.066,.011,.037,0x797783,metal,.002);
      for(const s of pair){
        for(let j=-3;j<=3;j++){
          b.box(.021*j,.052,s*.034,.017,.019,.002,0x373645,metal);
          b.box(.021*j,.05,s*.035,.014,.011,.001,0x7fabb4,metal);
        }
        b.box(0,.031,.034*s,.153,.005,.002,sun);
        for(const f of pair)b.ball(.049*s,.012,.026*f,.012,.012,.006,ink,metal,14);
        b.box(s*.076,.053,0,.002,.023,.053,ink);
        b.ball(s*.077,.028,.016,.002,.005,.005,sun);
      }
    });
    build('glazed',b=>{
      for(let i=0;i<9;i++){
        b.rod([0,-.057+.113*i/9,0],[0,-.057+.113*(i+1)/9,0],.037+.006*i/9,
          [0x935f4b,0x9a6654,0x936348,0xf1d294,0x9baf99,0x56868b,0x397489,0x2d5264,0xd89d52][i],
          glaze,40,.037+.006*(i+1)/9,false);
      }
      b.cyl(0,-.056,0,.037,.003,0x96583e,glaze,28);
      b.rod([0,.056,0],[0,-.049,0],.0387,milk,glaze,40,.034,false);
      b.cyl(0,-.049,0,.034,.002,milk,glaze,36);
      b.grid(40,7,0xe3ad5c,glaze,(u,v)=>{
        const a=2*PI*u,s=cos(PI*v),r=.0408+.0022*s;
        return [[r*cos(a),.056+.0021*sin(PI*v),r*sin(a)],[s*cos(a),sin(PI*v),s*sin(a)]];
      });
      for(let i=0;i<21;i++){
        const a=i*2*PI/21,y=.033+.006*sin(5*a);
        b.ball(.042*cos(a),y,.042*sin(a),.002,.002,.002,milk,0,8);
      }
    });
    build('gift-folio',b=>{
      for(let i=0;i<2;i++)b.local(.004*i,-.002*i,.11*i,()=>{
        const y=.009+.018*i,c=i?teal:clay;
        b.box(0,y,0,.105,.017,.148,c,pile,.003);
        b.box(.003,y,.001,.101,.011,.145,milk);
        b.box(0,y+.009,0,.067,.001,.084,0xffdfa6);
        b.box(0,y+.0095,0,.06,.001,.076,c);
        b.cyl(.009,y+.0105,.014,.013,.001,sun,metal,18);
        for(let j=0;j<3;j++)b.box(0,y+.011,-.008-.006*j,.039-.006*j,.001,.002,milk);
        b.box(.028,y,-.062,.011,.001,.057,sun,pile);
      });
    });
    build('gift-ticket',b=>{
      b.box(0,0,0,.147,.061,.002,milk,0,.001);
      b.box(.015,0,.001,.107,.054,.001,0x634f7c);
      b.box(-.055,.014,.001,.029,.018,.001,0xe39f53);
      for(let j=0;j<10;j++)b.box(-.066+.0024*j,-.009,.001,j%2?.001:.002,.016,.0008,ink);
      for(let j=0;j<6;j++)b.box(-.039,.024-.009*j,.0016,.001,.004,.001,clay);
      for(let j=0;j<4;j++)b.box(.027,.013-.007*j,.002,.043+.021*sin(j),.002,.001,milk);
      for(const x of [-.026,-.013]){
        b.ball(x,-.009,.002,.006,.004,.001,sun,metal,10);
        b.box(x+.005,.002,.002,.002,.023,.001,sun);
      }
      b.box(-.014,.014,.002,.015,.004,.001,sun);
      b.box(.053,.024,.003,.013,.024,.004,0x9e7846,metal,.0017);
    });
    build('gift-bloom',b=>Apt.garden(b).vase(0,0,0,.474,0xd79267,3));
    build('gift-marker',b=>{
      b.box(0,0,0,.016,.079,.0016,clay,pile);
      b.ball(0,-.025,.002,.009,.01,.003,sun,metal,12);
      for(let i=0;i<5;i++)b.ball(.005*sin(i*PI*.4),-.025+.005*cos(i*PI*.4),.004,.003,.003,.002,milk);
    });
  };
  Apt.drawSouvenirs=(hero,show,located)=>{
    const {life}=hero;
    const entry=key=>Apt.brought(life,key);
    const figure=entry('figure'),ticket=entry('tickets'),flowers=entry('flowers');
    if(figure)show('gift-'+figure.model,located([.639,.441,-3.169],1.17));
    if(ticket){
      const m=times(located([-2.241,1.408,-2.399],PI/2),Apt.aim([1,0,0],[1,.097,0]));
      show('gift-ticket',m);
    }
    if(flowers&&life.now-flowers.back<4200||life.traces?.provisions?.where==='flowers')
      show('gift-bloom',located([2.526,.965,4.193]));
    if(entry('book')){
      show('gift-folio',located([.626,.441,-2.584],1.53));
      const book=life.props.find(p=>p.id==='book');
      if(book&&life.memory&&!life.memory.turning)
        show('gift-marker',times(book.model,located([0,-.105,-.008])));
    }
  };
})();
