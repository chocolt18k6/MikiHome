'use strict';
// Small-scale objects. Leaves and petals have curved surfaces on both faces
// and can be lit through the fabric/leaf pass.
Apt.garden=b=>{
  const {PI,tau,sin,cos,unit,cross,add,mul,material:M}=Apt;
  const {ceramic,leaf,linen,metal}=M;
  const {at,skin,shell,cord}=Apt.form(b);
  const ball=b.ball.bind(b),cyl=b.cyl.bind(b),rod=b.rod.bind(b);
  const dark=0x40583c,warm=0xc78949,ivory=0xffefd2,clay=0xbd6b49,gold=0xe1aa59;
  const ring=(y,r,h,c,n=32)=>cyl(0,y,0,r,h,c,ceramic,n);
  function blade(start,a,r,h,w,bend,color,vein=false){
    const point=(u,v)=>{
      const edge=2*v-1,width=w*Math.sin(PI*u)**.78;
      const side=width*edge,l=r*u+.19*h*sin(PI*u);
      return add(start,[l*cos(a)-side*sin(a),h*u+bend*sin(PI*u)+width*(.28*Math.abs(edge)-.12*edge),l*sin(a)+side*cos(a)]);
    };
    skin(7,2,color,leaf,point);
    if(vein)cord(t=>add(point(.907*t,.5),[0,.0009,0]),6,Math.min(.0016,w*.042),0xbac17a,leaf,4);
  }
  // Petal tips point away from a shared tilted receptacle and curl back
  // slightly. A second, tighter whorl sits between the outer petals.
  function bloom(p,a,tilt,r,color,n=8,double=false){
    const normal=[cos(a)*sin(tilt),cos(tilt),sin(a)*sin(tilt)];
    const side=[-sin(a),0,cos(a)],up=unit(cross(normal,side));
    const point=(x,y,z)=>add(p,mul(add(mul(normal,y),add(mul(side,x),mul(up,z))),r));
    for(let j=0;j<=(double?1:0);j++)for(let k=0;k<n;k++){
      const th=(k+j*.5)*tau/n+sin(1.73*k)*.084;
      const reach=(1+.055*cos(a+th*3))*(j?.76:1);
      skin(4,2,color,linen,(u,v)=>{
        const l=(u*.93+.076)*reach;
        const w=(2*v-1)*Math.sqrt(Math.max(.001,sin(PI*u**1.53)))*3.24/n*reach;
        const y=.205*u+.16*sin(u*PI)+.4*Math.abs(w)+u*(j*.366+.11*sin(3*th));
        return point(l*cos(th)-w*sin(th),y,l*sin(th)+w*cos(th));
      });
    }
    ball(...point(0,-.08,0),.266*r,.166*r,.266*r,0x798040,leaf,8);
    ball(...point(0,.238,0),.293*r,.241*r,.293*r,color===0xf6b64d?0x974c2e:0xf7b74d,ceramic,10);
    for(let j=0;j<5;j++)ball(...point(.19*cos(1.26*j),.414,.19*sin(1.26*j)),.061*r,.059*r,.061*r,gold,0,4);
  }
  function vase(x,y,z,s=1,c=0x406863,style=0){
    at(x,y,z,style*1.87,()=>{
      const short=style===1;
      const neck=(short?.147:style===2?.229:.202)*s;
      const rows=short?[[0,.053],[.008,.063],[.031,.083],[.071,.087],[.114,.068],[.133,.042],[.147,.041]]:
        [[0,.052],[.007,.061],[.025,.07],[.089,.08],[.127,.075],[.152,.062],
          [.181,.037],[.192,.033],[neck/s,.034]];
      // Coloured glaze, a thrown foot and a hollow mouth with a rolled edge.
      shell(rows.map(([y,r])=>[y*s,r*s]),c,ceramic,48,1,([x,y,z],a)=>{
        const f=1+.024*cos(a*16)*sin(PI*y/neck);return [x*f,y,z*f];
      });
      const lip=s*rows.at(-1)[1];
      ring(.006*s,.056*s,.012*s,clay);
      ring(neck-.009*s,lip+.0015*s,.005*s,warm);
      shell([[neck-.005*s,lip],[neck,lip+.002*s],[neck+.005*s,lip],[neck+.005*s,lip-.006*s],
        [neck-.015*s,lip-.008*s]],ivory,ceramic);
      ring(neck-.013*s,lip-.006*s,.002*s,0x392c29);
      for(const f of [.034,.041]){
        const r=short?.083+.091*(f-.031):.07+.156*(f-.025);
        const edge=t=>{
          const a=t*tau,d=r*s*(1+.024*cos(a*16)*sin(PI*f*s/neck));
          return [d*cos(a),f*s,d*sin(a)];
        };
        cord(edge,64,.00136*s,style===1?gold:0x86a395,ceramic,5);
      }
      const palette=style===2?[0xefa28b,0xffdec1,ivory]:style===3?[0xa990cf,ivory,0xe19fa8]:[0xdb684c,ivory,0xf6b64d];
      const hs=short?.89:1.12;
      for(let j=0;j<8;j++){
        const a=j*2.399,joint=[.014*s*cos(a),neck-.016*s,.014*s*sin(a)];
        const len=s*[.051,.101,.097,.043,.117,.123,.132,.041][j],h=s*hs*[.211,.13,.155,.115,.092,.097,.156,.255][j];
        const stem=t=>add(joint,[len*cos(a)*t**1.27,h*t,len*sin(a)*t**1.27]);
        cord(stem,6,.0022*s,dark,leaf,5);
        blade(stem(.44),a+1.14,.079*s,.023*s,.021*s,.022*s,j%2?0x698052:0x4e755f);
        if(j%3===0||j===7)blade(stem(.68),a-1.3,.051*s,.027*s,.012*s,.013*s,0x8c9d62);
        if(j===7||j===5){
          for(let k=0;k<4;k++){
            const t=a+k*2.4,q=add(stem(.82+k*.05),[.027*s*cos(t),.019*s,.025*s*sin(t)]);
            rod(stem(.68+k*.046),q,.00125*s,0x687951,leaf,5,.0007*s,false);
            bloom(q,t,1,.013*s,ivory,5);
          }
        }else bloom(stem(1),a,.48+.141*j,.041*s*(1.25-.077*j),palette[j%3],j%3===1?8:7,j<3);
      }
      if(b.room)b.volumes.push([...b.point(0,neck*.42,0),.128*s,.84*neck,.128*s]);
    });
  }
  function fruitBowl(x,y,z){
    at(x,y,z,PI-.41,()=>{
      const first=b.data.length,produce=[];
      // A low glazed dish with a raised foot, cream interior and fine rim.
      ring(.011,.085,.022,0x365756);
      shell([[.012,.085],[.021,.119],[.045,.162],[.076,.192],[.099,.206],[.104,.203]],
        0x366c6b,ceramic,56);
      shell([[.104,.203],[.105,.199],[.079,.184],[.053,.156],[.032,.117],[.024,.087],[.024,0]],
        0xf9ead0,ceramic,56);
      cord(t=>[.203*cos(t*tau),.103,.203*sin(t*tau)],56,.0026,warm,metal);
      function apple(x,y,z,r,red=true){
        produce.push([...b.point(x,y,z),r]);
        at(x,y,z,x*47,()=>{
          const rings=[[-.84,0],[-.934,.371],[-.861,.611],[-.576,.831],[-.169,.967],[.269,1],
            [.592,.918],[.828,.739],[.916,.515],[.871,.349],[.722,.184],[.67,0]];
          shell(rings.map(([v,w])=>[v*r,w*r]),red?0xd84131:0xa6bc54,ceramic,24,1,([x,y,z],a)=>{
            const f=1+.023*cos(5*a);return [x*f+.18*y,y-.17*x+.027*r*sin(a*5),z*f];
          });
          cord(t=>[r*(.09+.195*t),r*(.642+.536*t),r*.067*sin(PI*t)],4,.0026,0x603d27,0);
          blade([.186*r,1.046*r,0],.51,r*.79,.004,r*.205,.007,0x718436,true);
        });
      }
      // Two layers, supported by the central mandarin and its neighbours.
      apple(-.115,.09,0,.059);
      apple(.057,.093,.099,.06,false);
      apple(.056,.091,-.099,.061);
      apple(-.058,.173,-.033,.057);
      for(const [u,v,h,r] of [[0,0,.077,.059],[-.057,.099,.087,.056],[-.057,-.099,.089,.054],
        [.115,0,.089,.056],[.052,-.033,.17,.054]]){
        produce.push([...b.point(u,h,v),.95*r]);
        ball(u,h,v,r,.886*r,r,0xfaa132,ceramic,24);
        ball(u,h+.882*r,v,.009,.003,.009,0x789048,leaf,8);
        blade([u,h+.887*r,v],u*29,.037,.008,.012,.005,0x688338);
      }
      // Bake contact shade on the inside glaze and the lower fruit. The
      // room's coarser occupancy texture cannot resolve these gaps.
      for(let i=first;i<b.data.length;i+=10){
        let ao=1;
        for(const [cx,cy,cz,r] of produce){
          const dx=cx-b.data[i],dy=cy-b.data[i+1],dz=cz-b.data[i+2];
          const toward=dx*b.data[i+3]+dy*b.data[i+4]+dz*b.data[i+5];
          if(toward<0)continue;
          const d=Math.hypot(dx,dy,dz);
          ao*=1-.45*Apt.clamp((r*1.92-d)/(r*.87))*Apt.clamp(toward/.034);
        }
        for(let k=6;k<=8;k++)b.data[i+k]*=Math.max(.58,ao);
      }
      // A bunch of grapes, tapering down the low side of the dish.
      for(let i=0;i<4;i++){
        const count=6-i;
        for(let j=0;j<count;j++){
          const a=tau*(j+.47*i)/count,r=.034-.0051*i;
          ball(-.026+.009*i+r*cos(a),.176+r*sin(a)-.016*i,.059+.036*i,.021,.022,.021,
            [0x614366,0x73537c,0x513053,0x674569][(i*3+j)%4],ceramic,12);
        }
      }
      cord(t=>[-.038-.038*t,.18+.047*t,.076+.019*t*t],4,.0025,0x8d8347,0);
      blade([-.069,.218,.091],1.3,.059,.002,.021,.014,0x698945,true);
      b.volumes.push([...b.point(0,.038,0),.236,.074,.236]);
    });
  }
  function planter(x,y,z,s,c,type=0){
    at(x,y,z,0,()=>{
      const cut=type===1;
      const profile=cut?[[.037,.385],[.109,.416],[.251,.56],[.536,.58],[.829,.508],[.866,.536]]:
        [[.038,.394],[.137,.452],[.777,.539],[.792,.582],[.861,.586]];
      shell(profile.map(([v,r])=>[s*v,s*r]),c,ceramic,36,1,([x,y,z],a)=>{
        const f=1+.026*cos(12*a);return [x*f,y,z*f];
      });
      ring(.045*s,.548*s,.09*s,cut?0xb9b0a2:c);
      ring(.817*s,(cut?.541:.606)*s,.041*s,cut?warm:ivory);
      ring(.87*s,(cut?.536:.587)*s,.049*s,c);
      ring(.894*s,(cut?.489:.523)*s,.009*s,0x482e26,24);
      for(let i=0;i<14;i++){
        const a=i*2.4,r=s*.426*Math.sqrt((i+1)/14),w=s*(.05+.015*sin(a));
        ball(r*cos(a),.899*s,r*sin(a),w,w*.47,w*.82,[0x9c795b,0xcba17a,0x6d4a38][i%3],0,6);
      }
    });
    return y+s*.89;
  }
  function entrance(){
    for(const [k,c] of [0xd99070,0xe7e3d7,0x5c8b92].entries()){
      at((k-1)*.1795,.598,-.009,0,()=>{
        const y=planter(0,0,0,[.095,.106,.089][k],c,k);
        if(k===1){
          for(const [x,h,w,lean] of [[0,.124,.034,.07],[-.032,.071,.021,-.45],[.028,.089,.023,.39]]){
            const center=t=>[x+h*lean*t,y+.47*h+h*.53*t,0];
            skin(36,13,0x48835e,leaf,(u,v)=>{
              const a=tau*u,t=(v-.5)*PI,r=w*cos(t)*(1+.102*cos(a*9));
              return add(center(sin(t)),[r*cos(a),0,r*sin(a)]);
            },true);
            for(let j=0;j<9;j++)for(let n=1;n<5;n++){
              const a=j*tau/9,t=n*PI/5,r=1.09*w*sin(t);
              ball(...add(center(cos(t)),[r*cos(a),0,r*sin(a)]),.0015,.0024,.0015,0xf9dda0,0,4);
            }
            if(x===0)bloom(center(1),1.252,.471,.022,0xec7493,7,true);
          }
        }else{
          if(!k)cyl(0,y+.007,0,.005,.02,dark,leaf,8);
          for(let i=0;i<(k?15:22);i++){
            const a=i*2.4,u=i/(k?15:22),r=k?.022+.043*(1-u):.068-.053*u;
            const h=k?.075+.076*u+.014*cos(a*3):.011+.057*u;
            const col=k?[0x367452,0x578853,0x749742]:[0x588e75,0x87b789,0x437b67];
            blade([0,y+(k?0:.014*u),0],a,r,h,k?.013:.015,k?.006:.011,col[i%3],i%3===1);
          }
        }
      });
    }
  }
  function rubberTree(){
    const y=planter(0,0,0,.248,0xae6751,1);
    for(let j=0;j<4;j++){
      const a=j*2.41,reach=.084+.035*cos(j*7.72),height=[.616,.427,.806,.539][j];
      const stem=t=>[cos(a)*reach*(.36+t*.64),y+height*t,sin(a)*reach*(.36+t*.64)];
      cord(stem,5,.0061,0x724c38,leaf);
      for(let k=0;k<8;k++){
        const t=1-k*.097,angle=a+2.38*k,p=stem(t);
        const start=add(p,[.042*cos(angle),.038,.042*sin(angle)]);
        rod(p,start,.0034,dark,leaf,5,.0021,false);
        const r=.082+.043*sin(.51*k);
        blade(start,angle,r,.093-.024*k,.041+.012*sin(.49*k),.04,
          [0x66834b,0x357451,0x3b6d47,0x284f42][(k+j)%4],true);
      }
    }
    b.volumes.push([...b.point(0,.11,0),.211,.218,.211]);
  }
  function vine(){
    planter(-.287,2.253,-.128,.148,0xd8c8b6);
    for(let j=0;j<3;j++){
      const p=t=>[-.287-.048*t+.056*sin(t*5+j*2),2.39+.016*sin(6*t)-t*t*(.512+.084*j),
        -.132+.106*sin(PI*t)+.064*t];
      cord(p,14,.0028,0x486c3f,leaf,5);
      for(let k=0;k<12;k++)blade(p(k/12),.94+1.46*(k%2)+.603*sin(j+k),.047,-.066,.021,.013,
        k%2?0x59824b:0x86a456,k%3===0);
    }
  }
  return {blade,bloom,vase,fruitBowl,entrance,rubberTree,vine};
};
