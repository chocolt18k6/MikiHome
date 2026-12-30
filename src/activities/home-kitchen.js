'use strict';
(()=>{
  const {PI,sin,cos,unit,material:M}=Apt;
  const {ceramic}=M;
  const {rice,cream,yolk,green,tomato,salmon,dark,toast,berry}=Apt.mealColors;
  // The spoon, the changing food surface and the utensil left on the rim
  // all sample the same meal clock. A paused or unlimited preview can
  // keep running without ever reaching a negative quantity.
  const scoops=[[-.020,-.051],[.012,-.059],[-.042,-.025]];
  const facing=Apt.rotation(Math.atan2(.77,.635));
  const width=310;
  const holes=scoops.map(([x,z])=>Apt.add(Apt.plate,Apt.transform(facing,[x,0,z])));
  const smooth=x=>{x=Apt.clamp(x);return x*x*(3-2*x)};
  Apt.mealPortion=life=>{
    const {phase,age,gestureStart,mealAge,dish}=life;
    const t=phase==='stay'?age:phase==='finish'?gestureStart:phase==='rise'?mealAge||0:0;
    const cycle=Apt.mealCycle(t);
    const bites=Math.round((t-cycle)/Apt.bitePeriod),part=smooth((cycle-2.044)/.59),target=bites%3;
    const liquid=dish==='soup'||dish==='yogurt';
    const marks=[0,0,0,0];
    if(liquid)marks[3]=.015*(1-Math.exp(-.174*(bites+part)));
    else{
      const limit=dish==='chazuke'||dish==='curry'?.009:.014;
      for(let i=0;i<3;i++){
        const n=Math.floor((bites+2-i)/3)+(i===target?part:0);
        marks[i]=limit*(1-Math.exp(-.87*n));
      }
    }
    function drop(x,z){
      let h=marks[3];
      for(let i=0;i<3;i++){
        const [u,v]=scoops[i],r=1-width*((x-u)**2+(z-v)**2);
        if(r>0)h+=marks[i]*r*r;
      }
      return h;
    }
    const [x,z]=scoops[target];
    return {marks,x,z,dip:drop(x,z),rest:drop(-.038,-.073)};
  };
  // Only the main dish's edible geometry has this material flag. Liquids
  // stay level and follow the inward taper. For solids also differentiate
  // the spoon marks so light catches the side of each little hollow.
  const coords=p=>'vec2('+p[0].toFixed(6)+','+p[2].toFixed(6)+')';
  Apt.foodSurface=`
    uniform vec4 portion;
    void portionAt(inout vec3 p,inout vec3 n,inout vec3 c){
      if(portion.w>0.){
        vec2 center=${coords(Apt.plate)};
        p.xz-=(p.xz-center)*portion.w*8.65;
        p.y-=portion.w;
        return;
      }
      const vec2 hit[3]=vec2[3](${holes.map(coords).join(',')});
      float depth=0.;
      vec2 grade=vec2(0.);
      for(int i=0;i<3;i++){
        vec2 d=p.xz-hit[i];
        float r=max(0.,1.-${width}.*dot(d,d));
        depth+=portion[i]*r*r;
        grade-=4.*${width}.*portion[i]*r*d;
      }
      float surface=smoothstep(${(Apt.plate[1]-.048).toFixed(3)},${(Apt.plate[1]-.001).toFixed(3)},p.y);
      p.y-=depth*surface;
      n.xz+=grade*n.y*surface;
      c*=1.-depth*6.1*surface;
    }
  `;
  // When released, the metal shaft rests on the near edge of the dish.
  Apt.restAngle=(id,drop=0)=>{
    const {flat,rest}=Apt.dishes[id];
    return Math.atan2((flat?-3:12)-rest+drop*1000,flat?69:59);
  };
  const dishes=Object.keys(Apt.dishes);
  Apt.dishFor=({variant,at},salt)=>{
    if(dishes.includes(variant))return variant;
    const day=Math.floor(at/1440),time=at-day*1440;
    const course=time<625?0:time<974?1:2;
    return dishes[3*course+(day+((salt>>>0)>>>(course*8))+(course===1?day:0))%3];
  };
  // Millimetres around the spoon's scoop point. Local -Z is the near
  // rim. The hand and bowl of the spoon need a clear approach on that side.
  function kitchen(b,salt,bakery=false){
    const rand=Apt.seed(salt),tau=2*PI;
    const ball=(x,y,z,w,h,d,col,n=10,m=0)=>b.ball(x,y,z,w,h,d,col,m,n);
    const disk=(x,y,z,r,h,col,n=24)=>b.cyl(x,y,z,r,h,col,0,n);
    const rod=(p,q,r,tone,end=r)=>b.rod(p,q,r,tone,0,9,end);
    const local=(x,z,a,fn)=>b.local(x,z,a,fn);
    const dice=(x,y,z,w,h,d,tone,a=rand()*tau)=>local(x,z,a,()=>{
      b.box(0,y,0,w,h,d,tone,0,Math.min(3,h*.33));
    });
    function loop(n,r,run){
      for(let i=0;i<n;i++){
        const a=i*tau/n;
        run(cos(a)*r,sin(a)*r,a,i);
      }
    }
    function arc(n,point,r,col){
      let last=point(0);
      for(let j=1;j<=n;j++){
        const p=point(j/n);
        rod(last,p,r,col);last=p;
      }
    }
    function ring(x,y,z,r,k,col){
      b.grid(48,7,col,ceramic,(u,v)=>{
        const a=u*tau,w=v*tau;
        return [[x+(r+k*cos(w))*cos(a),y+k*sin(w),z-(r+k*cos(w))*sin(a)],
          [cos(w)*cos(a),sin(w),-cos(w)*sin(a)]];
      });
    }
    function mat(r,y,inner){
      const start=b.data.length;
      b.grid(56,10,0xe3ba84,M.linen,(u,v)=>{
        const w=r*v;
        return [[cos(tau*u)*w,y,sin(tau*u)*w],[0,1,0]];
      });
      for(let j=start;j<b.data.length;j+=10){
        const v=Math.floor((j-start)/570)/10;
        const q=Apt.clamp((v-inner)/(1-inner));
        const tint=.55+.45*q*q*(3-2*q);
        for(let k=j+6;k<j+9;k++)b.data[k]*=tint;
      }
    }
    function surface(r,y,col){
      b.grid(68,Math.ceil(r/4),col,0,(u,v)=>
        [[r*cos(u*tau)*v,y,r*sin(u*tau)*v],[0,1,0]]);
    }
    function bowl(r,bottom,top,col,line=0xe7b465,flat=false){
      const h=top-bottom,base=r*(flat?.73:.54);
      b.cyl(0,bottom+2,0,base*.86,4,col,ceramic,42);
      // Throw the foot, curved body, fine glaze stripe and turned lip.
      b.grid(56,10,col,ceramic,(u,v)=>{
        const x=cos(tau*u),z=-sin(tau*u),q=1-(1-v)**1.88;
        const w=base+(r-base)*q;
        return [[x*w,bottom+3+(h-4)*v,z*w],unit([x*(h-4),-1.88*(r-base)*(1-v)**.88,z*(h-4)])];
      });
      const shallow=h<=30,inside=shallow?top-9:bottom+4;
      const well=shallow?r*.79:base-2;
      b.rod([0,top,0],[0,inside,0],r-2,col,ceramic,56,well,false);
      disk(0,inside-.45,0,well+.25,1,col,48);
      ring(0,top,0,r-1.5,1.9,col);ring(0,top-.3,0,r-3.9,.85,line);
      ring(0,top-5,0,r-.34,1.22,line);
    }
    function leaf(x,y,z,w,a,col=green){
      local(x,z,a,()=>{
        b.grid(5,8,col,M.leaf,(u,v)=>{
          const j=2*u-1,d=Math.sin(v*PI);
          return [[w*j*d*.51,y+w*(.26*d+.19*v-.157*j*j*d),w*v],unit([.43*j,1,-.62*cos(PI*v)])];
        });
        rod([0,y+1,0],[0,y+.34*w, .55*w],w*.029,0xb4d16a,.3);
      });
    }
    function sprig(x,y,z,w){
      for(const a of [.23,2.22,4.36])leaf(x,y,z,w,a+rand()*.38);
    }
    function riceBed(x,z,w,d,h,col=rice,fried=false){
      // Spread the rice down into the well of the dish. Only the dome
      // above the rim needs individual grains on the steeper slopes.
      if(x===0&&z===0){
        const foot=fried?96:61;
        b.rod([0,-50.5,0],[0,-13,0],foot,col,0,54,fried?110:99);
        b.rod([0,-13,0],[0,.01,0],fried?110:99,col,0,54,d,false);
        if(fried){
          for(let j=0;j<103;j++){
            const a=j*2.4,h=rand()*15-13,r=111+h*.26;
            local(r*cos(a),r*sin(a),-a,()=>ball(0,h,0,2.3,2.1,4.4,j%3?0xf6cf85:0xe3ae57,6));
          }
        }
      }
      ball(x,0,z,w,h,d,col,60);
      for(let i=0;i<(fried?260:134);i++){
        const r=Math.sqrt(rand()),a=rand()*tau,u=w*r*cos(a),v=d*r*sin(a);
        const y=h*Math.sqrt(1-r*r);
        const grain=fried?[0xffdf91,0xe9b764,col,0xf6d978][i%4]:i%7?col:0xe7c991;
        local(x+u,z+v,rand()*PI,()=>ball(0,y,0,5,2.12,2.49,grain,6));
      }
    }
    function berrySlice(x,y,z,a){
      local(x,z,a,()=>{
        ball(0,y,0,16,9,20,0xb32838,14);
        ball(0,y+6,0,15,4,19,0xf9484e,14);
        ball(0,y+9,2,9,1.5,13,0xff9980,12);
        ball(0,y+10,4,4,1,9,cream,10);
        loop(10,12,(u,v)=>ball(u,y+8.8,v*1.22,1.25,.98,1.1,0xffd67d,6));
      });
    }
    function cucumber(x,y,z,r){
      disk(x,y,z,r,5,0x396d33);
      disk(x,y+2.51,z,r-2,1,0xaccd62);
      disk(x,y+3,z,r*.54,.57,0xcbdc82);
      loop(6,r*.374,(u,v,a)=>local(x+u,z+v,-a,()=>ball(0,y+3.27,0,2.13,.58,.91,0xf2e7ab,8)));
    }
    function salad(x,y,z,r){
      for(let i=0;i<14;i++){
        const a=i*2.4,h=y+1+i*.41,s=r*(.76-.017*i);
        const k=r*(.41-.023*i);
        local(x+k*sin(a),z+k*cos(a),a,()=>{
          b.grid(9,10,[0x64a448,0x419547,0x91b842,0x438636][i%4],M.leaf,(u,v)=>{
            const j=u*2-1,d=sin(v*PI),curl=sin(15*v+6*u);
            const lift=.15*v+.28*d+.12*j*j+.067*curl;
            return [[s*.49*j*Math.sqrt(d)*(1+.21*curl),h+s*lift,s*.9*v],
              unit([-.35*j+.48*cos(15*v+6*u),1,-.76*cos(PI*v)-.4*curl])];
          });
          if(i%2)rod([0,h+1,0],[0,h+.32*s,s*.57],1.17,0xbfd568,.31);
        });
      }
      for(let j=0;j<3;j++){
        const u=x+r*(j-1)*.482,v=z+11*cos(j*4);
        const top=y+r*.32;
        if(j===2)cucumber(u,top+4,v,13);
        else{
          ball(u,top,v,13,11,13,tomato,12,ceramic);
          if(j)sprig(u,top+10,v,7);
          else{
            disk(u,top+9,v,11.4,3,0xf55930);
            disk(u,top+11,v,9.5,1.61,0xff8661);
            loop(3,5.1,(a,c,t)=>{
              ball(u+a,top+12,v+c,4,1.3,3.5,0xdd4122);
              ball(u+a,top+13,v+c,1.26,.54,.93,0xffe8a9,6);
            });
          }
        }
      }
    }
    function scallions(x,y,z,n,r=20){
      for(let i=0;i<n;i++){
        const u=x+rand()*2*r-r,v=z+rand()*2*r-r;
        disk(u,y,v,3.6,4,i%2?0x357839:0x80ae47,8);
        disk(u,y+2.1,v,2,.45,0xc6d982,8);
      }
    }
    function sideDish(side){
      // Beyond the spoon, on her right. Keep an aisle between both dishes.
      local(-200,107,.36,()=>{
        const deep=side==='broth';
        const top=deep?-9:-39;
        b.cyl(0,-67.1,0,71,5,0x356969,M.linen,44);
        mat(67,-64.1,.57);
        bowl(65,-64,top,deep?0x54282b:0xf6e5ba,0xb88046);
        const y=top-7;
        if(deep){
          surface(59,y,0x9e5526);
          for(let k=0;k<5;k++)dice(28*cos(k*2),y,27*sin(k*2),17,8,15,cream);
          scallions(-14,y+3,3,13,17);
          for(let j=0;j<4;j++)ball(23+6*sin(j*6),y,8*j-5,10,3,8,dark);
        }else if(side==='salad')salad(0,y,0,48);
        else if(side==='pickles'){
          for(let i=0;i<4;i++){
            const x=i*14-22;
            cucumber(x,y+i*2,-14,17);
          }
          for(let j=0;j<5;j++)dice(13*j-27,y+1,18,15,13,26,j%2?0xe68285:0xffb895,.2);
        }else if(side==='melon'){
          loop(5,27,(u,v,a)=>dice(u,y+8,v,25,19,23,0xcde077,a));
          berrySlice(0,y+13,0,-.22);
        }else if(side==='bread'&&bakery){
          // Rolled, glazed ridges on a crescent from yesterday's paper bag.
          for(let j=-6;j<=6;j++){
            const u=j/6,x=48*u,z=35*u*u-17,h=17-10*u*u;
            local(x,z,-Math.atan(1.31*u),()=>{
              ball(0,y+h-3,0,12,h,h*1.42,0xba5c21,14);
              ball(0,y+h+1,-1,10,h-1,h*1.35,0xe5913b,14);
              ball(-1,y+1.87*h,-5,5,1.5,h*.74,0xffc365,10);
            });
          }
          berrySlice(4,y+5,27,.02);
        }else if(side==='bread'){
          for(let j=0;j<2;j++)local(25*j-16,26*j-14,.42-j*.5,()=>{
            const h=y+6+14*j;
            b.box(0,h,0,65,16,59,0x9d4d20,0,7);
            b.box(0,h+6,0,59,8,55,0xe79a4c,0,4);
            for(let i=0;i<9;i++)ball(rand()*48-24,h+9,rand()*41-20,3,1.8,3,0xc37836,6);
            if(j)dice(-3,h+12,2,23,5,18,0xffed8e);
          });
        }
      });
    }
    function main(id){
      const meal=Apt.dishes[id],r=meal.flat?134:123;
      const top=meal.flat?-9:6;
      mat(140,-54.6,meal.flat?.67:.5);
      bowl(r,-54.5,top,meal.bowl,id==='omelet'?0x397587:0xd6a259,meal.flat);
      let start=b.data.length;
      const filling=(tone,h=0)=>{
        surface(r-5,h,tone);
        // Sauces stay on the plate while the rice and toppings are eaten.
        if(id!=='soup'&&id!=='yogurt')start=b.data.length;
      };
      switch(id){
        case 'yogurt':{
          filling(0xfff6e3);
          for(let j=0;j<54;j++){
            const a=rand()*1.41+.21,u=rand()*45+49;
            ball(u*cos(a),2,u*sin(a),8,4,6,[toast,0xe6b35a,0xaa6429][j%3],8);
          }
          for(let j=0;j<5;j++)berrySlice(-72+12*j,5+1.48*j,46-j*19,-1.76+j*.29);
          for(let j=0;j<4;j++){
            const x=18+j*19,y=4+2*j,z=-38+20*sin(j*1.34);
            disk(x,y,z,18,8,0xffdd81);disk(x,y+4,z,16,1,cream);
            loop(5,4,(a,d)=>ball(x+a,y+4.4,z+d,1.24,.78,1,0xba8443,6));
          }
          for(let j=0;j<9;j++){
            const a=2.3*j,x=14+rand()*31*cos(a),z=7+rand()*38*sin(a);
            ball(x,10,z,10,10,10,0x433968,12,ceramic);
            disk(x,19,z,3.3,1,0x1d2246,7);
          }
          sprig(-12,18,19,24);break;
        }
        case 'soup':{
          filling(0xe98a19);
          arc(78,u=>{
            const a=u*PI*3.61;
            return [77*u*cos(a),.52,76*u*sin(a)];
          },2.4,cream);
          for(let j=0;j<8;j++){
            const x=38*cos(j*2.52),z=35*sin(j*2.52);
            dice(x,4,z,16,12,16,j%2?toast:0xa85a23,j);
            dice(x,10,z,13,2.3,13,0xffce7a,j);
          }
          for(let k=0;k<24;k++)ball(110*rand()-50,1,110*rand()-50,2,.8,2,dark,6);
          sprig(3,8,2,28);break;
        }
        case 'chazuke':{
          filling(0xd7b267);riceBed(0,7,93,81,16);
          for(let j=0;j<29;j++){
            const a=j*.74,u=18+rand()*45;
            dice(u*cos(a),15,10+u*sin(a),7+rand()*11,7,8,j%2?salmon:0xdb6242);
          }
          for(let j=0;j<24;j++)dice(64*cos(1.9*j),13,48*sin(1.9*j),3.4,2,22,dark);
          ball(0,26,13,24,18,21,0xc23738,20,ceramic);
          scallions(42,20,-6,12,17);sprig(-18,19,24,28);break;
        }
        case 'omelet':{
          filling(0xc94b22,-14);
          ball(8,0,1,105,32,72,0xfda918,32);
          ball(8,3,0,101,33,70,0xffd649,32);
          for(let j=0;j<4;j++){
            const z=j*17-22;
            arc(21,u=>{
              const x=-80+160*u;
              const h=2+33*Math.sqrt(Math.max(0,1-(x/101)**2-(z/70)**2));
              return [8+x,h,z];
            },1.8,0xf8ba27);
          }
          arc(64,u=>{
            const x=-64+128*u,z=34*sin(u*PI*6.7);
            return [8+x,4+33*Math.sqrt(1-(x/101)**2-(z/70)**2),z];
          },4.7,0xc81f16);
          salad(-53,-1,72,29);sprig(24,40,2,17);
          break;
        }
        case 'curry':{
          filling(0x9c4218);riceBed(43,3,72,91,20);
          for(let j=0;j<6;j++){
            const a=PI*(.58+j*.165),x=68*cos(a),z=73*sin(a);
            ball(x,4,z,19,13,16,j%2?0xd77020:0x9b4726,12);
            dice(x,10,z,22,11,16,j%2?0xf58325:0xc4682f);
          }
          for(let j=0;j<6;j++){
            const x=-49+14*cos(j),z=38+14*sin(j),y=13+9*rand();
            rod([x*.89,0,z*.83],[x,y,z],6.4,0x86a52e,9);
            loop(6,6,(u,v,a,k)=>ball(x+u,y+rand()*6,z+v,7,7,7,[0x53882e,0x75a03a,0x527826][k%3],8));
            loop(5,5,(u,v)=>ball(x+u,y+9,z+v,4.2,4.2,4.2,0x77a236,6));
          }
          for(let j=0;j<5;j++)dice(67+rand()*15,15,16*j-48,16,8,17,tomato);
          for(let j=0;j<25;j++)ball(42+rand()*31,21,rand()*43-20,1,1,3,0x353638,6);
          break;
        }
        case 'shrimp':{
          riceBed(0,0,112,112,26,0xf5cb7a,true);
          for(let j=0;j<38;j++){
            const a=rand()*tau,w=rand()*103,h=26*Math.sqrt(1-(w/110)**2);
            const x=w*cos(a),z=w*sin(a);
            if(j%3===0)dice(x,h,z,11,8,12,0xec7437);
            else ball(x,h,z,5,4,5,j%2?green:0xffdc35,8);
          }
          loop(5,65,(x,z,a)=>local(x,z,-a,()=>{
            for(let j=0;j<9;j++){
              const angle=.47*j,r=13-.77*j;
              ball(18*cos(angle),24,18*sin(angle),r,r*.84,r,j%2?0xffb688:0xf66a3c,10);
            }
            dice(1,24,-20,18,7,13,0xee5f37,.3);
          }));
          scallions(0,30,0,20,22);break;
        }
        case 'beef':{
          riceBed(0,0,117,116,16);
          loop(17,71,(x,z,a,i)=>local(x,z,-a,()=>{
            const y=12+4.6*sin(i*2.7);
            ball(0,y,0,33+rand()*8,9,15+rand()*6,i%2?0x954323:0xb25422);
            arc(11,u=>[62*u-31,y+8,5*sin(u*9)],2.2,0xe99c51);
            if(i%2)arc(12,u=>[54*u-27,y+6,-8+4*sin(u*5)],3,0xf6bc73);
          }));
          ball(-9,21,9,54,14,49,rice,26);
          ball(-9,33,9,27,19,27,yolk,24,ceramic);
          scallions(46,24,13,16,21);
          for(let i=0;i<16;i++)dice(32+18*rand(),24,48+18*rand(),5,3,24,0xef8282);
          break;
        }
        case 'mushroom':{
          riceBed(0,0,118,116,13,0xe8c78d);
          loop(7,70,(x,z,a,i)=>local(x,z,-a+i*.73,()=>{
            rod([0,13,-21],[0,16,2],9,cream,6);
            ball(0,15,6,24,10,14,0x88431f,16);
            ball(0,21,6,20,6,11,0xbe7646,12);
            rod([-15,21,2],[11,18,2],2.1,0xf0b370);
          }));
          for(let j=0;j<3;j++){
            const x=14*j-24;
            rod([x-8,26,-54],[x+31,27,39],5,0x6a9a31);
            rod([x+30,27,36],[x+42,28,60],8,0x386e28,1.3);
          }
          for(let j=0;j<8;j++)dice(rand()*60-30,33,rand()*38-16,7,2,18,cream);
          break;
        }
        case 'salmon':{
          riceBed(0,0,116,115,13);
          for(let j=0;j<6;j++)local(-63+7*j,64-j*24,-.9+j*.21,()=>{
            b.box(0,13+1.3*j,0,73,15,34,0xf37448,0,6);
            for(let i=-2;i<=2;i++)arc(7,u=>[i*12+7*Math.sin(PI*u),20.9+1.3*j,27*u-13],1.21,0xffd9ac);
          });
          for(let j=0;j<5;j++)local(52+7*cos(j),49-j*21,-.61+j*.19,()=>{
            ball(0,15+1.8*j,0,41,11,15,0x518432,14);
            ball(1,20+1.8*j,0,39,9,13,0xadd042,14);
            ball(2,25+1.8*j,0,34,6,9,0xd6df76,12);
          });
          for(let j=0;j<13;j++)dice(10+14*cos(j),26,23*sin(j),4,2,33,dark);
          scallions(5,31,0,17,22);
          for(let j=0;j<29;j++)ball(2+15*cos(j),34+4*rand(),46+12*sin(j*2.56),4,4,4,0xff691e,8,ceramic);
          break;
        }
      }
      const end=b.data.length;
      sideDish(meal.side);
      return [start,end];
    }
    return main;
  }
  // Bake the short contact shadows once per dish. A 2 mm height field
  // catches the crevices between toppings too small for a room shadow map.
  function shadeFood({data,indices}){
    const size=328,depth=new Float32Array(size*size);
    const [px,,pz]=Apt.plate,cx=164-px*500,cz=164-pz*500;
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i]*10,b=indices[i+1]*10,c=indices[i+2]*10;
      const x=cx+data[a]*500,z=cz+data[a+2]*500;
      const u=(data[b]-data[a])*500,v=(data[b+2]-data[a+2])*500;
      const s=(data[c]-data[a])*500,t=(data[c+2]-data[a+2])*500,d=u*t-v*s;
      if(Math.abs(d)<.016)continue;
      const left=Math.ceil(x+Math.min(0,u,s)),right=x+Math.max(0,u,s);
      const top=Math.ceil(z+Math.min(0,v,t)),end=z+Math.max(0,v,t);
      for(let j=top;j<=end;j++)for(let k=left;k<=right;k++){
        const m=((k-x)*t-(j-z)*s)/d,n=((j-z)*u-(k-x)*v)/d;
        if(m<0||n<0||m+n>1)continue;
        const y=data[a+1]*(1-m-n)+data[b+1]*m+data[c+1]*n;
        const at=j*size+k;
        depth[at]=Math.max(y,depth[at]);
      }
    }
    const offsets=[2,-2,2*size,-2*size,3*size+3,-3*size+3,-3*size-3,3*size-3,
      7,-7,7*size,-7*size,8*size+8,-8*size+8,8*size-8,-8*size-8];
    for(let i=0;i<data.length;i+=10){
      const y=data[i+1],kind=data[i+9];
      if(kind===M.linen||y<.779)continue;
      const at=Math.round(cx+data[i]*500)+size*Math.round(cz+data[i+2]*500);
      let shade=0;
      for(let j=0;j<offsets.length;j++){
        const drop=depth[at+offsets[j]]-y-.0014;
        if(drop>0)shade+=drop/(drop+(j<8?.0035:.012));
      }
      const k=shade*(kind===ceramic?.024:.039);
      data[i+6]*=1-k*.88;data[i+7]*=1-k;data[i+8]*=1-k*1.04;
      if(kind===0)data[i+9]=24;
    }
  }
  Apt.mealParts=build=>{
    const angle=Math.atan2(.77,.635);
    for(const [i,id] of dishes.entries()){
      const {bite,bits}=Apt.dishes[id];
      const plate=bakery=>b=>{
        const [x,y,z]=Apt.plate;
        b.frame=Apt.rotation(angle,x,z);b.frame[13]=y;
        for(let j=0;j<12;j++)b.frame[j]*=.001;
        const [start,end]=kitchen(b,713+i*955,bakery)(id);
        shadeFood(b);
        for(let j=start+9;j<end;j+=10)b.data[j]+=50;
      };
      build('dish-'+id,plate(false));
      if(id==='soup'&&Apt.bakeryBreakfast)build('dish-bakery',plate(true));
      build('bite-'+id,b=>{
        b.ball(0,0,0,.014,.008,.023,bite,0,12);
        for(let j=0;j<3;j++)b.ball(.006*cos(j*3),.006,.009*(j-1),.004,.003,.005,bits,0,8);
      });
    }
  };
})();
