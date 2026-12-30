'use strict';
// Only the bun changes the cut. Both plait styles use the original hair and accessories.
Apt.wardrobeHair=cut=>{
  const {PI,tau,sin,cos,add,mul,cross,unit,rgb,wardrobeMaterials:mat}=Apt;
  const {slot}=cut,head=slot('Head');
  const shade=0x211f29,blue=0x33323a,purple=0x403b4a;
  const tint=(c,s)=>rgb(c).map(v=>v*s);
  const pearl=0xffefc6,gold=0xd19c5d;
  const pad=(p,r,c)=>cut.bead(p,[r,r,.64*r],c,mat.pearl,head,12,.61);
  const temp=t=>[.052+.037*t,1.459+.007*t,.1056-.017*t-.013*t*t];
  cut.cord(t=>add(temp(t),[0,0,-.0035]),.0027,0x493545,mat.cord,head,16,7);
  // Camellia barrette on a curved, double prong comb.
  for(const i of [-1,1]){
    cut.cord(t=>add(temp(t),[0,i*.005,0]),.00158,gold,mat.pearl,head,16,6);
  }
  const center=add(temp(.45),[.003,-.0003,.004]);
  for(let j=0;j<6;j++){
    const a=tau*j/6;
    const ray=[.81*cos(a),sin(a),-.58*cos(a)];
    cut.cord(t=>add(add(center,mul(ray,.016*t)),[0,0,.003*sin(PI*t)]),
      t=>.0011+.0048*sin(PI*t)**.65,j%2?0xffebc0:0xf2ba8b,mat.pearl,head,9,7,.69);
  }
  pad(add(center,[.002,.0004,.0035]),.0041,0xcd874b);
  for(const t of [.025,.94])pad(add(temp(t),[0,.004,.002]),.0028,pearl);
  cut.mark('pin');
  // An off-centre loop tied high enough to read in a frontal silhouette.
  const centerB=[-.038,1.579,-.089];
  const U=unit([1,.135,-.12]),V=unit([-.14,.71,.7]),W=unit(cross(U,V));
  const at=(x,y,z)=>add(centerB,add(mul(U,x),add(mul(V,y),mul(W,z))));
  cut.bead(centerB,[.068,.052,.052],shade,mat.hair,head,32);
  for(let j=0;j<12;j++){
    const a=j*tau/12,r=.056+.004*sin(j*7);
    const loop=t=>{
      const b=PI*(t-.49),k=a+.43*sin(b)+.29*t;
      const scale=.56+.52*cos(1.67*b);
      return at(r*scale*cos(k)*1.16,r*scale*sin(k)*.94,.048*sin(b)+.004*cos(2*k));
    };
    cut.cord(loop,t=>.003+.017*sin(PI*t)**.46,tint(j%3?blue:purple,.9+.096*cos(j*2.5)),mat.hair,head,28,14,.84);
  }
  for(const s of [-1,1]){
    const wrap=t=>at((t-.5)*.111,s*.011+.016*sin(3.82*t)-.013,-.031-.022*sin(t*PI));
    cut.cord(wrap,t=>.002+.011*sin(t*PI),s>0?blue:purple,mat.hair,head,28,10,.78);
  }
  for(let j=0;j<6;j++){
    const start=j*tau/6;
    const sweep=t=>{
      const a=start+t*2.38;
      return at((.056+.017*sin(t*PI))*cos(a),.071*sin(a),-.035+t*.062);
    };
    cut.cord(sweep,t=>.0002+.0056*sin(t*PI),tint(blue,1.14),mat.hair,head,25,7);
  }
  // A gathered tie catches the wrap low on the outside of the knot.
  const ring=t=>at(.065*cos(t*tau),.062*sin(t*tau),.034+.004*sin(7*t*tau));
  cut.cord(ring,t=>.009+.0025*sin(12*tau*t),0xd99f73,mat.rib,head,86,9);
  cut.mark('bun');
  return cut.finish();
};

// Guide the *original* five links around the shoulder. Each joint sits
// exactly on its parent and rotates in an orthonormal frame. Nothing
// below the knot is scaled, including the two ribbons and fanned ends.
Apt.frontPlait=(order,slot)=>{
  const {transform,sub,add,mul,cross,unit,dot,clamp}=Apt;
  const offsets=new Map(order.map(([i,,...p])=>[i,p]));
  const chain=['Plait.1','Plait.2','Plait.3','Plait.4','Plait.5','PlaitTip'].map(n=>16*slot(n));
  const crest=slot('UpperChest')*16,head=slot('Head')*16;
  function basis(tangent,across){
    const v=unit(tangent),n=unit(cross(across,v));
    return [cross(v,n),v,n];
  }
  const links=chain.slice(0,5).map((i,j)=>{
    const p=offsets.get(i),d=sub(offsets.get(chain[j+1]),p);
    const rest=basis(d,[.84,.61,-.26]);
    const tabs=order.filter(([,parent])=>parent===i).map(([k])=>k).filter(k=>!chain.includes(k));
    return {i,p,d,rest,tabs};
  });
  const reach=['UpperArm.L','Forearm.L','Hand.L'].map(n=>slot(n)*16);
  return (frame,hero)=>{
    const mat=i=>frame.subarray(i,i+16),thorax=mat(crest);
    const {outfit}=hero.life;
    const coat=outfit==='duffle'?.034:outfit==='trench'?.022:outfit==='winter'?.015:.004;
    const base=transform(mat(head),links[0].p);
    const [shoulder,elbow,hand]=reach.map(i=>transform(mat(i),offsets.get(i)));
    const vertical=transform(thorax,[0,1,0],0),across=transform(thorax,[-1,-.1,.07],0);
    const front=transform(thorax,[0,0,1],0);
    const lift=clamp((dot(sub(elbow,shoulder),vertical)+.19)/.26);
    const chin=dot(sub(base,transform(thorax,links[0].p)),front);
    const swing=dot(transform(mat(links[4].i),[0,-1,0],0),across);
    const lead=clamp((chin+.04)/.08)-.5;
    const guide=[
      [.091,1.315+.19*coat,-.023+.031*lead],
      [.088,1.303+.32*coat,.046+.019*lead],
      [.080,1.253+.40*coat,.097+coat],
      [.075,1.181,.124+coat],
      [.077,1.113,.128+coat]
    ];
    let at=base;
    for(let j=0;j<links.length;j++){
      const {i,p,d,rest,tabs}=links[j];
      // The lower half falls between the sleeve and bodice. A raised
      // forearm can tip it inwards as the hand goes up for a photograph.
      let goal=transform(thorax,guide[j]);
      if(j>=2){
        let shift=.009*lift+.012*swing;
        for(const [a,b] of [[shoulder,elbow],[elbow,hand]]){
          const axis=sub(b,a),gap=sub(goal,a);
          const t=clamp(dot(gap,axis)/dot(axis,axis));
          const delta=sub(gap,mul(axis,t));
          shift=Math.max(shift,clamp((.095-Math.hypot(...delta))/.059)*.029);
        }
        goal=add(goal,mul(across,shift));
      }
      const target=basis(sub(goal,at),across),m=mat(i);
      for(let u=0;u<3;u++)for(let v=0;v<3;v++)
        m[u*4+v]=rest[0][u]*target[0][v]+rest[1][u]*target[1][v]+rest[2][u]*target[2][v];
      m.set(sub(at,transform(m,p,0)),12);
      for(const k of tabs)mat(k).set(m);
      at=add(at,transform(m,d,0));
    }
    mat(chain[5]).set(mat(chain[4]));
  };
};
