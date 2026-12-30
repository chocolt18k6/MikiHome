'use strict';
// Metres east/north of the tower, apartment elevation, window azimuth.
Apt.observer={east:1260,north:245,height:142,bearing:256};
Apt.cityPosition=(east,north)=>{
  const o=Apt.observer,b=o.bearing*Math.PI/180;
  const e=east-o.east,n=north-o.north;
  return [e*Math.cos(b)-n*Math.sin(b),-e*Math.sin(b)-n*Math.cos(b)];
};
// A two-metre roof-height field supplies the silhouettes reflected by
// office windows. It is baked from the same footprints as the visible
// geometry once per load. No photographs or extra requests are needed.
Apt.cityHeights=()=>{
  const size=1024,heights=new Uint8Array(size*size);
  for(const [east,north,w,d,angle,h] of Apt.district.blocks){
    const [x,z]=Apt.cityPosition(east,north);
    const r=Math.hypot(w,d)*.5;
    if(Math.max(Math.abs(x),Math.abs(z))>size+r)continue;
    const a=(Apt.observer.bearing+angle)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const lo=Math.max(0,Math.floor((x-r+size)*.5)),hi=Math.min(size,Math.ceil((x+r+size)*.5));
    const top=Math.max(0,Math.floor((z-r+size)*.5)),end=Math.min(size,Math.ceil((z+r+size)*.5));
    for(let i=top;i<end;i++)for(let j=lo;j<hi;j++){
      const u=2*j+1-size-x,v=2*i+1-size-z;
      if(Math.abs(c*u-s*v)>.5*w||Math.abs(s*u+c*v)>.5*d)continue;
      const key=i*size+j;
      heights[key]=Math.max(heights[key],Math.round(h*.5));
    }
  }
  return {heights,size};
};
Apt.minato=()=>{
  const {Batch,seed,sin,cos,PI,tau}=Apt;
  const b=new Batch(),sea=-Apt.observer.height;
  const azimuth=Apt.observer.bearing*PI/180;
  const ground=sea+18;
  const box=b.box.bind(b),rod=b.rod.bind(b);
  // Keep the tower at full scale, including the ground elevation in Shiba.
  b.local(...Apt.cityPosition(0,0),azimuth+56*PI/180,()=>{
    const vermilion=0xe34823,white=0xffeddc,steel=0x6c5046;
    // City material IDs. The outer posts, lattice, service core, galleries,
    // antenna and small floodlights have different responses at night.
    const wire=(a,d,r,c=vermilion,m=9,top=r)=>rod(a,d,r,c,m,6,top,false);
    const lamp=(x,h,z,r=.52)=>b.ball(x,ground+h,z,r,r,r,0xffedcb,13,6);
    const red=(x,h,z,r=.57)=>b.ball(x,ground+h,z,r,r,r,0xff4926,7,8);
    box(0,ground+7,0,68,14,63,0xb6a28b,1);
    box(0,ground+14,0,71,1.4,66,steel,14);
    for(const i of [-1,1])for(const j of [-1,1]){
      box(i*46,ground+1.75,j*46,9,3.5,9,0x948376,14);
      wire([i*46,ground+4,j*46],[i*37,ground+20,j*37],2.92,vermilion,8,1.52);
    }
    // Lifts and service galleries are visible through the unlit trusses.
    box(0,ground+77,0,6.6,126,6.6,0x796059,10);
    box(0,ground+199,0,4.3,95,4.3,0xc4b7a5,10);
    for(const i of [-1,1])for(const j of [-1,1]){
      box(i*46,ground+3,j*46,11,6,11,0x925647,14);
      wire([i*3.6,ground+14,j*3.6],[i*3.6,ground+140,j*3.6],.34,steel,14);
      wire([i*2.46,ground+152,j*2.46],[i*2.46,ground+242,j*2.46],.37,white,10);
    }
    for(let h=19;h<242;h+=5.6){
      const w=h<148?8.4:6.2;
      box(0,ground+h,0,w,.37,w,steel,14);
      // Service stairs and the outer rails catch narrow, staggered highlights.
      for(const k of [-1,1]){
        const span=h<148?5.6:3.65,sign=(Math.floor(h/5.6)%2?1:-1);
        wire([k*span,ground+h,-span*sign],[k*span,ground+h+5.6,span*sign],.38,white,10);
        wire([span*sign,ground+h,k*span],[-span*sign,ground+h+5.6,k*span],.25,steel,14);
      }
    }
    // Posts taper continuously. Draw each shared corner only once.
    const sections=[[0,46],[20,37],[41,29],[60,23],[78,18.6],[94,15.8],[110,13.8],
      [125,12.4],[140,11.4],[154,10.9],[165,10.32],[176,9.8],[189,9.1],[202,8.55],
      [215,8.06],[228,7.55],[239,7.13],[249,6.6]];
    const widthAt=h=>{
      const index=sections.findIndex(([y])=>y>=h);
      const [a,x]=sections[index-1],[b,z]=sections[index];
      return x+(h-a)*(z-x)/(b-a);
    };
    const post=h=>.57+.94*Math.exp(-h/71);
    for(let side=0;side<4;side++)b.local(0,0,side*PI/2,()=>{
      for(let i=1;i<sections.length;i++){
        const [h,w]=sections[i-1],[H,W]=sections[i];
        const color=h>=176&&h<202||h>=228?white:vermilion;
        const point=(k,t)=>{
          const r=w+(W-w)*t;
          return [k*r,ground+h+(H-h)*t,r];
        };
        const bays=h<60?3:h<140?2:1;
        wire(point(-1,0),point(-1,1),post(h),color,8,post(H));
        wire(point(-1,1),point(1,1),h<140?.52:.43,color);
        if(h<40)continue;
        for(let k=0;k<bays;k++){
          const l=2*k/bays-1,r=2*(k+1)/bays-1;
          wire(point(l,0),point(r,1),.343,color);
          wire(point(r,0),point(l,1),.343,color);
          if(k>0)wire(point(l,0),point(l,1),.315,color);
          if(h>=140){
            wire(point(l,.5),point(r,.5),.21,color);
            for(const end of [l,r]){
              wire(point(end,.5),point(0,1),.168,color);
              wire(point(end,.5),point(0,0),.168,color);
            }
          }
        }
        if(i%2===0||h>=140){
          const [x,y,z]=point(-.885,1);
          lamp(x,y-ground,z+.28,h>=140?.58:.46);
        }
      }
      // Double arch following the flared base, with vertical suspenders.
      const arch=(t,lift)=>{
        const h=8+31*sin(t*PI)+lift;
        const w=widthAt(h);
        return [w*cos(t*PI),ground+h,w];
      };
      for(let i=0;i<20;i++){
        const t=i/20,s=(i+1)/20;
        wire(arch(t,0),arch(s,0),.94);
        wire(arch(t,2),arch(s,2),.43);
        wire(arch(t,0),arch(s,2),.24);
        if(i%2===1)wire(arch(t,2),[29*cos(t*PI),ground+41,29],.27);
      }
      // Inner cross ties and small work platforms break up the backlit shaft.
      for(const h of [21,43,63,81,97,113,129,162,179,202,226]){
        const w=widthAt(h),u=Math.min(w*.72,6.8);
        wire([-w,ground+h,w],[-u,ground+h,u],.46,steel,9);
        wire([w,ground+h,w],[u,ground+h,u],.46,steel,9);
        wire([-u,ground+h,u],[u,ground+h,u],.38,steel,14);
        box(-w*.73,ground+h,w,2.56,.51,1.7,steel,14);
        lamp(-w*.73,h+.41,w+.5,h<100?.77:.54);
        if(h<112)lamp(u,h+.46,u,.86);
      }
      for(const h of [46,78,107,156,176,198,218,234]){
        const w=widthAt(h);
        wire([-w,ground+h,w],[w,ground+h,w],.31,steel,14);
        if(h>150)for(const k of [-1,1])lamp(k*(w-.8),h+.4,w+.17,.68);
      }
    });
    // Tapered, chamfered main deck and round upper observation gallery.
    function deck(h,r,R,height,color,material,round=false){
      const y=ground+h;
      if(round){b.cyl(0,y+height/2,0,r,height,color,material,24,R);return}
      const q=.84;
      const corners=[[-q,1],[q,1],[1,q],[1,-q],[q,-1],[-q,-1],[-1,-q],[-1,q]];
      for(let i=0;i<8;i++){
        const [x,z]=corners[i],[X,Z]=corners[(i+1)%8];
        const normal=Apt.unit([x+X,(r-R)/height*2,z+Z]);
        b.grid(1,1,color,material,(u,v)=>{
          const w=r+v*(R-r);
          return [[(x+(X-x)*u)*w,y+height*v,(z+(Z-z)*u)*w],normal];
        });
      }
    }
    deck(139,13.8,15.8,1.4,0xffdda0,11);
    deck(140.4,15.8,17.15,9.9,0x574b47,6);
    deck(145,16.6,16.75,.68,0x5e4d47,14);
    deck(150.3,17.55,17.55,1.25,0xffe6bd,11);
    deck(151.55,17.55,12.1,2.15,steel,14);
    deck(237.6,6.72,8.4,2.6,white,11,true);
    deck(240.2,8.4,8.4,3.3,steel,14,true);
    deck(243.5,8.4,9.6,2.6,white,11,true);
    deck(246.1,9.1,9.1,6.5,0x75635e,6,true);
    deck(252.6,9.1,6.4,3.4,vermilion,11,true);
    for(let i=0;i<12;i++){
      const t=i*PI/6;
      wire([8.7*cos(t),ground+240,8.7*sin(t)],[9.3*cos(t),ground+253,9.3*sin(t)],.21,steel,14);
      if(i%3===0)red(8.9*cos(t),253,8.9*sin(t));
    }
    const mast=[[256,4.1],[262,4.1],[270,3.55],[280,3.1],[286,2.75],[299,2.2],[307,1.86],[315,.94],[329,.62],[333,.36]];
    for(let i=1;i<mast.length;i++){
      const [a,r]=mast[i-1],[h,R]=mast[i];
      b.cyl(0,ground+(a+h)/2,0,r,h-a,a>=280&&a<307?white:vermilion,12,12,R);
      if(i<7)b.cyl(0,ground+a,0,r+.37,.64,steel,14,12);
    }
    for(const [h,r] of [[93,16.1],[152,15.2],[213,8.28]])
      for(const i of [-1,1])for(const j of [-1,1])red(i*r,h,j*r,.83);
    red(0,333,0,1.04);
  });
  // Concrete, glazed curtain walls, tiled apartment blocks and ribbon
  // windows share the survey footprints. All finishing work is local to
  // the footprint. A change of detail on one roof cannot reseed the next.
  const stone=[0xc8c4b7,0x978f8b,0xbdb2a7,0x928480,0xd2cac0,0x858c91,0x88796d,0xae876d,0x918584,0x737781,0xadadab,0xc9c5bf];
  const tile=[0xbb9a7f,0xd3cabe,0xb9846b,0xd1b8a0,0xc3bcb3,0x85736e,0xada79e];
  const office=[0x839698,0x788b9c,0x6e8588,0x495b67,0xa0b6be,0x8a8f97,0x99a9b0];
  const tar=[0x807f80,0xa5a49e,0x8b9197,0x9b9691,0xb1b3af,0x676c72,0xa09a95];
  const trim=[0xa6a6a2,0xcdcaca,0xa49c8e,0x87858a];
  // A city box has no exposed underside. Build its five quads directly,
  // sharing a transform for all of the plant and ledges on the same roof.
  function solid(x,y,z,w,h,d,c,kind=0,roof=c,cap=0){
    const m=b.frame,rgb=Apt.rgb(c),lid=Apt.rgb(roof);
    const px=m[12]+m[0]*x+m[8]*z,pz=m[14]+m[2]*x+m[10]*z;
    const a=m[0]*w*.5,g=m[2]*w*.5,u=m[8]*d*.5,v=m[10]*d*.5;
    const l=y-h/2,t=y+h/2;
    function side(x,z,dx,dz,nx,nz){
      const i=b.data.length/10;
      b.data.push(x-dx,l,z-dz,nx,0,nz,...rgb,kind,x+dx,l,z+dz,nx,0,nz,...rgb,kind,
        x+dx,t,z+dz,nx,0,nz,...rgb,kind,x-dx,t,z-dz,nx,0,nz,...rgb,kind);
      b.indices.push(i,i+1,i+2,i,i+2,i+3);
    }
    side(px+u,pz+v,a,g,m[8],m[10]);side(px-u,pz-v,-a,-g,-m[8],-m[10]);
    side(px+a,pz+g,-u,-v,m[0],m[2]);side(px-a,pz-g,u,v,-m[0],-m[2]);
    const i=b.data.length/10;
    b.data.push(px-a-u,t,pz-g-v,0,1,0,...lid,cap,px-a+u,t,pz-g+v,0,1,0,...lid,cap,
      px+a+u,t,pz+g+v,0,1,0,...lid,cap,px+a-u,t,pz+g-v,0,1,0,...lid,cap);
    b.indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function block(x,z,w,h,d,angle,index,i){
    const rand=seed(index);
    const pick=colors=>colors[Math.floor(rand()*colors.length)];
    const choice=rand(),wide=Math.min(w,d),range=Math.hypot(x,z);
    const high=h>101&&wide>18;
    const kind=high?(choice<.72?3:choice<.84?2:15):
      choice<.24?2:choice<.54?15:choice<.67&&h>33?3:1;
    const facade=pick(kind===2?tile:kind===3?office:stone);
    const deck=pick(tar),edge=pick(trim),roof=sea+h;
    if(i>=Apt.district.infill && h<50){
      // Annexes and small service buildings. One open-bottom solid
      // per footprint keeps distant, crowded blocks inexpensive.
      b.local(x,z,angle,()=>{
        solid(0,sea+h*.5,0,w,h,d,facade,h>5.75?kind:0,deck,16);
        if(range<467&&w*d>376)solid(0,roof+.665,0,w*.53,1.33,d*.45,edge,0,0xbababc);
      });
      return;
    }
    if(Apt.district.profiles.has(i)){
      Apt.cityProfile(b,solid,i,x,z,{tone:facade,kind,roof:deck,edge,h});
      return;
    }
    const near=range<490,mid=range<930;
    const profile=rand(),step=profile<.19&&h>41&&wide>16;
    b.local(x,z,angle,()=>{
      if(step){
        const tall=h*(.74+rand()*.19);
        solid(0,sea+tall/2,0,w,tall,d,facade,kind,deck,16);
        solid(w*.016,sea+(h+tall)/2,-.011*d,w*.81,h-tall,d*.82,facade,kind,deck,16);
      }else solid(0,sea+h*.5,0,w,h,d,facade,kind,deck,16);
      if(range>1760&&!high)return;
      const W=w*(step?.77:.992),D=d*(step?.79:.992);
      // Thin balcony lips cast shadows into the recess. Only extrude
      // visible faces of the closest buildings. Far rails are filtered
      // analytically in the facade shader.
      if(kind===2&&!step&&range<379&&wide>8){
        const vx=-x*cos(angle)+z*sin(angle),vz=-x*sin(angle)-z*cos(angle);
        const gap=3.16,lip=rand()<.42?.33:.55;
        for(let y=gap;y<h-.45;y+=gap){
          const f=.94;
          if(Math.abs(vz)>d*.5)solid(0,sea+y+.22,Math.sign(vz)*(d*.5+.49),
            w*f,lip,1.06,edge,20,0xd8d8d2);
          if(Math.abs(vx)>w*.5)solid(Math.sign(vx)*(w*.5+.49),sea+y+.22,0,1.07,lip,d*f,edge,20,0xd8d8d2);
        }
      }else if((kind===15||kind===3)&&wide>16&&mid&&rand()<.58){
        const count=rand()<.55?2:4;
        for(let j=0;j<count;j++){
          const a=(j/(count-1)-.5)*.91,H=h*(step?.74:.999);
          const fz=Math.sign(-x*sin(angle)-z*cos(angle));
          solid(a*w,sea+.5*H,fz*d*.5,.61,H,.61,edge);
        }
      }
      if(high&&profile>.68){
        const rib=profile>.83?3:2;
        for(let j=0;j<rib;j++){
          const k=1.014-j*.015;
          solid(0,roof-.98-j*2.31,0,W*k,.51,D*k,edge);
        }
      }
      if(!mid&&!high||wide<6)return;
      // A lip of cast concrete, a stair core and distinct equipment
      // arrangements: cooling towers, skylights, solar tables or terraces.
      if(near&&wide>9&&rand()>.12){
        const ht=.61+rand()*.74,tint=pick(trim);
        for(const sign of [-1,1]){
          solid(sign*(W*.5-.2),roof+ht/2,0,.36,ht,D,tint);
          solid(0,roof+ht/2,sign*(D*.5-.2),W,ht,.36,tint);
        }
      }
      const core=rand(),side=rand()>.5?1:-1;
      const cw=Math.min(W*.38,3.1+core*8),cd=Math.min(D*.51,4+rand()*7);
      const ch=high?4.4+6*rand():2.2+3.5*rand();
      if(core>.21||high){
        const cx=-side*W*(.103+rand()*.139),cz=(rand()-.5)*D*.31;
        solid(cx,roof+ch/2,cz,cw,ch,cd,pick(trim),19,pick(tar),16);
        if(near&&core>.49){
          solid(cx,roof+ch+.14,cz,cw+.38,.26,cd+.38,0xb7b4a9);
          solid(cx,roof+1.16,cz+cd/2,cw*.29,2.32,.19,0x535c62);
        }
      }
      if(near&&wide>10){
        const type=rand(),u=side*W*(.176+.105*rand());
        if(type<.227){
          const dz=Math.min(3.42,D*.104);
          for(let j=-2;j<=2;j++)solid(u,roof+.67,j*dz*1.38,W*.322,.48,dz,0x626771,0,0x355365,18);
        }else if(type<.393&&wide>15){
          solid(u,roof+.29,0,W*.318,.58,D*.637,0x8c8372,0,0x69785c,17);
          for(let j=0;j<5;j++){
            const rad=Math.min(2.18,W*.075)*(rand()*.6+.61);
            b.ball(u+W*(rand()-.5)*.21,roof+.81+rad*.26,(j-2)*D*.119,rad,rad*.74,rad,
              pick([0x445d44,0x687941,0x536c4b]),21,6);
          }
        }else if(type<.85){
          const unit=Math.min(W*.152,D*.177,2.4+rand()*2.22);
          const racks=Math.min(1+Math.floor(rand()*5),Math.floor(D*.78/unit));
          for(let k=0;k<racks;k++){
            const rz=(k-(racks-1)*.5)*unit*1.087;
            solid(u,roof+.86,rz,unit,1.72,unit*.91,pick(trim),19,0xb0b7b9);
            const fan=unit*.43;
            if(range<361){
              const first=b.data.length;
              b.grid(1,1,0x465563,24,(a,v)=>[[u+fan*(2*a-1),roof+1.739,rz+fan*(1-2*v)],[0,1,0]]);
              for(let i=0;i<4;i++){b.data[first+i*10+6]=i%2;b.data[first+i*10+7]=i>>1}
            }
          }
          if(range<307)solid(u+side*unit*.38,roof+.26,0,.54,.51,D*.862,0x818481);
        }else if(near&&rand()<.67){
          const r=Math.min(2.15,W*.107);
          solid(u,roof+1.23,0,r*1.23,2.46,r*1.23,0x707478);
          b.cyl(u,roof+3.76,0,r,3.13,0xc1c3b7,0,10);
          b.cyl(u,roof+5.46,0,r+.08,.42,0x6f777c,0,10,.47);
        }
      }
      // Large roofs are broken into service yards, machine rooms and
      // fenced terraces. The low podium joins the building to the street.
      if(range<482&&wide>13){
        const lane=seed((index*1417)^0x593872);
        const f=lane(),cx=-side*W*.193,zNear=-D*.364,zFar=D*.367;
        const count=2+Math.floor(4*lane());
        if(f<.46){
          const r=Math.min(2.61,W*.128,D*.087);
          for(let k=0;k<count;k++){
            const px=cx+(k-.5*(count-1))*r*1.083;
            solid(px,roof+.608,zNear,r*.89,1.216,r,0xa9aeaa,19,0xc4c5c4);
            solid(px,roof+1.31,zNear,r*.63,.196,r*.73,0x586267);
          }
          const span=D*.218;
          for(const dx of [-.31,.31])solid(cx+dx,roof+.257,zNear+span*.5,.33,.315,span,0x777f79);
          solid(cx,roof+.438,zNear+span*.61,r,.824,.746,edge);
        }else if(f<.82){
          const r=Math.min(2.5,W*.124,D*.094),ht=1.7+lane()*2.49;
          solid(cx,roof+.53,zNear,2.1*r,1.06,2.13*r,edge);
          b.cyl(cx,roof+1.07+ht/2,zNear,r,ht,0xd1cec4,0,12);
          for(const k of [.14,.78])b.cyl(cx,roof+1.06+ht*k,zNear,r+.115,.147,0x858788,0,12);
          b.cyl(cx,roof+ht+1.22,zNear,r,.33,0x94958a,0,10,r*.28);
        }else{
          solid(cx,roof+.46,zNear,W*.278,.92,D*.141,edge,0,0x587389);
          for(let k=-1;k<=1;k++)solid(cx+W*.09*k,roof+.96,zNear,.246,.26,D*.138,edge);
        }
        if(lane()<.586){
          const n=2+Math.floor(lane()*3);
          for(let i=0;i<n;i++)
            solid(cx+W*.095*(i-(n-1)/2),roof+.33,zFar,W*.079,.657,D*.09,edge,0,0x647273);
          solid(cx,roof+.228,zFar-D*.07,W*n*.095,.36,.47,0x7d827e);
        }
        if(lane()<.72&&h>21){
          const trim=lane()*.77+.87,sill=3.5+lane()*3.24;
          solid(0,sea+sill*.5,0,w+trim,sill,d+trim,0x8c8a7c,15);
          solid(0,sea+sill,0,w+trim+.51,.517,d+trim+.51,edge);
        }
        if(range<353||lane()<.41){
          const sign=Math.sign(-x*sin(angle)-z*cos(angle));
          const land=sign*(d*.5+2.8);
          solid(0,sea+.27,land,w+3,.48,5.36,0x999994,0,0xa8a6a0,17);
          for(let k=0;k<3;k++){
            const xx=w*(k===2?.398:-.397+.146*k),r=1.776+lane()*1.51;
            solid(xx,sea+.9,land,3,.811,3,edge,0,0x52654f);
            solid(xx,sea+2.59,land,.4,3.8,.389,0x534b39);
            b.ball(xx,sea+4.54,land,r,1.37*r,r,lane()<.5?0x425f42:0x59814a,21,6);
          }
        }
      }
      if((high&&rand()>.27)||(near&&h>58&&rand()>.87)){
        const mast=6+10*rand();
        solid(0,roof+mast/2,0,.29,mast,.29,0x595b5c);
        if(high)solid(0,roof+mast+.31,0,1.26,.92,1.26,0xaa7772,7,0xaa7772,7);
      }
    });
  }
  // A handful of skyline landmarks get their own silhouettes. The remaining
  // glass, concrete and residential facades share the same georeferenced data.
  function tower(w,d,h,jp){
    const corner=jp?.415:.316;
    const point=(u,v)=>{
      const a=u*tau,c=cos(a),s=sin(a);
      const curve=t=>Math.sign(t)*Math.pow(Math.abs(t),corner);
      const taper=jp?1-.23*v*v:1-.075*v*v;
      const crest=jp?5*cos(4*a):0;
      return [w*.5*taper*curve(c),sea+v*(h+crest),d*.5*taper*curve(s)];
    };
    b.grid(56,8,0xb4bcc4,4,(u,v)=>{
      const p=point(u,v),q=point(u+.0001,v);
      return [p,Apt.unit([q[2]-p[2],.04*(q[2]-p[2]),p[0]-q[0]])];
    });
    for(let i=0;i<56;i++){
      const u=i/56;
      const rim=jp?.54:.365;
      const a=point(u,1),z=point((i+1)/56,1);
      rod(a,z,rim*2,0xf1ccac,0,5,rim*2,false);
      for(let j=0;j<4;j++)rod(point(u,j/4),point(u,(j+1)/4),rim,0xcac4bc,0,4,rim,false);
    }
    box(0,sea+h-5,0,w*.53,7,d*.52,0xb7afb0);
  }
  for(const [i,[east,north,w,d,degrees,h]] of Apt.district.blocks.entries()){
    const [x,z]=Apt.cityPosition(east,north),angle=azimuth+degrees*PI/180;
    if(Apt.railHall(b,solid,i,x,z,angle,w,d,h))continue;
    if(east===-444&&north===259||east===-1481&&north===177){
      b.local(x,z,angle,()=>tower(w,d,h,east===-444));
    }else if(east===313&&north===398||east===320&&north===541){
      // Atago Green Hills, two rounded towers with recessed crowns.
      b.cyl(x,sea+(h-12)/2,z,w*.54,h-12,0x7d9299,4,24);
      for(let i=0;i<4;i++)b.cyl(x,sea+h-11+i*3,z,w*(.53-i*.048),3,0x8d9896,3,24);
    }else if(east===133&&north===998||east===337&&north===913){
      b.local(x,z,angle,()=>{
        box(-w*.15,sea+h*.5,0,w*.7,h,d,0x788698,3);
        box(w*.35,sea+h*.465,0,w*.305,h*.93,d*.91,0x727f98,3);
        for(const k of [-1,1])box(0,sea+h*.915,k*d*.503,w,1.8,1,0xf5a670,5);
      });
    }else block(x,z,w,h,d,angle,Math.imul(east,5317)^Math.imul(north,8737),i);
  }
  // Raise the park ground under the tower footings. Small overlapping
  // crowns leave gaps for the approach and the temple roofs at the east.
  b.local(...Apt.cityPosition(0,0),azimuth,()=>{
    const height=(x,z)=>{
      const r=Apt.clamp((Math.hypot(x,z)-69)/146);
      return .13+17.82*(1-r*r*(3-2*r));
    };
    b.grid(35,35,0x4c6143,17,(u,v)=>{
      const x=434*(u-.5),z=434*(.5-v),h=height(x,z);
      return [[x,sea+h,z],Apt.unit([h-height(x+1,z),1,h-height(x,z+1)])];
    });
    solid(0,ground-.085,0,133,.156,119,0x746d61,0,0x877e73,17);
  });
  function grove(x,h,z,size,shade){
    // Vary the silhouette and the leaf normals. The first and last
    // columns coincide to make each crown watertight.
    const phase=garden()*tau;
    b.grid(8,4,shade,21,(u,v)=>{
      const a=tau*u,f=(v-.5)*PI;
      const dx=cos(a)*cos(f),dy=sin(f),dz=-sin(a)*cos(f);
      const knot=sin(phase+a*3+f)*cos(f),r=size*(.947+.157*knot);
      return [[x+r*dx,h+size*(.813*dy+.21*knot),z+r*dz],
        Apt.unit([dx+.21*knot,dy,dz+.137*knot])];
    });
  }
  // Tree canopies in Shiba Park, around Zojo-ji and the wooded Atago slope.
  const garden=seed(4391);
  for(const [e,n,rx,ry,level,count] of [[64,16,119,119,15,78],[247,-95,155,86,4,97],
    [264,-263,162,124,4,113],[171,91,124,71,6,60],[247,584,86,103,20,71],
    [27,-116,94,122,12,55],[-186,76,84,53,17,43]]){
    for(let i=0;i<count;i++){
      const a=i*2.4,r=Math.sqrt(garden()),h=5+garden()*9;
      const east=e+cos(a)*r*rx,north=n+sin(a)*r*ry;
      if(Math.hypot(east,north)<70)continue;
      const [x,z]=Apt.cityPosition(east,north);
      const levelY=sea+level;
      const tone=[0x405d40,0x3e663f,0x5b7142,0x4c6737,0x35563d][i%5];
      grove(x,levelY+6,z,h,tone);
      if(i%4!==0)grove(x+cos(a)*h*.84,levelY+5+h*.37,z+sin(a)*h*.86,h*.67,i%2?0x42623d:0x6b8146);
    }
  }
  const leaves=[0x536d42,0x386348,0x73844f,0x395b43,0x657d47,0x5f733b];
  const field=seed(89417);
  const foliage=()=>leaves[Math.floor(field()*leaves.length)];
  for(const [e,n,r] of Apt.district.trees.concat(Apt.avenueBeds)){
    const [x,z]=Apt.cityPosition(e,n),distance=Math.hypot(x,z);
    const color=foliage(),size=r*.1;
    if(distance<456){
      const a=field()*tau,g=size*.36;
      // Staggered branches with a short tapering trunk and low skirt.
      solid(x,sea+size*.687,z,size*.114,1.37*size,size*.124,0x4a4036);
      const y=sea+size*(1.16+field()*.56);
      grove(x,y,z,size*.88,color);
      b.ball(x+cos(a)*g*1.82,y-size*.292,z+sin(a)*g*1.82,size*.585,size*.656,size*.62,
        foliage(),21,6);
      if(distance<361){
        const p=a+2.45;
        b.ball(x+cos(p)*g*1.72,y-size*.37,z+sin(p)*g*1.72,size*.63,size*.768,size*.597,color,21,6);
        b.ball(x,sea+.865,z,size*.734,1.38,size*.752,0x3a542a,21,6);
      }
    }else b.ball(x,sea+r*.125,z,r*.101,r*.113,r*.101,color,21,6);
  }
  // Zojo-ji: the main hall and San-gedatsu-mon face the approach to the east.
  for(const [e,n,w,d,h] of [[242,-114,45,64,24],[407,-133,14,35,16]]){
    b.local(...Apt.cityPosition(e,n),azimuth-.099,()=>{
      box(0,sea+h*.5,0,w,h,d,0xad6b48);
      for(let i=0;i<6;i++)box(0,sea+h+i*1.98,0,w*(1.24-i*.177),2.2,d*(1.25-i*.097),0x3a444e);
    });
  }
  // The measured avenues use along-road metres as attributes. The
  // odometer carries through a bend so the traffic never starts over
  // when crossing a tile boundary.
  function road(points,width,y,route){
    let travelled=0;
    const lane=seed(192+route);
    for(let i=1;i<points.length;i++){
      const [x,z]=Apt.cityPosition(...points[i-1]),[X,Z]=Apt.cityPosition(...points[i]);
      const d=Math.hypot(x-X,z-Z);
      b.local((x+X)/2,(z+Z)/2,Math.atan2(X-x,Z-z),()=>{
        const start=b.data.length;
        b.grid(1,1,0,22,(u,v)=>[[(u-.5)*width,sea+y,(.5-v)*d],[0,1,0]]);
        for(let j=0;j<4;j++){
          const k=start+j*10+6;
          b.data[k]=(j%2-.5)*16;
          b.data[k+1]=travelled+(j<2?d:0);
          b.data[k+2]=route;
        }
        for(const s of [-1,1]){
          solid(s*(width/2+.87),sea+y-.11,0,2.12,.53,d,0x9c9485);
          for(let k=10;k<d-5;k+=19.45){
            const off=k-d/2,side=s*width*.53;
            if(Math.hypot((x+X)/2,(z+Z)/2)<910){
              const m=b.frame,wx=m[12]+m[0]*side+m[8]*off,wz=m[14]+m[2]*side+m[10]*off;
              if(Apt.trackClearance(wx,wz,5.4)<y+11)continue;
              if(lane()<.64){
                const r=2.64+lane()*1.65;
                const color=lane()<.51?0x577443:0x39583d;
                if(Math.hypot(x+X,z+Z)<1140){
                  solid(side,sea+y+1.89,off,.42,3.78,.42,0x594f40);
                  const a=field()*tau;
                  grove(side,sea+y+5.59,off,r,color);
                  b.ball(side+cos(a)*r*.61,sea+y+4.08,off+sin(a)*r*.61,
                    r*.749,r*.956,r*.738,foliage(),21,6);
                  solid(side,sea+y+.44,off,1.524,.765,r*2.16,0x797761,0,0x4e6739);
                }else b.ball(side,sea+y+3.6,off,r,1.3*r,r,color,21,6);
              }else{
                solid(side,sea+y+3.7,off,.36,7.4,.36,0x575b60);
                solid(side-.55*s,sea+y+7.38,off,1.62,.33,.78,0xe9dfce,5,0xeee0be,5);
              }
            }
          }
        }
      });
      travelled+=d;
    }
  }
  road([[408,-133],[706,-158],[934,-182],[1110,-205]],18,4,1);
  road([[354,-950],[429,-159],[477,164],[597,746],[659,1146]],23,3,2);
  road([[681,-880],[712,-154],[778,388],[931,941],[1065,1283]],19,3,3);
  road([[1068,-805],[1118,-415],[1144,-205],[1156,-115],[1180,20],[1205,131],[1230,245],
    [1241,339],[1250,380],[1278,425],[1324,488],[1400,593],[1444,655]],17.2,1.4,4);
  Apt.tracks(b,solid);
  // Taper off the survey gradually into the haze. Only the inward wall
  // of each low, distant silhouette is needed from inside this apartment.
  const haze=seed(2414);
  for(const distance of [1830,2180,2590,2960,3410,3860,4320]){
    for(let a=-1.617;a<2.95;){
      const w=13+34*haze(),depth=distance+haze()*283;
      const cluster=.5+.26*sin(a*32.8)+.18*cos(a*17.71);
      const h=9+9*haze()+55*haze()**2*(.55+.63*cluster);
      const run=w/depth,shade=.39+.219*haze();
      const z0=sea-43;
      b.grid(1,1,[shade,shade*1.027,shade*1.137],23,(u,v)=>{
        const d=a+run*u;
        return [[depth*sin(d),v?sea+h:z0,-depth*cos(d)],[-sin(d),0,cos(d)]];
      });
      a+=run*(.697+.42*haze());
    }
  }
  box(0,sea-2,0,9400,4,9400,0x686b6a,25);
  return b;
};
