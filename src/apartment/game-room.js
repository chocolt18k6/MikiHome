'use strict';
// Furniture details use the local frame of the desk, the entrance cabinet
// or the window seat. All dimensions are metres.
Apt.gameRoom=b=>{
  const {PI,tau,cos,sin,unit,sub,cross,times,material:M}=Apt;
  const {metal,wood,ceramic,linen,glow,plush}=M;
  const box=b.box.bind(b),ball=b.ball.bind(b),rod=b.rod.bind(b),cyl=b.cyl.bind(b);
  const local=b.local.bind(b),rand=Apt.seed(502);
  const sides=[-1,1],cream=0xffebca,indigo=0x36334e,ink=0x262238,warm=0xb58061,
    trim=0x855448,brass=0xc79558,rose=0xc97380,periwinkle=0x9c92bf,sage=0x75aba5;
  const colors=[0x524573,0xb04d52,0xe3b882,sage,cream,0x5a697d,0x754260,periwinkle];
  function turn(x,y,z,a,fn,axis=2){
    const t=b.frame,c=cos(a),s=sin(a);
    const m=axis===2?[c,s,0,0,-s,c,0,0,0,0,1,0,x,y,z,1]:
      [1,0,0,0,0,c,s,0,0,-s,c,0,x,y,z,1];
    b.frame=times(t,m);fn();b.frame=t;
  }
  function spines(x,y,z,width,h,game=false){
    const n=Math.floor(width/(game ? .024 : .032));
    const step=width/n;
    for(let i=0;i<n;i++){
      const mid=x+(i+.5)*step,H=h*(game?.985:.74+rand()*.26);
      const col=colors[Math.floor(rand()*colors.length)],front=z-rand()*.012;
      const marking=[ink,0x754260,0xb04d52,0x524573,0x5a697d].includes(col)?cream:indigo;
      box(mid,y+H/2,front-.066,step-.0015,H,.132,col);
      box(mid,y+H-.023,front+.001,step-.002,.023,.002,game?(i%6?0xb9464d:ink):marking);
      box(mid,y+.019,front+.001,step-.003,.006,.002,marking);
      const count=3+(i*7)%5;
      for(let j=0;j<count;j++)box(mid,y+H*.685-.009*j,front+.001,.005,.006,.002,marking);
      if(game)box(mid,y+H-.024,front+.003,.009,.008,.002,cream);
    }
  }
  // Two low shelving units leave a clear 80 cm central knee opening.
  function consoleShelf(){
    for(const k of sides){
      const x=.688*k;
      box(x,.36,-.206,.565,.663,.024,indigo,wood);
      for(const j of sides)box(x+.272*j,.36,.038,.026,.664,.488,trim,wood,.006);
      for(const y of [.061,.293,.484,.678]){
        box(x,y,.043,.563,.026,.493,warm,wood,.006);
        if(y>.07){
          box(x,y-.014,.239,.509,.007,.011,0xffcc90,glow);
          b.lamp(x,y-.052,.226,.165,.675);
        }
      }
      box(x,.17,.093,.515,.183,.392,indigo,wood,.009);
      box(x,.196,.297,.089,.014,.016,brass,metal,.006);
    }
    // Disc console, its slot and fan below the front lip.
    box(-.708,.324,.13,.331,.03,.248,ink,metal,.011);
    box(-.708,.378,.115,.403,.087,.257,0x1e2031,metal,.017);
    box(-.708,.42,.113,.415,.019,.272,0xd0c7da,0,.008);
    box(-.764,.394,.244,.173,.009,.006,0x070e24);
    box(-.563,.388,.245,.031,.004,.004,0x63d5cf,M.indicator);
    for(let i=0;i<22;i++)box(-.864+i*.014,.359,.244,.007,.014,.004,0x3e4153);
    spines(.448,.498,.224,.477,.159,true);
    spines(.742,.307,.246,.174,.158,true);
    // A pocket console in a cradle, with separate thumb sticks.
    box(.576,.374,.149,.172,.106,.038,ink,metal,.012);
    box(.576,.379,.171,.139,.077,.006,0x54627a,metal);
    for(const k of sides){
      const x=.576+.099*k;
      box(x,.374,.149,.035,.108,.041,k<0?sage:rose,0,.014);
      rod([x,.387,.164],[x,.387,.18],.01,ink,metal);
      ball(x,.36,.17,.005,.005,.005,cream);
    }
    box(.576,.326,.163,.177,.04,.089,indigo,metal,.008);
    for(const k of sides){
      const x=-.688+.128*k;
      turn(x,.577,.184,-.23,()=>{
        const col=k>0?0x9a90c8:0xe9e0ce;
        box(0,0,0,.18,.088,.064,col,0,.029);
        for(const j of sides){
          rod([j*.066,0,0],[j*.086,-.055,.011],.029,col,0,16,.023);
          rod([j*.031,-.012,.026],[j*.031,-.012,.049],.012,ink,metal,14);
          box(-.059,.015,.031,j<0?.029:.009,j<0?.009:.029,.008,ink);
        }
        for(let i=0;i<4;i++)ball(.058+.013*cos(i*PI/2),.012+.013*sin(i*PI/2),.034,
          .005,.004,.005,[rose,0x505678,0x247f74,0xf7be48][i],0,8);
      },0);
    }
  }
  const {entrance:doorGarden,vine}=Apt.garden(b);
  // Put the newest pair on the two open cards near the middle. Coordinates
  // are recorded in the same frame as the paper, for tapping a real print.
  const printRank=[3,7,1,9,0,14,4,11,6,15,8,12,13,10,5,2];
  if(b.companion)b.tripCards=[];
  function print(id,x,y,a,w,layer=0){
    turn(x,y,-.204+layer*.003,a,()=>{
      const swatch=[0x6b82a0,0xd68d82,0x51557f,0x497178,0xa87e9d,0x977b94,0x778cad];
      box(0,0,0,w,w*1.19,.002,0xfff3df);
      box(0,w*.079,.0015,w*.846,w*.846,.001,swatch[id%swatch.length]);
      if(b.companion){
        const rank=printRank.indexOf(id),uv=[0,0,rank];
        b.tripCards[rank]={center:b.point(0,w*.079,.00235),a,w};
        b.grid(1,1,uv,47,(u,v)=>{
          uv[0]=u;uv[1]=v;
          return [[w*(u-.5)*.846,w*(v-.5)*.846+w*.079,.00235],[0,0,1]];
        });
      }
      if(id%4===1){
        turn(.004,w*.559,.003,-a*.39,()=>box(0,0,0,w*.47,.013,.002,[sage,rose,0xd1ac74][id%3]));
      }else ball(0,w*.535,.005,.005,.005,.005,[rose,indigo,brass,0x417878][id%4],metal,10);
    });
  }
  function pinboard(){
    const width=1.85/3,height=.778,edge=.024,frame=0x624338;
    local(.452,0,0,()=>{
      box(0,1.799,-.231,width-edge,height-edge,.05,0x966443,wood,.009);
      for(const k of sides){
        box(0,1.799+k*(height-edge)/2,-.205,width,edge,.06,frame,wood,.005);
        box(k*(width-edge)/2,1.799,-.205,edge,height-2*edge,.06,frame,wood,.005);
      }
      // Loose clusters, layered from the cork out. Leave the upper right
      // for a single larger print in a dark wooden frame.
      const cards=[
        [-.188,2.063,.18,.086],[-.063,2.024,-.09,.08],[-.216,1.925,-.19,.084],
        [-.093,1.889,.11,.096],[.004,1.846,-.07,.073],[-.221,1.789,.13,.077],
        [-.119,1.758,-.16,.074],[.094,1.744,.09,.081],[-.186,1.659,-.24,.088,1],
        [-.069,1.651,.11,.095,1],[.036,1.689,-.18,.084,1],[.149,1.63,-.06,.089],
        [-.134,1.541,.19,.082,2],[-.031,1.557,-.12,.077,2],[.075,1.524,.07,.089,2],
        [-.028,1.785,.17,.082,2]
      ];
      cards.forEach((args,i)=>print(i,...args));
      box(.154,2.001,-.196,.209,.256,.019,0x432f37,wood,.005);
      box(.154,2.001,-.185,.179,.226,.005,cream);
      box(.154,2.009,-.182,.155,.186,.002,0x655785,b.companion?45:0);
      for(const [x,y,a,c] of [[.209,1.791,-.126,0xffdd72],[-.224,1.522,.081,0xa1d6bb],
        [.215,1.516,-.09,0xf5a5a0]]){
        turn(x,y,-.198,a,()=>{
          box(0,0,0,.078,.074,.002,c);
          ball(0,.028,.004,.005,.005,.005,indigo,metal,10);
          for(let i=0;i<3;i++)for(let j=0;j<4;j++)box(-.024+.015*j,.012-i*.011,.002,
            .006+rand()*.007,.002,.001,0x7d5364);
          turn(0,-.036,.002,-.45,()=>box(0,0,0,.078,.009,.002,c),0);
        });
      }
      box(0,2.229,-.131,.87,.047,.255,trim,wood,.009);
      box(0,2.202,-.049,.768,.01,.027,0xffd492,glow);
      b.lamp(0,2.134,-.04,.64,1.51);
      // Let the vine hang across the top-left corner of the frame.
      vine();
      spines(.133,2.256,-.047,.235,.192);
    });
  }
  // Soft toy parts share a brushed fabric shader. A glint, a light muzzle
  // and small stitched mouth keep each face legible from across the room.
  function soft(x,y,z,rx,ry,rz,c){ball(x,y,z,rx,ry,rz,c,plush,18)}
  function face(y,z,bunny){
    for(const k of sides){
      const x=k*(bunny?.044:.041);
      ball(x,y,z,.009,bunny?.014:.011,.006,0x291b32,metal,14);
      ball(x-.0025,y+.004,z+.005,.0028,.003,.002,cream,M.indicator,8);
      if(bunny)soft(k*.066,y-.017,z-.012,.013,.006,.006,0xde8299);
    }
    const n=z+(bunny?.011:.031);
    ball(0,y-.014,n,.011,.007,.006,0x48243a,0,12);
    for(const k of sides){
      rod([0,y-.016,n],[.006*k,y-.026,n],.0018,ink,0,6);
      rod([.006*k,y-.026,n],[.012*k,y-.023,n-.001],.0018,ink,0,6);
    }
  }
  function teddy(){
    const fur=0xad6840,honey=0xe3ac72;
    soft(0,.121,0,.096,.111,.081,fur);
    soft(0,.114,.047,.064,.071,.042,honey);
    for(const k of sides){
      soft(.081*k,.321,-.008,.045,.047,.036,fur);
      soft(.081*k,.322,.018,.029,.03,.015,0xe0a175);
      turn(k*.097,.123,.012,k<0?-.47:.83,()=>soft(0,0,0,.034,.069,.046,fur));
      // One paw rests on the wood, the other flops over the front edge.
      turn(k*.071,0,0,k<0?.15:.36,()=>{
        soft(0,.054,.072,.053,.054,.063,fur);
        soft(0,.051,.12,.032,.032,.018,honey);
        for(let i=-1;i<=1;i++)soft(.015*i,.077-.004*i*i,.129,.005,.006,.005,0x864929);
      },0);
      turn(k*.027,.193,.09,-k*.135,()=>soft(0,0,0,.026,.024,.012,rose));
    }
    soft(0,.191,.098,.013,.013,.012,0x812e43);
    soft(0,.27,.012,.111,.098,.092,fur);
    soft(0,.246,.099,.044,.032,.028,0xf2c38d);
    face(.274,.098,false);
  }
  function moonBunny(){
    const plum=0x8052a8,lilac=0xbc92d6,light=0xefd4e9;
    // A big curled, two-tone tail with a soft tuft at the tip.
    turn(.16,.115,-.032,-.69,()=>{
      soft(0,.012,0,.079,.142,.073,plum);
      soft(-.025,.077,0,.067,.089,.065,lilac);
      soft(-.041,.132,-.005,.038,.063,.05,light);
    });
    soft(0,.107,0,.087,.094,.078,plum);
    soft(0,.105,.04,.067,.072,.053,light);
    for(const k of sides){
      turn(.047*k,.356,-.009,-k*(k>0?.326:.13),()=>{
        soft(0,0,0,.041,.106,.037,plum);
        soft(0,.009,.021,.023,.081,.021,0xebafcf);
      });
      turn(.071*k,.125,.039,-k*.47,()=>soft(0,0,0,.028,.054,.033,lilac));
      soft(.061*k,.043,.057,.045,.043,.057,lilac);
      soft(.061*k,.042,.1,.026,.025,.017,light);
    }
    soft(0,.233,.012,.119,.108,.1,plum);
    soft(0,.2,.092,.068,.04,.023,light);
    face(.23,.107,true);
    // Embroidered golden star.
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      rod([0,.12,.093],[.02*sin(a),.12+.02*cos(a),.096],.009,0xffc869,plush,8,.001);
    }
  }
  const railHeight=.69;
  function bookcase(){
    // The top rail is only 25 cm above the cushion, including the books.
    const bottom=.484,board=.021,base=bottom+board,clear=railHeight-board-base;
    box(0,.454,-.296,2.12,.06,.217,0x696484,linen,.023);
    box(0,base+clear/2,-.399,2.06,clear,.016,indigo,wood);
    for(const y of [bottom+board/2,railHeight-board/2])
      box(0,y,-.297,2.098,board,.224,0x584766,wood,.007);
    for(const x of [-1.032,-.625,-.312,-.034,.388,1.032])
      box(x,base+clear/2,-.3,.021,clear,.209,0x695673,wood,.005);
    spines(-1.01,base,-.201,.256,.151);
    spines(-.597,base,-.212,.258,.157);
    spines(-.288,base,-.206,.232,.154);
    for(let i=0;i<4;i++)box(.527,base+.017+i*.034,-.279,.195,.033,.136,colors[2*i+1],0,.003);
    spines(.669,base,-.206,.345,.158);
    ball(-.697,base+.045,-.271,.042,.047,.043,brass,ceramic,12);
    spines(-.008,base,-.214,.358,.153);
    // Stagger the paws along the lip and let the two heads lean together.
    local(.535,-.244,-.255,()=>turn(0,railHeight-.003,0,-.155,teddy));
    local(.854,-.298,-.55,()=>turn(0,railHeight+.012,0,.278,moonBunny));
  }
  // Arc length runs over the seat, down the rounded edge and out
  // across the floor. Folds spread towards the pooled, fringed hem.
  function throwBlanket(){
    function cloth(u,v){
      const t=v*(1.176+.039*sin(7*u)+.018*cos(13*u));
      let y,z;
      if(t<.511){y=.45;z=t-.143}
      else if(t<.628){
        const a=(t-.511)*PI/.234;
        y=.375+.075*cos(a);z=.368+.075*sin(a);
      }else if(t<.913){y=.375-(t-.628);z=.443}
      else if(t<1.036){
        const a=(t-.913)*PI/.246;
        y=.09-.078*sin(a);z=.521-.078*cos(a);
      }else{y=.012;z=.521+t-1.036}
      const fall=Apt.clamp((t-.418)/.25);
      const wave=sin(23*u+.69*sin(5*v))+.45*cos(48*u-2*v);
      z+=fall*(.017+.011*wave);
      y+=(.005+.004*wave)*(1-1.05*Apt.clamp((t-.913)*8));
      const width=.49+v*.117;
      return [.747+(u-.5)*width+.017*sin(v*6.22)-v*.092,y,z];
    }
    const edges=[0,.038,.056,.104,.12,.88,.896,.944,.962,1];
    const tints=[0x604b78,cream,0xb895bb,cream,0x9076a9,cream,0xb895bb,cream,0x604b78];
    const bands=[0,.814,.822,.848,.859,.949,.959,1];
    for(let i=1;i<edges.length;i++)for(let j=1;j<bands.length;j++){
      const u0=edges[i-1],v0=bands[j-1],du=edges[i]-u0,dv=bands[j]-v0;
      const tint=j%2===0?(i%2===0?0xb3808b:0xe3cfdd):tints[i-1];
      b.grid(Math.ceil(du*57),Math.ceil(dv*95),tint,b.companion?35:linen,(a,f)=>{
        const u=u0+du*a,v=v0+dv*f,p=cloth(u,v);
        return [p,unit(cross(sub(cloth(u,v+.001),p),sub(cloth(u+.001,v),p)))];
      });
    }
    for(let i=0;i<28;i++){
      const u=(i+.5)/28,[x,y,z]=cloth(u,1);
      rod([x,y,z],[x+.012*sin(i*2),.009,z+.051+.009*cos(i)],.0044,i%2?cream:periwinkle,linen,6,.002);
    }
  }
  function windowSeat(){
    // Upright cushions meet the return wall, behind the sleeping pillow.
    box(-1.19,.212,.005,.154,.393,.811,trim,wood,.01);
    turn(-1.086,.703,.088,.171,()=>{
      box(0,0,0,.196,.537,.519,0x9f83a2,linen,.096);
      box(.024,0,0,.169,.519,.492,0xa98eae,linen,.084);
    });
    turn(b.companion?-.946:-.912,.749,.097,-.241,()=>
      b.padded(39,0,0,0,.258,.449,.484,0xe5bbad,.11));
    if(b.companion)b.padded(37,-.765,.478,.133,.363,.101,.474,0xede0d9,.05);
    else box(-.789,.49,.133,.422,.131,.492,0xede0d9,linen,.065);
    box(.182,.004,.955,1.68,.008,.78,0xe6d9bd,linen,.004);
    bookcase();throwBlanket();
  }
  return {railHeight,drawerColor:indigo,windowSeat,doorGarden,consoleShelf,pinboard};
};
