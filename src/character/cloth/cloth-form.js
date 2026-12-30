'use strict';
// Dress form and moving collision shapes, in the actor's local frame.
// Uses only final bone transforms, including IK and the household layer.
Apt.dressForm=function(order,slot,pattern){
  const {columns,join,edge,hem,rest,tails,tailRows,tracks,count,layer,row,around,front}=pattern;
  const {sqrt,min,max,abs,sin,cos}=Math,{mix,unit,cross,dot,sub,add,mul,clamp,transform}=Apt;
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
  const joints=['Hips','Thigh.R','Shin.R','Foot.R','Thigh.L','Shin.L','Foot.L','Spine'].map(name=>{
    const i=slot(name)*16;
    return [i,order.find(o=>o[0]===i).slice(2)];
  });
  const goal=new Float32Array(count*3),normal=new Float32Array(tails*3);
  const segments=new Float32Array(4*8);
  // A sleeping dress only needs the joint transforms and actual pressure
  // changes. Store a snapshot when it comes to rest, so a slow movement
  // still wakes it once the accumulated displacement is visible.
  const frozen=new Float32Array(16*joints.length),pads=new Float32Array(36);
  function restPose(frame,pressure){
    for(let n=0;n<joints.length;n++){
      const i=joints[n][0];
      frozen.set(frame.subarray(i,i+16),16*n);
    }
    if(pressure)pads.set(pressure);else pads.fill(0);
  }
  function unchanged(frame,hero,pressure){
    if(seat!==hero.seat?.place||seatWeight!==(hero.seat?.down||0)||
       lie!==smooth(.12,.87,hero.seat?.rest||0))return false;
    for(let n=0;n<joints.length;n++){
      const i=joints[n][0];
      for(let j=0;j<15;j++)if(abs(frame[i+j]-frozen[n*16+j])>.00003)return false;
    }
    if(pressure)for(let i=0;i<pads.length;i+=4){
      if(abs(pressure[i+2]-pads[i+2])>.00003)return false;
      const weight=max(pads[i+2],pressure[i+2]);
      if(weight>0&&weight*(abs(pressure[i]-pads[i])+abs(pressure[i+1]-pads[i+1]))>.000003)return false;
    }
    return true;
  }
  // Chair coordinates in the actor frame, shared with the skin shader.
  // The seat marker is 81 mm ahead of the chair centre. The dining
  // cushion itself is 12 mm forward of that centre (see apartment.js).
  const chairFrame=new Float32Array(4),chairPad=new Float32Array(4);
  let seatWeight,seat,actor,loads,chairX,chairZ,kind,fold=0,lie=0,bend=0;
  let underLoad,supine,roll;
  let pelvis,waistX,waistY,waistZ;
  let minY=0,maxY=0,tilt=0,crowded=0,draped=0;
  function capsule(i,a,b){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
    i*=8;
    segments[i]=a[0];segments[i+1]=a[1];segments[i+2]=a[2];
    segments[i+3]=x;segments[i+4]=y;segments[i+5]=z;
    segments[i+6]=1/(x*x+y*y+z*z);segments[i+7]=b[1];
  }
  function prepare(frame,hero,world,pressure){
    const [hip,hr,kr,ar,hl,kl,al]=joints.map(([i,p])=>transform(frame.subarray(i),p));
    capsule(0,hr,kr);capsule(1,hl,kl);capsule(2,kr,ar);capsule(3,kl,al);
    actor=world;loads=pressure;seat=hero.seat?.place;
    kind=seat?.kind;seatWeight=hero.seat?.down||0;
    const facing=seat?.face??seat?.yaw??0;
    chairX=sin(facing);chairZ=cos(facing);
    if(kind==='chair'){
      const desk=seat.id==='desk',u=actor[12]-seat.x,w=actor[14]-seat.z;
      chairFrame[0]=chairZ*actor[0]-chairX*actor[2];
      chairFrame[1]=chairZ*actor[8]-chairX*actor[10];
      chairFrame[2]=u*chairZ-w*chairX;
      chairFrame[3]=u*chairX+w*chairZ+(desk?.081:.069);
      chairPad[0]=desk?.237:.2155;
      chairPad[1]=desk?.230:.1975;
      chairPad[2]=desk?.038:.029;
      chairPad[3]=desk?.024:0;
    }else chairPad.fill(0);
    minY=kind==='daybed'?.4355:seat?.seat||0;
    maxY=minY+(hero.seat?.foam ? .128 : .042);
    const base=joints[0][0];
    const axis=j=>unit([frame[base+j],frame[base+j+1],frame[base+j+2]]);
    const X=axis(0),Y=axis(4),Z=axis(8);
    pelvis=hip;waistX=X;waistY=Y;waistZ=Z;
    const dir=unit(add(sub(kr,hr),sub(kl,hl)));
    const legFront=unit(cross(dir,X)),legSide=unit(cross(legFront,dir));
    const flex=Math.acos(clamp(-dot(dir,Y),-1,1));
    lie=smooth(.12,.87,hero.seat?.rest||0);
    fold=smooth(.09,1.28,flex)*smooth(.001,.118,seatWeight)*(1-lie);
    bend=fold+lie;
    roll=X[1]*lie;tilt=Z[1];
    // Feed out the gathered front as the hip opens. Holding a little
    // slack until the knees have cleared avoids inverting the facing.
    draped=smooth(.64,.998,lie);
    pattern.drape[0]=draped;
    pattern.drape[1]=draped*roll;
    supine=lie*smooth(.24,.96,Z[1]);
    underLoad=lie*(.49+.51*smooth(.11,.44,abs(Z[1])));
    // The thigh closes against the waist before the knee is fully
    // tucked. Start resolving this contact while it is still moving.
    const tuck=smooth(1.51,2.41,flex);
    crowded=smooth(1.51,1.78,flex)*smooth(.28,.65,fold);
    const kneeAxis=unit(sub(kl,kr));
    const rightLeg=unit(sub(kr,hr)),leftLeg=unit(sub(kl,hl));
    const originY=.155*dot(dir,Y),originZ=.077*dot(dir,Z);
    const frontY=.155*dot(legFront,Y),frontZ=.077*dot(legFront,Z);
    // Guide the waistband and preferred curl without pinning the folds.
    // When seated, the front takes the short path over the lap. The back
    // goes around the sitting bones and is free to fan out on the seat.
    for(let j=0;j<=hem;j++){
      const h=j/hem,at=j<=edge?j*columns:tails-(hem-j+1)*columns;
      // Ease from the pelvis onto the two thigh axes independently.
      // The higher knee supports the cloth above it while the other
      // side can feed down the slope, all at the original warp length.
      const legMix=smooth(.21,.77,h),hipMix=smooth(.0,.59,h);
      const span=unit(lerp(X,kneeAxis,mix(.48*h*h,.4*legMix,draped)));
      const out=unit(lerp(Z,unit(cross(dir,span)),mix(.63*h,.87*legMix,draped)));
      const relax=smooth(.013,.66,h),crossing=smooth(.10,.87,h);
      const rail=lerp(X,legSide,crossing),sheet=lerp(Z,legFront,crossing);
      const highNormal=lerp(sheet,legFront,tuck*smooth(.03,.34,h));
      const seatT=1-h,A=seatT*seatT*seatT,B=3*h*seatT*seatT,C=3*h*h*seatT,D=h*h*h;
      // Trace the outside of the hip first, then turn under the leg.
      // Moving straight from the belt to the raised knee cuts a chord
      // through the pelvis. A quarter-ellipse keeps the seat seam ordered.
      const belt=clamp(1-h/.52),arc=clamp((h-.52)/.48)*Math.PI*.5;
      const rearY=.155*belt-.09*sin(arc);
      const rearZ=-.109*cos(arc)+.032*belt*belt;
      const rearDirection=add(mul(Y,sin(arc)),mul(Z,cos(arc)));
      for(let k=0;k<columns;k++){
        const s=around[k],c=front[k],back=max(0,-c);
        const start=3*(at+k),waist=rest[start+1]-.84709;
        const over=.005*relax,opening=1-.027*relax;
        const x=rest[start]*opening+over*s;
        // The drop below the hip is taken from the original cut.
        // The thigh supplies an orientation, never a distance to a knee.
        const dropAtHip=.84709-rest[3*(tails-columns+k)+1];
        const sideX=x*(1-.10*relax);
        const hipLine=.5+.5*s*(1+.42*c*c);
        const crown=smooth(.06,.85,c);
        const crossLap=.091*c-.019*(1-crown);
        const side=smooth(.5,.03,c);
        // A folded front gathers near the hip. The same material
        // edge is used when both legs come up onto the window seat.
        const gather=originY+c*originZ,gap=frontY+c*frontZ;
        const edgeAngle=smooth(.14,-.54,c);
        const depth=mix(max(gap,.116),.106*c-.026*edgeAngle,smooth(.03,.64,h));
        const pleat=mix(.056,dropAtHip,smooth(-.61,.35,c));
        const along=mix(gather,pleat,smooth(.045,.41,h))+(dropAtHip-pleat)*smooth(.38,1,h);
        const apex=A*.077*c+B*(.101*c+.011);
        const anchor=.155*A+(.076+.025*c)*B;
        const sideDrop=.034*side*tuck;
        const across=(.0897+.031*hipMix)*s,depthAtHip=(.077+.019*hipMix)*c;
        const sweep=x*(1-.09*relax-.12*max(0,s*X[1])*relax);
        const rising=rest[start+2]*(1-.36*relax)+over*c;
        const outerFace=span[1]*s+out[1]*c;
        const hang=1-outerFace*outerFace;
        const weight=(.003+.042*hang)*smooth(.26,.90,h);
        // The upper leg picks up some slack at the crease. The rest
        // hangs down across the bias and pools near the cushion.
        const takeUp=abs(roll)*smooth(.19,.88,h)*(.012*smooth(-.24,.68,outerFace)*
            smooth(-.58,.52,c)+.013*smooth(-.23,-.88,outerFace)*smooth(.36,.88,c));
        const ease=relax*(1-.38*s*s);
        const legT=smooth(-.014,.031,-waist);
        const land=.079-.006*legT-.020*s*s*(1-legT);
        for(let n=0;n<3;n++){
          const offset=X[n]*rest[start]*(1-.102*ease)+Z[n]*rest[start+2]*(1-.135*ease);
          const drop=smooth(.05,.92,h);
          const free=offset+Y[n]*waist+drop*.74*((n===1?waist-offset:0)-Y[n]*waist);
          const overLap=dir[n]*(dropAtHip+.006)+legFront[n]*crossLap;
          const rim=mix(hr[n],hl[n],hipLine)-hip[n]+legSide[n]*s*.104+overLap;
          const turn=rail[n]*sideX+Y[n]*anchor+Z[n]*apex+C*(.77*overLap+.022*Y[n]);
          let seated=turn+D*rim-rail[n]*sideX*D-(n===1?sideDrop*(C+D):0);
          if(tuck>0){
            const size=sideX+.017*s*c*c*smooth(0,.42,h);
            const lifted=rail[n]*size+dir[n]*(along+.014*smooth(.46,1,h))+legFront[n]*depth;
            seated=mix(seated,lifted,tuck);
          }
          if(back>0.){
            const rear=rail[n]*sideX+Y[n]*rearY+Z[n]*(rearZ+.077*(1+c)*belt*belt);
            seated=mix(seated,rear,smooth(.04+.26*tuck,.94,back));
          }
          const yoke=X[n]*across+Z[n]*depthAtHip+Y[n]*waist;
          const axis=mix(rightLeg[n],leftLeg[n],hipLine);
          const limb=mix(hr[n],hl[n],hipLine)-hip[n]-axis*waist+
            (span[n]*s+out[n]*c)*land;
          const flare=span[n]*sweep+out[n]*rising+(Y[n]*(1-relax)-dir[n]*relax)*waist;
          const lying=mix(flare,mix(yoke,limb,legMix)-(n===1?weight:0)-axis*takeUp,draped);
          goal[start+n]=hip[n]+free*(1-bend)+seated*fold+lying*lie;
          normal[start+n]=mix(X[n]*s+Z[n]*c,rail[n]*s+(c>=0?highNormal:sheet)[n]*c,fold)*(1-lie)+
              (span[n]*s+out[n]*c)*lie;
          normal[start+n]+=fold*c*smooth(0,.84,back)*(rearDirection[n]-sheet[n]);
        }
        if(bend>0){
          // Unsupported side panels hang down around the leg. Stop
          // pulling once the lower edge reaches the sitting surface.
          const drape=sin(Math.PI*.81*h)*smooth(.16,.82,s*s);
          const drop=(.019*fold*(1-.57*tuck)+.013*lie*(1-draped))*drape;
          goal[start+1]-=drop*smooth(.012,.121,goal[start+1]-minY);
        }
        if(lie>0){
          const lateral=abs(roll);
          const free=smooth(.43,1,h)*lateral;
          const rim=smooth(.113,.021,goal[start+1]-minY);
          // A free corner settles onto the seat and folds back towards
          // the hip, instead of balancing on one point of the scallop.
          goal[start+1]-=free*(.007+.023*rim)*smooth(.005,.049,goal[start+1]-minY);
          for(let n=0;n<3;n++)goal[start+n]-=dir[n]*.037*free*rim;
          const down=smooth(.016,.102,minY+.032-goal[start+1]);
          // As a fold bears weight it opens to the sides and slips
          // forward a little. Retain enough slack to round off the rim.
          const give=lie*down*smooth(.23,.96,h);
          const drag=.042*smooth(.45,.99,h);
          goal[start]+=(.029*normal[start]-drag*dir[0])*give;
          goal[start+2]+=(.025*normal[start+2]-drag*dir[2])*give;
        }
        if(c>0&&tuck>0){
          const a=goal[start]-hip[0],b=goal[start+1]-hip[1],d=goal[start+2]-hip[2];
          const gap=a*legFront[0]+b*legFront[1]+d*legFront[2];
          const space=.093*smooth(0,.74,c);
          const lift=max(0,space-gap)*tuck*fold*smooth(0,.36,h);
          for(let n=0;n<3;n++)goal[start+n]+=lift*legFront[n];
        }
        if(j>=join&&j<=edge){
          const inner=3*(pattern.second+(j-join)*columns+k);
          // Keep the inner seam clear of the belt as the knees draw up.
          const easeIn=mix(.010,.015,bend)-.004*draped+.008*tuck*fold*smooth(.68,.35,h)*smooth(.17,.51,c);
          for(let n=0;n<3;n++){
            normal[inner+n]=normal[start+n];
            const delta=X[n]*(rest[inner]-rest[start])+Z[n]*(rest[inner+2]-rest[start+2]);
            goal[inner+n]=goal[start+n]+mix(delta,-easeIn*normal[start+n],bend);
          }
        }
      }
    }
    // The lower binding of the sash sits at 1 m in the source
    // model and blends the hip and spine. Pin the entire top ring,
    // including while the thighs rise or the torso is rotating.
    const spine=joints[7][0];
    for(let k=0;k<columns;k++){
      const x=.0897*around[k],y=.99964,z=.0041+.07743*front[k];
      for(let n=0;n<3;n++){
        const h=base+n,j=spine+n;
        const a=frame[h]*x+frame[h+4]*y+frame[h+8]*z+frame[h+12];
        const b=frame[j]*x+frame[j+4]*y+frame[j+8]*z+frame[j+12];
        goal[3*k+n]=mix(a,b,.3206);
      }
      // The sash and the skirt edge move together. Limit the
      // correction to the depth of the waist even in a tight curl.
      const crowd=crowded*smooth(-.67,-.12,front[k]);
      if(crowd>0){
        const j=3*k;
        const gap=(goal[j]-hip[0])*legFront[0]+(goal[j+1]-hip[1])*legFront[1]+(goal[j+2]-hip[2])*legFront[2];
        const move=min(0.061,max(0,.132-gap))*crowd;
        for(let n=0;n<3;n++)goal[j+n]+=legFront[n]*move;
      }
    }
    // Let long ribbons slide to the sides while the bow stays on the belt.
    const swivel=seat?.id==='desk'?smooth(-.02,.26,seatWeight)*smooth(0,.82,sin(hero.yaw-facing)):0;
    for(let i=tails;i<count;i++){
      const p=3*i,t=row[i]/(tailRows-1),f=smooth(.03,.8,t),sign=layer[i]===4?1:-1;
      const x=rest[p],y=rest[p+1]-.84709,z=rest[p+2];
      const faceDown=smooth(.10,.96,-Z[1]),onSide=abs(X[1]);
      // The upper tape fans out before settling beside the lower one.
      // During a roll it stays on the outer side of the pleats.
      const above=X[1]*sign;
      const middle=i-((i-tails)%tracks)+1;
      const centre=rest[middle*3+2];
      const reach=.218+centre+.048*above;
      const sway=sin(t*Math.PI*1.35)*.016;
      for(let n=0;n<3;n++){
        const restOffset=X[n]*x+Y[n]*y+Z[n]*z;
        const hanging=restOffset-(X[n]*x*.30+Z[n]*(z+.12)*.77)*smooth(.08,.74,t)
            -(n===1?.045*t:0);
        // Redirect the free length outward on a seat. At a dining
        // chair the tape clears the upright before dropping over the side.
        const chair=kind==='chair';
        const spread=chair?.099*smooth(.10,.60,t):.187*f;
        const forward=chair?.17:.215-.126*f;
        const drop=chair?.023+.064*f*(1-smooth(.76,1,t)):.018+.067*f;
        const trail=X[n]*(x+sign*spread)+Y[n]*(y+drop)-Z[n]*forward;
        let place=mix(hanging,restOffset,bend);
        place=mix(place,trail,fold*smooth(.07,.59,t));
        // Leave room for the full tape width as the back rolls up
        // off the cushion. Its centre line can clear a fold first.
        const height=mix(.122,.104,t)+.013*sin(Math.PI*t)+.019*onSide*f;
        const back=X[n]*(x*(.79-.27*f)+sway)-Z[n]*height+Y[n]*(y+.025*t);
        place=mix(place,back,faceDown*lie*smooth(.02,.36,t));
        goal[p+n]=hip[n]+place-Z[n]*reach*onSide*f*lie+
          X[n]*sign*supine*(.075+.046*(1-t))*smooth(.07,.54,t);
      }
      if(swivel>0&&sign>0){
        // When sitting down sideways, let the free end skim around
        // the near corner before dropping below the edge of the seat.
        const clear=swivel*smooth(.40,.87,t)*(1-smooth(.23,.64,seatWeight));
        goal[p]+=.079*clear;goal[p+2]+=.17*clear;
      }
      const free=lie*(1-faceDown);
      const land=smooth(.045,.51+.33*above*onSide,t)*free;
      goal[p+1]=mix(goal[p+1],minY+.008,land);
      goal[p+2]-=f*free*(.022+.053*above*onSide);
    }
    // Bring the guide inside the available clearance before computing
    // the lengths of compressed seams. This keeps sliding contacts quiet.
    if(seatWeight>.03)for(let i=0;i<count;i++){
      if(i<tails&&row[i]<2)continue;
      contact(goal,3*i,layer[i],false,i);
    }
    return bend;
  }
  // Same compact pressure kernels, blanket strips and pillows used to
  // deform the visible room surfaces in home-contact.js and miki.js.
  function height(x,z,tape){
    if(!loads||!seat||kind!=='sofa'&&kind!=='daybed'&&kind!=='bed')return minY;
    const sofa=kind==='sofa',sill=kind==='daybed';
    let dx=abs(x-(sofa?4.015:sill?-1.883:-5.433));
    const dz=abs(z-(sofa?-1.492:sill?-4.095:-2.313));
    if(sill&&x>-1.924){
      const xx=loads[0]+1.516,zz=loads[1]+4.12;
      const near=1-smooth(.38,.51,sqrt(xx*xx+zz*zz));
      const shift=4.48*loads[2]*near*smooth(1.231,1.512,-loads[0]);
      if(tape){
        // Undo the lateral compression before measuring the rounded edge.
        let original=x;
        for(let j=0;j<6;j++)original=x+shift*smooth(-1.924,-1.712,original);
        dx=abs(original+1.883);
      }else dx+=shift*smooth(-1.924,-1.712-shift,x);
    }
    const ex=dx-(sofa?.2565:sill?.1815:.2165),ez=dz-(sofa?.1865:sill?.237:.355);
    const pillow=1-smooth(-.071,.012,max(ex,ez));
    const blanket=sofa?.020*(1-smooth(.175,.21,abs(z+2.713))):
                  sill?.021*(1-smooth(.22,.261,abs(x+.396))):.015*(1-smooth(.16,.196,abs(x+5.072)));
    let base=minY+blanket,top=sofa?.498:sill?.5285:.545;
    for(let i=0;i<36;i+=4){
      const xx=x-loads[i],zz=z-loads[i+1];
      const q=1-(xx*xx+zz*zz)*loads[i+3];
      if(q>0){
        const dent=loads[i+2]*q*q*q;
        base-=dent*(i===8?.19:1);
        top-=dent*(i===8?1:.72);
      }
    }
    if(tape){
      // A loose ribbon has no weight to sink into the pillow. Follow
      // its crown. Bound the slope past the tangent so a tape can
      // slide onto a pillow without kicking upward in a single step.
      const r=sofa?.046:sill?.05:.063;
      const d2=max(0,ex+r)**2+max(0,ez+r)**2;
      return max(base,top+r-sqrt(r*r+d2));
    }
    return base+pillow*max(0,top-base);
  }
  const overlap=new Float32Array(2*tracks*tailRows);
  // On a roll one length of ribbon can land across the other. Pressure
  // spreads the bottom one. Only lift the top one where they meet.
  function tapeContact(x){
    overlap.fill(0);
    if(abs(roll)<.3)return;
    const span=tracks*tailRows,top=roll>0?0:span,bottom=span-top;
    for(let j=tracks*2;j<span;j+=tracks){
      const a=3*(tails+top+j+1);
      if(x[a+1]>minY+.086)continue;
      let clearance=0;
      for(let k=tracks;k<span;k+=tracks){
        const b=3*(tails+bottom+k+1);
        const dx=x[a]-x[b],dz=x[a+2]-x[b+2];
        const near=smooth(.074,.043,sqrt(dx*dx+dz*dz))*smooth(.059,.016,x[b+1]-minY);
        clearance=max(clearance,near);
      }
      const lift=.006*smooth(.3,.74,abs(roll))*clearance;
      overlap.fill(lift,top+j,top+j+tracks);
    }
  }
  // Tapered capsules include a margin for the low-resolution cage.
  // Detailed vertices use a smaller margin so the original valleys survive.
  // In the reclining pose the outer contour just below the waist
  // is narrower than the thigh. Taper the end of each capsule into
  // that profile, keeping its depth at the front and back.
  function taperHip(x,y,z,t,d2){
    if(t>.27||!draped)return 0;
    const side=x*waistX[0]+y*waistX[1]+z*waistX[2];
    return draped*.020*smooth(.27,.015,t)*smooth(.29,.96,side*side/(d2+1e-9));
  }
  function contact(v,j,id,detail,node,along=0){
    let x=v[j],y=v[j+1],z=v[j+2],pressed=false;
    const outer=id===1,tape=id>=4;
    const clearance=.010;
    const margin=detail?(outer?.019-.005*draped:clearance+.006*(1-bend)-(id===2?.001*draped:0)):
      (outer?.024-.010*draped:tape?.012:.015-.006*draped);
    const settle=(outer||id===2)?.006*draped:0;
    const cap=segments;
    // A section between the two femurs keeps folds out of the narrow
    // gap between the legs, even if a knee passes beyond a right angle.
    const nearHip=z<max(cap[2],cap[10])&&y>min(cap[1],cap[9])-.184;
    if(!tape&&(bend>.01||nearHip)){
      const rx=cap[8]-cap[0],ry=cap[9]-cap[1],rz=cap[10]-cap[2];
      const ex=cap[11]-cap[3],ey=cap[12]-cap[4],ez=cap[13]-cap[5];
      let u=.5,t=0;
      for(let k=0;k<2;k++){
        const a=cap[3]+u*ex,b=cap[4]+u*ey,c=cap[5]+u*ez;
        t=clamp(((x-cap[0]-u*rx)*a+(y-cap[1]-u*ry)*b+(z-cap[2]-u*rz)*c)/(a*a+b*b+c*c+.000001));
        const l=rx+t*ex,m=ry+t*ey,n=rz+t*ez;
        u=clamp(((x-cap[0]-t*cap[3])*l+(y-cap[1]-t*cap[4])*m+(z-cap[2]-t*cap[5])*n)/(l*l+m*m+n*n+.000001));
      }
      const a=x-cap[0]-t*cap[3]-u*(rx+t*ex);
      const b=y-cap[1]-t*cap[4]-u*(ry+t*ey);
      const c=z-cap[2]-t*cap[5]-u*(rz+t*ez);
      // Behind the waistband the legs meet a continuous hip even in
      // a straight stance. Support both layers together
      // so that a turn cannot pull the inner edge through a fold.
      const rear=(1-smooth(.53,.96,bend))*smooth(.36,.09,t)*smooth(.015,.06,-c);
      // During a roll, the back of the hip temporarily takes the
      // load between the two femurs. Keep the layers on the cushion
      // side of this contact until the torso has settled.
      const under=lie>0&&lie<1?smooth(.008,.13,lie)*smooth(1,.82,lie)*
        smooth(.37,.12,t)*smooth(.025,.07,-b)*smooth(.082,.032,abs(x)):0;
      const hipEase=.018*under+rear*(.009*smooth(.025,.38,bend)+(outer?.006:.002));
      const d=a*a+b*b+c*c;
      const size=.074+.005*(1-smooth(.03,.21,t))-.024*smooth(.50,.98,t)+margin+hipEase-
        settle*smooth(.23,.41,t)-taperHip(a,b,c,t,d);
      // Keep the pressed facing and the lower panel on opposite
      // sides of the same thigh envelope in a very narrow crease.
      const pinch=detail&&crowded&&id<=2?crowded*smooth(-.97,-.21,front[node%columns]):0;
      if(d>1e-12&&(pinch>0||d<size*size)){
        const r=sqrt(d);
        const target=outer?mix(max(.110,r),.098,smooth(.80,1,along)):clamp(r,size,.092);
        const to=mix(max(size,r),target,pinch);
        const delta=(to/r-1)*max(bend,rear);
        x+=a*delta;y+=b*delta;z+=c*delta;pressed=true;
      }
    }
    for(let a=0;a<32;a+=8){
      const thigh=a<16;
      if(y>max(cap[a+1],cap[a+7])+.111||y<min(cap[a+1],cap[a+7])-.111)continue;
      let u=x-cap[a],w=y-cap[a+1],h=z-cap[a+2];
      const t=clamp((u*cap[a+3]+w*cap[a+4]+h*cap[a+5])*cap[a+6]);
      u-=t*cap[a+3];w-=t*cap[a+4];h-=t*cap[a+5];
      const len=u*u+w*w+h*h;
      const radius=(thigh?.074+.005*(1-smooth(.03,.21,t))-.024*smooth(.50,.98,t)-
                    settle*smooth(.23,.41,t)-(tape?0:taperHip(u,w,h,t,len)):
                    .051+.006*smooth(.05,.26,t)-.029*smooth(.38,1,t))+margin;
      if(len>=radius*radius||len<1e-12)continue;
      const push=radius/sqrt(len)-1;
      x+=u*push;y+=w*push;z+=h*push;
      pressed=true;
    }
    // The flounce rolls over the yoke before the thigh takes over.
    // A rounded rectangular section matches the soft hip line at the
    // back. A pair of thigh spheres leaves the centre unsupported.
    if(outer&&draped>0){
      const u=x-pelvis[0],w=y-pelvis[1],h=z-pelvis[2];
      const up=u*waistY[0]+w*waistY[1]+h*waistY[2];
      const back=-(u*waistZ[0]+w*waistZ[1]+h*waistZ[2]);
      if(up>-.026&&up<.116&&back>.023){
        const taper=smooth(.024,.093,up),pad=detail?0:.004;
        const side=u*waistX[0]+w*waistX[1]+h*waistX[2];
        const ax=side/(.113-.028*taper+pad),az=back/(.093-.018*taper+pad);
        const r=ax*ax*ax*ax+az*az*az*az;
        if(r<1){
          const weight=draped*smooth(-.026,.006,up)*smooth(.116,.071,up)*smooth(.023,.054,back);
          const d=(1/sqrt(sqrt(r))-1)*weight;
          x+=d*(u-up*waistY[0]);y+=d*(w-up*waistY[1]);z+=d*(h-up*waistY[2]);pressed=true;
        }
      }
    }
    if(!detail&&seat&&seatWeight>.03&&!tape&&v[j+1]<minY+.067){
      // Below a loaded thigh, the cushion bears the weight. A sphere
      // projection alone would push the trapped folds to either side
      // as the centre of the thigh crosses the edge of the cloth.
      const load=underLoad*smooth(-.43,-.84,normal[3*node+1])*smooth(minY+.042,minY+.017,v[j+1]);
      x=mix(x,v[j],load);y=mix(y,v[j+1],load);z=mix(z,v[j+2],load);
    }
    if(seat&&(seatWeight>.03||tape&&seat.id==='desk')&&(y<maxY||tape)){
      const X=actor[0]*x+actor[8]*z+actor[12],Z=actor[2]*x+actor[10]*z+actor[14];
      const u=X-seat.x,w=Z-seat.z;
      let spacing=tape?(detail?.0018:.005):detail?(outer?.004+.003*lie:.008+.002*lie):(outer?.010:.018);
      let fx=0,fz=0,inset=1,rim=.04,pad=minY;
      if(kind==='chair'){
        const forward=u*chairX+w*chairZ,across=u*chairZ-w*chairX;
        const desk=seat.id==='desk';
        const along=forward+(desk?.081:.069);
        const dw=chairPad[0]-abs(across),df=chairPad[1]-abs(along);
        inset=min(dw,df);
        rim=chairPad[2];
        const bolster=desk?smooth(.169,.206,abs(across)):0;
        pad+=desk?.011+chairPad[3]*bolster:.003;
        if(id===2&&detail)spacing-=.003*bolster;
        if(tape&&y<pad+0.012){
          // A hanging tape slides down the side of the frame. The
          // back posts leave room for the tip on their outer sides.
          // Round off the transition from one face to the next so
          // tension does not reverse abruptly at a padded corner.
          const a=abs(across)/(desk?.28:.25),b=abs(along)/(desk?.275:.238);
          const corner=desk?max(0,0.4-abs(a-b)):0;
          const radius=max(a,b)+corner*corner/1.6;
          const move=max(0,1/max(.6,radius)-1)*smooth(pad+0.012,pad-(desk?.022:.032),y);
          fx+=(chairZ*across+chairX*along)*move;
          fz+=(chairZ*along-chairX*across)*move;
          inset=y<pad-rim?-1:min(dw-abs(across)*move,df-abs(along)*move);
        }
        if(tape&&forward<-.245&&y>minY+0.012){
          const upright=(1-smooth(.158,.239,abs(across)))*smooth(minY+0.012,minY+.119,y);
          fx+=chairX*(-.245-forward)*upright;fz+=chairZ*(-.245-forward)*upright;
        }
      }else if(kind==='sofa'){
        inset=min(X-3.667,-1.224-Z,Z+3.526);
        rim=.078;
        if(tape)fx=min(0,4.265-X);
      }else if(kind==='daybed'){
        inset=-3.8115-Z;
        rim=.051;
        if(tape){fz=max(0,-4.363-Z);fx=max(0,-1.874-X)}
      }
      if(inset>-.14&&y<maxY){
        if(kind!=='chair')pad=height(X+fx,Z+fz,tape);
        // Rounded rims with a continuous extension below the tangent.
        // A sharp inside/outside test catches free hems as they slide.
        const d=max(0,rim-inset-spacing);
        const extra=tape&&detail?overlap[node-tails]:0;
        const surface=pad+spacing+extra-d*d*(.52+.14*d/rim)/rim;
        if(tape&&detail&&lie>0){
          // Tape flattens between the skirt and a loaded cushion.
          // Release that pressure as the back rotates toward the ceiling.
          const gap=max(0,y-surface);
          const press=lie*(1-smooth(.18,.66,-tilt))*smooth(.09,.026,gap)*smooth(.28,.17,abs(x));
          y-=max(press,supine*smooth(.18,.035,gap)*smooth(.31,.16,abs(x)))*
            min(gap,.035)*smooth(0,2,row[node]);
        }
        if(y<surface){y=surface;pressed=true}
      }
      // Introduce a hanging tape gradually while lowering onto a seat.
      if(tape&&seatWeight<.158){
        const engage=seat.id==='desk'?smooth(-.064,.158,seatWeight):smooth(.03,.158,seatWeight);
        fx*=engage;fz*=engage;y=mix(v[j+1],y,engage);
      }
      x+=actor[0]*fx+actor[2]*fz;
      z+=actor[8]*fx+actor[10]*fz;
    }
    v[j]=x;v[j+1]=y;v[j+2]=z;
    return pressed;
  }
  // Soft ambient shadow under the actual opening. Project one half
  // of the free hem onto each thigh, even when the knees separate.
  const shade=new Float32Array(8);
  function occlusion(x){
    tapeContact(x);
    for(let i=0;i<tails;i++){
      pattern.flat[i]=lie*smooth(minY+.085,minY+.021,x[3*i+1])*smooth(3,10,row[i]);
    }
    for(let j=0;j<2;j++){
      const a=8*j,k=j*4,inv=sqrt(segments[a+6]);
      const ax=segments[a+3]*inv,ay=segments[a+4]*inv,az=segments[a+5]*inv;
      let total=0,weight=0;
      for(let q=0;q<columns;q++){
        const i=(tails-columns+q)*3,w=max(0,(j?1:-1)*around[q]);
        total+=w*(ax*x[i]+ay*x[i+1]+az*x[i+2]);
        weight+=w;
      }
      shade[k]=ax;shade[k+1]=ay;shade[k+2]=az;
      shade[k+3]=total/weight;
    }
  }
  return {prepare,goal,normal,contact,shade,occlusion,restPose,unchanged,chairFrame,chairPad,get draped(){return draped}};
};
