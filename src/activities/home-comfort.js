'use strict';
// Quiet things on the couch. The headband and ear pads share an origin
// between the ears, the loose cushion has its origin at the centre seam.
(()=>{
  const {sin,cos,PI,mix,clamp,unit,material:M,rotation}=Apt;
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const w=(t,a,b)=>smooth((t-a)/(b-a));
  const wave=(t,a,b,c,d)=>w(t,a,b)*(1-w(t,c,d));
  // Rim is half the separation of the two outside touch surfaces. The
  // relaxed arch fits in her hands, with a little spring travel to clear
  // the sides of her hair before the pads settle just over the ears.
  Apt.earCenter=[0,1.407,-.005];
  Apt.headsetAt=life=>{
    const leaving=life.phase==='finish';
    const t=leaving?4.42-life.age:life.age;
    const wear=w(t,1.18,3.21);
    const hold=wave(t,0,1.04,3.41,4.39);
    const adjust=leaving?0:wave((t-10)%25.2,.15,1.46,2.95,4.15);
    const spread=w(wear,.045,.651);
    const rim=.103+.040*spread+.016*wave(wear,.32,.731,.819,1);
    return {t,wear,hold,adjust,rim};
  };
  Apt.showHeadset=(model,life,show)=>{
    const {rim}=Apt.headsetAt(life);
    const m=model.slice();
    for(let n=0;n<3;n++)m[n]*=(rim-.015)/.128;
    show('headband',m);
    for(const side of [-1,1]){
      const cup=model.slice();
      for(let i=0;i<3;i++)cup[12+i]+=side*rim*cup[i];
      show(side===1?'cupLeft':'cupRight',cup);
    }
  };
  // The near hand catches the upper seam and slides the cushion within
  // reach. Only then does the other arm leave her lap to take its weight.
  // Reverse the contacts on the way down, without a second squeeze.
  const resting=[3.757,.573,-2.55],yaw=-.67,pitch=-.117;
  Apt.hugDuration=4.86;
  Apt.hugAt=(life,moment=life.moment)=>{
    const out=life.phase==='finish';
    const u=out?5.32-life.age*(5.32/Apt.hugDuration):life.age,t=u-.82;
    const reach=wave(u,0,1.187,2.38,3.9);
    const pull=w(u,1.3,2.382),hook=w(u,1.368,2.268);
    const draw=w(t,1.3,3.11),lift=w(t,1.71,2.92);
    const look=wave(u,-.12,.54,out?3.74:3.13,out?4.63:3.98);
    const cradle=w(t,2.04,3.39),rest=w(t,2.85,3.91);
    const hug=out?0:wave(t,2.48,3.01,3.12,3.88);
    const {breath,joy,alert,lean}=moment;
    const f=(life.age+life.gestureStart+2.5)%24.6;
    const adjust=wave(f,11.54,12.87,14.07,16.56)*rest;
    const squeeze=(.225+.104*breath+.49*joy+.28*alert)*rest+.46*adjust+.52*hug;
    const shift=rest*(.074*sin(life.seconds*.44)+lean+.127*adjust);
    // She settles back a beat after her forearms come to rest. A small
    // shift in support carries the cover with her lower ribs.
    const sink=w(t,2.86,4.4);
    const slouch=sink*(-.175+.042*adjust+.019*alert+.014*breath);
    const cant=sink*(.071-.064*adjust+.039*sin(life.seconds*.249));
    return {t,reach,pull,hook,draw,lift,look,cradle,rest,hug,adjust,squeeze,shift,slouch,cant,
      bend:.308*reach+.178*draw-.118*rest+.012*breath,
      bank:.56*reach+.089*reach*(1-pull)+.036*draw+.28*shift,
      turn:-.036*reach-.088*draw-.057*adjust-.069*(1-pull)*reach,
      watch:w(t,1.23,2.89),
      near:w(u,.063,1.292),far:w(t,.572,1.749)};
  };
  Apt.pillowIdle=()=>{
    const [x,y,z]=resting;
    const m=Apt.times(rotation(-PI/2+yaw,x,z),Apt.pitch(pitch));
    m[13]=y;for(let i=8;i<11;i++)m[i]*=.756;
    return m;
  };
  Apt.comfortHands=({life,headFrame,item,k,arm,arms,blend,angles,lerp,localPoint,hugging})=>{
    const {add,transform}=Apt;
    if(life.scene.pose==='listen'){
      const {wear,hold,adjust,rim}=Apt.headsetAt(life);
      const {axis,point}=headFrame();
      const edge=point(Apt.earCenter);
      const center=lerp([0,.156,.235],edge,wear);
      // Lift from a tilted position just above the lap. Clear the fringe
      // with the crown first, then bring both pads in towards the ears.
      center[1]+=.107*sin(PI*wear);center[2]+=.118*sin(PI*wear);
      const r=blend(angles(0,-.049),axis,wear);
      const headset=item('headset',center,r,k);
      for(const s of [-1,1]){
        const amount=Math.max(hold,s>0?adjust:0);
        const a=.18+1.85*wear;
        const dial=Apt.times(r,Apt.pitch(-a)),dir=[-s*.112,0,1],across=[0,1,0];
        const wrist=[s*(rim+.029),0,-.073];
        // Open outwards first on release, then let the arm drop to the lap.
        const clear=.034*(1-Math.exp(-12*(1-amount)))+.023*sin(PI*amount);
        const point=headset(add(transform(Apt.pitch(-a),wrist,0),[s*clear,0,0]));
        const pole=[s*.89,-.94,.91*wear-.3];
        arm(s,point,transform(dial,dir,0),pole,0,0,amount);
        const hand=arms.get(s);
        hand.across=transform(dial,across,0);
        if(amount>0)hand.cup={r:dial,wrist,dir,across,close:amount,cup:true,input:{kind:'earpiece',rim}};
      }
    }else{
      const {t,draw,lift,rest,near,far,shift,squeeze,adjust,pull,hook,slouch,cant}=hugging;
      const roll=sin(PI*draw),arc=sin(PI*lift),slide=sin(PI*pull);
      const seat=lerp(localPoint(...resting),localPoint(3.675,.569,-2.257),pull);
      let center=lerp(seat,[-.006,.226,.187],draw);
      center[1]+=.012*slide;center[2]+=.014*slide;
      // Rock on a corner, skim the skirt, then relax the cushion onto
      // both thighs. The torso settles slightly after the hands.
      center[0]+=.021*roll-.021*adjust-.026*shift;
      center[1]+=.056*roll+.026*arc+.013*squeeze-.003*rest;
      center[2]+=.047*roll+.019*arc+.025*draw-.028*rest-.007*squeeze;
      const posture=angles(0,slouch,cant),pivot=[0,.06,.168];
      center=add(pivot,transform(posture,Apt.sub(center,pivot),0));
      const r=Apt.times(posture,angles(yaw*(1-draw)+.129*roll-.094*rest+.22*shift,
        pitch*(1-draw)-.19*roll-.216*rest-.031*lift-.039*squeeze,-.24*roll-.193*draw+.47*shift-.112*slide));
      const cushion=item('pillow',center,r,1);
      const m=life.props.at(-1).model;
      for(let i=8;i<11;i++)m[i]*=.756-.059*draw-.095*squeeze;
      for(const s of [-1,1]){
        const right=s<0,touch=right?near:far;
        const close=right?w(t,2.32,3.47):w(t,2.64,3.75);
        const edge=right?lerp([.083,.168,-.008],[-.172,.046,.009],hook):[.179,-.024,.025];
        if(right){edge[1]+=.053*sin(PI*hook);edge[2]+=.009*sin(PI*hook)}
        const wrist=lerp(edge,right?[.011,.047,.088]:[-.008,-.071,.095],close);
        wrist[0]+=s*(.022*(1-touch)-.017*squeeze);
        wrist[1]+=right?.019*adjust:-.006*adjust;
        wrist[2]+=.035*sin(PI*close)-.018*squeeze-(right?.006:0)*rest;
        const dir=lerp(right?lerp([-.315,-.863,.644],[.463,-.345,.836],hook):[-.503,-.36,.615],
          right?[1,.157,-.181-.074*rest]:[-1,.095,-.104],close);
        const across=right?lerp([.957,.124,.062],[.015,1,-.067],hook):[.015,1,-.085+.214*close];
        const guide=right?lerp([-.411,.239,-.11],cushion([-.198,.004-.042*rest,.075]),w(t,1.701,3.354)):
          lerp([.197,.204,.091],cushion([.195,-.008,.076]),w(t,2.528,3.751));
        const pole=right?[-.64,-.93,-.55]:[.71,-.96,.47];
        arm(s,cushion(wrist),transform(r,dir,0),pole,0,.366+.05*squeeze+.168*(1-close)+
          (right?.181*(1-hook):0),touch);
        const hand=arms.get(s);
        hand.across=transform(r,across,0);
        hand.guide={point:guide,amount:w(touch,.14,.96)};
      }
    }
  };

  // Measure the two sleeves and palms in pillow space, after wrist IK.
  // The same field moves the cover, piping and embroidery in every pass.
  Apt.embrace=(life,hero,limbs,joint)=>{
    const pillow=life.props.find(p=>p.id==='pillow');
    if(!pillow)return;
    const world=rotation(hero.yaw,hero.x,hero.z),m=pillow.model;
    const contacts=life.embrace??=new Float32Array(49);
    let n=0;
    for(const l of limbs)for(const i of [l.arm,l.fore,l.hand,l.finger,l.tips[1][2],l.tips[0][2],l.tips[3][2],l.thumbs[2]]){
      const point=Apt.transform(world,joint(i));
      for(const j of [0,4,8]){
        const axis=m.subarray(j,j+3);
        contacts[n++]=Apt.dot(Apt.sub(point,m.subarray(12,15)),axis)/Math.hypot(...axis);
      }
    }
    contacts[48]=Math.hypot(m[8],m[9],m[10]);
  };
  // Keep this deformation local to one small dynamic vertex buffer. One
  // evaluation per pose also covers the seams in all the reflection passes.
  Apt.pillowMesh=(b,gl)=>{
    const base=new Float32Array(b.data),pose=base.slice(),vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.bufferData(gl.ARRAY_BUFFER,pose,gl.DYNAMIC_DRAW);
    [3,3,3,1].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,12*i)});
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(b.indices),gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const count=b.indices.length,faces=b.faces;
    let current=null;
    const stamp=new Float32Array(49);
    // Stitch the thread into the individual cover triangles. Thin raised
    // embroidery should not disappear under the fabric when it wrinkles.
    const thread=[];
    for(let k=b.stitches;k<base.length;k+=10){
      const u=20+20*base[k]/(.159*.96),v=18+18*base[k+1]/(.146*.965);
      const x=Math.floor(u),y=Math.floor(v),f=u-x,g=v-y;
      const a=faces[1]+(y*41+x)*10+2,z=a+420;
      const side=f>g?a+10:a+410;
      const p=1-Math.max(f,g),q=Math.abs(f-g),r=Math.min(f,g);
      const height=Math.max(.0004,base[k+2]-(p*base[a]+q*base[side]+r*base[z]));
      thread.push([k+2,a,side,z,p,q,r,height]);
    }
    // Sleeves can wrap around the piping, so solve the width first.
    // Two depth maps then press into opposite faces of the filling.
    // The contact grid moves the embroidered stars with the cover.
    const rows=41,cols=45,halfX=22,halfY=20,step=.008;
    const cells=rows*cols,front=new Float32Array(cells),back=new Float32Array(cells);
    const left=new Float32Array(rows),right=new Float32Array(rows),top=new Float32Array(cols);
    const lateral=new Float32Array(cells),vertical=new Float32Array(cells);
    const spheres=new Float32Array(4*78);
    function squash(arm){
      const depth=arm[48];
      front.fill(.12);back.fill(.12);left.fill(0);right.fill(0);top.fill(0);
      let count=0;
      for(const start of [0,24])for(let j=0;j<4;j++){
        const a=start+j*3,n=j<2?12:4;
        for(let u=0;u<=n;u++){
          const f=u/n;
          const x=mix(arm[a],arm[a+3],f),y=mix(arm[a+1],arm[a+4],f),z=mix(arm[a+2],arm[a+5],f);
          const r=j===0?.043+.012*sin(f*PI):j===1?.04+.004*f:j===2?.021-.004*f:.015-.004*f;
          spheres[count++]=x;spheres[count++]=y;spheres[count++]=z;spheres[count++]=r;
          // A wide roll where the upper arm meets the side, a small
          // local gather where the fingers pinch the seam.
          if(y>.071&&y<.21&&Math.abs(z)<.082){
            // The upper cord gives beneath the heel of the first palm.
            const load=clamp(.147+r-y,0,.056)*w(y,.072,.126)*(1-w(Math.abs(z),.011,.082));
            if(load>0)for(let i=0;i<cols;i++){
              const h=((i-halfX)*step-x)/(.036+.76*r);
              top[i]=Math.max(top[i],load*Math.exp(-h*h));
            }
          }
          const side=x<0?left:right,d=Math.abs(x);
          if(d<.08||d>.22)continue;
          const hold=w(d,.08,.136)*(1-w(Math.abs(z)/r,.4,1.83));
          const pinch=hold*clamp(.16+r-d,0,.054);
          if(pinch<=0)continue;
          for(let row=0;row<rows;row++){
            const h=((row-halfY)*step-y)/(.028+r);
            side[row]=Math.max(side[row],pinch*Math.exp(-h*h));
          }
        }
      }
      // A fingertip is narrower than the forearm, and the thumb
      // rests above the edge of the palm when her hand turns inward.
      for(const start of [0,24])for(const k of [15,18,21]){
        for(let i=0;i<3;i++)spheres[count++]=arm[start+k+i];
        spheres[count++]=k===21?.013:.011;
      }
      for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
        const x=(col-halfX)*step;
        lateral[row*cols+col]=x-x*Math.abs(x)*(x<0?left:right)[row]/.0256;
        const y=(row-halfY)*step;
        vertical[row*cols+col]=y-top[col]*w(y,.022,.154);
      }
      // Use a softly rounded section to keep the cloth just under
      // the glove. Small depressions build gradually as the palm closes.
      for(let j=0;j<count;j+=4){
        const x=spheres[j],y=spheres[j+1],z=spheres[j+2],r=spheres[j+3];
        if(Math.abs(z)>.138||Math.abs(x)>.23)continue;
        const lo=Math.max(0,Math.floor((y-r*2.8)/step+halfY)),hi=Math.min(rows-1,Math.ceil((y+r*2.8+.056)/step+halfY));
        const frontBias=.078*(1-w(z,-.039,.001)),rearBias=.078*w(z,-.001,.039);
        for(let row=lo;row<=hi;row++){
          for(let i=row*cols;i<(row+1)*cols;i++){
            const h=vertical[i]-y,dx=lateral[i]-x,dist=h*h+dx*dx;
            if(dist>7*r*r)continue;
            const q=dist/(r*r);
            const stop=Math.abs(z)+r*(-1+.428*q+.03*q*q);
            front[i]=Math.min(front[i],Math.max(stop+frontBias,.006));
            back[i]=Math.min(back[i],Math.max(stop+rearBias,.006));
          }
        }
      }
      for(let i=0;i<pose.length;i+=10){
        const u=halfX+base[i]/step,v=halfY+base[i+1]/step;
        const ix=Math.floor(u),iy=Math.floor(v),a=ix+iy*cols,b=a+cols;
        const field=base[i+2]>0?front:back;
        const d=mix(mix(field[a],field[a+1],u-ix),mix(field[b],field[b+1],u-ix),v-iy);
        const x=mix(mix(lateral[a],lateral[a+1],u-ix),mix(lateral[b],lateral[b+1],u-ix),v-iy);
        const z=base[i+2],r=Math.abs(z)*depth;
        const amount=clamp(.5+(r-d)/.041);
        const push=Math.min(r*.77,(r-d)*amount+.0205*amount*(1-amount));
        pose[i]=x;
        pose[i+1]=mix(mix(vertical[a],vertical[a+1],u-ix),mix(vertical[b],vertical[b+1],u-ix),v-iy);
        pose[i+2]=z-Math.sign(z)*push/depth;
        const fold=push+.31*Math.abs(base[i]-x);
        for(let j=6;j<9;j++)pose[i+j]=base[i+j]*(1-Math.min(.25,fold*4));
      }
      for(const [k,a,u,z,p,q,r,h] of thread)pose[k]=p*pose[a]+q*pose[u]+r*pose[z]+h;
      // Recover the two surface tangents directly on the cover grids.
      for(const start of faces)for(let j=0;j<=36;j++)for(let i=0;i<=40;i++){
        const k=start+(j*41+i)*10;
        const l=i===0?k:k-10,r=i===40?k:k+10;
        const low=j===0?k:k-410,hi=j===36?k:k+410;
        const ax=pose[r]-pose[l],ay=pose[r+1]-pose[l+1],az=pose[r+2]-pose[l+2];
        const bx=pose[hi]-pose[low],by=pose[hi+1]-pose[low+1],bz=pose[hi+2]-pose[low+2];
        const sign=base[k+2]>0?1:-1;
        const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
        const inv=sign/Math.max(1e-10,Math.sqrt(nx*nx+ny*ny+nz*nz));
        pose[k+3]=inv*nx;pose[k+4]=inv*ny;pose[k+5]=inv*nz;
      }
    }
    return arm=>{
      if(arm?(!current||stamp.some((v,i)=>Math.abs(v-arm[i])>.00021)):current){
        if(arm){squash(arm);stamp.set(arm)}
        else pose.set(base);
        current=arm;
        gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
        gl.bufferSubData(gl.ARRAY_BUFFER,0,pose);
      }
      gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
    };
  };
  Apt.softThings=build=>{
    const shell=0x263048,pad=0x242231,trim=0xd6ae71,cyan=0x7fd6cc;
    // The cups and their hinge hardware remain rigid. Only the bridge
    // flexes as the hands spread the two earpieces apart.
    build('headband',b=>{
      function arc(rx,ry,h,z,thick,tint,width){
        for(const s of [1,-1]){
          b.grid(48,3,tint,M.plush,(u,v)=>{
            const a=PI*u,x=cos(a),y=sin(a);
            return [[(rx+s*thick)*x,h+(ry+s*thick)*y,z+width*(v-.5)],unit([s*x,s*y,0])];
          });
          b.grid(48,2,tint,M.plush,(u,v)=>{
            const a=PI*u,k=thick*(2*v-1);
            return [[(rx+k)*cos(a),h+(ry+k)*sin(a),z+s*width*.5],[0,0,s]];
          });
        }
      }
      arc(.128,.134,.066,0,.0049,shell,.029);
      arc(.122,.128,.066,0,.0046,pad,.025);
      for(const z of [-.014,.014])arc(.132,.138,.066,z,.00097,trim,.002);
    });
    for(const s of [-1,1])build(s>0?'cupLeft':'cupRight',b=>{
      // Origin is the outer face, where the fingertips come to rest.
      const ring=(a,d,r,c,m=M.metal)=>b.rod([-s*a,0,0],[-s*d,0,0],r,c,m,40);
      // Recess the driver inside a soft oval pad. The centre stays open
      // for the ear rather than pressing a solid disk into the temple.
      ring(.035,.029,.030,0x151521,M.linen);
      b.grid(40,14,pad,M.plush,(u,v)=>{
        const a=2*PI*u,q=2*PI*v,h=cos(q),depth=sin(q);
        return [[-s*(.034+.0128*depth),(.041+.011*h)*cos(a),(.034+.010*h)*sin(a)],
          unit([-s*depth,.88*h*cos(a),h*sin(a)])];
      });
      ring(.03,.019,.0445,shell);
      ring(.019,.017,.0448,trim);
      ring(.017,.007,.0439,shell);
      ring(.007,.003,.041,0x41465c);
      ring(.003,.0016,.0397,trim);
      ring(.0016,0,.0387,shell);
      b.box(-s*.015,.063,0,.015,.023,.032,shell,M.metal,.004);
      b.box(-s*.015,.056,0,.016,.002,.031,trim,M.metal,.0009);
      for(const side of [-1,1]){
        const z=side*.044;
        b.rod([-s*.015,.053,side*.008],[-s*.017,.026,z*.84],.0028,trim,M.metal,10);
        b.rod([-s*.017,.026,z*.84],[-s*.017,.002,z],.0027,trim,M.metal,10);
        b.ball(-s*.017,.002,z,.0048,.0048,.0026,trim,M.metal,12);
      }
      for(let i=-2;i<3;i++){
        const y=.008-.0022*Math.abs(i);
        b.rod([s*.0002,-y,.0045*i],[s*.0002,y,.0045*i],.00112,cyan,M.ceramic,8);
      }
      b.ball(-s*.011,-.037,.023,.003,.002,.00165,cyan,M.indicator,10);
    });
    build('pillow',b=>{
      // Slightly flared ears with the rolled edge and embroidery in
      // the undeformed coordinates of the cover.
      const sage=0x61918e,trim=0xe9d6ad;
      function shape(u,v,s){
        const x=u*.159*(.96+.048*v**8),y=v*.146*(.965+.045*u**8);
        const bulk=Math.max(0,(1-u*u)*(1-v*v))**.38;
        const channels=s<0?0:.012*Math.exp(-((v+(u>0?-.18:.26))**2)*18)*Math.abs(u);
        const pleat=.0037*cos(v*22+u*8)*u**6+.005*sin(21*u+3*v)*v**8;
        return [x,y,s*(.009+(.104-channels+pleat)*bulk)];
      }
      b.faces=[];
      for(const side of [-1,1]){
        b.faces.push(b.data.length);
        b.grid(40,36,sage,M.linen,(a,d)=>{
          const u=2*a-1,v=2*d-1;
          const dx=Apt.sub(shape(u+.002,v,side),shape(u-.002,v,side));
          const dy=Apt.sub(shape(u,v+.002,side),shape(u,v-.002,side));
          return [shape(u,v,side),unit(Apt.mul(Apt.cross(dx,dy),side))];
        });
        for(const edge of [0,1]){
          const rim=(u,d)=>edge?shape(u,side,d):shape(side,u,d);
          b.grid(32,1,0x396568,M.linen,(u,d)=>[rim(2*u-1,2*d-1),edge?[0,side,0]:[side,0,0]]);
          for(let j=0;j<24;j++){
            b.rod(rim(j/12-1,0),rim((j+1)/12-1,0),.0038,trim,M.linen,7);
          }
        }
      }
      b.stitches=b.data.length;
      function embroidery(x,y,r){
        for(let j=0;j<8;j++){
          const end=i=>{
            const a=i*PI/4,u=x+r*sin(a)*(i%2?.31:1),v=y+r*cos(a)*(i%2?.31:1);
            const p=shape(u,v,1);p[2]+=.0013;return p;
          };
          const a=end(j),d=end(j+1);
          const mid=a.map((v,k)=>(v+d[k])*.5);
          b.rod(a,mid,.00171,trim,M.linen,6,.00171,false);
          b.rod(mid,d,.00171,trim,M.linen,6,.00171,false);
        }
      }
      for(const [x,y,r] of [[-.56,.47,.13],[.4,.65,.089],[.65,-.47,.103],[-.35,-.57,.077],[.02,.35,.12]])
        embroidery(x,y,r);
    });
  };
})();
