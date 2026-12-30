'use strict';
// Holiday props occupy places already reserved by the base apartment.
// Reuse one VAO and one pair of buffers even when scrubbing the calendar.
Apt.festiveApartment=(gl,apartment)=>{
  const [i,j,k,l,a,h]=apartment.occasionCuts,n=apartment.indices.length;
  const room=apartment.upload(gl,'ranges');
  let active='',accent=false,extra;
  function draw(start=0,count=n){
    if(!active)return room(start,count);
    room(0,i);room(j,k-j);room(l,a-l);room(h,n-h);extra();
  }
  draw.arrange=memory=>{
    const key=Object.hasOwn(Apt.festivals,memory?.season)?memory.season:'';
    const both=!!memory?.lunarAccent;
    if(key===active&&accent===both)return false;
    if(key){
      const batch=Apt.festivalLayout(key,both);
      if(extra)extra.replace(batch);
      else extra=batch.upload(gl,'replaceable');
    }
    active=key;accent=both;draw.decorated=!!key;
    return true;
  };
  return draw;
};

Apt.festivalModels=kit=>{
  const {PI,tau,sin,cos,unit,times,material:M}=Apt;
  const {branch,roll,place,petal,disc,blossom,knot,fruit,stage,rabbit}=kit;
  const {linen,metal,wood,ceramic,glow,indicator}=M;
  const pine=0x245c49,leaf=0x4e8463,rose=0xd5415c,blush=0xffabb0,wine=0x922441;
  const red=0xdb3928,amber=0xf09537,gold=0xf5bd62,light=0xffdc88,ivory=0xfff3db;
  const mint=0x76cab7,lilac=0xb49adc,blue=0x557bbe,navy=0x283865,bark=0x694033;
  const colors={
    christmas:[pine,0xc12331,ivory,gold],valentine:[wine,blush,rose,ivory],
    birthday:[lilac,blush,mint,gold],qixi:[navy,mint,0xfd95a3,gold,lilac],
    lunar:[0xab211d,red,gold,amber]
  };
  const pitch=a=>[1,0,0,0,0,cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1];
  // Local +Z faces the viewer. Helpers can be reused at dollhouse scale.
  const at=(b,x,y,z,yaw=0,tilt=0,s=1,lean=0)=>{
    let m=place(x,y,z,yaw);
    if(tilt)m=times(m,roll(tilt));
    if(lean)m=times(m,pitch(lean));
    if(s!==1)for(let i=0;i<12;i++)m[i]*=s;
    return branch(b,m);
  };
  function string(b,fn,n,r,c,m=metal,sides=5){
    let last=fn(0);
    for(let i=1;i<=n;i++){
      const next=fn(i/n);
      b.rod(last,next,r,c,m,sides,r,false);last=next;
    }
  }
  function polygon(b,x,y,z,points,c,m=linen,d=.002){
    // Folded paper with a dark edge and a second face.
    const n=points.length,pt=t=>points[Math.round(t*n)%n];
    for(const side of [-1,1])b.grid(n,1,c,m,(u,v)=>{
      const [dx,dy]=pt(side>0?u:1-u);
      return [[x+v*dx,y+v*dy,z+d*side],[0,0,side]];
    });
    b.grid(n,1,c,m,(u,v)=>{
      const [dx,dy]=pt(u),[a,h]=pt(u+1/n);
      return [[x+dx,y+dy,z+(1-2*v)*d],unit([dy-h,a-dx,0])];
    });
  }
  function star(b,x,y,z,r,c,m=metal,n=5){
    const p=Array.from({length:n*2},(_,i)=>{
      const t=i*PI/n,l=i%2?r*(n===4?.255:.446):r;
      return [l*sin(t),l*cos(t)];
    });
    polygon(b,x,y,z,p,c,m,r*.068);
  }
  const lobes=t=>[sin(t)**3,(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t)+2)/16];
  function heart(b,x,y,z,r,c,m=linen,d=.002){
    polygon(b,x,y,z,Array.from({length:40},(_,i)=>lobes(tau*i/40).map(q=>q*r)),c,m,d);
  }
  // A hand-lettered 04 · 11. Rounded zeros and flagged ones keep the
  // date legible at a distance, with no reliance on installed fonts.
  function date(b,x,y,z,size,c){
    const end=at(b,x,y,z,0,0,size);
    const stroke=(a,h,u,v)=>b.rod([a,h,0],[u,v,0],.069,c,linen,8);
    string(b,t=>[-1.395+.303*sin(tau*t),.49*cos(tau*t),0],26,.069,c,linen,8);
    stroke(-.524,.493,-.89,-.106);stroke(-.914,-.115,-.184,-.115);stroke(-.39,.242,-.39,-.493);
    disc(b,.094,0,.049,.09,c,.093);
    for(const X of [.685,1.392]){
      stroke(X-.21,.315,X+.03,.471);stroke(X,.49,X,-.45);stroke(X-.194,-.45,X+.196,-.45);
    }
    end();
  }
  function fu(b,x,y,z,r,c=gold){
    const end=at(b,x,y,z,0,0,r);
    const stroke=(a,h,u,v,w=.086)=>{
      const mid=at(b,(a+u)*.5,(h+v)*.5,0,0,Math.atan2(v-h,u-a));
      b.box(0,0,0,Math.hypot(u-a,v-h)+.053,w,.028,c,metal);
      mid();
    };
    stroke(-.56,.662,-.421,.515,.113);
    stroke(-.706,.354,-.227,.354);
    stroke(-.275,.333,-.463,.047);stroke(-.468,.047,-.74,-.165);
    stroke(-.454,.105,-.454,-.682,.107);stroke(-.431,.026,-.245,-.155);
    stroke(-.124,.607,.681,.607,.099);
    for(const [a,h,w] of [[.009,.407,.579],[-.042,-.061,.671]]){
      const bottom=h-(h>0?.252:.519);
      for(const t of [h,bottom])stroke(a,t,a+w,t);
      for(const t of [a,a+w])stroke(t,h,t,bottom);
    }
    stroke(.285,-.096,.285,-.586,.073);stroke(-.034,-.306,.604,-.306,.066);
    end();
  }
  function gift(b,x,y,z,w,h,c,ribbon,a=0){
    const d=w*.84,end=at(b,x,y,z,a);
    b.box(0,.49*h,0,w,h*.965,d,c,linen);
    b.box(0,.89*h,0,1.043*w,.22*h,1.04*d,c,linen);
    for(const s of [-1,1]){
      b.box(s*.504*w,h*.52,0,.011*w,h,w*.135,ribbon,linen);
      b.box(0,h*.52,s*.506*d,w*.135,h,.014*d,ribbon,linen);
      b.box(s*.525*w,h*.89,0,.011*w,.22*h,w*.135,ribbon,linen);
      b.box(0,h*.89,s*.525*d,w*.135,.22*h,.014*d,ribbon,linen);
      string(b,t=>[s*w*.157*(1-cos(t*tau)),h+w*(.099-.082*cos(t*tau)+.093*sin(t*tau)),
        w*.032*sin(t*tau)],12,w*.026,ribbon,linen,6);
    }
    b.box(0,h+.003,0,w*.136,.005,d*1.043,ribbon,linen);
    b.box(0,h+.003,0,w*1.046,.005,w*.136,ribbon,linen);
    b.ball(0,h+w*.047,0,w*.08,w*.056,w*.076,ribbon,linen,8);end();
  }
  function lantern(b,x,y,z,r){
    const end=at(b,x,y,z,0,0,r);
    b.ball(0,0,0,1,.864,1,0xf2381c,glow,20);
    for(let j=0;j<12;j++){
      const a=tau*j/12;
      string(b,t=>[1.005*cos(a)*cos((t-.5)*2.51),.865*sin((t-.5)*2.51),
        1.005*sin(a)*cos((t-.5)*2.51)],9,.021,j%3?0xbf2b19:gold,metal);
    }
    for(const s of [-1,1]){
      b.cyl(0,.835*s,0,.4,.164,gold,metal,16);
      b.cyl(0,.945*s,0,.353,.075,0x86251c,wood,16);
    }
    b.cyl(0,-1.174,0,.054,.481,gold,metal,6);
    b.ball(0,-1.258,0,.139,.177,.139,red,linen,10);
    b.cyl(0,-1.719,0,.182,.7,red,linen,10,.083);
    b.cyl(0,-1.492,0,.116,.061,gold,metal,10);
    end();
  }
  function wish(b,x,y,z,h,c,a=0,angle=0){
    const end=at(b,x,y,z,angle,a, h);
    b.rod([0,0,0],[0,-.228,0],.006,light,linen,5);
    b.box(0,-.593,0,.254,.801,.014,c,linen);
    for(const s of [-1,1]){
      const ink=c===ivory||c===gold?navy:ivory;
      disc(b,0,-.246,.01*s,.023,gold,.004);
      for(let j=0;j<5;j++)b.box(.022*sin(j*7),-.381-j*.079,.01*s,.051+.036*sin(j*2),.024,.006,ink);
      b.box(0,-.902,.01*s,.192,.014,.007,light);
    }
    end();
  }
  function flower(b,x,y,z,r,c,angle=0){
    // Petals spiral out from a tight centre. Roll the upper edge outward
    // and cup the base so the roses read from above and from the sofa.
    const end=at(b,x,y,z,angle,0,r,.833);
    const shade=Apt.rgb(c),tone=t=>shade.map(v=>Math.min(1,v*t));
    b.ball(0,-.15,0,.623,.528,.623,tone(.7),linen,10);
    for(let j=0;j<14;j++){
      const f=j/13,a=j*2.4,span=1.37-.567*f;
      const tint=tone(.86+.142*cos(j*1.82)+.117*f);
      b.grid(9,5,tint,linen,(u,v)=>{
        const t=a+(u*2-1)*span,tip=Math.sin(PI*u);
        const radius=.063+f*(.395+.241*v)+(.112+.228*f)*v**5+.024*sin(u*PI*3);
        const height=-.28+v*(1.115-.562*f+.272*tip+.124*(u-.5));
        const slope=.11+1.166*v**4+.287*f;
        return [[sin(t)*radius,height,cos(t)*radius],unit([sin(t),-slope,cos(t)])];
      });
    }
    end();
  }
  function evergreen(b){
    const random=Apt.seed(541);
    b.cyl(0,.346,0,.052,.685,bark,wood,12,.034);
    b.cyl(0,.094,0,.142,.178,wine,ceramic,28,.173);
    b.cyl(0,.169,0,.177,.009,gold,metal,30);
    // Fine scalloped edges, slightly different on each whorl of the tree.
    for(let j=0;j<8;j++){
      const r=.304-.0253*j,h=.376+.144*j;
      const phase=j*2.4,limbs=15-j;
      const tint=[0x144f3e,0x205d48,0x175743,0x216449,0x2e7251];
      const rim=t=>{
        const k=Math.cos(t*limbs+phase)*.51+Math.cos(t*limbs*3+phase*3)*.19+.28;
        return [r*(.891+.12*k),h-r*(.07+.31*k)];
      };
      const sides=limbs*10;
      b.grid(sides,4,tint[j%4],M.leaf,(u,v)=>{
        const t=tau*u,[rad,y]=rim(t),size=.018+(rad-.018)*(v*.598+.402*v*v);
        return [[sin(t)*size,(h+.268)*(1-v)+v*y,cos(t)*size],unit([sin(t),r*2.89,cos(t)])];
      });
      b.grid(sides,1,tint[0],M.leaf,(u,v)=>{
        const t=tau*(1-u),[rad,y]=rim(t);
        return [[sin(t)*v*rad,h*(1-v)+y*v,cos(t)*v*rad],unit([sin(t),-1,cos(t)])];
      });
      for(let i=0;i<limbs;i++){
        const t=(i*tau-phase)/limbs,[rad,y]=rim(t);
        const leave=at(b,0,h,0,t);
        for(let s=-1;s<=1;s++){
          const x=.093*r*s;
          b.rod([0,.072,r*.51],[x,y-h+.06*r,rad+.019-.008*Math.abs(s)],r*.146,
            tint[(7+j+i+s)%tint.length],M.leaf,6,.002,false);
        }
        leave();
      }
    }
    b.cyl(0,1.612,0,.013,.18,gold,metal,8);
    star(b,0,1.764,0,.137,light,glow);
    star(b,0,1.764,.012,.088,gold,metal);
    const loop=t=>{
      const a=t*tau*6.1,r=.313-t*.236;
      return [r*sin(a),.357+1.171*t-.033*cos(3*a),r*cos(a)];
    };
    string(b,loop,200,.0033,0xb59247,metal);
    for(let i=0;i<86;i++){
      const [x,y,z]=loop((i+.3)/86);
      b.ball(x,y,z,.012,.014,.012,i%4?0xffda86:0xff9459,indicator,8);
    }
    for(let j=0;j<6;j++){
      const n=11-j;
      for(let i=0;i<n;i++){
        const a=tau*(i+.48*random())/n,r=.274-.033*j,y=.409+j*.187+random()*.052,size=.022+.016*random();
        const x=r*sin(a),z=r*cos(a);
        b.cyl(x,y+.97*size,z,.009,.014,gold,metal,6);
        b.ball(x,y,z,size,size,size,[0xcf1931,gold,0xffeed1,0xef452b][(i+3*j)%4],metal,10);
      }
    }
    for(let j=0;j<4;j++){
      const a=[-.35,.72,-.79,.38][j],r=.297-.042*j;
      const leave=at(b,r*sin(a),.523+.266*j,r*cos(a),a,.15*(-1)**j);
      knot(b,0,0,0,.035-j*.003,0xd3212a);leave();
    }
    gift(b,-.128,0,.204,.159,.106,0xb42127,light,-.209);
    gift(b,.085,0,.181,.138,.167,ivory,red,.271);
    gift(b,.202,0,.038,.102,.103,pine,light,.03);
  }
  function balloons(b,love){
    const anchor=[.044,.255,0];
    const layers=love?[
      [-.139,1.435,-.013,.136,rose,.27],[.104,1.718,-.065,.152,blush,-.17],[.106,1.282,.099,.113,red,-.123]
    ]:[
      [-.139,1.343,.054,.119,blush,.14],[.121,1.426,-.119,.112,mint,-.16],
      [-.077,1.679,-.089,.131,lilac,.1],[.08,1.823,.112,.113,gold,-.13],[.099,1.484,.14,.108,ivory,-.21]
    ];
    for(const [x,y,z,r,c,a] of layers){
      const h=(love?.947:1.231)*r,tx=x+h*sin(a),ty=y-h*cos(a);
      string(b,t=>[anchor[0]*(1-t)+t*tx+.023*sin(t*6),anchor[1]*(1-t)+t*ty,t*z-.018*sin(t*PI)],17,.0017,gold);
      const leave=at(b,x,y,z,0,a);
      if(love){
        for(const side of [-1,1])b.grid(48,10,c,metal,(u,v)=>{
          const [dx,dy]=lobes(tau*(side>0?u:1-u)),h=v*PI*.5;
          return [[dx*r*sin(h),dy*r*sin(h),side*r*.454*cos(h)],unit([dx*sin(h),dy*sin(h),side*1.5*cos(h)])];
        });
        string(b,t=>{const [u,v]=lobes(t*tau);return [u*r,v*r,0]},46,.0029,c);
        petal(b,-.55*r,.455*r,.366*r,r*.062,r*.17,-.577,0xffd8c4,.003,ceramic);
      }else{
        b.grid(24,14,c,ceramic,(u,v)=>{
          const theta=v*PI-PI/2,t=tau*u,k=sin(theta),w=cos(theta)*(.98+.164*k);
          return [[r*w*sin(t),r*1.235*k,r*w*cos(t)],unit([w*sin(t),.84*k-.15*w*w,w*cos(t)])];
        });
        petal(b,-.449*r,.526*r,.868*r,.092*r,.214*r,-.416,ivory,.004);
      }
      b.cyl(0,-h,0,.014,.026,c,linen,9,.004);
      leave();
    }
    if(love){
      b.cyl(0,.106,0,.164,.201,bark,wood,28,.154);
      for(let i=0;i<24;i++)b.cyl(.156*sin(i*tau/24),.107,.156*cos(i*tau/24),.012,.207,0x9c6341,wood,6);
      b.cyl(0,.472,0,.084,.531,wine,ceramic,26,.111);
      b.cyl(0,.662,0,.112,.024,gold,metal,26);
      for(let j=0;j<15;j++){
        const a=j*2.4,k=Math.sqrt(j/15);
        const x=.235*sin(a)*k,z=.207*cos(a)*k,y=1.127-.291*k*k;
        b.rod([0,.602,0],[x,y,z],.0049,pine,M.leaf,7);
        const leave=at(b,x*.915,y-.066,z*.915,a,-.461);
        petal(b,.041,.016,.042,.09,.039,.464,leaf,.013,M.leaf);leave();
        flower(b,x,y,z,.066,[rose,wine,blush,0xdc223d,ivory][j%5],a);
      }
      knot(b,0,.638,.115,.052,blush);
    }else{
      gift(b,-.019,0,-.023,.341,.247,0xcf8c99,ivory,-.04);
      gift(b,-.047,.249,-.024,.262,.194,ivory,lilac,.184);
      gift(b,-.079,.448,-.013,.197,.172,mint,gold,-.18);
      gift(b,.148,0,.184,.151,.135,lilac,ivory,.31);
      // Three paper stars clipped to the strings.
      for(let j=0;j<3;j++){
        const y=.757+j*.137;
        star(b,[-.034,.111,-.087][j],y,.088,.056,[gold,blush,mint][j]);
      }
    }
  }
  function bamboo(b){
    const random=Apt.seed(7777),palette=colors.qixi;
    b.cyl(0,.154,0,.125,.308,navy,ceramic,30,.16);
    b.cyl(0,.286,0,.165,.029,light,metal,30);
    b.cyl(0,.313,0,.144,.012,bark,wood,26);
    for(let j=0;j<3;j++){
      const base=[0,.311,0],q=j-1;
      const stem=t=>[q*(.058*t+.157*t*t)-.043*sin(t*PI),base[1]+t*(1.625-Math.abs(q)*.284),q*.088*t];
      for(let i=0;i<8;i++){
        const p=stem(i/8),a=stem((i+1)/8);
        b.rod(p,a,.012-.0008*i,pine,M.leaf,7,.011-.0008*i);
        b.cyl(...a,.014-.0008*i,.009,0x8aac61,M.leaf,8);
        if(i===0)continue;
        const t=j*1.113+i*2.4,side=Math.sign(sin(t));
        const v=[.244*side+.027*q,a[1]+.093+random()*.103,.189*cos(t)];
        b.rod(a,v,.005,leaf,M.leaf,7,.002);
        for(let k=0;k<6;k++){
          const u=.3+.132*k,x=a[0]+(v[0]-a[0])*u,y=a[1]+(v[1]-a[1])*u,z=a[2]+(v[2]-a[2])*u;
          const leave=at(b,x,y,z,random()*1.62-.78,side*(k%2?-.817:-1.889)+.65*random());
          b.rod([0,0,0],[0,.114,0],.021,[pine,leaf,0x70a570][(i+j+k)%3],M.leaf,5,.0006);
          leave();
        }
        if(i%2===j%2||i===7)wish(b,...v,.165+random()*.069,palette[1+(i+j)%4],random()*.389-.186,j*.75-.755);
        else if(i>2){
          b.rod(v,[v[0],v[1]-.084,v[2]],.0016,light,metal,5);
          star(b,v[0],v[1]-.109,v[2],.036,light,glow);
        }
      }
    }
  }
  function citrus(b){
    const random=Apt.seed(2101);
    b.cyl(0,.173,0,.147,.334,0xae2521,ceramic,30,.186);
    for(const h of [.052,.29,.326])b.cyl(0,h,0,.157+h*.114,h===.326?.029:.009,gold,metal,30);
    b.cyl(0,.341,0,.17,.015,bark,wood,26);
    b.cyl(0,.691,0,.04,.714,bark,wood,10,.023);
    knot(b,0,.638,.045,.077,red);
    for(let j=0;j<22;j++){
      const a=j*2.4,r=.218-.045*cos(j*3.17)-.062*(j/22)**3;
      const end=at(b,0,.704+.737*(j/22),0,a);
      b.rod([0,-.074,0],[0,.242,r],.015,bark,wood,7,.006);
      for(let k=0;k<8;k++){
        const x=(random()-.5)*.245,y=.157+random()*.222,z=r*(.42+.517*random());
        const stop=at(b,x,y,z,random()*PI,.564+random()*PI);
        b.ball(0,0,0,.047,.117,.022,[pine,leaf,0x75a344][(j+k)%3],M.leaf,8);stop();
      }
      fruit(b,0,.119,r,.037);
      fruit(b,-.064,.263,r*.857,.032);
      if(j%3===1){
        const hang=at(b,.046,.047,r+.035,-a,.24*sin(a));
        b.rod([0,.111,0],[0,.055,0],.0021,gold,metal,5);
        b.box(0,0,0,.066,.118,.006,red,linen);
        const stamp=at(b,0,.006,.004,0,PI*.25);
        b.box(0,0,0,.032,.032,.002,gold,metal);stamp();hang();
      }
      end();
    }
    const leave=at(b,0,.184,.181,0,PI*.25);
    b.box(0,0,0,.154,.154,.006,gold,metal);b.box(0,0,.004,.139,.139,.004,red,linen);
    leave();fu(b,0,.184,.19,.065);
  }
  function wreath(b,r=.293){
    string(b,t=>[r*sin(t*tau),r*cos(t*tau),0],48,.056,pine,M.leaf,8);
    for(let j=0;j<32;j++){
      const a=j*tau/32,end=at(b,r*sin(a),r*cos(a),.021,0,-a);
      for(const s of [-1,1])petal(b,.023,s*.037,0,.034,.085,1.43+s*.762,j%3?leaf:pine,.021,M.leaf);
      if(j%3===1)for(const s of [-1,1])
        b.ball(s*.017,.022*sin(j*4),.026,.018,.018,.018,j%2?red:gold,ceramic,8);
      end();
    }
    knot(b,0,-r,.077,.074,0xc01728);
  }
  // Seasonal prints fit over just the art in the two existing oak frames.
  function print(b,key,dining){
    const w=dining?1.181:.825,h=dining?1.124:.995;
    const sheet={christmas:0xffebca,valentine:0xf8d7c9,birthday:0xfef0cf,qixi:navy,lunar:0xf8dea7};
    const line=key==='qixi'?light:key==='lunar'?red:bark;
    b.box(0,0,0,w,h,.007,sheet[key],linen);
    for(const s of [-1,1]){
      b.box(s*(.5*w-.032),0,.004,.004,h-.062,.002,line);
      b.box(0,s*(.5*h-.032),.004,w-.062,.004,.002,line);
    }
    const end=at(b,0,0,.012,0,0,dining?1.1:.91);
    if(key==='christmas'){
      if(!dining){
        wreath(b);star(b,0,.004,.014,.146,gold);
      }else{
        disc(b,.139,.187,0,.164,0xec6948);
        for(const [x,h,c] of [[-.275,-.07,0x77a48a],[.243,-.128,leaf],[-.041,0,pine]]){
          b.box(x,-.238+h,.002,.033,.149,.004,bark);
          for(let j=0;j<3;j++){
            const q=.206-j*.031;
            polygon(b,x,h-.067+.149*j,.005+j*.003,[[0,.183],[q,-.121],[-q,-.121]],c);
          }
        }
        star(b,-.041,.337,.016,.079,gold);
        b.ball(0,-.292,.014,.371,.053,.003,ivory,linen,32);
      }
    }else if(key==='valentine'){
      if(!dining){
        for(let k=0;k<3;k++)heart(b,0,0,.005*k,.357-k*.083,[wine,gold,rose][k]);
        for(let j=0;j<23;j++){
          const [x,y]=lobes(tau*j/23);
          blossom(b,x*.301,y*.301,.029,.03,j%2?ivory:blush);
        }
        heart(b,0,0,.017,.081,ivory);
      }else{
        // Love letter, tied with two little stems.
        const back=at(b,0,0,0,0,.107);
        for(const [x,y,r] of [[-.213,.151,.112],[.029,.287,.099],[.165,.134,.159]]){
          b.rod([0,-.118,0],[x,y,0],.006,pine,0,6);
          heart(b,x,y,.013,r,y>.16?wine:rose);
        }
        b.box(0,-.136,.018,.633,.368,.007,ivory);
        for(const s of [-1,1])b.rod([s*.315,.046,.023],[0,-.19,.023],.004,gold,metal,7);
        heart(b,0,-.169,.032,.075,wine);back();
      }
    }else if(key==='birthday'){
      disc(b,-.246,.269,0,.105,blush);
      disc(b,.227,-.234,0,.119,mint);
      for(let j=0;j<15;j++){
        const x=.332*sin(j*2.4),y=(j%2?1:-1)*(.18+.209*(j%7)/7);
        const leave=at(b,x,y,.011,0,j*2.3);
        if(j%3)star(b,0,0,0,.025+.013*(j%2),[blue,rose,gold][j%3],linen,4);
        else b.box(0,0,0,.017,.067,.003,lilac);
        leave();
      }
      if(dining)date(b,0,0,.016,.226,wine);
      else{
        for(let j=0;j<3;j++){
          const x=(j-1)*.087;
          b.box(x,.208,.013,.029,.13,.009,[lilac,rose,mint][j]);
          petal(b,x,.317,.022,.017,.037,-.195,amber,.006);
        }
        b.box(0,.017,.022,.471,.243,.014,0xe99f69,linen);
        b.box(0,.016,.033,.47,.058,.008,ivory);
        b.box(0,.117,.032,.489,.067,.012,blush);
        for(let j=0;j<9;j++)disc(b,-.214+j*.0535,.083,.041,.027,blush,.003);
        date(b,0,-.259,.018,.142,wine);
      }
    }else if(key==='qixi'){
      disc(b,.134,.148,0,.192,0xffdfa0);
      disc(b,.201,.206,.003,.175,navy);
      for(let j=0;j<75;j++){
        const x=sin(j*4.65)*.382,y=(j/75-.5)*.786;
        disc(b,x,y,.008,.003+.003*(j%3),[ivory,gold,lilac][j%3],.002,0,7);
      }
      for(let k=0;k<6;k++){
        const p=u=>[.72*(u-.5),.282*sin(u*4.3+1.045)+.016*(k-3)+.07*sin(u*9),.015];
        string(b,p,30,k%2?.004:.002,k%2?mint:lilac,linen,4);
      }
      star(b,-.178,.102,.025,.103,light,glow,4);
      star(b,.092,-.193,.024,.092,ivory,glow,4);
      if(dining)for(const s of [-1,1])wish(b,s*.365,.411,.041,.362,s>0?blush:mint,.167*s);
    }else{
      const panel=at(b,0,0,0,0,PI/4);
      b.box(0,0,0,.531,.531,.014,0xb0171e,linen);
      b.box(0,0,.008,.501,.501,.006,gold,metal);
      b.box(0,0,.012,.486,.486,.005,0xc92222,linen);panel();
      fu(b,0,.022,.023,.268,light);
      for(const s of [-1,1]){
        for(let j=0;j<5;j++){
          const a=.285+j*.04;
          blossom(b,s*(.348-.019*j),s*(a-.21),.026,.025,j%2?0xec7463:red);
        }
        if(dining){
          b.rod([s*.386,.432,.078],[s*.386,.321,.078],.0021,bark,wood,6);
          lantern(b,s*.386,.254,.078,.066);
        }
      }
    }
    end();
  }
  function garland(b,key,small=false){
    const palette=colors[key];
    const sag=small?.095:.197;
    const p=t=>[(t-.5)*(small?2.015:2.152),-4*t*(1-t)*sag,.014+.036*sin(t*PI)];
    string(b,p,32,.0031,0x745030,wood);
    for(const s of [0,1])disc(b,...p(s),.017,gold,.087,metal);
    const n=small?7:9;
    for(let i=0;i<n;i++){
      const u=(i+.5)/n,[x,y,z]=p(u),a=Math.atan2(-sag*4*(1-2*u),2.152);
      const end=at(b,x,y,z,0,a,small?.68:1);
      const c=palette[(i+1)%palette.length];
      if(key==='birthday'){
        polygon(b,0,0,0,[[-.082,0],[.082,0],[0,-.172]],c);
        star(b,0,-.059,.006,.034,ivory,linen);
      }else if(key==='valentine'){
        b.rod([0,0,0],[0,-.054,0],.002,gold,metal,5);
        heart(b,0,-.092,.003,i%2?.056:.076,i%2?blush:wine,linen,.006);
      }else if(key==='qixi'&&i%2===0)wish(b,0,0,0,.21,c,-.6*a);
      else if(key==='lunar'&&i%2===0){
        const loop=branch(b,roll(-a));
        b.rod([0,0,0],[0,-.087,0],.0022,red,linen,5);
        lantern(b,0,-.123,0,.057);
        loop();
      }else if(key==='christmas'&&i%2){
        b.rod([0,0,0],[0,-.089,0],.002,gold,metal,5);
        b.cyl(0,-.077,0,.017,.025,gold,metal,8);
        b.ball(0,-.123,0,.048,.05,.048,i%4===1?red:gold,ceramic,12);
      }else{
        b.rod([0,0,0],[0,-.096,0],.0021,gold,metal,5);
        star(b,0,-.114,0,.075,i%2?ivory:light,glow,key==='qixi'?4:5);
      }
      end();
    }
    for(let j=1;j<2*n;j+=2){
      const [x,y,z]=p((j+1)/(2*n));
      b.ball(x,y,z,.011,.014,.011,0xffcf73,indicator,8);
    }
  }
  Apt.festivalPendant=(b,key)=>{
    const palette=colors[key],tint=palette[1];
    b.rod([0,.382,0],[0,.108,0],.0015,bark,linen,6);
    b.ball(0,.11,0,.008,.009,.008,tint,ceramic,8);
    string(b,t=>[.105*sin(t*tau),.105*cos(t*tau),0],48,.0023,gold);
    if(key==='christmas'){
      const end=at(b,0,0,0,0,0,.226);
      wreath(b);star(b,0,.015,0,.112,gold);end();
    }else if(key==='valentine'){
      heart(b,0,0,0,.078,wine,ceramic,.005);
      heart(b,0,0,.0068,.06,blush,linen,.002);
      heart(b,0,0,.009,.034,rose,ceramic,.002);
      knot(b,0,.078,.009,.017,rose);
    }else if(key==='birthday'){
      b.box(0,-.021,0,.113,.085,.031,0xefaf69,linen);
      for(let i=0;i<2;i++)b.box(0,-.025+.04*i,0,.118,.021,.033,i?blush:ivory,linen);
      for(let i=-1;i<=1;i++){
        b.cyl(i*.032,.041,0,.005,.048,[mint,rose,lilac][i+1],ceramic,8);
        petal(b,i*.032,.074,0,.006,.013,-.105,amber,.004,glow);
      }
      date(b,0,-.026,.019,.027,wine);
    }else if(key==='qixi'){
      star(b,-.03,.012,0,.052,light,glow,4);
      star(b,.041,-.032,0,.032,ivory,glow,4);
      string(b,t=>[-.082+t*.163,-.04+.11*t+.011*sin(t*tau),-.006],16,.0021,mint);
    }else{
      lantern(b,0,.022,0,.058);fu(b,0,.024,.061,.034,ivory);
    }
    if(key!=='lunar')b.rod([0,-.105,-.006],[0,.105,-.006],.0017,gold,metal,6);
    if(key==='qixi'){
      for(let j=-1;j<=1;j++)wish(b,j*.046,-.093,0,.126-.022*Math.abs(j),palette[j+2],j*.074);
    }else{
      b.ball(0,-.115,0,.011,.012,.011,gold,metal,8);
      for(let j=-3;j<=3;j++)b.rod([0,-.122,0],[j*.006,-.208,0],.0032,tint,linen,6);
    }
  };
  // A low centrepiece leaves space for the meal and for the second cup.
  function dining(b,key){
    const palette=colors[key];
    b.cyl(0,.006,0,.141,.012,palette[0],linen,36);
    b.cyl(0,.018,0,.079,.014,gold,metal,24);
    b.cyl(0,.068,0,.077,.086,ivory,ceramic,24,.062);
    b.cyl(0,.117,0,.062,.018,gold,metal,24);
    b.cyl(0,.128,0,.058,.004,pine,M.leaf,20);
    if(key==='qixi'){
      for(const s of [-1,1]){
        const h=.273+s*.046;
        b.rod([0,.101,0],[.068*s,h,0],.0036,pine,wood,7);
        star(b,s*.068,h,0,.039,gold,metal,4);
        wish(b,s*.051,h-.022,.02,.102,s>0?mint:blush,-s*.367);
        petal(b,s*.073,.192,0,.019,.065,-s*1.263,leaf,.008,M.leaf);
      }
    }else if(key==='christmas'){
      for(let i=0;i<3;i++){
        const r=.094-.021*i;
        b.cyl(0,.174+.06*i,0,r,.119,pine,M.leaf,14,.012);
        for(let j=0;j<7;j++){
          const a=j*tau/7+i;
          b.ball(.803*r*sin(a),.138+.06*i,.803*r*cos(a),.011,.011,.011,(j+i)%2?gold:red,metal,8);
        }
      }
      star(b,0,.369,0,.037,light,glow);
    }else{
      for(let i=0;i<7;i++){
        const a=i*2.4,h=.224+.043*cos(a*3),x=.096*sin(a),z=.084*cos(a);
        b.rod([0,.115,0],[x,h,z],.0036,pine,M.leaf,6);
        const stop=at(b,x*.767,h-.033,z*.767,a,-.217);
        petal(b,.027,.011,0,.032,.071,-1.126,leaf,.015,M.leaf);stop();
        if(key==='valentine')flower(b,x,h,z,.045,i%2?rose:blush,a);
        else blossom(b,x,h,z,.04,palette[i%4]);
      }
      if(key==='lunar')knot(b,0,.118,.073,.034,red);
      if(key==='birthday'){
        b.rod([0,.112,0],[0,.312,0],.0021,bark,wood,6);
        b.box(0,.319,0,.145,.056,.008,blush,linen);
        date(b,0,.319,.005,.034,wine);
      }
    }
  }
  // A small unlit charm on the wardrobe, away from the pillow and duvet.
  function charm(b,key){
    for(const s of [-1,1])b.rod([s*.071,.264,0],[0,.126,.035],.003,gold,linen,5);
    const leave=at(b,0,0,.035);
    if(key==='christmas'){
      const ring=at(b,0,0,0,0,0,.382);
      wreath(b);ring();
    }else if(key==='valentine'){
      heart(b,0,.016,0,.133,wine,linen,.009);
      heart(b,0,.016,.014,.104,blush);
      knot(b,0,.101,.032,.042,rose);
    }else if(key==='birthday'){
      gift(b,0,-.048,0,.149,.14,lilac,ivory);
    }else if(key==='qixi'){
      star(b,0,.067,0,.083,light,metal,4);
      for(const s of [-1,1])wish(b,.029*s,.066,.003,.213,s<0?blush:mint,s*.215);
    }else{
      const frame=at(b,0,0,0,0,PI/4);
      b.box(0,0,0,.179,.179,.006,gold,metal);
      b.box(0,0,.005,.168,.168,.006,red,linen);frame();
      fu(b,0,0,.012,.095);
    }
    leave();
  }
  const {tray,miniature}=Apt.festivalGifts({...kit,at,string,star,heart,lobes,date,fu,gift,flower,lantern,wish,
    pine,leaf,rose,blush,wine,red,amber,gold,light,ivory,mint,lilac,blue,navy,bark,colors});
  Apt.festivalLayout=(key,both=false)=>{
    const b=new Apt.Batch();
    const theme=both?'lunar':key;
    // Floor decoration, table, shelf, two prints and two short strings.
    const feature={christmas:evergreen,valentine:b=>balloons(b,true),birthday:b=>balloons(b,false),qixi:bamboo,lunar:citrus};
    let end=at(b,.687,0,-1.828,1.227);feature[key](b);end();
    end=at(b,2.863,.446,-2.91,.674);tray(b,key);end();
    end=at(b,.612,.44,-3.501,PI/2);miniature(b,key);end();
    end=at(b,3.69,.772,.65,.096);dining(b,key);end();
    end=at(b,-4.469,.913,-.782,PI);charm(b,key);end();
    end=at(b,.396,1.6,-.91,PI/2);print(b,key,false);end();
    end=at(b,5.351,1.644,1.567,-PI/2);print(b,theme,true);end();
    end=at(b,.447,2.137,-3.49,PI/2);garland(b,theme);end();
    // To the left of the corkboard, clear of its photos and the monitor.
    end=at(b,-2.305,1.943,-1.397,PI/2,0,.568);garland(b,key,true);end();
    return b;
  };
};
