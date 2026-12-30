'use strict';
// Cupboard keepsakes and tea-table still lifes share a few tiny models.
// +Y is up, +Z the near edge of each tray. Units are metres at full size.
Apt.festivalGifts=kit=>{
  const {PI,tau,sin,cos,unit,cross,sub,material:M}=Apt;
  const {linen,metal,ceramic,wood,glow}=M;
  const {at,string,star,heart,lobes,date,fu,gift,flower,lantern,wish,petal,disc,fruit,stage,rabbit,
    pine,leaf,rose,blush,wine,red,amber,gold,light,ivory,mint,lilac,blue,navy,bark,colors}=kit;
  const biscuit=0xbd6938,cocoa=0x542b23,icing=0xfffaee;
  function plate(b,x,y,z,r,tint=ivory){
    b.cyl(x,y+.008,z,r*.78,.012,tint,ceramic,48,r);
    b.cyl(x,y+.015,z,r,.004,gold,metal,48);
    b.cyl(x,y+.018,z,r*.951,.005,tint,ceramic,48,r*.984);
    b.cyl(x,y+.021,z,r*.783,.0013,0xf3d3a4,ceramic,48);
  }
  function cup(b,x,z,tint,cacao=false){
    const end=at(b,x,.002,z,x>0?-.26:PI+.26);
    b.cyl(0,.004,0,.073,.008,ivory,ceramic,28,.083);
    b.cyl(0,.009,0,.083,.003,gold,metal,28);
    b.cyl(0,.011,0,.08,.002,ivory,ceramic,28);
    b.cyl(0,.017,0,.036,.009,tint,ceramic,24);
    b.rod([0,.021,0],[0,.112,0],.037,tint,ceramic,32,.054,false);
    b.rod([0,.112,0],[0,.096,0],.05,ivory,ceramic,32,.046,false);
    b.cyl(0,.11,0,.054,.004,gold,metal,32);
    b.cyl(0,.113,0,.051,.003,cacao?cocoa:0xb46526,ceramic,32);
    string(b,t=>[.042+.037*sin(t*PI),.066+.033*cos(t*PI),0],16,.006,tint,ceramic,8);
    for(let j=0;j<12;j++){
      const a=j*tau/12;
      const leave=at(b,.046*sin(a),.071,.046*cos(a),a,0,1,.18);
      if(cacao)star(b,0,0,.001,.009,ivory,linen,4);
      else b.box(0,0,0,.002,.042,.0015,light,metal);
      leave();
    }
    if(cacao){
      for(let j=0;j<5;j++)b.cyl(.021*sin(j*tau/5),.117,.021*cos(j*tau/5),.008,.012,ivory,linen,12);
      const p=t=>t<.65?[.032+.048*t,.099+.151*t,-.012]:
        [.081-.018*cos((t-.65)*PI/.35),.197+.018*sin((t-.65)*PI/.35),-.012];
      for(let j=0;j<22;j++)b.rod(p(j/22),p((j+1)/22),.0054,j%2?icing:red,linen,8);
    }else for(let j=0;j<7;j++){
      const t=j*2.4;
      b.ball(.028*sin(t),.115,.028*cos(t),.005,.001,.002,0xf7bc52,linen,6);
    }
    end();
  }
  function house(b){
    b.box(0,.084,0,.217,.168,.195,biscuit,linen,.006);
    b.rod([-.109,.165,0],[.109,.165,0],.006,ivory,linen,8);
    // Gable ends, piped edges and snowy scallops on both slopes.
    for(const s of [-1,1]){
      const end=at(b,0,0,0,s>0?0:PI);
      b.grid(1,1,biscuit,linen,(u,v)=>[[.216*(u-.5)*(1-v),.164+.113*v,.0975],[0,0,1]]);
      b.box(0,.053,.099,.049,.102,.005,cocoa,wood);
      disc(b,0,.102,.102,.0245,cocoa,.006);
      disc(b,.013,.053,.108,.004,gold,.006);
      disc(b,0,.204,.1,.023,ivory,.006);
      disc(b,0,.204,.103,.017,light,.006,glow);
      for(const q of [-1,1]){
        const x=q*.068;
        b.box(x,.087,.1,.058,.063,.006,ivory);
        for(const i of [-1,1])for(const j of [-1,1])b.box(x+i*.012,.087+j*.014,.104,.019,.022,.004,0xffbf44,glow);
        b.box(.11*q,.079,0,.005,.073,.097,ivory);
        for(const z of [-.022,.022])b.box(.114*q,.079,z,.005,.06,.037,light,glow);
        b.box(.107*q,.081,.097,.009,.163,.009,ivory);
      }
      for(let j=0;j<9;j++){
        const x=(j-4)*.023;
        b.ball(x,.135+.011*cos(j*PI),.102,.009,.009,.008,[rose,icing,pine][j%3],ceramic,8);
      }
      end();
      const leave=at(b,s*.061,.219,0,0,-s*.815);
      b.box(0,0,0,.196,.017,.24,bark,linen);
      b.box(0,.011,0,.196,.011,.241,icing,linen,.004);
      for(let i=0;i<7;i++){
        b.ball(s*.093,.003,.033*(i-3),.014,.015,.0185,icing,linen,8);
        for(let k=0;k<3;k++)b.ball((k-1)*.059,.017,.033*(i-3),.01,.007,.01,
          [0xd91e28,leaf,amber][(i+2*k)%3],ceramic,8);
      }
      leave();
    }
    b.box(.073,.258,-.052,.042,.093,.04,biscuit,linen);
    b.box(.073,.306,-.052,.05,.011,.05,icing,linen,.005);
    for(const x of [-.149,.139]){
      const z=x>0?.093:.052,h=x>0?.132:.198;
      for(let j=0;j<3;j++){
        const r=h*(.296-.039*j);
        b.cyl(x,h*(.285+j*.236),z,r,h*.523,pine,M.leaf,14,.007);
        b.cyl(x,h*(.425+j*.236),z,r*.592,h*.281,icing,linen,14,.004);
      }
      star(b,x,h*1.083,z,.018,light,glow);
    }
  }
  function berry(b,x,y,z,a){
    const end=at(b,x,y,z,a,0,1,.174);
    b.ball(0,0,0,.022,.028,.022,0xe12627,ceramic,12);
    for(let j=0;j<5;j++){
      const q=j*tau/5;
      b.ball(.016*sin(q),-.017,.016*cos(q),.0015,.0026,.0015,light,0,6);
      b.ball(.0217*sin(q+.5),.003,.0217*cos(q+.5),.0016,.0024,.0016,0xffbd78,0,6);
      b.ball(.017*sin(q),.016,.017*cos(q),.0014,.002,.0014,0xffbd78,0,6);
      b.local(.011*sin(q),.011*cos(q),q,()=>b.ball(0,-.02,0,.006,.004,.012,leaf,M.leaf,6));
    }
    end();
  }
  function cake(b,scale=1){
    b.cyl(0,.071,0,.157,.142,ivory,linen,56);
    for(const y of [.031,.083]){
      b.cyl(0,y,0,.158,.019,0xf1bf7e,linen,56);
      b.cyl(0,y+.011,0,.1583,.007,0xed6962,linen,56);
    }
    b.cyl(0,.125,0,.16,.031,icing,linen,56);
    // Soft frosting that spills lower in some places.
    for(let j=0;j<36;j++){
      const t=tau*j/36,h=.018+.017*(1+cos(j*2.6))*.5;
      b.ball(.147*sin(t),.118,.147*cos(t),.017,h,.017,icing,linen,8);
    }
    b.cyl(0,.14,0,.161,.009,icing,linen,56,.155);
    for(let j=0;j<16;j++){
      const t=j*tau/16,x=.127*sin(t),z=.127*cos(t);
      if(j%2)berry(b,x,.169,z,t);
      else{
        // Fluted rosettes on the rim.
        b.grid(24,7,icing,linen,(u,v)=>{
          const a=tau*u+1.7*v,s=.019*(1-v*v),r=s*(1+.215*cos(u*6*tau));
          return [[x+r*sin(a)+.008*v*v,.144+.042*v,z+r*cos(a)],unit([sin(a),v,cos(a)])];
        });
      }
    }
    for(const [x,z,h,c] of [[-.067,-.024,.109,blush],[.003,-.055,.142,mint],[.061,.013,.104,lilac]]){
      const y=.144+h;
      b.cyl(x,.144+h/2,z,.0075,h,c,linen,12);
      string(b,t=>[x+.0076*sin(t*tau*4),.147+t*(h-.005),z+.0076*cos(t*tau*4)],53,.0017,ivory,linen);
      b.cyl(x,y+.006,z,.00145,.014,bark,0,6);
      // The flame shader reads height, candle phase and scale from RGB.
      const flame=[0,x*5+.5,scale];
      b.grid(12,12,flame,M.flame,(u,v)=>{
        flame[0]=v;
        const a=tau*u,w=.014*Math.sqrt(Math.max(0,sin(PI*v)))*(1-v*.915);
        return [[x+w*sin(a),y+.006+.041*v,z+w*cos(a)],unit([sin(a),1.91*v-.54,cos(a)])];
      });
    }
    const end=at(b,0,.106,.177,0,0,1,-.29);
    b.box(0,0,0,.137,.049,.012,cocoa,linen,.006);
    date(b,0,0,.007,.033,light);end();
  }
  function pralines(b){
    const end=at(b,-.021,.023,.018,-.123,0,1,-PI/2);
    heart(b,0,0,0,.213,wine,linen,.016);
    heart(b,0,0,.017,.209,gold,metal,.002);
    heart(b,0,0,.02,.196,biscuit,linen,.002);
    // Two lobes need a deeper notch than an ordinary circular tray.
    for(const [r,c,w] of [[.21,wine,.0049],[.206,gold,.0039]]){
      string(b,t=>[...lobes(t*tau).map(a=>a*r),.041],52,w,c);
      b.grid(52,1,c,linen,(u,v)=>{
        const [x,y]=lobes(u*tau);
        return [[r*x,r*y,.016+.025*v],unit([x,y,.13])];
      });
    }
    let i=0;
    for(const [y,n] of [[.112,4],[.054,6],[-.004,5],[-.062,3],[-.118,1]]){
      for(let j=0;j<n;j++){
        const x=.058*(j-(n-1)*.5)+(n===4&&y>0?Math.sign(j-1.5)*.055:0);
        const leave=at(b,x,y,.022,0,.226*sin(2.4*i));
        disc(b,0,0,.003,.027,0x612e21,.003,linen,16);
        const shell=[cocoa,0x8e4c31,ivory,0x673529][i%4];
        if(i%4===0){
          heart(b,0,0,.014,.021,0xd33645,ceramic,.013);
          heart(b,0,0,.027,.014,blush,ceramic,.002);
        }else if(i%4===1){
          b.ball(0,0,.013,.022,.022,.018,shell,ceramic,12);
          for(let k=0;k<8;k++)disc(b,.011*sin(2.4*k),.011*cos(2.4*k),.03,.0028,light,.006,0,7);
        }else{
          b.box(0,0,.014,.039,.039,.025,shell,ceramic);
          for(let k=-1;k<=1;k++)
            b.rod([-.018,-.009+k*.01,.027],[.018,.009+k*.01,.027],.002,i%2?blush:cocoa,0,6);
        }
        leave();i++;
      }
    }
    end();
    for(const [x,z,h,c] of [[.151,-.197,.199,rose],[.041,-.266,.172,blush],[.268,-.202,.167,wine]]){
      b.rod([.148,.1,-.262],[x,h,z],.0047,pine,M.leaf,7);
      petal(b,x-.032,h-.051,z,.023,.066,1.126,leaf,.011,M.leaf);
      flower(b,x,h,z,.071,c,.11);
    }
    b.cyl(.148,.056,-.262,.056,.108,wine,ceramic,24,.041);
    b.cyl(.148,.112,-.262,.046,.011,gold,metal,24);
    b.cyl(.148,.118,-.262,.039,.002,bark,ceramic,24);
    const letter=at(b,.142,.007,.264,-.34,0,.922,-PI/2);
    b.box(0,0,0,.182,.123,.006,ivory,linen);
    for(const s of [-1,1])b.rod([s*.091,.061,.004],[0,-.014,.004],.0016,gold,metal,5);
    disc(b,0,-.012,.008,.018,wine,.006,ceramic,18);
    heart(b,0,-.011,.012,.011,light);
    const note=at(b,-.067,.087,-.002,0,.072);
    b.box(0,0,0,.14,.073,.003,0xffe9ca,linen);
    for(let j=0;j<2;j++)string(b,t=>[-.05+.084*t,.006+.005*sin(t*52+2.7*j)*cos(t*11)+.014*j,.002],34,.0008,bark);
    heart(b,.051,.023,.003,.008,rose);note();letter();
    cup(b,-.282,-.134,rose);
  }
  function crane(b,x,y,z,size,c,yaw){
    const end=at(b,x,y,z,yaw,0,size);
    function fold(a,u,v,shade){
      const n=unit(cross(sub(u,a),sub(v,a)));
      b.grid(1,1,shade,linen,(t,k)=>[k?v:t?u:a,n]);
    }
    const top=[0,.57,0],neck=[.816,1.063,-.062],tail=[-1.102,.944,.042],beak=[1.047,.796,-.067];
    for(const s of [-1,1]){
      const side=[0,.119,s*.344],a=[-.422,.143,0],h=[.433,.157,0],tip=[-.218,1.042,s*1.317];
      fold(a,side,top,c);fold(top,side,h,ivory);
      fold(side,tip,a,c);fold(side,h,tip,light);
      fold(h,[.3,.502,.1*s],neck,c);
      fold([.3,.502,.1*s],h,top,c);
      fold(neck,[.714,.867,s*.061],beak,gold);
      fold(a,tail,[-.3,.444,s*.1],ivory);
      fold(a,[-.3,.444,s*.1],top,c);
    }
    end();
  }
  function stars(b){
    b.cyl(0,.013,.021,.218,.024,navy,ceramic,42,.232);
    b.cyl(0,.027,.021,.232,.005,gold,metal,42);
    b.cyl(0,.032,.021,.222,.006,navy,ceramic,42);
    for(let j=0;j<7;j++){
      const t=j*tau/7,x=.148*sin(t),z=.021+.148*cos(t);
      const c=[mint,blush,lilac,blue,mint,lilac,blush][j];
      b.ball(x,.055,z,.047,.03,.047,c,ceramic,16);
      b.ball(x,.078,z,.036,.012,.036,ivory,ceramic,12);
      const end=at(b,x,.09,z,t,0,1,-PI/2);
      star(b,0,0,0,.025,j%2?gold:amber,ceramic);
      end();
    }
    crane(b,-.044,.027,.018,.062,blush,.129);
    crane(b,.043,.029,-.005,.052,mint,PI-.26);
    cup(b,-.272,-.122,navy);
    cup(b,.293,.048,mint);
    for(const s of [-1,1]){
      const end=at(b,.212*s,.006,.197,-s*.61,0,.859,-PI/2);
      wish(b,.021,.102,0,.191,s===1?lilac:mint,.363);end();
    }
  }
  function ingot(b,x,y,z,r,a){
    const end=at(b,x,y,z,a,0,r);
    b.ball(0,.312,0,.956,.31,.557,gold,metal,14);
    b.ball(0,.582,0,.536,.397,.456,light,metal,12);
    for(const s of [-1,1])petal(b,.783*s,.512,0,.215,.42,-s*.508,gold,.49,metal);
    end();
  }
  function prosperity(b){
    plate(b,-.053,0,-.073,.169,wine);
    for(const [x,y,z] of [[-.126,.082,-.089],[-.028,.082,-.158],[-.046,.082,.001],[.041,.082,-.057],
      [-.036,.175,-.071]])fruit(b,x,y,z,.066);
    for(const [x,z,a] of [[.182,.061,-.144],[.055,.202,.403],[-.115,.218,-.287]]){
      const end=at(b,x,.009,z,a,0,1,-PI/2);
      b.box(0,0,0,.103,.173,.006,0xce2422,linen);
      for(const s of [-1,1])b.box(0,s*.076,.004,.099,.004,.002,gold,metal);
      const panel=at(b,0,.006,.004,0,PI/4);
      b.box(0,0,0,.062,.062,.002,0xa3141a,linen);panel();
      fu(b,0,.006,.007,.035,light);end();
    }
    ingot(b,-.202,.003,.121,.067,.116);
    ingot(b,.193,.005,.174,.049,-.144);
    for(const [x,z] of [[.222,-.154],[-.274,-.052]]){
      b.cyl(x,.041,z,.054,.074,red,ceramic,36,.089);
      b.cyl(x,.064,z,.084,.006,light,metal,36);
      b.cyl(x,.081,z,.091,.009,gold,metal,36);
      b.cyl(x,.087,z,.085,.005,0xf7d5a0,ceramic,36);
      for(let i=0;i<5;i++){
        const t=tau*i/5;
        b.ball(x+.052*sin(t),.088,z+.052*cos(t),.026,.017,.026,i%3?ivory:blush,ceramic,10);
      }
      b.ball(x,.088,z,.024,.02,.024,icing,ceramic,12);
      for(let i=0;i<12;i++)b.ball(x+.028*sin(i*2.4),.102,z+.026*cos(i*2.4),.004,.002,.003,amber,0,6);
    }
  }
  function tray(b,key){
    const trim=colors[key];
    b.cyl(0,.001,0,.424,.002,trim[0],linen,80);
    for(const r of [.383,.408])b.rod([0,.001,0],[0,.003,0],r,gold,metal,80,r+.003,false);
    const edge=at(b,0,.002,0,0,0,1,-PI/2);
    for(let i=0;i<36;i++){
      const a=tau*i/36;
      if(i%3===0)star(b,.394*sin(a),.394*cos(a),.001,.009,light,linen,4);
      else disc(b,.394*sin(a),.394*cos(a),.001,.003,ivory,.001,0,6);
    }
    edge();
    const leave=at(b,0,.002,0);
    if(key==='christmas'||key==='birthday'){
      const christmas=key==='christmas';
      plate(b,0,0,0,.211);
      const end=at(b,0,.022,0);
      if(christmas)house(b);else cake(b);end();
      if(christmas){
        for(const s of [-1,1])cup(b,.279*s,s*.061,s<0?red:pine,true);
        for(let j=0;j<4;j++){
          const sub=at(b,(j-1.5)*.102,.011,.283-.022*Math.abs(j-1.5),.484*j,0,1,-PI/2);
          star(b,0,0,0,.045,biscuit,linen);star(b,0,0,.005,.032,icing,linen);sub();
        }
      }else{
        gift(b,-.256,.001,-.119,.14,.148,mint,ivory,.226);
        gift(b,-.259,.001,.049,.099,.071,blush,gold,-.173);
        gift(b,.266,.001,-.086,.109,.094,lilac,light,.23);
        for(let j=0;j<10;j++){
          const a=tau*(.71+j*.062);
          const sub=at(b,.265*sin(a),.006,.275*cos(a),a,0,1,-PI/2);
          star(b,0,0,0,.023,j%4?trim[j%4]:ivory,metal);sub();
        }
      }
    }else if(key==='valentine')pralines(b);
    else if(key==='qixi')stars(b);
    else prosperity(b);
    leave();
  }
  function miniature(b,key){
    stage(b,colors[key][0]);
    const end=at(b,0,.036,0);
    if(key==='christmas'){
      rabbit(b,-.081,0,.005);
      b.cyl(-.081,.094,.005,.04,.012,ivory,linen,18);
      b.rod([-.081,.1,.005],[-.076,.164,.005],.039,red,linen,20,.009);
      b.ball(-.076,.164,.005,.014,.014,.014,icing,linen,12);
      for(let j=0;j<3;j++){
        b.cyl(.027,.063+.054*j,-.023,.062-.011*j,.101,pine,M.leaf,16,.009);
        b.cyl(.027,.081+.054*j,-.023,.051-.008*j,.073,ivory,linen,16,.011);
        for(let i=0;i<5;i++){
          const t=i*1.48+j*1.37,r=.051-.011*j;
          b.ball(.027+r*sin(t),.031+j*.054,-.023+r*cos(t),.006,.006,.006,i%2?red:gold,ceramic,8);
        }
      }
      star(b,.027,.237,-.023,.025,light,glow);
      gift(b,.112,0,-.006,.086,.074,red,ivory,-.13);
      gift(b,.069,0,.039,.054,.041,gold,red,.2);
    }else if(key==='valentine'){
      const turn=at(b,-.064,0,.005,.749);rabbit(b,0,0,0);turn();
      rabbit(b,.058,0,0);
      for(const s of [-1,1])flower(b,s*.133,.033,.007,.033,s>0?rose:blush);
      heart(b,0,.055,.031,.039,rose,ceramic,.009);
      heart(b,0,.055,.042,.023,ivory,ceramic);
      b.rod([0,.002,-.043],[0,.174,-.043],.002,gold,metal,6);
      heart(b,0,.183,-.042,.044,blush,ceramic,.008);
    }else if(key==='birthday'){
      const little=at(b,0,0,0,0,0,.396);
      cake(b,.396);little();
      gift(b,-.119,0,0,.073,.066,blush,light,.13);
      gift(b,.113,0,.004,.066,.083,mint,lilac,-.235);
      b.rod([0,0,-.046],[0,.171,-.046],.0028,bark,wood,7);
      b.box(0,.186,-.046,.187,.065,.015,lilac,linen,.007);
      date(b,0,.186,-.036,.041,ivory);
    }else if(key==='qixi'){
      b.box(0,.001,0,.324,.003,.123,blue,ceramic);
      for(const s of [-1,1]){
        string(b,u=>[.264*(u-.5),.087*sin(u*PI),s*.033],18,.004,gold);
        star(b,s*.094,.167+s*.027,0,s>0?.03:.039,light,glow,4);
        b.rod([s*.094,.001,-.006],[s*.094,.167+s*.027,-.006],.0014,gold,metal,5);
        crane(b,s*.097,.051,.009,.037,s>0?mint:blush,s>0?PI-.29:.29);
      }
      for(let j=0;j<14;j++){
        const x=.264*(j/13-.5),y=.087*sin(PI*j/13);
        b.box(x,y,0,.02,.008,.062,ivory,wood);
      }
    }else{
      b.rod([-.104,0,-.035],[-.104,.214,-.035],.0047,bark,wood,7);
      b.box(-.092,.214,-.035,.111,.009,.012,bark,wood);
      b.rod([-.071,.211,-.034],[-.071,.151,-.034],.002,gold,metal,6);
      lantern(b,-.071,.133,-.034,.044);
      fu(b,-.071,.134,.012,.03,ivory);
      for(const x of [.021,.106])fruit(b,x,.038,.001,.041);
      fruit(b,.062,.102,-.001,.041);
      ingot(b,-.101,0,.019,.047,.174);ingot(b,-.021,0,.039,.035,-.226);
    }
    end();
  }
  return {tray,miniature};
};
