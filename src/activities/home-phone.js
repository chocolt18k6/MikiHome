'use strict';
// All dimensions here are in millimetres. The pose rig grips the 79 × 156
// case at z=7 and taps glass at z=-8, including when using the viewfinder.
Apt.phoneMesh=b=>{
  const {PI,cos,sin,material:{metal,ceramic,flatware:polish}}=Apt;
  const mm=v=>v.map(k=>k*.001);
  const front=([x,y,z])=>[-x,y,-z],bottom=([x,y,z])=>[x,-z,y];
  const side=s=>([x,y,z])=>[s*z,y,-s*x];
  const pearl=0xefdadd,rose=0xbd98ae,dusk=0x82677d,edge=0x4d414f,ink=0x171523;
  // Offset the same rounded contour along its normal to make a bevel.
  // A large corner radius in the plane needn't thicken the body or lens.
  function plate(x,y,w,h,r,base,top,bevel,color,material=metal,orient=v=>v,steps=7){
    const path=[];
    for(let q=0;q<4;q++){
      const a=q*PI/2,dx=w*.5-r,dy=h*.5-r;
      for(let i=0;i<=steps;i++){
        const t=a+i/steps*PI/2;
        path.push([x+(q===0||q===3?dx:-dx),y+(q<2?dy:-dy),cos(t),sin(t)]);
      }
    }
    const profile=bevel?[[base,0,1,0],[top-bevel,0,1,0],[top-bevel*.293,bevel*.293,.7071,.7071],[top,bevel,0,1]]:
      [[base,0,1,0],[top,0,1,0],[top,0,0,1]];
    let start=b.data.length/10;
    const n=path.length;
    profile.forEach(([z,cut,flat,up],j)=>{
      for(const [cx,cy,nx,ny] of path){
        b.vertex(mm(orient([cx+nx*(r-cut),cy+ny*(r-cut),z])),orient([nx*flat,ny*flat,up]),color,material);
      }
      if(j&&(bevel||j===1))for(let i=0;i<n;i++){
        const a=start+i,d=start+(i+1)%n;
        b.indices.push(a-n,d-n,d,a-n,d,a);
      }
      start+=n;
    });
    b.vertex(mm(orient([x,y,top])),orient([0,0,1]),color,material);
    for(let i=0;i<n;i++)b.indices.push(start,start-n+i,start-n+(i+1)%n);
  }
  // Fine metal rail between the satin shell and the raised glass lip.
  plate(0,0,79,156,12,-4.8,5.55,1.25,rose,polish);
  plate(0,0,79,156,12,4.75,6.05,1.05,0xcfaabe,metal,front);
  plate(0,0,77.8,154.8,11.55,5,5.82,.42,pearl,polish);
  plate(0,0,76.9,153.9,11.1,5.6,7,1.22,0xd9b4ce,ceramic);
  plate(0,0,77,154,11.15,5.65,7.85,1.15,ink,metal,front);
  plate(0,0,73,149,9.6,7.74,8,.13,0x9393ad,22,front);
  for(const s of [-1,1]){
    const rim=side(s);
    for(const y of [-55,58])b.box(.03953*s,y*.001,0,.00015,.00105,.0086,0xead4df);
    for(const [y,h] of s>0?[[45,9.5],[30,12]]:[[31,18]]){
      plate(0,y,4.5,h+1,2.1,39.3,39.68,.16,edge,0,rim,3);
      plate(0,y,3.65,h,1.76,39.55,40.38,.54,pearl,polish,rim,3);
    }
  }
  plate(0,0,12.7,5,2.45,77.8,78.12,.14,dusk,polish,bottom,4);
  plate(0,0,11.2,3.72,1.84,78,78.3,.16,ink,0,bottom,4);
  plate(0,0,7.35,.94,.44,78.18,78.44,.12,0x9c859c,metal,bottom,2);
  for(const s of [-1,1])for(let j=0;j<5;j++){
    const x=s*(.0112+j*.00286);
    b.rod([x,-.0779,0],[x,-.07817,0],.00095,edge,0,10,.00077);
  }
  // Low, rounded camera plinth. The optics have separate rims, glass,
  // irises and a small blue-violet catchlight. No new draw calls.
  plate(17.1,55.2,36.1,36.2,8.6,6.75,7.69,.62,0xb38ca9);
  plate(17.1,55.2,35.1,35.2,8.1,7.47,9.3,1.15,0xe0c1d4,polish);
  plate(17.1,55.2,33.7,33.8,7.51,9,9.5,.37,0xc89ab7,ceramic);
  function disk(x,y,z,top,r,c,m,outer=r,n=24){
    b.rod(mm([x,y,z]),mm([x,y,top]),r*.001,c,m,n,outer*.001);
  }
  for(const [x,y] of [[9.65,62.65],[24.55,62.65],[9.65,47.75]]){
    disk(x,y,9.35,10,7.19,dusk,metal,7.02);
    disk(x,y,9.96,12.12,6.98,pearl,polish,6.83);
    disk(x,y,12.08,12.54,6.83,0xfae7df,metal,6.33);
    disk(x,y,12.46,12.84,6.15,ink,metal,6.03);
    disk(x,y,12.79,13.03,4.5,0x48435b,metal,4.27);
    disk(x,y,13,13.16,3.65,0x191b34,ceramic);
    disk(x,y,13.13,13.34,2.43,0x111124,metal);
    disk(x-1.36,y+1.24,13.27,13.55,.93,0x99b3da,ceramic,.76,12);
    disk(x+1.9,y-1.55,13.06,13.45,.64,0xb68bc7,metal,.54,10);
  }
  disk(25.4,49.8,9.38,9.95,3.77,rose,polish,3.45);
  disk(25.4,49.8,9.94,10.26,2.96,0xffefce,ceramic,2.7);
  disk(21.2,43.7,9.4,9.96,1.32,0x382639,metal,1.16,14);
  disk(26.18,43.7,9.4,9.71,.68,edge,0,.64,10);
  // A tiny crescent with two glints in pearly foil on the case.
  const foil=0xffebcc;
  b.grid(26,1,foil,metal,(u,v)=>{
    const a=1.45+4.65*u,thickness=3.24*sin(u*PI),r=6.9-thickness*v;
    return [mm([-1+r*cos(a),20+r*sin(a),7.18]),[0,0,1]];
  });
  for(const [x,y,r] of [[2.7,22.3,2.98],[7.55,25.62,1.64]]){
    const k=b.data.length/10;
    b.vertex(mm([x,y,7.21]),[0,0,1],foil,metal);
    for(let i=0;i<8;i++){
      const a=PI*i/4,t=r*(i%2?.323:1);
      b.vertex(mm([x+t*.75*cos(a),y+t*sin(a),7.21]),[0,0,1],foil,metal);
      b.indices.push(k,k+i+1,k+(i+1)%8+1);
    }
  }
};

// Draw the miniature UI in screen millimetres. Only phone pixels execute
// this code. Swipes follow the thumb, with no per-frame canvas uploads.
Apt.phoneDisplay=`
  float phonePill(vec2 p,vec2 halfSize,float r,float aa){
    vec2 d=abs(p)-halfSize+r;
    return 1.-smoothstep(r-aa,r+aa,length(max(d,0.))+min(max(d.x,d.y),0.));
  }
  vec3 phoneGlass(vec3 picture,vec2 uv,float facing,float aa){
    vec2 p=(uv-.5)*vec2(73.,149.);
    vec3 dark=vec3(.063,.054,.093);
    float gloss=smoothstep(.32,.85,abs(uv.x*.61+uv.y-.69));
    picture+=vec3(.047,.05,.069)*(gloss+pow(1.-clamp(facing,0.,1.),3.));
    picture=mix(picture,dark,phonePill(p-vec2(0.,68.3),vec2(8.7,2.23),2.22,aa));
    picture+=vec3(.116,.131,.206)*(1.-smoothstep(.76-aa,1.01+aa,length(p-vec2(6.,68.3))));
    return picture;
  }
  float phoneTime(vec2 p,float aa){
    // Segment patterns for the same minute as the apartment clock.
    const int bits[10]=int[10](63,6,91,79,102,109,125,7,127,111);
    p-=vec2(-20.7,68.25);
    if(abs(p.x)<1.25)return 1.-smoothstep(.42-aa,.42+aa,length(vec2(p.x,abs(p.y)-.93)));
    if(abs(p.x)>8.45||abs(p.y)>3.1)return 0.;
    int minute=int(handset.y),value=p.x>0.?minute%60:minute/60;
    p.x-=p.x>0.?4.69:-4.69;
    int mask=bits[p.x>0.?value%10:value/10];
    p.x-=p.x>0.?1.86:-1.86;
    int horizontal=p.y>.93?1:p.y<-.93?8:64;
    int vertical=p.x>0.?(p.y>0.?2:4):(p.y>0.?32:16);
    vec2 d=abs(p);
    float h=(mask&horizontal)!=0?phonePill(vec2(d.x,min(d.y,abs(d.y-1.86))),vec2(1.31,.315),.29,aa):0.;
    float v=(mask&vertical)!=0?phonePill(d-vec2(1.,.93),vec2(.315,1.03),.29,aa):0.;
    return max(h,v);
  }
  vec3 phoneMessages(vec2 uv,float aa){
    vec2 p=(uv-.5)*vec2(73.,149.);
    vec3 dark=vec3(.287,.246,.395);
    vec3 tint=vec3(.689,.716,.865);
    vec3 paper=vec3(.993,.976,.967);
    vec3 base=mix(vec3(.904,.85,.934),tint,uv.y);
    if(p.y>48.5){
      base=mix(paper,tint,.29);
      // Speaker, signal bars, battery, back chevron and profile.
      float bars=phoneTime(p,aa);
      for(int i=0;i<3;i++){
        float k=float(i);
        bars+=phonePill(p-vec2(14.+k*2.,67.7+.45*k),vec2(.62,.78+k*.45),.3,aa);
      }
      float cell=phonePill(p-vec2(24.2,68.48),vec2(3.7,1.87),.78,aa)
        -phonePill(p-vec2(24.2,68.48),vec2(3.03,1.26),.33,aa)
        +phonePill(p-vec2(23.46,68.48),vec2(1.94,.85),.21,aa);
      vec2 back=p-vec2(-30.3,56.);
      float chevron=phonePill(vec2(back.x-abs(back.y),back.y),vec2(.75,3.),.58,aa);
      base=mix(base,dark,min(1.,bars+cell+chevron));
      base=mix(base,dark,phonePill(p-vec2(0.,57.4),vec2(8.8,1.22),1.21,aa));
      base=mix(base,vec3(.36,.6,.589),phonePill(p-vec2(0.,53.4),vec2(4.3,.72),.7,aa));
      for(int i=-1;i<=1;i++)base=mix(base,dark,1.-smoothstep(.91-aa,.91+aa,length(p-vec2(27.2+float(i)*3.1,56.))));
    }else if(p.y< -55.){
      base=mix(paper,tint,.24);
      base=mix(base,paper,phonePill(p-vec2(-3.5,-62.4),vec2(22.2,4.4),4.3,aa));
      vec2 crossmark=abs(p-vec2(-30.1,-62.4));
      base=mix(base,dark,phonePill(vec2(min(crossmark.x,crossmark.y),max(crossmark.x,crossmark.y)),vec2(.67,2.5),.46,aa));
      vec2 send=p-vec2(26.1,-62.4);
      base=mix(base,vec3(.377,.664,.625),1.-smoothstep(4.38-aa,4.38+aa,length(send)));
      base=mix(base,paper,phonePill(vec2(send.y+abs(send.x)*.82,send.x),vec2(.63,1.93),.52,aa));
      base=mix(base,dark,phonePill(p-vec2(0.,-70.71),vec2(11.,.66),.65,aa));
    }else{
      float row=(p.y+57.)/22.-handset.x;
      float id=mod(floor(row),6.);
      float odd=mod(id,2.),wide=step(1.5,mod(id+1.,3.));
      vec2 q=vec2((1.-2.*odd)*p.x,(fract(row)-.5)*22.);
      vec2 who=q-vec2(-27.8,2.);
      float avatar=1.-smoothstep(5.25-aa,5.25+aa,length(who));
      vec3 icon=mix(vec3(.533,.493,.725),vec3(.898,.575,.606),odd);
      base=mix(base,icon,avatar);
      float portrait=1.-smoothstep(1.81-aa,1.81+aa,length(who-vec2(0.,.99)));
      portrait+=1.-smoothstep(2.16-aa,2.16+aa,length((who+vec2(0.,3.18))*vec2(.64,1.)));
      base=mix(base,paper,.92*avatar*min(1.,portrait));
      float w=13.8+6.2*wide+1.53*mod(id,3.);
      vec2 pos=q-vec2(-19.7+w,0.);
      float heart=1.-step(.3,abs(id-3.));
      if(heart>.5){
        vec2 a=(q-vec2(-10.,0.))*.137;
        a.x=abs(a.x);
        a.y+=.61-1.23*sqrt(max(0.,a.x))+.37*a.x;
        base=mix(base,vec3(1.,.433,.552),1.-smoothstep(.79-aa*.14,.79+aa*.14,length(a)));
      }else{
        vec3 tintBubble=mix(paper,vec3(.654,.923,.837),odd);
        float h=mix(6.,8.6,wide);
        base=mix(base,tintBubble,phonePill(pos,vec2(w,h),4.,aa));
        float textRow=phonePill(pos-vec2(0.,2.1*wide),vec2(w-4.,.91),.9,aa);
        textRow+=wide*phonePill(pos-vec2(-3.5+7.*odd,-2.1),vec2(w-7.5,.91),.9,aa);
        base=mix(base,dark,.42*min(1.,textRow));
      }
    }
    return base*(1.-.17*day.z);
  }
`;
