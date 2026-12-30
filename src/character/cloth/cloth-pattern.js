'use strict';
// Two overlapping gathered flounces. The simulation mesh carries motion
// and contact, the render mesh resolves the smaller folds and rolled edges.
// Dimensions are in metres. Both charts close on the centre front.
Apt.skirtDraft=(()=>{
  const {sin,cos,PI}=Math,{mix,clamp}=Apt;
  const tau=2*PI,columns=40,join=6,edge=12,hem=17;
  const samples=columns*6;
  const sheets=[
    {id:1,first:0,last:10.10,rows:22},
    {id:2,first:9.77,last:hem,rows:21}
  ];
  // The lower panel has one extra row for its turned-under binding.
  function fraction(id,row,rows){
    return id===1?row/rows:Math.max(0,(row-1)/(rows-1));
  }
  function cut(h,s){
    const t=h/hem;
    return 1.002-.301*t+.010*s*s*t*t;
  }
  function radius(h,under){
    const t=h/hem;
    // The yoke fits around the hip. Below it the warps drop almost
    // vertically, with just enough flare for the stride.
    const drape=t*(2-t),underlap=under?.012*(1-clamp((h-10)/4)):0;
    return [.089+.082*drape+.022*t-underlap,
            .077+.052*drape+.005*t-underlap];
  }
  function gather(id,u,t){
    const a=tau*u,top=id===1;
    // Distort the material coordinates slowly. Small tucks at the seam
    // are gathered into fewer, wider folds as the panel hangs down.
    const skew=a+.026*sin(3*a+1.3)+.019*sin(7*a-.6);
    const twist=(top?t:1-t)*(.055*cos(4*a-.42)+.044*sin(3*a+.5));
    const q=skew+twist+.012*sin(8*a+5*t)+.019*sin(2*a+8*t);
    const v=top?16*q+.39*sin(6*a+t*2):19*q+.39*sin(3*a+1.2*t)+.9;
    const main=.60*cos(v)-.22*cos(2*v-.74)+.36*cos((top?11:13)*q+.4+1.36*t)+
      .15*cos((top?25:30)*q-1.81*t)+.12*sin(6*a+.25);
    const fullness=1+.17*sin(5*a-2*t)+.13*cos(3*a+2.5*t);
    const reveal=clamp((t-.155)/.33);
    const relief=top?.0012+.0098*t**.72:.0006+.0123*reveal*reveal*(3-2*reveal);
    const small=.0021*cos(34*q-2.1*t)*sin(10*a+.63+3*t)+.0012*sin(39*q+1.86*t);
    const darts=top?clamp(1.4-1.79*t)*clamp(16*t):clamp(5*t-.9)*clamp(2.84-3.4*t);
    const fall=(top?.0062:.0087)*sin(4*a+(top?.56:-.7))+.0032*cos(7*a-.1)+.0033*cos(v-.37);
    const border=clamp((t-.67)/.33);
    const scallop=.00107*border*border*sin((top?39:46)*a+.46*sin(v));
    const lift=relief*main*fullness+small*(1.37*darts+.39*t);
    // Catenary-shaped wrinkles across the grain appear when the hem
    // is at rest against a thigh. Keep them in the material frame.
    const phase=14*t+3*sin(4*a-.8)+1.7*cos(7*a+t*2)+.6*sin(v);
    const crossFold=.0025*sin(phase)+.0011*cos(2*phase+.55);
    const curl=.009*cos(6*a-.4+t)*sin(3*a+5.4*t)+.0046*cos(5*a);
    // Round off the deepest valleys. The hidden raw edge of the
    // second flounce rolls inward under the seam when she rolls over.
    const depth=top?(lift<0?.0072*Math.tanh(lift/.0072):lift):lift-.0035*clamp(1-t*5)**2;
    // On a side roll the free cloth hangs partly across the grain.
    // Store both bias directions in the chart; broad scoops run from
    // the loaded seam into the valleys. None of their phase uses time.
    const bias=side=>{
      const drift=side*sin(a+.22*sin(4*a));
      const angle=(top?10:12)*skew+.29*cos(7*a+3*t)+.52*sin(a*4+1.4)-
        (top?4.6:3.8)*t*side*cos(a)+.65*sin(4*t-2*drift);
      const fan=cos(angle)-.31*cos(2*angle-.8)+.21*sin(18*q-3.9*t);
      const sag=sin(9.2*t-5.4*drift+.5*sin(7*a)+.7*cos(angle));
      return ((top?.0044:.0064)*fan+.0029*sag)*(top?t**.71:reveal);
    };
    return [depth,fall*t*t+scallop,
      crossFold*clamp(2.8*t)*(top?1:reveal),curl*t*t,bias(-1),bias(1)];
  }
  function add(p,n,c,uv,panel,triangles,seam){
    // The waistband is a coarser polygon. Fan each run of gathers
    // into a single edge of that polygon, with no T-junctions.
    const anchor=k=>seam[Math.round(k*(seam.length-1)/samples)];
    const stride=samples+1;
    for(const {id,first,last,rows} of sheets){
      const base=panel.length;
      for(let j=0;j<=rows;j++){
        const t=fraction(id,j,rows),h=mix(first,last,t),[rx,rz]=radius(h,id===2);
        for(let i=0;i<=samples;i++){
          const u=i/samples,s=sin(tau*u),z=cos(tau*u);
          p.push(rx*s,cut(h,s),rz*z);n.push(s,0,z);uv.push(u,t);
          panel.push(id);
          c.push(.0395,.032,.0375);
          if(!j||!i)continue;
          const a=base+j*stride+i,b=a-stride;
          const collar=id===1&&j===1;
          const l=collar?anchor(i-1):b-1,r=collar?anchor(i):b;
          triangles.push(l,a-1,a);
          if(r!==l)triangles.push(l,a,r);
        }
      }
    }
  }
  return {columns,join,edge,hem,samples,sheets,cut,radius,gather,fraction,add};
})();

// The shape of the two bias-cut panels on the dress form, in metres.
// Increasing row runs from belt to hem. Shared rows give the overlapping
// layers a common material coordinate, even when one is sliding over the other.
Apt.dressPattern=function(){
  const {sin,cos,PI,sqrt,abs,max}=Math,{mix,clamp}=Apt;
  const {columns,join,edge,hem,samples,sheets,cut,radius,gather,fraction}=Apt.skirtDraft;
  const tracks=3,tailRows=17;
  const second=columns*(edge+1), tails=second+columns*(hem-join+1);
  const count=tails+2*tracks*tailRows;
  const rest=new Float32Array(3*count);
  const row=new Uint8Array(count), layer=new Uint8Array(count);
  const flat=new Float32Array(count),drape=new Float32Array(2);
  const around=new Float32Array(columns),front=new Float32Array(columns);
  const left=new Int32Array(count),right=new Int32Array(count);
  const above=new Int32Array(count),below=new Int32Array(count);
  const panels=[];
  function grid(start,width,height,wrap,part,firstRow){
    panels.push({start,width,height,wrap});
    for(let j=0;j<height;j++)for(let k=0;k<width;k++){
      const i=start+j*width+k;
      layer[i]=part;row[i]=firstRow+j;
      left[i]=k?i-1:wrap?i+width-1:i;
      right[i]=k<width-1?i+1:wrap?i-width+1:i;
      above[i]=j?i-width:i;below[i]=j<height-1?i+width:i;
    }
  }
  grid(0,columns,edge+1,true,1,0);
  grid(second,columns,hem-join+1,true,2,join);
  for(let k=0;k<2;k++)grid(tails+k*tailRows*tracks,tracks,tailRows,false,k+4,0);
  for(let k=0;k<columns;k++){
    around[k]=sin(k*2*PI/columns);front[k]=cos(k*2*PI/columns);
  }
  for(let i=0;i<tails;i++){
    const [rx,rz]=radius(row[i],layer[i]===2),s=around[i%columns];
    rest.set([rx*s,cut(row[i],s),rz*front[i%columns]],3*i);
  }
  // The two original tails twist in opposite directions. Fit each on
  // three warp lines so the hanging tape can both bend and turn over.
  const pathX=[.013,.034,.061,.087,.109,.127,.144,.158,.168,.175,.18,.185,.19,.194,.197,.20,.20];
  const pathZ=[.095,.119,.146,.171,.185,.194,.200,.205,.210,.217,.224,.232,.239,.244,.247,.25,.253];
  for(let i=tails;i<count;i++){
    const s=layer[i]===4?1:-1,r=row[i],v=(i-tails)%tracks-1;
    const a=(s===1?-.78:-.69)*(1-Math.min(r/7,1))+.76*Math.max((r-8)/8,0);
    const width=.025*(r===0?.45:r<5?1.2:1);
    const depth=s===1?pathZ[r]:Math.min(.188,pathZ[r]);
    rest.set([s*(pathX[r]+v*width*cos(a)),.994-r*.030,-depth+v*width*sin(a)],3*i);
  }

  // Parallel frames on the cage. The third direction carries the fine
  // relief of the twill, including the turned-under lip and its piping.
  const axes=new Float32Array(9*count);
  const warp=new Float32Array(count),tension=new Float32Array(count);
  function frames(x){
    for(let i=0;i<count;i++){
      const l=3*left[i],r=3*right[i],a=3*above[i],b=3*below[i],q=9*i;
      let ux=x[r]-x[l],uy=x[r+1]-x[l+1],uz=x[r+2]-x[l+2];
      const vx=x[b]-x[a],vy=x[b+1]-x[a+1],vz=x[b+2]-x[a+2];
      let nx=vy*uz-vz*uy,ny=vz*ux-vx*uz,nz=vx*uy-vy*ux;
      const u2=ux*ux+uy*uy+uz*uz,n2=nx*nx+ny*ny+nz*nz;
      if(n2<1e-15||u2<1e-12)continue;
      const span=sqrt(vx*vx+vy*vy+vz*vz);
      if(x===rest)warp[i]=span;
      else tension[i]=clamp((span/warp[i]-1.08)*.76);
      const u=1/sqrt(u2),n=1/sqrt(n2);
      axes[q]=ux*=u;axes[q+1]=uy*=u;axes[q+2]=uz*=u;
      axes[q+6]=nx*=n;axes[q+7]=ny*=n;axes[q+8]=nz*=n;
      axes[q+3]=uy*nz-uz*ny;axes[q+4]=uz*nx-ux*nz;axes[q+5]=ux*ny-uy*nx;
    }
  }
  frames(rest);
  function chart(id,x,y,z){
    if(id>=4){
      const r=clamp((.994-y)/.030,0,tailRows-1.00001);
      const j=tails+(id-4)*tracks*tailRows+Math.floor(r)*tracks+1;
      const v=r%1;
      const at=k=>mix(rest[3*j+k],rest[3*(j+tracks)+k],v);
      const dx=at(3)-at(0),dz=at(5)-at(2);
      const t=clamp(((x-at(0))*dx+(z-at(2))*dz)/(dx*dx+dz*dz)+1,0,1.99999);
      return [j-1+Math.floor(t),t%1,v];
    }
    const under=id!==1;
    let angle=Math.atan2(.78*x,z),h=0;
    for(let iter=0;iter<3;iter++){
      const side=sin(angle);
      let lo=under?join:0,hi=under?hem:edge;
      for(let q=0;q<13;q++){
        const mid=(lo+hi)*.5;
        if(cut(mid,side)>y)lo=mid;else hi=mid;
      }
      h=(lo+hi)*.5;
      const [rx,rz]=radius(h,under);
      angle=Math.atan2(x*rz,z*rx);
    }
    const c=((angle/(2*PI)+1)*columns)%columns;
    const i=(under?second+(Math.floor(h)-join)*columns:Math.floor(h)*columns)+Math.floor(c);
    return [i,c%1,h%1];
  }
  // Each source vertex stores four grid addresses, interpolation weights
  // and the position/normal in the local warp, weft and thickness axes.
  const bindings=[];
  // Positions and normals share the same seam at u=0/1. The duplicate
  // column is only a UV boundary. Record the physical patch just once.
  const cuts=[];
  function mountSheets(ids,index){
    let i=0;
    for(const {id,first,last,rows} of sheets){
      const start=bindings.length;
      cuts.push({rows,start});
      for(let j=0;j<=rows;j++)for(let k=0;k<=samples;k++,i++){
        if(ids[i]!==id)throw Error('Unexpected skirt panel order');
        const u=k/samples,t=fraction(id,j,rows),h=mix(first,last,t);
        const along=Math.min(Math.floor(h),hem-1),across=k===samples?0:k/(samples/columns);
        const m=id===1?along*columns:second+(along-join)*columns;
        const a=m+Math.floor(across),b=right[a],c=below[a],d=right[c];
        const f=across%1,g=h-along;
        const [loft,drop,crossFold,curl,negative,positive]=gather(id,u,t);
        index[2*i]=id;index[2*i+1]=bindings.length;
        bindings.push([a,b,c,d,(1-f)*(1-g),f*(1-g),(1-f)*g,f*g,loft,drop,t,crossFold,curl,negative,id,positive]);
      }
    }
    return i;
  }
  function attach(ids,p,n,trim){
    const index=new Float32Array(ids.length*2);
    for(let i=trim?0:mountSheets(ids,index);i<ids.length;i++){
      const id=ids[i];
      if(trim&&id<3){index[2*i]=id;continue}
      if(!id)continue;
      const q=i*3,[a,u,v]=chart(id,p[q],p[q+1],p[q+2]);
      const b=right[a],c=below[a],d=right[c];
      const nodes=[a,b,c,d],w=[(1-u)*(1-v),u*(1-v),(1-u)*v,u*v];
      const sample=(array,stride,j)=>w.reduce((val,weight,k)=>val+weight*array[nodes[k]*stride+j],0);
      const project=(x,y,z)=>[0,3,6].map(k=>x*sample(axes,9,k)+y*sample(axes,9,k+1)+z*sample(axes,9,k+2));
      const diff=project(p[q]-sample(rest,3,0),p[q+1]-sample(rest,3,1),p[q+2]-sample(rest,3,2));
      const direction=project(n[q],n[q+1],n[q+2]);
      index[i*2]=id;index[i*2+1]=bindings.length;
      bindings.push([a,b,c,d,...w,...diff,...direction,id,trim?1:0]);
    }
    return index;
  }
  let map,texels;
  function finish(shared){
    // Still portraits get their own solver and texels. Only the immutable
    // vertex bindings and seam offsets are shared with the live character.
    if(shared){map=shared.map;cuts.push(...shared.cuts)}
    else map=Float32Array.from(bindings.flat());
    bindings.length=0;
    // A position and a normal per garment vertex, shared by all views.
    texels=new Float32Array(1024*Math.ceil(map.length/(16*128)));
    return texels;
  }
  const tangent=new Float32Array(9);
  // Recover the normal from the actual deflected fabric. The profile of
  // each gather flattens as it comes under tension or touches a cushion.
  function smoothNormals({rows,start}){
    const step=8*(samples+1);
    for(let j=0;j<=rows;j++)for(let k=0;k<=samples;k++){
      const i=start*8+step*j+k*8;
      const l=i+(k>0?-1:samples-1)*8,r=i+(k<samples?1:1-samples)*8;
      const a=i-(j===0?0:step),b=i+(j===rows?0:step);
      const ax=texels[r]-texels[l],ay=texels[r+1]-texels[l+1],az=texels[r+2]-texels[l+2];
      const bx=texels[b]-texels[a],by=texels[b+1]-texels[a+1],bz=texels[b+2]-texels[a+2];
      const nx=by*az-bz*ay,ny=bz*ax-bx*az,nz=bx*ay-by*ax;
      const sq=nx*nx+ny*ny+nz*nz;
      if(sq<1e-14)continue;
      const f=.91/sqrt(sq);
      texels[i+4]=nx*f+texels[i+4]*.09;
      texels[i+5]=ny*f+texels[i+5]*.09;
      texels[i+6]=nz*f+texels[i+6]*.09;
    }
  }
  function skin(x,contact,bend){
    frames(x);
    const soft=drape[0],bank=drape[1],tilt=abs(bank);
    for(let j=0,out=0;j<map.length;j+=16,out+=8){
      const a=map[j],b=map[j+1],c=map[j+2],d=map[j+3];
      const p=map[j+4],q=map[j+5],r=map[j+6],s=map[j+7];
      const id=map[j+14];
      if(id<=2){
        const press=p*flat[a]+q*flat[b]+r*flat[c]+s*flat[d];
        const pull=p*tension[a]+q*tension[b]+r*tension[c]+s*tension[d];
        const give=(1-.75*press)*(1-.42*pull);
        const gather=bend*(.73+.67*pull+.49*press);
        const t=map[j+10],sewn=id===1&&t===0;
        const rim=1-(.54*bend-(id===1?.04:.24)*soft)*clamp((t-.58)/.42);
        const relief=map[j+8]+map[j+11]*gather;
        const biased=map[j+13]*max(0,-bank)+map[j+15]*max(0,bank);
        const loft=sewn?0:(relief*(1-.52*tilt)+biased)*give*rim;
        const drop=(map[j+9]+map[j+12]*bend)*(.47+.53*give)*(1-.58*bend+(id===1?.04:.28)*soft);
        texels[out+3]=press;
        texels[out+7]=loft*88;
        for(let k=0;k<3;k++){
          const nx=p*axes[9*a+k+6]+q*axes[9*b+k+6]+r*axes[9*c+k+6]+s*axes[9*d+k+6];
          const down=p*axes[9*a+k+3]+q*axes[9*b+k+3]+r*axes[9*c+k+3]+s*axes[9*d+k+3];
          texels[out+k]=p*x[3*a+k]+q*x[3*b+k]+r*x[3*c+k]+s*x[3*d+k]+nx*loft+down*drop;
          texels[out+k+4]=nx;
        }
        if(!sewn)contact(texels,out,id,true,a,t);
        continue;
      }
      const u=map[j+8],v=map[j+9],h=map[j+10];
      const du=map[j+11],dv=map[j+12],dn=map[j+13];
      for(let k=0;k<9;k++)tangent[k]=p*axes[9*a+k]+q*axes[9*b+k]+r*axes[9*c+k]+s*axes[9*d+k];
      for(let k=0;k<3;k++){
        const l=tangent[k],m=tangent[k+3],n=tangent[k+6];
        texels[out+k]=p*x[3*a+k]+q*x[3*b+k]+r*x[3*c+k]+s*x[3*d+k]+l*u+m*v+n*h;
        texels[out+k+4]=l*du+m*dv+n*dn;
      }
      contact(texels,out,id,true,a);
    }
    // Stitch the two tiers along a common edge. The short facing
    // turns back into the skirt. Ease it flat as the lap folds so
    // a small scallop cannot turn inside out through that seam.
    const stride=samples+1,offset=8*stride,turn=5;
    const from=cuts[0].start+cuts[0].rows*stride,to=cuts[1].start;
    for(let i=0;i<=samples;i++){
      const a=8*(from+i),b=8*(to+i);
      // When a deep fold consumes the whole facing, the last rows
      // must share a tangent until they can unfurl again.
      const end=a-turn*offset;
      const dx=texels[a]-texels[end],dy=texels[a+1]-texels[end+1],dz=texels[a+2]-texels[end+2];
      const crush=clamp((.016-sqrt(dx*dx+dy*dy+dz*dz))/.010);
      if(bend>0)for(let d=1;d<turn;d++){
        const t=d/turn,h=a-d*offset;
        for(let k=0;k<3;k++){
          const flat=mix(texels[a+k],texels[a-turn*offset+k],t);
          texels[h+k]=mix(texels[h+k],flat,bend*mix(.79*(1-t*t),1,crush));
        }
      }
      for(let k=0;k<3;k++)texels[b+k]=texels[a+k];
    }
    for(const cut of cuts)smoothNormals(cut);
  }
  return {columns,join,edge,hem,tracks,tailRows,second,tails,count,rest,layer,row,flat,drape,
          around,front,left,right,above,below,panels,attach,finish,skin,
          get bindings(){return {map,cuts}}};
};

// Identify connected panels from the actual release mesh. Both layers
// share bones, as do their hems. Keep each tail attached up to the knot.
Apt.clothPanels=function(pos,bones,ids,cloth,slotOf){
  const parent=Int32Array.from({length:pos.length/3},(_,i)=>i);
  function root(i){
    while(parent[i]!==i)i=parent[i]=parent[parent[i]];
    return i;
  }
  for(let i=0;i<ids.length;i+=3){
    const a=root(ids[i]);
    parent[root(ids[i+1])]=a;
    parent[root(ids[i+2])]=a;
  }
  const panel=new Uint8Array(parent.length);
  const low=new Float32Array(parent.length).fill(Infinity),high=new Float32Array(parent.length);
  const first=slotOf('HemBack.L'),last=slotOf('ScallopSide.R');
  const left=slotOf('Streamer.L'),right=slotOf('Streamer.R');
  const tipL=slotOf('StreamerTip.L'),tipR=slotOf('StreamerTip.R');
  for(let i=0;i<parent.length;i++){
    const b=bones[4*i],r=root(i);
    const y=pos[3*i+1];
    low[r]=Math.min(low[r],y);high[r]=Math.max(high[r],y);
    if(b===left||b===tipL)panel[r]=4;
    if(b===right||b===tipR)panel[r]=5;
    if(b>=first&&b<=last)panel[r]=Math.max(panel[r],pos[3*i+1]<.76?2:1);
  }
  // Tag the legacy short inset separately so the two-tier cut omits it.
  if(cloth)for(let r=0;r<panel.length;r++){
    if(panel[r]===1&&high[r]<=.9)panel[r]=3;
  }
  return panel.map((_,i)=>{
    const r=root(i);
    // Only the fitted waistband spans these two heights. Mark its
    // bottom edge, leaving the separate cords on the original rig.
    if(cloth&&!panel[r]&&low[r]>.995&&low[r]<1.001&&high[r]>1.049&&
        pos[3*i+1]-low[r]<.00001)return 6;
    return panel[r];
  });
};

// Very long, narrow triangles are fine on the standing LOD, but bridge
// right through the folds under a seated thigh. Bisect their longest
// edges in material space, sharing the new points across adjacent faces.
// Keep the original indices untouched for the comparison view.
Apt.refineFabric=function(source,ids,pos,norm,colors,uv){
  const index=new Map(),midpoints=new Map();
  const p=[],n=[],c=[],u=[],panel=[],triangles=[],other=[];
  // Match the circular order of the skirt UVs, starting at the front.
  const rim=[];
  for(let i=0;i<ids.length;i++)if(ids[i]===6)rim.push(i);
  const angle=i=>(Math.atan2(pos[3*i],pos[3*i+2])+2*Math.PI)%(2*Math.PI);
  rim.sort((a,b)=>angle(a)-angle(b));
  if(rim.length<3)throw Error('Missing lower waistband ring');
  const seam=Array.from({length:rim.length+1},(_,k)=>Math.round(k*Apt.skirtDraft.samples/rim.length));
  Apt.skirtDraft.add(p,n,c,u,panel,triangles,seam);
  function vertex(i){
    let j=index.get(i);
    if(j!==undefined)return j;
    j=panel.length;index.set(i,j);
    panel.push(ids[i]);
    for(let k=i*3;k<i*3+3;k++){
      p.push(pos[k]);n.push(norm[k]);c.push(colors[k]);
    }
    u.push(uv[i*2],uv[i*2+1]);
    return j;
  }
  function split(a,b){
    const id=Math.min(a,b)*65536+Math.max(a,b);
    if(midpoints.has(id))return midpoints.get(id);
    const j=panel.length;
    midpoints.set(id,j);panel.push(panel[a]);
    for(let k=0;k<3;k++){
      p.push((p[3*a+k]+p[3*b+k])*.5);
      n.push((n[3*a+k]+n[3*b+k])*.5);
      c.push((c[3*a+k]+c[3*b+k])*.5);
    }
    for(let k=0;k<2;k++)u.push((u[2*a+k]+u[2*b+k])*.5);
    return j;
  }
  function length(a,b){
    const x=p[a*3]-p[b*3],y=p[a*3+1]-p[b*3+1],z=p[a*3+2]-p[b*3+2];
    // The length metric depends on the edge alone. Neighbouring
    // triangles must always agree on newly inserted vertices.
    const tight=panel[a]<4 && p[3*a+2]+p[3*b+2]<-.094 && p[3*a+1]+p[3*b+1]<1.85;
    return (x*x+1.21*y*y+z*z)*(tight?2.38:1);
  }
  function refine(a,b,c){
    const ab=length(a,b),bc=length(b,c),ca=length(c,a);
    const max=Math.max(ab,bc,ca);
    if(max<.037*.037){triangles.push(a,b,c);return}
    if(max===ab){
      const m=split(a,b);refine(a,m,c);refine(m,b,c);
    }else if(max===bc){
      const m=split(b,c);refine(b,m,a);refine(m,c,a);
    }else{
      const m=split(c,a);refine(c,m,b);refine(m,a,b);
    }
  }
  for(let i=0;i<source.length;i+=3){
    const a=source[i],b=source[i+1],c=source[i+2];
    if(ids[a]===1||ids[a]===2||ids[a]===3)continue;
    if(ids[a]&&ids[a]!==6)refine(vertex(a),vertex(b),vertex(c));
    else other.push(a,b,c);
  }
  // The piping may already occupy the first texels. Read actual
  // addresses from the bindings, independent of mesh upload order.
  function waistband(bindings){
    const markers=Float32Array.from(ids);
    for(let i=0;i<rim.length;i++)markers[rim[i]]=-1-bindings[2*seam[i]+1];
    return markers;
  }
  return {waistband,pos:new Float32Array(p),norm:new Float32Array(n),color:new Float32Array(c),
    uv:new Float32Array(u),ids:new Uint8Array(panel),
    triangles:new Uint16Array(triangles),other:new Uint16Array(other)};
};
