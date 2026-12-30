'use strict';
// Original miniature sets for the instant camera. In a local frame Y points
// up and positive Z is the shop front. Sizes are approximate metres. The
// second lens is an independent position in the same set, never a crop.
Apt.destinations={};
Apt.tripScene=shot=>{
  const {PI,tau,sin,cos,times,rotation,unit,cross,sub}=Apt;
  const rnd=Apt.seed(0xadf365+shot.seed),pick=a=>a[Math.floor(a.length*rnd())];
  const b=new Apt.Batch(),cameras=[];
  const day=new Date(shot.at*60000),month=day.getUTCMonth()+1;
  const hours=((shot.at%1440)+1440)%1440/60;
  const cherry=month===4||month===3&&day.getUTCDate()>15,fall=month>=10&&month<=12;
  const warm=month>4&&month<10;
  const scene={mesh:b,text:[],views:cameras,reach:1,origin:[0,3,0],extent:24,
    sun:unit([rnd()>.5?.535:-.562,.842+.27*rnd(),.698]),
    evening:Apt.clamp((hours+shot.span/120-(warm?15.9:14.3))*.39),
    overcast:[.049,.608,.82,.941,.96][shot.sky]};
  const camera=(eye,aim,fov,settings={})=>cameras.push({eye,aim,fov,...settings});
  const light=(origin,r,reach=1,sun=null)=>{
    scene.origin=origin;scene.extent=r;scene.reach=reach;
    if(sun)scene.sun=unit(sun);
  };
  const ink=0x292e40,eggshell=0xf9ebcd,white=0xfff7e6,red=0xd7432c,teal=0x317a79,
    gold=0xebb349,rose=0xe67781,iron=0x434657,oak=0x86523a,brown=0x513736,glass=0x42637b;
  const coat=[0x693c3e,0x425479,0xd68e72,0xa8b1a0,0xf5d695,0x40706e,0xa7b1c5,0xf5dfc2,0x343448,0xe798a5];
  const greens=[0x397c54,0x65904d,0x608641,0x97b850,0x356e51,0x4b7847];
  const leaves=cherry?[0xffc5cb,0xf3ced1,0xe89b9b,0xf8afc3,0xfedfd9]:fall?
    [0xb8452c,0xdd8c2d,0xf6b739,0xa92919,0xe36c28,0xd69823]:greens;
  const box=b.box.bind(b),ball=b.ball.bind(b),rod=b.rod.bind(b);
  const cyl=(x,y,z,r,h,c,m=0,n=12,t=r)=>b.cyl(x,y,z,r,h,c,m,n,t);
  const orb=(x,y,z,r,c,m=0,n=10)=>ball(x,y,z,r,r,r,c,m,n);
  const turn=(x,y,z,yaw=0,a=0,scale=1,lean=0)=>{
    const old=b.frame;let m=rotation(yaw,x,z);m[13]=y;
    if(a)m=times(m,[cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1,0,0,0,0,1]);
    if(lean)m=times(m,[1,0,0,0,0,cos(lean),sin(lean),0,0,-sin(lean),cos(lean),0,0,0,0,1]);
    if(scale!==1)for(let i=0;i<12;i++)m[i]*=scale;
    b.frame=times(old,m);return ()=>{b.frame=old};
  };
  function line(fn,n,r,c,m=0,sides=5){
    let a=fn(0);
    for(let j=1;j<=n;j++){
      const v=fn(j/n);rod(a,v,r,c,m,sides,r,false);a=v;
    }
  }
  function panel(a,d,e,f,c,m=0){
    const n=unit(cross(sub(d,a),sub(f,a)));
    b.grid(1,1,c,m,(u,v)=>[v?(u?e:f):(u?d:a),n]);
  }
  const labels=new Map();
  function sign(x,y,z,w,h,word,bg=ink,color=white,vertical=false,yaw=0,outline=false){
    const face=turn(x,y,z,yaw);
    const code=[word,bg,color,vertical,outline].join('/');
    if(!labels.has(code)&&scene.text.length<16){
      labels.set(code,scene.text.length);
      scene.text.push([word,bg,color,vertical,outline]);
    }
    const tile=labels.get(code);
    if(tile===undefined)throw Error('Too many signs in '+shot.id);
    const uv=[0,0,0];
    b.grid(1,1,uv,18,(u,v)=>{
      uv[0]=(tile%4+.009+.982*u)/4;uv[1]=(Math.floor(tile/4)+.009+.982*(1-v))/4;
      return [[(u-.5)*w,(v-.5)*h,0],[0,0,1]];
    });
    face();
  }
  function ground(size=120,c=0xc1b29f,m=1,y=0){
    box(0,y-.064,0,size,.128,size,c,m);
  }
  function water(y=0,c=0x317b99,x=0,z=0,w=1100,d=w){
    scene.waterLevel=y;box(x,y-.049,z,w,.098,d,c,13);
  }
  function hill(x,y,z,width,height,c,phase=0){
    b.grid(92,1,c,0,(u,v)=>{
      const f=u*2-1,t=u*PI;
      const h=sin(t)*(.81+.097*sin(7*t+phase)+.026*cos(35*t)+.013*sin(58*t));
      return [[x+width*f*.5,y+v*height*h,z],[.1,.38,1]];
    });
  }
  function towers(x,y,z,w,n,min,max,scale=1){
    const dx=w/n;
    for(let j=0;j<n;j++){
      const a=x-w*.5+(j+.52)*dx,h=min+(max-min)*rnd(),u=z-(.1+rnd())*dx;
      const c=pick([0x889eab,0xc4bdb0,0xb7bcbd,0x838993,0x8e8287,0xb1a9a0,0x707f92]);
      const width=dx*(.66+rnd()*.45);
      box(a,y+h*.5,u,width,h,dx,c,10);
      box(a,y+h+.81*scale,u,width*.612,1.62*scale,dx*.65,c,4);
      if(j%5===1)cyl(a,y+h+3*scale,u,.112*scale,4.1*scale,iron,7,5);
    }
  }
  function tree(x,y,z,h=5,tones=greens,spread=1){
    const r=h*.285*spread;
    const trunk=pick([0x5a4030,0x624534,0x664834]);
    rod([x,y,z],[x,y+h*.73,z+.057],h*.035,trunk,2,8,h*.018);
    for(let k=0;k<6;k++){
      const a=k*2.39+z*3.4,d=k===5?.07:r*(.521+.336*rnd());
      const p=[x+d*sin(a),y+h*(k===5?.881:.547+.211*rnd()),z+d*cos(a)];
      rod([x,y+h*.378,z],p,h*.018,trunk,2,6,h*.006,false);
      const c=pick(tones);
      ball(...p,r*.734,h*.186,r*.68,c,8,8);
      for(let j=0;j<3;j++)ball(p[0]+r*.473*sin(j*2.4),p[1]+h*(rnd()*.16-.029),
        p[2]+r*.48*cos(j*2.4),r*.438,h*.121,r*.403,j?c:pick(tones),8,6);
    }
  }
  // Smaller sprays leave shafts of sky between nearby flowering branches.
  function spray(x,y,z,h,tones=leaves,spread=1){
    const r=h*.318*spread,bark=0x5a4239;
    const pt=[x+.033*h,y+h*.458,z];
    rod([x,y,z],pt,.031*h,bark,2,9,.019*h);
    for(let j=0;j<7;j++){
      const a=j*2.4+z*1.82,mid=[pt[0]+r*.49*sin(a),pt[1]+h*(.171+.059*rnd()),z+r*.49*cos(a)];
      rod(pt,mid,.017*h,bark,2,6,.008*h,false);
      for(let i=-1;i<2;i++){
        const u=a+i*.422,d=r*(.846+.21*rnd())*(i?.92:.59);
        const b=[x+d*sin(u),y+h*(i?.682+rnd()*.182:.919),z+d*cos(u)];
        rod(mid,b,.009*h,bark,2,5,.004*h,false);
        ball(...b,r*.411,h*.112,r*.355,pick(tones),8,7);
        for(let q=0;q<5;q++){
          const l=i*5+q*2.4;
          ball(b[0]+r*.321*sin(l),b[1]+(rnd()-.5)*.148*h,b[2]+r*.247*cos(l),
            r*.187,h*.072,r*.179,pick(tones),8,5);
        }
      }
    }
  }
  function bush(x,y,z,r=.829,tones=greens){
    for(let j=0;j<9;j++)ball(x+sin(j*2.41)*.537*r,y+(j===8?.62:.316)*r,z+cos(j*2.41)*.52*r,
      .538*r,.527*r,.497*r,pick(tones),8,8);
  }
  function pot(x,y,z,s=1,c=0xc96742){
    const end=turn(x,y,z,0,0,s);
    cyl(0,.238,0,.21,.474,c,4,14,.29);cyl(0,.442,0,.312,.063,c,4,14);
    cyl(0,.479,0,.268,.016,brown,4,14);
    for(let i=0;i<10;i++){
      const exit=turn(0,.483,0,i*2.4,-.723-rnd()*.5);
      const l=.31+rnd()*.381;
      ball(0,l*.525,0,.093,l*.545,.034,pick(greens),8,8);exit();
    }end();
  }
  function person(x,y,z,s=1,yaw=0,top=pick(coat)){
    const leave=turn(x,y,z,yaw,0,s);
    const shelter=sin(27.11*x+z*11.74+yaw);
    const umbrella=shot.sky>=3&&shot.id!=='tram'&&shelter>(shot.sky===3?.181:.671);
    const trousers=pick([ink,0x535662,0x845544,0x444044,0x576c8a]),stride=rnd()*.31;
    const hair=pick([0x342727,0x493128,0x2e2424,0x9b6e4f,ink]);
    for(const side of [-1,1]){
      rod([side*.089,.803,0],[side*.104,.091,stride*side],.093,trousers,3,6,.068,false);
      ball(side*.102,.052,side*stride+.026,.073,.065,.133,0x282530,0,6);
      if(umbrella&&side>0){
        rod([.19,1.308,0],[.282,.991,.073],.079,top,3,6,.065);
        rod([.282,.991,.073],[.18,1.218,.247],.06,top,3,6,.047);
        orb(.18,1.218,.247,.062,0xf8c1a0,0,6);
      }else{
        rod([side*.19,1.308,0],[side*.257,.862,-.656*side*stride],.079,top,3,6,.063);
        orb(side*.257,.844,-.656*side*stride,.074,0xf8c1a0,0,6);
      }
    }
    cyl(0,1.049,0,.218,.612,top,3,8,.196);
    ball(0,1.293,0,.241,.12,.167,top,3,8);
    ball(0,1.521,0,.129,.18,.136,0xf0ba94,0,8);
    ball(0,1.597,-.038,.153,.141,.159,hair,3,8);
    for(const s of [-1,1]){
      ball(.052*s,1.524,.123,.014,.018,.011,ink,0,6);
      ball(.113*s,1.55,.039,.03,.081,.058,hair,3,6);
    }
    if(rnd()<.42)ball(0,1.462,-.084,.148,.209,.128,hair,3,8);
    if(rnd()<.3)box(.05,1.099,-.199,.279,.37,.126,0x754837,3);
    if(umbrella){
      const c=[0x9fb9d1,0x454761,0xc15450,0xf1d499,0xb7bfd3,0x548288][Math.floor(17.3*shelter)%6];
      cyl(.18,1.627,.247,.012,.984,iron,7,6);
      cyl(.18,1.864,.247,.541,.153,c,3,10,.376);
      cyl(.18,1.999,.247,.376,.121,c,3,10,.029);
      orb(.18,2.066,.247,.027,ink,7,6);
    }
    leave();
  }
  function rail(x,y,z,w,h=.986,c=iron,n=Math.ceil(w/1.94),bars=2){
    for(let i=0;i<=n;i++)box(x-w*.5+w*i/n,y+h*.5,z,.074,h,.074,c,7);
    for(let j=0;j<=bars;j++)box(x,y+h*(1-.79*j/(bars||1)),z,w+.061,j?.034:.073,.088,c,7);
  }
  function streetLamp(x,y,z,s=1,color=iron){
    const end=turn(x,y,z,0,0,s);
    cyl(0,1.735,0,.072,3.47,color,7,8,.047);
    cyl(0,.262,0,.145,.524,color,7,8,.091);
    cyl(0,3.685,0,.159,.54,0xffedbf,6,8,.241);
    cyl(0,3.99,0,.313,.168,color,7,8,.031);
    orb(0,4.104,0,.063,gold,7,8);
    end();
  }
  function bench(x,y,z,a=0,c=oak){
    const end=turn(x,y,z,a);
    for(const i of [-1,1]){
      box(i*.719,.213,0,.087,.425,.489,iron,7);
      box(i*.719,.63,-.241,.059,.526,.055,iron,7);
    }
    for(let j=0;j<4;j++)box(0,.441,j*.119-.179,1.94,.057,.109,c,2);
    for(let j=0;j<3;j++)box(0,.587+.132*j,-.219,1.94,.119,.067,c,2);
    end();
  }
  function cart(x,y,z,a=0,c=white){
    const stop=turn(x,y,z,a);
    box(0,.634,0,4.265,.701,1.835,c,7,.156);
    box(-.196,1.124,0,2.613,.747,1.672,glass,5,.233);
    box(-.194,1.481,0,2.31,.126,1.596,c,7,.062);
    for(const s of [-1,1]){
      for(const i of [-1,1]){
        const p=i*1.346;
        rod([p,.339,s*.772],[p,.339,s*.937],.331,0x292831,0,12);
        rod([p,.339,s*.943],[p,.339,s*.962],.198,0x9ba6a9,7,10);
        box(i*2.134,.77,s*.611,.032,.161,.436,i>0?ivoryColor:red,6);
      }
      box(0,1.193,.827*s,.107,.53,.044,c,7);
    }stop();
  }
  const ivoryColor=0xfff0cb;
  function house(x,y,z,w,h,stories=2,c=eggshell){
    const floor=h/stories;
    box(x,y+h/2,z-w*.375,w,h,w*.75,c,4);
    for(let k=0;k<stories;k++){
      const cy=y+k*floor;
      box(x,cy+floor-.105,z+.016,w+.12,.208,.197,iron,7);
      for(let i=0;i<3;i++){
        const px=x+(i-1)*w*.31;
        box(px,cy+floor*.52,z+.021,w*.212,floor*.534,.05,ink,7);
        box(px,cy+floor*.52,z+.055,w*.188,floor*.485,.031,glass,5);
        box(px,cy+floor*.52,z+.078,.036,floor*.51,.014,c,7);
      }
    }
  }
  function parasol(x,y,z,r=1.8,c=red){
    cyl(x,y+1.153,z,.036,2.306,brown,2,10);
    for(let j=0;j<16;j++){
      const t=tau*j/16,q=t+tau/16;
      const a=[x+r*sin(t),y+2.163,z+r*cos(t)],d=[x+r*sin(q),y+2.163,z+r*cos(q)];
      const p=[x,y+2.756,z];
      panel(a,d,p,p,j%2?c:eggshell,3);rod(a,p,.012,brown,2,5,.01,false);
    }
  }
  function roof(x,y,z,w,d,h,c=0x464b56){
    const a=[x-w/2,y,z+d/2],f=[x+w/2,y,z+d/2];
    const o=[x-w/2,y,z-d/2],p=[x+w/2,y,z-d/2];
    const l=[x-w*.397,y+h,z],r=[x+w*.397,y+h,z];
    panel(a,f,r,l,c,9);panel(o,p,r,l,c,9);
    panel(a,o,l,l,c,9);panel(p,f,r,r,c,9);
    box(x,y-.09,z,w,.19,d,ink,2);
    box(x,y-.019,z,w+.094,.071,d+.082,c,7);
    box(x,y+h+.041,z,w*.854,.173,.23,c,9);
    for(const [u,v] of [[a,l],[f,r],[p,r],[o,l]])rod(u,v,.084,ink,9,7);
  }
  function train(x,y,z,len,c,trim=eggshell,upper=c){
    const end=turn(x,y,z);
    box(0,.487,0,len-.146,.736,2.243,iron,7);
    box(0,1.866,0,len,2.674,2.526,c,7,.102);
    box(0,2.198,0,len+.012,1.53,2.548,upper,7);
    box(0,3.236,0,len*.998,.186,2.416,0xafa696,7,.092);
    for(const s of [-1,1]){
      box(s*len*.224,3.419,0,2.12,.26,1.443,iron,7);
      box(0,1.356,s*1.27,len-.09,.137,.036,trim,7);
      const n=Math.round(len/1.34);
      for(let j=0;j<n;j++){
        const a=j*len/n-len*.5+len/n/2;
        const door=j===1||j===n-2;
        if(door){
          box(a,1.735,1.281*s,1.023,2.247,.028,trim,7);
          box(a,1.73,1.304*s,.026,2.223,.018,iron,7);
        }
        box(a,2.218,s*1.312,len/n*.727,door?.766:1.039,.021,ink,7);
        box(a,2.224,s*1.331,len/n*.645,door?.665:.931,.018,glass,5);
        box(a,2.221,s*1.345,.028,1.025,.008,iron,7);
      }
      box(s*(len/2+.021),2.17,0,.055,1.259,2.292,ink,7);
      for(const q of [-1,1]){
        box(s*(len/2+.057),2.17,q*.587,.044,1.127,1.014,glass,5);
        orb(s*(len/2+.053),1.127,q*.823,.118,0xffe8ad,6);
      }
      box(s*(len/2+.062),2.834,0,.041,.284,.865,ink);
      sign(s*(len/2+.086),2.834,0,.773,.205,shot.id==='enoden'?'鎌 倉':'早稲田',ink,eggshell,false,s*PI/2);
    }
    end();
  }
  // The background box follows the camera ray in the sky shader.
  box(0,0,0,6200,4600,6200,0x86bed8,15);
  const kit={shot,scene,b,camera,light,rnd,pick,month,fall,warm,cherry,greens,leaves,coat,
    box,ball,cyl,rod,orb,line,turn,panel,sign,ground,water,hill,towers,tree,spray,bush,pot,
    person,rail,streetLamp,bench,cart,house,parasol,roof,train,
    ink,eggshell,white,red,teal,gold,rose,iron,oak,brown,glass};
  Apt.destinations[shot.id](kit);
  return scene;
};
