'use strict';
// Table coordinates in her seated frame. Key travel and fingertip goals
// share the same anchors; the desktop keyboard and mouse stay in the studio.
(()=>{
  const {PI,rotation,transform,pitch,times,clamp,sin,cos}=Apt;
  const laptop=rotation(Math.atan2(.77,.635),3.387,.4);
  laptop[13]=.7875;
  const world=(x,y,z)=>transform(laptop,[x,y,z]);
  const rise=x=>{x=clamp(x);return x*x*(3-2*x)};
  const hold=(x,a,b,r)=>rise((x-a)/r)*(1-rise((x-b)/r));
  const anchors=Apt.tableKeys={left:world(.069,.0185,-.044),right:world(-.069,.0185,-.044),
    sheet:world(.239,.006,.012),screen:world(0,.144,.066)};
  Apt.laptopInput=(age,weight=1)=>{
    // Short bursts of writing with variable reading time. Every few
    // pages the hands soften and she looks up from the keyboard.
    const u=age%143.7,rest=hold(u,125.4,140,2.57);
    const t=(age-u)*3*36/143.7+Math.min(u,125.4)*3*36/125.4;
    const input=Apt.study(t,weight);
    input.laptop=true;input.typing=1;input.clicks=[0,0];
    input.glance=Math.max(input.glance,hold(t%36,11.6,12.45,.74));
    input.check=hold(t%36,29.6,33.57,.98)*(1-rest);
    input.rest=rest;
    input.think=Math.max(input.think,rest);
    input.scan*=1-rest;
    input.press=input.press.map(x=>x*(1-rest));
    return input;
  };
  Apt.buildLaptop=build=>{
    const {metal,linen,ceramic,indicator}=Apt.material;
    const pearl=0xd7c4b7,ink=0x363540,key=0x47424d,paper=0xffedca,teal=0x456d6a;
    build('notebookBase',b=>{
      b.box(0,.006,-.045,.361,.012,.226,pearl,metal,.005);
      b.box(0,.0126,-.045,.357,.001,.219,0xe5d6c6,metal);
      b.box(0,.0136,-.032,.349,.0018,.115,ink,metal);
      b.box(0,.0138,-.124,.124,.0015,.059,0xa99083,metal);
      b.box(0,.0146,-.124,.121,.0014,.057,0xd4c2b4,metal);
      for(let j=0;j<=4;j++)for(let i=0;i<15;i++){
        if(j===4&&i>2&&i<11||Apt.playKeys.some(k=>k.i===i&&k.j===j))continue;
        b.box(.161-.023*i,.0166,-.044+.023*(1-j),.020,.0042,.019,key,metal,.0014);
      }
      for(const s of [-1,1]){
        b.rod([s*.073,.016,.061],[s*.158,.016,.061],.007,ink,metal,12);
        b.box(s*.1806,.006,-.038,.001,.004,.013,ink);
      }
      // Small paper notebook, tabs, and a pencil laid beside it.
      b.local(.256,.004,-.099,()=>{
        b.box(0,.003,0,.132,.006,.182,teal,linen,.0028);
        b.box(0,.007,0,.127,.006,.177,paper,0,.002);
        b.box(-.044,.0102,0,.001,.0005,.168,0xdb7f63);
        for(let i=0;i<10;i++){
          const length=i===0?.075:.043+.043*Math.abs(sin(i*4.17));
          b.box(.045-length/2,.0107,.051-i*.012,length,.0005,i===0?.003:.0015,i===0?0x873b32:0xb5a685);
        }
        b.box(-.046,.011,.072,.052,.001,.021,0xffbd63);
        b.rod([.052,.015,.071],[.052,.015,-.043],.004,0x396c70,metal,10);
        b.rod([.052,.015,-.043],[.052,.015,-.053],.004,0xe3af68,metal,10,.0009);
      });
    });
    build('notebookLid',b=>{
      b.box(0,.116,.002,.362,.232,.009,pearl,metal,.0044);
      b.box(0,.116,-.0028,.356,.223,.002,0x22222b,metal);
      b.cyl(0,.222,-.004,.002,.003,0x434453);
      b.box(0,.115,-.0044,.34,.201,.001,0x403c44,48);
      // A small embossed swallow, and a corner sticker in warm enamel.
      for(const s of [-1,1]){
        b.rod([0,.122,.007],[s*.018,.135,.007],.003,0x99776c,metal,10,.00048);
        b.rod([0,.122,.007],[s*.004,.115,.007],.0018,0x99776c,metal,8,.0005);
      }
      b.box(.124,.176,.007,.070,.045,.0013,0xfff2d7,0,.0005);
      b.box(.124,.176,.0079,.063,.038,.001,teal,0,.0004);
      b.ball(.114,.181,.0086,.009,.009,.0006,0xf5b65e,0,12);
      b.box(.124,.169,.0087,.058,.002,.001,0xffeacc);
      b.box(.124,.165,.0087,.021,.0015,.001,paper);
    });
    for(const space of [0,1])build('notebookKey'+space,b=>{
      b.box(0,0,0,space?.175:.02,.0042,.019,space?0xbc7152:key,metal,.0014);
      b.box(0,.0022,0,space?.028:.0055,.00036,.0017,0xe5d8c1);
    });
    build('earbuds',b=>{
      for(const s of [-1,1]){
        b.ball(.082*s,0,.002,.008,.009,.006,paper,ceramic,16);
        b.rod([s*.084,0,.001],[s*.085,-.016,.005],.0037,paper,ceramic,12,.0032);
        b.ball(.089*s,.001,.004,.0024,.003,.0033,0x867163,metal,10);
      }
    });
  };
  Apt.drawLaptop=(hero,show,located)=>{
    const {life}=hero;
    if(life.scene.pose!=='work'||!hero.seat)return;
    const {controls}=life,k=life.weight;
    const open=rise(k/.72);
    const angle=PI/2+.248;
    const lid=times(located([0,.017,.061]),pitch(-PI/2+angle*open));
    show('notebookBase',laptop);
    show('notebookLid',times(laptop,lid));
    Apt.playKeys.forEach(({x,z,j},i)=>{
      const y=.0166-.00318*(controls?.press?.[i]||0);
      show('notebookKey'+ +(j===4),times(laptop,located([-.058-x-(j===4?.011:0),y,.116-z])));
    });
  };
})();
