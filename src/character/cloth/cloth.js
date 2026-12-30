'use strict';
// Position based cloth, simulated once per character, not per camera.
// All lengths are metres. A fixed timestep keeps compliant constraints
// and the decay of secondary motion independent of the render rate.
Apt.clothRig=function(order,slot){
  const pattern=Apt.dressPattern(),form=Apt.dressForm(order,slot,pattern);
  const {rest,count,columns,join,edge,hem,tails,second,row,layer,tailRows}=pattern;
  const {contact,goal,normal}=form;
  const {mix,clamp}=Apt,{abs,sqrt,min,max,cos,sin}=Math;
  const step=1/90,iterations=4,gravity=9.81*step*step;
  const field=()=>new Float32Array(count*3);
  const x=field(),before=field(),velocity=field(),lastMotion=field();
  const lastGoal=field(),guide=field(),draw=field();
  const invMass=new Float32Array(count),spring=new Float32Array(count);
  const drag=new Float32Array(count),contacted=new Uint8Array(count);
  for(let i=0;i<count;i++){
    const tape=i>=tails,under=layer[i]===2;
    const h=tape?row[i]/(tailRows-1):row[i]/hem;
    invMass[i]=tape?clamp((row[i]-1)*.31):under?.8:clamp((row[i]-1)*.23);
    // The waistband is sewn in. A progressively softer guide below it
    // lets gravity pull on the flounce and leaves the tape tips free.
    // Resist stretch along the yarn, but allow a bend to lose energy
    // without snapping back to a rigid silhouette.
    spring[i]=step*step*(tape?28+760*(1-h)**4:58+1580*(1-h)**4);
    drag[i]=Math.exp(-step*(tape?13.8:17.2));
  }
  // XPBD edges. The two diagonals resist bias shear. Longer bending
  // chords and a local curvature projection retain the pressed creases.
  const edges=[],bends=[];
  function length(v,a,b){
    const x=v[a]-v[b],y=v[a+1]-v[b+1],z=v[a+2]-v[b+2];
    return sqrt(x*x+y*y+z*z);
  }
  function link(i,k,compliance,kind){
    if(k===i||!(invMass[i]+invMass[k]))return;
    const alpha=compliance/(step*step);
    edges.push(3*i,3*k,length(rest,3*i,3*k),alpha,invMass[i],invMass[k],
      1/(invMass[i]+invMass[k]+alpha),kind);
  }
  for(const {start,width,height,wrap} of pattern.panels){
    for(let r=0;r<height;r++)for(let c=0;c<width;c++){
      const i=start+r*width+c,right=pattern.right[i],down=pattern.below[i];
      link(i,right,wrap?.000020:.000002,0);
      if(down!==i){
        link(i,down,.00000085,1);
        if(right!==i){
          link(i,pattern.below[right],.000064,2);
          link(right,down,.000064,2);
        }
      }
      if(r>0&&down!==i){
        link(i-width,down,.00082,3);
        bends.push(3*(i-width),3*i,3*down,wrap?.078:.12);
      }
      if(wrap||c>0&&c<width-1){
        link(pattern.left[i],right,.00112,3);
        bends.push(3*pattern.left[i],3*i,3*right,wrap?.088:.16);
      }
    }
  }
  const links=new Float32Array(edges),curve=new Float32Array(bends);
  const constraints=links.length/8,lambda=new Float32Array(constraints),sizes=new Float32Array(constraints);
  function measures(bend){
    for(let i=0,k=0;i<links.length;i+=8,k++){
      const a=links[i],b=links[i+1],base=links[i+2];
      // The coarse mesh is the neutral sheet through the pleats.
      // Compressed folds can hide material in the relief below its pitch.
      const compressed=length(guide,a,b);
      const tape=a>=3*tails,warp=!tape&&links[i+7]===1;
      // A bend hides slack in gathers. It never adds warp length.
      const target=warp?min(base,compressed):clamp(compressed,base*.54,base*2.35);
      sizes[k]=mix(base,target,tape?.72*bend:warp?.98*bend:mix(.81,.87,bend));
    }
  }
  function constrain(reverse){
    for(let t=0;t<constraints;t++){
      const k=reverse?constraints-1-t:t,i=k*8,a=links[i],b=links[i+1];
      const dx=x[a]-x[b],dy=x[a+1]-x[b+1],dz=x[a+2]-x[b+2];
      const d=sqrt(dx*dx+dy*dy+dz*dz);
      if(d<1e-8)continue;
      // A loose weft buckles into fine gathers under compression.
      // Keep full strength when a yarn is actually under tension.
      const error=sizes[k]-d;
      const give=error>0&&a<3*tails&&links[i+7]!==1?.82-.66*form.draped:1;
      const dl=(error-links[i+3]*lambda[k])*links[i+6]*give;
      lambda[k]+=dl;
      const p=dl*links[i+4]/d,q=dl*links[i+5]/d;
      x[a]+=dx*p;x[a+1]+=dy*p;x[a+2]+=dz*p;
      x[b]-=dx*q;x[b+1]-=dy*q;x[b+2]-=dz*q;
    }
  }
  function curvature(){
    // Preserve the second difference relative to the local moving form,
    // leaving rigid translations and linear stretches unconstrained.
    for(let j=0;j<curve.length;j+=4){
      const a=curve[j],b=curve[j+1],c=curve[j+2];
      const w=curve[j+3]*(b<3*tails?1-.32*form.draped:1);
      for(let k=0;k<3;k++){
        const d=w*((x[a+k]-guide[a+k])-2*(x[b+k]-guide[b+k])+(x[c+k]-guide[c+k]));
        x[a+k]-=d*invMass[a/3];x[b+k]+=2*d*invMass[b/3];x[c+k]-=d*invMass[c/3];
      }
    }
  }
  function separate(){
    // Unilateral thickness constraint along the surface normal, with
    // limited tangential slip. The inner row is stitched to the facing.
    for(let r=join;r<=edge;r++)for(let k=0;k<columns;k++){
      const a=(r*columns+k)*3,b=(second+(r-join)*columns+k)*3;
      const u=x[a]-x[b],v=x[a+1]-x[b+1],w=x[a+2]-x[b+2];
      const gap=normal[a]*u+normal[a+1]*v+normal[a+2]*w;
      const push=max(0,.010-gap)*.47;
      const slip=r===join?.49:.076;
      for(let n=0;n<3;n++){
        const e=x[a+n]-x[b+n]-(guide[a+n]-guide[b+n]);
        const d=normal[a+n]*push-e*slip;
        x[a+n]+=d;x[b+n]-=d;
      }
    }
  }
  // The two tails rest on the *moving* pleats. Sample a small patch
  // of oriented points on the visible skirt. A compact kernel avoids
  // catching a tape when the closest vertex changes at a crease.
  const back=[];
  for(let r=0;r<=hem;r++){
    const start=r<=edge?r*columns:second+(r-join)*columns;
    for(let c=columns/5;c<=columns*.8;c++)back.push(3*(start+c));
  }
  const samples=new Uint16Array(back);
  function ribbons(v,strength){
    const radius2=.066*.066;
    for(let i=tails;i<count;i++){
      if(!row[i])continue;
      const j=i*3,X=v[j],Y=v[j+1],Z=v[j+2];
      let weight=0,lift=0,sx=0,sy=0,sz=0;
      for(let b=0;b<samples.length;b++){
        const a=samples[b],dx=X-v[a],dy=Y-v[a+1],dz=Z-v[a+2];
        const d2=dx*dx+dy*dy+dz*dz;
        if(d2>=radius2)continue;
        const w=(1-d2/radius2)**2;
        const nx=normal[a],ny=normal[a+1],nz=normal[a+2];
        weight+=w;
        sx+=w*nx;sy+=w*ny;sz+=w*nz;
        lift+=w*(dx*nx+dy*ny+dz*nz);
      }
      if(weight<.002)continue;
      const height=.018;
      const gap=height-lift/weight;
      if(gap>0){
        const d=strength*min(.024,gap)/max(weight,.32);
        v[j]+=d*sx;v[j+1]+=d*sy;v[j+2]+=d*sz;
        contacted[i]=1;
      }
    }
  }
  // Warp length from the waist (or ribbon knot) to each point. This
  // unilateral tether only tightens when a material line is stretched.
  // Bunched fabric and slack folds pass freely inside the limit.
  const anchor=new Uint16Array(count),arc=new Float32Array(count);
  for(let i=0;i<count;i++){
    let parent=pattern.above[i];
    if(i>=second&&i<tails&&row[i]===join)parent=join*columns+i%columns;
    anchor[i]=parent===i?i:anchor[parent];
    arc[i]=arc[parent]+(i>=second&&i<tails&&row[i]===join?0:length(rest,3*i,3*parent));
  }
  function restrain(bend){
    for(let i=0,j=0;i<count;i++,j+=3){
      const w=i<tails?1:max(0,1-bend/.7);
      if(!invMass[i])continue;
      const a=3*anchor[i],u=x[j]-x[a],v=x[j+1]-x[a+1],r=x[j+2]-x[a+2];
      const d2=u*u+v*v+r*r;
      const available=arc[i]*1.006+.002;
      if(d2>available*available){
        const f=(available/sqrt(d2)-1)*w;
        x[j]+=u*f;x[j+1]+=v*f;x[j+2]+=r*f;
      }
    }
  }
  function project(bend){
    for(let i=0,j=0;i<count;i++,j+=3){
      if(!invMass[i])continue;
      // Limit the stretch of an inverted fold. The tip of a streamer
      // can travel farther than an overlapping, stitched panel.
      const a=x[j]-guide[j],b=x[j+1]-guide[j+1],c=x[j+2]-guide[j+2];
      const d=a*a+b*b+c*c;
      const limit=i>=tails?mix(.128,.049,bend):mix(.072,.028,bend);
      if(d>limit*limit){
        const u=(1-limit/sqrt(d))*.85;
        x[j]-=a*u;x[j+1]-=b*u;x[j+2]-=c*u;
        contacted[i]=1;
      }
      if(contact(x,j,layer[i],false,i))contacted[i]=1;
    }
  }
  let quiet=0;
  function relax(bend,warm){
    lambda.fill(0);contacted.fill(0);
    for(let it=0;it<iterations;it++){
      constrain(it%2!==0);
      if(it===1||it===3)curvature();
      restrain(bend);
      separate();
      if(it===iterations-1)ribbons(x,.91);
      if(it!==0)project(bend);
    }
    let fast=0;
    for(let i=0,j=0;i<count;i++,j+=3){
      const friction=contacted[i]?.49:1;
      const f=warm?.48:friction*(1-.15*bend);
      const still=warm?0:clamp((quiet-.23)/.57);
      for(let k=j;k<j+3;k++){
        // Static friction damps out the sub-millimetre corrections
        // between an immobile body and a compressed fold.
        x[k]=mix(x[k],before[k],still*.74);
        const d=clamp((x[k]-before[k])*f*(1-.96*still),-.039,.039);
        velocity[k]=d;
        fast=max(fast,abs(d));
      }
    }
    return fast;
  }
  let rootX=0,rootZ=0,yaw=0,fromX=0,fromZ=0,fromYaw=0,bank=0;
  let settled=0,cut=-1,ready=false,active=true,asleep=false,steps=0;
  const turn=a=>Math.atan2(sin(a),cos(a));
  function advance(bend,amount,X,Z,angle,warm){
    const c=cos(yaw-angle),s=sin(yaw-angle);
    const stiffness=mix(.61,2.96,bend)-1.84*form.draped,drive=mix(.68,.58,bend);
    const dx=cos(angle)*(X-rootX)-sin(angle)*(Z-rootZ);
    const dz=sin(angle)*(X-rootX)+cos(angle)*(Z-rootZ);
    rootX=X;rootZ=Z;yaw=angle;
    // Accelerations in the moving actor frame. Subtract the motion of
    // the parent frame once, preserving the lag in a half turn.
    for(let i=0,j=0;i<count;i++,j+=3){
      const sx=guide[j],sy=guide[j+1],sz=guide[j+2];
      const px=mix(lastGoal[j],goal[j],amount),py=mix(lastGoal[j+1],goal[j+1],amount);
      const pz=mix(lastGoal[j+2],goal[j+2],amount);
      const gx=px-c*sx-s*sz+dx,gy=py-sy,gz=pz+s*sx-c*sz+dz;
      const ax=gx-c*lastMotion[j]-s*lastMotion[j+2],ay=gy-lastMotion[j+1];
      const az=gz+s*lastMotion[j]-c*lastMotion[j+2];
      lastMotion[j]=gx;lastMotion[j+1]=gy;lastMotion[j+2]=gz;
      guide[j]=px;guide[j+1]=py;guide[j+2]=pz;
      const free=invMass[i];
      if(free===0){
        before[j]=x[j]=px;before[j+1]=x[j+1]=py;before[j+2]=x[j+2]=pz;
        continue;
      }
      const tape=i>=tails;
      const gain=free*(tape?.62:drive)*(1-.51*bend);
      const damp=drag[i],limit=.014;
      const k=1/(1+spring[i]*(1+1.86*bend)*(tape?1+1.18*bend:stiffness));
      const u=c*(x[j]-sx)+s*(x[j+2]-sz),v=x[j+1]-sy,w=c*(x[j+2]-sz)-s*(x[j]-sx);
      before[j]=px+u;before[j+1]=py+v;before[j+2]=pz+w;
      x[j]=px+(u+damp*(c*velocity[j]+s*velocity[j+2])-gain*clamp(ax,-limit,limit))*k;
      x[j+1]=py+(v+damp*velocity[j+1]-free*gravity-.48*gain*clamp(ay,-limit,limit))*k;
      x[j+2]=pz+(w+damp*(c*velocity[j+2]-s*velocity[j])-gain*clamp(az,-limit,limit))*k;
    }
    measures(bend);
    steps++;
    return relax(bend,warm);
  }
  // Resolve the thickness of the two layers between simulation steps
  // and the render mesh. At a bend the cloth normal can point a long
  // way from its value on the standing dress form.
  const mean=field(),surfaceNormal=field();
  function finishLayers(bend){
    // Keep some thickness in a straight stance too. A trailing fold can
    // still catch the facing in the first stride after getting up.
    const separation=.97;
    const ring=columns*3,from=join*ring,to=(edge+1)*ring;
    const offset=3*second-from;
    for(let i=from-ring;i<=to+ring-1;i++){
      mean[i]=i<from?draw[i]:i>=to?draw[i+offset]:.5*(draw[i]+draw[i+offset]);
    }
    for(let j=from;j<to;j+=3){
      const i=j/3,p=pattern.left[i]*3,q=pattern.right[i]*3;
      const ax=mean[q]-mean[p],ay=mean[q+1]-mean[p+1],az=mean[q+2]-mean[p+2];
      const bx=mean[j+ring]-mean[j-ring],by=mean[j+ring+1]-mean[j-ring+1],bz=mean[j+ring+2]-mean[j-ring+2];
      let nx=by*az-bz*ay,ny=bz*ax-bx*az,nz=bx*ay-by*ax;
      const length=1/sqrt(nx*nx+ny*ny+nz*nz+1e-12);
      const amount=clamp((nx*normal[j]+ny*normal[j+1]+nz*normal[j+2])*length,.12,.9);
      nx=mix(normal[j],nx*length,amount);ny=mix(normal[j+1],ny*length,amount);nz=mix(normal[j+2],nz*length,amount);
      const l=1/sqrt(nx*nx+ny*ny+nz*nz+1e-12);
      surfaceNormal[j]=nx*l;surfaceNormal[j+1]=ny*l;surfaceNormal[j+2]=nz*l;
    }
    for(let i=from;i<to;i+=3){
      const j=i+offset,p=pattern.left[i/3]*3,q=pattern.right[i/3]*3;
      let gap=0;
      for(let n=0;n<3;n++)gap+=(draw[i+n]-draw[j+n])*surfaceNormal[i+n];
      const half=.5*clamp(gap,.013+.003*bend-.0055*form.draped,.018-.004*form.draped);
      for(let n=0;n<3;n++){
        const t=i+n;
        const d=half*(.74*surfaceNormal[t]+.13*(surfaceNormal[p+n]+surfaceNormal[q+n]));
        draw[t]=mix(draw[t],mean[t]+d,separation);
        draw[t+offset]=mix(draw[t+offset],mean[t]-d,separation);
      }
    }
  }
  // Contact is a hard constraint. A leg rolling on a cushion can
  // separate adjacent rows even when neither endpoint is too far
  // from the waist. Pay for that detour out of the free edge.
  // Walk back along the deformed warp, never along a straight line
  // through the body. Compression leaves the folds untouched.
  const path=new Float32Array(hem+1);
  function takeIn(start,end,gauge,budget){
    const stride=3*columns;
    let a=3*start;
    for(let j=1;j<=end;j++,a+=stride)path[j]=path[j-1]+length(draw,a,a+stride);
    if(path[gauge]<=budget)return;
    const scale=budget/path[gauge];
    let seek=end;
    for(let j=end;j>0;j--){
      const target=path[j]*scale;
      while(seek>1&&path[seek-1]>target)seek--;
      const t=(target-path[seek-1])/max(1e-8,path[seek]-path[seek-1]);
      const p=3*start+stride*j,u=3*start+stride*(seek-1);
      for(let n=0;n<3;n++)draw[p+n]=mix(draw[u+n],draw[u+stride+n],t);
    }
  }
  function fitWarps(){
    const gauge=Math.floor(Apt.skirtDraft.sheets[0].last);
    for(let k=0;k<columns;k++){
      const inner=second+k;
      takeIn(k,edge,gauge,arc[k+gauge*columns]);
      let used=0;
      for(let i=k;i<k+join*columns;i+=columns)used+=length(draw,i*3,(i+columns)*3);
      // Slack in the upper tier does not lengthen the lower one.
      const budget=arc[tails-columns+k]-max(used,arc[inner]);
      takeIn(inner,hem-join,hem-join,max(0,budget));
    }
  }
  // True seeks have no motion history. Settle in the destination pose
  // rather than dragging the previous pose through the room.
  function update(dt,frame,hero,actor,loads){
    if(!active||hero.life?.hidden){ready=false;return false}
    const now=hero.life?.cutId??0,angle=turn(hero.yaw-fromYaw);
    let changed=max(abs(hero.x-fromX),abs(hero.z-fromZ),abs(angle)*.23);
    if(ready&&asleep&&now===cut&&changed<.00003&&form.unchanged(frame,hero,loads))return false;
    const bend=form.prepare(frame,hero,actor,loads);
    for(let j=0;j<goal.length;j++)changed=max(changed,abs(goal[j]-lastGoal[j]));
    const reset=!ready||now!==cut||changed>.32||dt>.215||dt===0&&changed>.002;
    if(!reset&&changed<.000035&&(asleep||!dt))return false;
    if(reset){
      ready=true;cut=now;quiet=bank=settled=0;
      yaw=hero.yaw;rootX=hero.x;rootZ=hero.z;
      x.set(goal);guide.set(goal);lastGoal.set(goal);
      velocity.fill(0);lastMotion.fill(0);
      for(let n=0;n<15;n++)advance(bend,1,rootX,rootZ,yaw,true);
    }else{
      quiet=changed<.000035?quiet+dt:0;
      bank+=dt;
      while(bank+1e-9>=step){
        bank-=step;
        const f=clamp(1-bank/dt);
        const speed=advance(bend,f,mix(fromX,hero.x,f),mix(fromZ,hero.z,f),fromYaw+angle*f,false);
        settled=speed<.00004&&changed<.000035?settled+step:0;
      }
    }
    asleep=settled>.36&&changed<.000035;
    if(asleep)form.restPose(frame,loads);
    for(let j=0;j<draw.length;j++)draw[j]=x[j]+(goal[j]-guide[j]);
    finishLayers(bend);
    fitWarps();
    form.occlusion(draw);
    pattern.skin(draw,contact,bend);
    fromX=hero.x;fromZ=hero.z;fromYaw=hero.yaw;
    lastGoal.set(goal);
    return true;
  }
  return {attach:pattern.attach,finish:pattern.finish,update,
    set enabled(v){if(active!==v)ready=false;active=v},get enabled(){return active},
    get sleeping(){return asleep},get steps(){return steps},
    positions:draw,pattern,form};
};
