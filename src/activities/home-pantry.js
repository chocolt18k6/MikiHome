'use strict';
// Refrigerator, in millimetres relative to the left liner. The stock
// and the inside door bins are separate meshes, only drawn while open.
(()=>{
  const {sin,cos,PI}=Apt;
  const matte=25,glaze=26,lamp=27,liner=28;
  const frost=0xe6f0ec,glass=0x99c6cf,steel=0xa5b4b5,ivory=0xfff2d8;
  const ink=0x1c4057,coral=0xe9563f,sage=0x589455,gold=0xffba3f,berry=0x9a2f51;
  function kitchen(b,door=false){
    const x0=door?0:4.46,z0=door?0:4,face=door?1:-1;
    const point=([x,y,z])=>[x0+x*.001,y*.001,z0+z*.001];
    const box=(x,y,z,w,h,d,c,r=0,m=matte)=>b.box(...point([x,y,z]),w*.001,h*.001,d*.001,c,m,r>2?r*.001:0);
    const egg=(x,y,z,w,h,d,c,n=10,m=matte)=>b.ball(...point([x,y,z]),w*.001,h*.001,d*.001,c,m,n);
    const rod=(a,v,r,c,top=r,n=10,m=matte,cap=false)=>b.rod(point(a),point(v),r*.001,c,m,n,top*.001,cap);
    const jar=(x,y,z,r,h,c,top=r,m=glaze,n=14)=>{
      rod([x,y,z],[x,y+h,z],r,c,top,n,m,true);
    };
    function sprig(x,y,z,r,c=sage){
      for(const s of [-1,1]){
        rod([x,y,z],[x+s*.54*r,y+.69*r,z],.33*r,c,.12*r,7);
        egg(x+s*.39*r,y+.45*r,z,.29*r,.23*r,.12*r,c,8);
      }
    }
    // Illustrated labels, lid knurl and a shoulder on each bottle.
    function bottle(x,y,z,r,h,fill,band,lid,fruit){
      const neck=.47*r;
      jar(x,y,z,.86*r,h*.04,fill,r);
      jar(x,y+.04*h,z,r,h*.68,fill);
      jar(x,y+.72*h,z,r,h*.13,fill,neck);
      jar(x,y+.85*h,z,neck,h*.06,fill);
      jar(x,y+.91*h,z,neck+2,h*.09,lid);
      jar(x,y+.905*h,z,neck+2.4,2,ivory);
      jar(x,y+.19*h,z,r+.8,h*.39,band);
      jar(x,y+.212*h,z,r+1.1,2,lid);
      jar(x,y+.54*h,z,r+1.1,1.7,lid);
      const front=z+face*(r+.9);
      egg(x,y+h*.37,front,r*.47,r*.44,1.7,fruit,12,glaze);
      sprig(x,y+h*.37+r*.35,front+face,r*.4);
    }
    function pot(x,y,z,r,h,body,top,seal){
      jar(x,y,z,r*.86,h-6,body,r);
      jar(x,y+h-8,z,r+2,4,top);
      jar(x,y+h-4,z,r+1.5,4,ivory);
      jar(x,y+h,z,r*.73,1,top);
      jar(x,y+5,z,r*.89,4,top,r*.898);
      egg(x,y+h*.47,z+face*r*.96,r*.53,h*.23,2,seal,12);
      egg(x+6,y+h*.51,z+face*(r*.96+1),r*.155,h*.09,1.4,ivory,8);
    }
    function carton(x,y,z,w,h,band,fruit){
      const base=y+h-38;
      box(x,(base+y)/2,z,w,base-y,w,ivory,2);
      for(const s of [-1,1]){
        const a=[x-w*.5,base,z+s*w*.5],c=[x+w*.5,base,z+s*w*.5];
        b.grid(1,1,band,matte,(u,v)=>[
          point([a[0]+u*w,base+29*v,a[2]+(z-c[2])*v]),Apt.unit([0,w*.5,s*29])]);
        b.grid(1,1,ivory,matte,(u,v)=>[
          point([x+s*w*.5,base+29*v,z+(u-.5)*w*(1-v)]),[s,0,0]]);
      }
      box(x,base+33,z,w,10,4,ivory);
      box(x,y+18,z,w+1,35,w+1,band);
      box(x,base-12,z,w+1,23,w+1,band);
      const f=z-w/2;
      egg(x,y+h*.447,f-1,w*.302,w*.309,2,fruit,14);
      egg(x-5,y+h*.447+6,f-3,w*.137,w*.083,1,ivory,10);
      sprig(x,y+h*.447+w*.285,f-2,13);
      for(let j=0;j<2;j++)box(x,y+43+j*6,f-1,21+j*14,2,2,band);
      rod([x+12,base+11,z-20],[x+12,base+17,z-27],10,frost,10,12,glaze,true);
    }
    function basket(x,y,z,w,d,h,c){
      box(x,y+3,z,w,6,d,c,2);
      for(const s of [-1,1]){
        box(x+s*(w/2-3),y+h/2,z,5,h,d,c,2);
        box(x,y+h/2,z+s*(d/2-2),w,h,4,c,1.7);
        box(x,y+h,z+s*(d/2-1),w+3,4,6,ivory,1);
      }
    }
    return {box,egg,rod,jar,sprig,pot,carton,bottle,basket,point};
  }
  // Select once, before the hinge moves. Two open-door frames, a
  // reflection and a midnight crossing all see the same arrangement.
  Apt.nextDish=(at,salt,life)=>{
    const day=Math.floor(at/1440);
    const meal=Apt.routine(day,salt).find(e=>e.id==='dine'&&e.at>at)||
      Apt.routine(day+1,salt).find(e=>e.id==='dine');
    return life&&Apt.bakeryBreakfast?.(life,meal.at)?'soup':Apt.dishFor(meal,salt);
  };
  // Keep produce together on its shelf. Fish stays over fish and meat
  // over meat. The most useful tray goes on top, nearest the handle.
  Apt.pantryPlan=dish=>{
    const move={};
    if(['omelet','beef','shrimp'].includes(dish)){
      move.eggs=[202,0,-8];move.fruit=[-194,0,0];
    }
    if(dish==='yogurt')move.fruit=[0,0,-14];
    if(dish==='mushroom'||dish==='curry'){
      move.greens=[178,0,-16];move.salad=[-207,0,-6];
    }
    if(dish==='soup'){
      move.pumpkin=[190,0,0];move.carrots=[-178,0,0];
    }
    const fish=['salmon','chazuke','shrimp'].includes(dish);
    for(const [a,b,x,y] of [['salmon','shrimp',200,60],['beef','chicken',-200,60]]){
      const dx=fish?x:0,swap=b===dish||b==='chicken'&&dish==='curry';
      const preparing=swap||dish===a||a==='salmon'&&dish==='chazuke';
      move[a]=[dx,swap?-y:0,preparing&&!swap?-13:0];
      move[b]=[dx,swap?y:0,swap?-13:0];
    }
    return move;
  };
  // One VAO for the whole interior. These ranges let full baskets
  // exchange places without baking nine copies of the same food.
  Apt.stockShelves=gl=>{
    const b=new Apt.Batch(),slices=Apt.pantry(b),draw=b.upload(gl,'ranges');
    const poses={};
    return (meal,uniform)=>{
      if(!poses[meal]){
        const plan=Apt.pantryPlan(meal);
        poses[meal]=slices.map(({name})=>{
          const [x,y,z]=plan[name]||[0,0,0],matrix=Apt.rotation(0,x*.001,z*.001);
          matrix[13]=y*.001;
          return matrix;
        });
      }
      for(let i=0;i<slices.length;i++){
        const {start,length}=slices[i];
        gl.uniformMatrix4fv(uniform,false,poses[meal][i]);draw(start,length);
      }
    };
  };
  Apt.pantry=b=>{
    const slices=[];
    function group(name){
      if(slices.length){
        const last=slices.at(-1);
        last.length=b.indices.length-last.start;
        last.end=b.data.length;
      }
      if(name)slices.push({name,start:b.indices.length,first:b.data.length});
    }
    group('shelves');
    const {box,egg,rod,jar,sprig,pot,carton,bottle,basket,point}=kitchen(b);
    const levels=[738,931,1114,1387,1578,1781,2100];
    // Just the can holder projects in front of the main shelves.
    box(246,1108,66,94,12,77,0xb5cdcf,4,liner);
    box(246,1108,30,94,13,7,frost,3,glaze);
    for(const h of levels){
      const edge=h===1114?101:141;
      box(206,h-6,(edge+567)/2,410,12,567-edge,0xb5cdcf,3,liner);
      box(206,h-6,edge,410,13,9,frost,3,glaze);
      box(206,h-10,edge-4,395,2,1.6,steel);
      if(h!==738)box(206,h-14,edge+48,337,3,16,0xd1f5ff,1,lamp);
    }
    for(const x of [3,409]){
      box(x,1414,303,6,1392,526,0xcbdde1,2,liner);
      box(x+(x<100?4:-4),1414,80,4,1280,11,0xc9f4ff,1,lamp);
    }
    box(206,1414,569,412,1392,9,0xb1cdda,3,liner);
    for(let j=0;j<5;j++)box(206,1992+j*11,563,238,4,6,0x628391);
    const stock=b.data.length;
    // Dairy, chilled tea and juice. The folds and caps give the cartons
    // different silhouettes even from the kitchen camera.
    carton(54,1781,217,74,256,0x4a91bc,0x68afcd);
    carton(143,1781,242,74,208,0xe99a32,0xf59026);
    bottle(240,1781,245,39,264,0x779147,ivory,0x408369,sage);
    bottle(350,1781,354,43,275,0xd49759,ivory,0x90542c,gold);
    pot(345,1781,214,48,99,frost,0x317e98,0x527caa);
    pot(339,1881,215,44,84,ivory,0xb0486a,berry);
    carton(109,1781,360,74,249,0x65a2c8,0x72a8c8);
    // Breakfast: a six-egg carton, a berry punnet and cut melon.
    group('eggs');
    basket(98,1578,216,168,114,25,0xb1c7b4);
    for(let i=0;i<6;i++){
      const x=47+(i%3)*51,z=193+Math.floor(i/3)*49;
      jar(x,1597,z,21,15,0x93ae9f,24,matte,10);
      egg(x,1623,z,21,30,21,[0xf4dfbe,0xd6986a,0xfff1d9][(i+Math.floor(i/3))%3],12);
    }
    for(const x of [69,121])jar(x,1584,217,18,47,0xb2c9b6,6,matte,8);
    group('fruit');
    basket(297,1578,234,188,134,32,glass);
    for(let i=0;i<9;i++){
      const x=229+36*(i%3)+4*sin(i),z=192+36*Math.floor(i/3);
      const y=1624+sin(i*6.78)*6;
      egg(x,y,z,18,21,17,i%3===1?0xee5845:0xce3541);
      rod([x,y-28,z],[x,y-8,z],5,0xd43543,16,9);
      sprig(x,y+18,z,11);
      for(let j=-1;j<2;j++)egg(x+7*j,y-2+5*(i+j&1),z-15,1.1,2,1.2,0xffca74,6);
    }
    for(let i=0;i<22;i++){
      const x=331+((i*31)%46),z=185+(i*23)%94,y=1610+(i%3)*11;
      egg(x,y,z,10,10,10,i%2?0x47468a:0x37375b,8,glaze);
    }
    group('dairy');
    egg(298,1658,391,88,79,82,0x88aa50,16);
    egg(298,1656,328,63,61,22,0xc8e577,14);
    egg(298,1655,310,38,22,6,0xffdc80,12);
    pot(105,1578,371,68,116,ivory,0x789a8f,0x93b484);
    // Individually capped shimeji, asparagus tips, tomatoes and a
    // lengthwise avocado half with the pit still in place.
    group('greens');
    basket(155,1387,231,119,121,39,0xb5cfc5);
    for(let j=0;j<12;j++){
      const x=125+27*(j%3)+6*sin(j),z=194+23*Math.floor(j/3);
      const h=1441+11*Math.floor(j/3)+11*cos(j*1.6);
      rod([154+(x-154)*.6,1392,z],[x,h,z],10,ivory,6,9);
      egg(x,h,z,15,11,15,j%2?0xa76538:0x885536,10);
    }
    jar(54,1387,237,34,55,0x7ba7a1,39);
    for(let i=0;i<9;i++){
      const x=52+27*sin(i*2.4),z=236+24*cos(i*2.4),y=1519+(i*47)%33;
      rod([51+16*sin(i*2.4),1394,z],[x,y,z],6.8,0x8db74f,5.2,8);
      egg(x,y,z,7,15,7,i%3?0x578e47:0x477b3f,8);
      rod([x-5,y-2,z-4],[x+2,y+16,z],3.5,0x749745,1,6);
    }
    group('preserves');
    jar(237,1387,388,53,132,0x6a965c);
    jar(237,1518,388,54,12,ivory);
    group('salad');
    basket(309,1387,239,165,152,26,0xdfb99c);
    for(let i=0;i<6;i++){
      const x=257+(i%2)*45+6*cos(i),z=191+45*Math.floor(i/2),y=1428+(i%3)*3;
      egg(x,y,z,22,21,21,i%2?coral:0xd83430,12,glaze);
      sprig(x,y+18,z,8);
    }
    egg(350,1460,216,39,64,33,0x39653a,16);
    egg(350,1459,194,35,59,16,0xb4d55c,14);
    egg(350,1458,183,30,50,9,0xe4ea8b,14);
    egg(350,1446,174,21,23,12,0x965532,14,glaze);
    // The can that comes out of the fridge is drawn separately, at
    // Apt.coldCan. The rightmost lane is also the hand's approach path.
    group('drinks');
    bottle(56,1114,169,36,227,0xe5a437,ivory,0xe57529,0xf5921b);
    bottle(144,1114,144,33,212,0x87bac4,0x446483,0xf1f3ec,0xdaeac6);
    for(let i=0;i<4;i++)bottle(56+i*95,1114,367,36,235-i*7,
      i%2?0x8cae70:0x739fb0,ivory,i%2?sage:0x3b6c8d,i%2?0xe5aa64:0x739fb0);
    for(const x of [240,336]){
      jar(x,1114,229,32,134,x===240?0xf0a451:0x329eb7,32,43);
      jar(x,1115,229,33,3,steel);
      jar(x,1237,229,33,3,ivory);
      jar(x,1248,229,32,3,steel);
      jar(x,1124,229,32.6,1.32,ivory);
    }
    // Covered supermarket trays. Keep the marbling visible between the
    // rims, with the little product label tucked over just one corner.
    function pack(x,y,food){
      group(food);
      const fish=food==='salmon',meat=food==='beef',shrimp=food==='shrimp';
      const rim=fish||meat?0x273443:frost;
      basket(x,y,245,185,160,22,rim);
      for(const s of [-1,1]){
        box(x+s*89,y+38,245,6,34,149,0xb0cbd0,2,glaze);
        box(x,y+57,245+s*78,181,4,6,0xc6dce1,2,glaze);
        box(x+s*89,y+57,245,5,4,156,0xc6dce1,2,glaze);
      }
      // Shape the fillets as tapered portions with rounded cut faces.
      // The fat lines are part of the fish surface, including in close-up.
      if(fish||meat){
        for(let i=0;i<3;i++){
          const cx=x-56+56*i;
          const curve=(v,k)=>Math.sign(v)*Math.abs(v)**k;
          const at=(u,v)=>{
            const a=2*PI*u,f=(v-.5)*PI;
            const q=sin(f),size=curve(cos(f),.39)*(1-.07*q);
            return [cx+size*26.46*curve(cos(a),.74)+1.12*q,
              y+29+(meat?20:21.6)*size*curve(sin(a),meat?.54:.77)+1.14*sin(i+q*4),
              242+66*q+1.58*cos(a)*cos(f)];
          };
          b.grid(14,10,fish?0xf87d4f:0xb83741,fish?41:42,(u,v)=>{
            const k=.0004,h=Apt.clamp(v,.001,.999),p=at(u,h);
            const dx=Apt.sub(at(u+k,h),at(u-k,h));
            const dy=Apt.sub(at(u,h+k),at(u,h-k));
            return [point(p),Apt.unit(Apt.cross(dx,dy))];
          });
        }
      }else if(shrimp){
        // Each shrimp curves up from the liner, tapering towards a
        // split tail. The pink bands follow the bend of the shell.
        box(x,y+10,245,165,9,136,0xcbd6ba);
        for(let i=0;i<6;i++){
          const cx=x-53+i%3*54,z=206+65*Math.floor(i/3);
          const roll=.94+.13*sin(i*6.7);
          const arc=(u,v)=>{
            const a=-.35-4.89*u+.16*sin(i*2.9),f=2*PI*v;
            const fat=11.45-5.97*u*u;
            const r=15.5+cos(f)*fat;
            return [[cx+r*cos(a),y+29+r*sin(a)*sin(roll)-sin(f)*fat*cos(roll),
              z+r*sin(a)*cos(roll)+sin(f)*fat*sin(roll)],
              [cos(a)*cos(f),sin(a)*cos(f)*sin(roll)-sin(f)*cos(roll),
               sin(a)*cos(f)*cos(roll)+sin(f)*sin(roll)]];
          };
          for(let j=0;j<6;j++){
            b.grid(3,7,j%2?0xffd2b2:0xf39372,glaze,(u,v)=>{
              const [p,n]=arc((j+u)/6,v);
              return [point(p),n];
            });
          }
          const tail=arc(1,0)[0];
          for(const s of [-1,1])rod([tail[0]-4,tail[1]-5,tail[2]],
            [tail[0]+6,tail[1]-3+4*s,tail[2]+5*s],2,0xf27553,4,6,matte,true);
          egg(cx+14,y+24,z-4,10.7,10.8,11.1,0xffc59b,8);
        }
      }else{
        for(let j=0;j<5;j++){
          const cx=x-57+(j%3)*55+8*sin(j),z=208+61*Math.floor(j/3);
          egg(cx,y+29,z,29,21,36,0xf6af8f,14,glaze);
          egg(cx-10,y+45,z-3,14,8,23,0xffcda4,10);
        }
      }
      // A pale folded liner and a couple of shiso leaves at either end.
      box(x,y+10,240,166,6,139,0xe1dcbe);
      for(const s of [-1,1])for(let j=0;j<3;j++){
        rod([x+s*78,y+14,235],[x+s*(83-1.4*j),y+46,212+28*j],5,j%2?0x72984f:0x507a3c,1.2,6);
      }
      const sticker=fish?0x437f92:meat?berry:shrimp?0xf5a353:0x79a661;
      box(x+59,y+38,165,44,39,3,ivory,1);
      box(x+59,y+48,163,36,8,1,sticker);
      for(let j=0;j<7;j++)box(x+45+j*4,y+31,163,1+(j%2),10,1,ink);
    }
    for(const side of [0,1]){
      const x=106+200*side;
      pack(x,931,side?'chicken':'shrimp');
      pack(x,991,side?'beef':'salmon');
    }
    // Crisper with a ribbed kabocha section, carrots and leafy greens.
    group('drawer');
    basket(206,738,295,385,285,46,glass);
    box(206,769,147,98,13,9,frost,3);
    group('pumpkin');
    egg(118,809,230,87,68,69,0x3d6b3a,18);
    for(let i=-3;i<=3;i++){
      const a=.386*i;
      egg(118+69*sin(a),808,228+15*Math.abs(i),18,63-6*Math.abs(i),52,
        i%2?0x396333:0x51783e,10);
    }
    egg(118,813,185,78,64,22,0xfca32f,18);
    egg(118,814,166,49,35,9,0xd17828,14);
    for(let i=0;i<11;i++)egg(118+31*cos(i*2.4),813+22*sin(i*2.4),157,5,9,2,ivory,8);
    group('carrots');
    for(let j=0;j<3;j++){
      const z=202+44*j;
      rod([198,797+2*j,z],[319,852-j*21,z],6,0xf07b22,20,10,matte,true);
      sprig(314,859-j*21,z,22);
    }
    for(let j=0;j<10;j++){
      const x=348+25*cos(2.44*j),z=221+35*sin(2.44*j);
      const y=850+43*sin(j*.83);
      rod([337,760,231],[x,y,z],13,0xb6cf73,10,8);
      egg(x,y,z,23,27,21,j%3===1?0x598b44:0x78a94b,10);
    }
    group('shade');
    for(let j=0;j<3;j++)egg(103+88*j,820,365,49,58,54,j%2?0x89ad51:0xa1c471,10);
    // Project the lower parts of the groceries onto their own shelf.
    // Bake the soft contact tint once so a closed fridge costs no passes.
    const last=b.data.length;
    const {max,min,floor:roundDown}=Math;
    for(const floor of levels.slice(0,-1)){
      const cols=32,rows=36,shade=new Float32Array((cols+1)*(rows+1));
      const edge=floor===1114?101:141;
      for(let i=stock;i<last;i+=10){
        const y=b.data[i+1]*1000-floor;
        if(y<0||y>71)continue;
        const u=(b.data[i]-4.465)*1000*cols/402,v=((b.data[i+2]-4)*1000-edge-4)*rows/(560-edge);
        const opacity=.46-.0039*y;
        for(let k=max(0,roundDown(v)-4);k<=min(rows,v+4);k++)
          for(let j=max(0,roundDown(u)-4);j<=min(cols,u+4);j++){
            const q=max(0,1-((j-u)**2+(k-v)**2)*.071),p=k*(cols+1)+j;
            shade[p]=max(shade[p],opacity*q*q);
          }
      }
      const start=b.data.length;
      b.grid(cols,rows,0xb5cdcf,liner,(u,v)=>[
        [4.465+.402*u,(floor+.4)*.001,4+.001*(edge+4+(560-edge)*v)],[0,1,0]]);
      for(let i=0;i<shade.length;i++)for(let j=6;j<9;j++)b.data[start+10*i+j]*=1-shade[i];
    }
    group();
    return slices;
  };
  Apt.doorBins=b=>{
    const {box,bottle,pot}=kitchen(b,true);
    function rail(y){
      box(224,y-6,86,347,11,85,frost,4,glaze);
      for(const side of [-1,1])box(224+side*170,y+28,86,8,62,84,frost,3);
      box(224,y+20,124,343,39,6,glass,2,glaze);
      box(224,y+41,124,346,6,8,frost,2,glaze);
    }
    // The three rails clear both the moving hand and the extended shelf.
    rail(773);rail(1404);rail(1744);
    bottle(103,773,83,33,248,0x633b28,ivory,0xc5472d,0x8c422c);
    bottle(187,773,83,33,185,0xc33320,0xf1e6ba,coral,coral);
    bottle(270,773,82,29,222,0xd2b454,ivory,0x538050,sage);
    bottle(350,773,82,29,168,0xf4d88c,ivory,0xf4b84b,gold);
    for(let j=0;j<4;j++){
      const c=[berry,0x64984c,0xec9d3f,0xb33e42][j];
      pot(100+83*j,1404,84,37,87+(j%2)*13,c,ivory,0xeeb365);
      bottle(100+83*j,1744,83,31,165+(3-j)*17,[0xe9b352,0x863d29,0x639b72,0xf2daa2][j],
        ivory,c,c);
    }
  };
})();
