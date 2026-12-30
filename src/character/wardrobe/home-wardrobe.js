'use strict';
// Separate cuts for the companion. The release mesh, skin weights and motion
// palette stay untouched. All measurements below are in the GLB's bind space.
(()=>{
  const {PI,tau,sin,cos,add,sub,mul,dot,cross,unit,mix,clamp,rgb,transform}=Apt;
  const {abs,max,min,sqrt,hypot}=Math;
  const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
  const lerp=(a,b,t)=>a.map((x,k)=>mix(x,b[k],t));
  const tint=(c,t)=>rgb(c).map(v=>v*t);
  const fade=(a,b,t)=>lerp(rgb(a),rgb(b),t);
  const weight=(a,b,t)=>[a,1-t,b,t];
  const mat={fleece:0,rib:1,sky:2,snow:3,pearl:4,hair:5,knit:6,cord:7,sock:8,raglan:9,
    joggers:10,flannel:11,wool:12,sole:13};
  function profile(rows,y){
    let i=0;
    while(i<rows.length-2&&y>rows[i+1][0])i++;
    const a=rows[i],b=rows[i+1],t=clamp((y-a[0])/(b[0]-a[0]));
    const p=rows[max(0,i-1)],q=rows[min(rows.length-1,i+2)];
    return a.slice(1).map((v,k)=>{
      const j=k+1,dy=b[0]-a[0],u=(b[j]-p[j])*dy/(b[0]-p[0]),w=(q[j]-v)*dy/(q[0]-a[0]);
      return mix(v,b[j],t*t*(3-2*t))+t*(1-t)*(u*(1-t)-w*t);
    });
  }

  // A sleeve can rotate through nearly 180 degrees. Extra frames interpolated
  // around the actual joint centre retain the volume that a matrix blend loses
  // at the crook of an elbow or the outside of a bent knee.
  class Tailor {
    constructor(order,slot,gl){
      this.gl=gl;
      this.slot=slot;
      this.bind=[];
      for(const [i,,...p] of order)this.bind[i/16]=p;
      this.frames=new Float32Array(16*(order.length+128));
      this.guides=[];
      this.xyz=[];this.links=[];this.weights=[];this.paint=[];this.faces=[];
      this.edges=[];this.zones={};this.start=0;
    }
    pivot(name){return this.bind[this.slot(name)]}
    bend(a,b,p,steps=8){
      const from=this.slot(a),to=this.slot(b),center=this.pivot(p);
      const ids=[from];
      for(let j=1;j<steps;j++){
        const i=this.bind.length+this.guides.length;
        ids.push(i);
        this.guides.push({from:16*from,to:16*to,dst:16*i,center,t:j/steps});
      }
      ids.push(to);
      return x=>{
        const u=clamp(x)*steps,i=min(steps-1,Math.floor(u));
        return weight(ids[i],ids[i+1],u-i);
      };
    }
    grid(nx,ny,color,kind,fn,wrap=false){
      const first=this.xyz.length/3;
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
        const [p,w,uv,c=color,detail=0]=fn(i/nx,j/ny,i,j);
        const a=typeof w==='number'?[w,1]:w;
        this.xyz.push(...p);
        this.links.push(16*a[0],16*(a[2]||0),16*(a[4]||0),16*(a[6]||0));
        this.weights.push(a[1],a[3]||0,a[5]||0,a[7]||0);
        this.paint.push(...rgb(c).map(v=>((max(0,v)+.055)/1.055)**2.4),...uv,-1,kind,detail);
        const k=first+j*(nx+1)+i;
        if(i&&j)this.faces.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1);
        if(wrap&&i===nx)this.edges.push(6*(k-nx),6*k);
      }
    }
    // A curved strip of piping, or an individual lock of hair. Parallel
    // transport avoids the half-turn of a Frenet frame at an inflection.
    cord(path,radius,color,kind,bind,segments=16,sides=8,flat=1){
      const points=Array.from({length:segments+1},(_,j)=>path(j/segments));
      let first,second,s=0;
      this.grid(sides,segments,color,kind,(u,v,i,j)=>{
        if(!i){
          const t=unit(sub(points[min(j+1,segments)],points[max(0,j-1)]));
          if(!first)first=abs(t[2])>.9?[0,1,0]:[0,0,1];
          second=unit(cross(t,first));first=cross(second,t);
          if(j)s+=hypot(...sub(points[j],points[j-1]));
        }
        const r=typeof radius==='number'?radius:radius(v);
        const p=add(points[j],add(mul(first,r*flat*cos(tau*u)),mul(second,r*sin(tau*u))));
        const hair=kind===mat.hair;
        const c=typeof color==='function'?color(u,v):color;
        return [p,typeof bind==='function'?bind(points[j],v):bind,hair?[u,v]:[u*.018,s],c,r];
      },true);
    }
    bead(center,size,color,kind,bind,n=12,angle=0){
      this.grid(n,n/2,color,kind,(u,v)=>{
        const a=tau*u,b=PI*(v-.5)*.9999;
        const x=size[0]*sin(a)*cos(b),z=size[2]*cos(a)*cos(b);
        const p=add(center,[cos(angle)*x+sin(angle)*z,size[1]*sin(b),cos(angle)*z-sin(angle)*x]);
        return [p,bind,[u*.03,v*.024]];
      },true);
    }
    mark(name){
      this.zones[name]=[this.start,this.xyz.length/3];
      this.start=this.xyz.length/3;
    }
    finish(){
      const {gl}=this;
      this.xyz=Float32Array.from(this.xyz);
      this.links=Uint16Array.from(this.links);
      this.weights=Float32Array.from(this.weights);
      this.edges=Uint32Array.from(this.edges);
      this.faces=Uint16Array.from(this.faces);
      this.paint=Float32Array.from(this.paint);
      this.surface=new Float32Array(this.xyz.length*2);
      if(!gl)return this;
      const vao=gl.createVertexArray(),stream=gl.createBuffer();
      gl.bindVertexArray(vao);
      function attr(i,n,stride,offset){
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,offset*4);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,stream);
      gl.bufferData(gl.ARRAY_BUFFER,this.surface.byteLength,gl.DYNAMIC_DRAW);
      attr(0,3,6,0);attr(1,3,6,3);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,this.paint,gl.STATIC_DRAW);
      attr(2,3,8,0);attr(3,2,8,3);attr(4,3,8,5);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,this.faces,gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      this.piece={vao,id:10,index:{count:this.faces.length,componentType:gl.UNSIGNED_SHORT}};
      this.stream=stream;
      return this;
    }
    pose(frame,hero,actor,dt){
      const m=this.frames;
      m.set(frame);
      let last=-1,X,Y,Z,angle;
      for(const {from:a,to:b,dst:d,center:[x,y,z],t} of this.guides){
        // Constant angular increments around the relative rotation axis.
        // A normalised linear blend would concentrate most of a deep knee
        // bend into one or two rows of cloth. The pivot never translates.
        if(last!==b){
          let c=-1;
          X=Y=Z=0;last=b;
          for(let j=0;j<12;j+=4){
            const u=m[a+j],v=m[a+j+1],w=m[a+j+2],i=m[b+j],k=m[b+j+1],l=m[b+j+2];
            X+=v*l-w*k;Y+=w*i-u*l;Z+=u*k-v*i;c+=u*i+v*k+w*l;
          }
          const q=hypot(X,Y,Z);
          angle=Math.atan2(q,c);
          if(q>.000001){X/=q;Y/=q;Z/=q}
          else {X=m[a];Y=m[a+1];Z=m[a+2]}
        }
        const cs=cos(t*angle),sn=sin(t*angle);
        for(let j=0;j<12;j+=4){
          const u=m[a+j],v=m[a+j+1],w=m[a+j+2],q=(u*X+v*Y+w*Z)*(1-cs);
          m[d+j]=cs*u+sn*(Y*w-Z*v)+X*q;
          m[d+j+1]=cs*v+sn*(Z*u-X*w)+Y*q;
          m[d+j+2]=cs*w+sn*(X*v-Y*u)+Z*q;
        }
        for(let h=0;h<3;h++){
          m[d+12+h]=m[a+12+h]+x*(m[a+h]-m[d+h])+y*(m[a+4+h]-m[d+4+h])+z*(m[a+8+h]-m[d+8+h]);
        }
      }
      const {xyz,links,weights,surface:p}=this;
      for(let i=0,k=0,q=0;i<xyz.length;i+=3,k+=4,q+=6){
        const x=xyz[i],y=xyz[i+1],z=xyz[i+2];
        let X=0,Y=0,Z=0;
        for(let j=k;j<k+4;j++){
          const h=weights[j];
          if(!h)continue;
          const b=links[j];
          X+=h*(x*m[b]+y*m[b+4]+z*m[b+8]+m[b+12]);
          Y+=h*(x*m[b+1]+y*m[b+5]+z*m[b+9]+m[b+13]);
          Z+=h*(x*m[b+2]+y*m[b+6]+z*m[b+10]+m[b+14]);
        }
        p[q]=X;p[q+1]=Y;p[q+2]=Z;
        p[q+3]=p[q+4]=p[q+5]=0;
      }
      if(this.drape)this.drape(hero,actor,dt);
      // Compute the visible normals after skinning and seat pressure once.
      // The two sides of every UV seam share an area weighted normal.
      const {faces,edges}=this;
      for(let i=0;i<faces.length;i+=3){
        const a=6*faces[i],b=6*faces[i+1],c=6*faces[i+2];
        const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2];
        const x=p[c]-p[a],y=p[c+1]-p[a+1],z=p[c+2]-p[a+2];
        const X=v*z-w*y,Y=w*x-u*z,Z=u*y-v*x;
        p[a+3]+=X;p[a+4]+=Y;p[a+5]+=Z;
        p[b+3]+=X;p[b+4]+=Y;p[b+5]+=Z;
        p[c+3]+=X;p[c+4]+=Y;p[c+5]+=Z;
      }
      for(let i=0;i<edges.length;i+=2){
        const a=edges[i],b=edges[i+1];
        for(let j=3;j<6;j++)p[a+j]=p[b+j]=p[a+j]+p[b+j];
      }
      for(let i=3;i<p.length;i+=6){
        const x=p[i],y=p[i+1],z=p[i+2],w=1/sqrt(1e-25+x*x+y*y+z*z);
        p[i]=x*w;p[i+1]=y*w;p[i+2]=z*w;
      }
      if(this.shoulders)smoothJoin(this);
      const {gl}=this;
      if(gl){
        gl.bindBuffer(gl.ARRAY_BUFFER,this.stream);
        gl.bufferSubData(gl.ARRAY_BUFFER,0,p);
      }
    }
  }

  function outfit(cut,id){
    const day=Apt.coatCuts?.[id],sleep=id==='pajamas',winter=id==='winter'||id==='duffle';
    const {slot}=cut;
    const hip=slot('Hips'),spine=slot('Spine'),chest=slot('Chest'),top=slot('UpperChest'),neck=slot('Neck');
    const body=day?day[0]:sleep?0x918dbd:winter?0x9b4156:0xf6dfbf;
    const trim=day?day[1]:sleep?0xffedd4:winter?0xffe8ca:0x628b87;
    const band=day?day[2]:sleep?0x6f659e:winter?0x7b2f43:0x39706f;
    const pants=day?day[3]:sleep?0x8784b4:winter?0x38364e:0x405967;
    const stitch=day?day[4]:sleep?0xbcb3d8:winter?0xb14d62:0x6b9194;
    const cloth=id==='trench'?14:id==='petal'?mat.knit:sleep?mat.sky:winter?mat.knit:mat.fleece;
    const H=day?day[5]:sleep?.878:winter?.893:.905;
    const padded=winter?.009:id==='trench'?.005:0;
    const torso=[
      [.87,.161,.116,-.004],[.935,.149,.108,-.001],[1.008,.129,.096,.003],
      [1.077,.119,.09,.009],[1.147,.125,.095,.011],[1.196,.132,.094,.009],
      [1.228,.141,.079,.007],[1.246,.135,.068,.006],[1.260,.111,.059,.006],
      [1.272,.064,.047,.007],[1.277,.034,.035,.007],[1.278,.023,.024,.007]
    ];
    function bodice(p){
      const [x,y]=p;
      if(y<1.052)return weight(hip,spine,smooth(.927,1.052,y));
      if(y<1.134)return weight(spine,chest,smooth(1.052,1.134,y));
      const t=smooth(1.134,1.202,y),q=t*smooth(.05,.125,abs(x))*smooth(1.167,1.241,y)*.76;
      return [chest,1-t,top,t-q,slot(x>0?'Clavicle.L':'Clavicle.R'),q];
    }
    function shell(a,y,lift=0){
      const i=sin(a),k=cos(a),s=smooth(1.17,1.275,y);
      const [rx,rz,center]=profile(torso,y);
      const b=1-smooth(H,H+.092,y),rib=sleep?0:1-smooth(H+.032,H+.063,y);
      const gather=sin(7*a+6*y)+.57*sin(12*a-9*y)+.32*cos(17*a+23*y);
      const bias=smooth(.06,.91,abs(i));
      const crease=sin(107*y+4*i+2*sin(3*a+32*y));
      const fold=(.0028+.002*b)*gather*(.58+.42*bias)+(.001+.002*b+.001*bias)*crease;
      const drop=(1-s)*((sleep?-.002:padded)+fold*(1-.78*rib)-.010*rib);
      const rise=b*(.004*sin(5*a+.5)+.002*cos(3*a)+.008*bias*(sleep?1:.17));
      return [i*(rx+drop+lift),y+rise,center+k*(rz+drop+lift)];
    }
    function front(x,y,lift=0){
      let a=Math.asin(clamp(x/profile(torso,y)[0],-.98,.98));
      for(let j=0;j<2;j++)a+=clamp((x-shell(a,y)[0])/.125,-.22,.22);
      return shell(a,y,lift);
    }
    function edge(curve,r,c,n=30,kind=mat.cord){
      cut.cord(curve,r,c,kind,bodice,n,6);
    }
    const flavor=winter&&!day?mat.snow:cloth;
    const nx=64,ny=54;
    cut.grid(nx,ny,body,day||winter||sleep?flavor:mat.raglan,(u,v)=>{
      const a=tau*(u-.5),y=mix(H,1.278,v),p=shell(a,y);
      const shade=.98+.014*cos(8*a+3*y)-.07*smooth(1.24,1.28,y)-.14*(1-smooth(H,H+.027,y));
      const raglan=abs(p[0])-(.025+.66*(1.27-y)+.041*(1-smooth(1.139,1.175,y)));
      return [p,bodice(p),[(u-.5)*.72,y],tint(body,shade),raglan];
    },true);
    // Turn back the lower edge. The bands share their support weights with
    // the body and stay attached through a forward lean and a full roll.
    const ribH=day?.022:sleep?.021:winter?.047:.038;
    cut.grid(60,10,band,sleep?mat.fleece:mat.rib,(u,v)=>{
      const y=H+v*ribH,a=tau*(u-.5);
      const p=shell(a,y,.003+.002*sin(v*PI));
      const edge=day?id==='marine'&&v>.42&&v<.69:sleep?v<.13||v>.86:winter?v>.69&&v<.86:v>.55&&v<.8;
      return [p,bodice(p),[u*.78,y],edge?trim:sleep?body:band];
    },true);
    cut.grid(60,2,band,mat.fleece,(u,v)=>{
      const p=shell(tau*(u-.5),H,.003-.032*v);p[1]+=.012*v*v;
      return [p,bodice(p),[u*.8,v*.02],tint(sleep?body:band,.8)];
    },true);
    edge(u=>shell(tau*(u-.5),H+.002,.0035),.002,sleep?trim:band,64);
    if(day){
      Apt.coatFront({id,cut,front,shell,edge,bodice,mat,weight,top,neck,body,trim,band,stitch,H,cloth});
    }else if(sleep){
      // Rounded rever collar with a contrast edge. The opening sits on a
      // continuous opaque shirt. The button stand follows the front drape.
      cut.grid(6,38,band,mat.fleece,(u,v)=>{
        const x=.018*(u-.5),y=mix(H+.002,1.267,v),p=front(x,y,.0032+.001*sin(PI*u));
        return [p,bodice(p),[x,y],u<.12?trim:band];
      });
      edge(t=>front(-.008,mix(H+.002,1.239,t),.006),.0018,trim);
      for(let i=0;i<5;i++){
        const y=1.185-.059*i,p=front(0,y,.007);
        cut.bead(p,[.0058,.0058,.0027],trim,mat.pearl,bodice(p));
        for(const x of [-1,1])cut.bead(add(p,[.0016*x,0,.0026]),[.00085,.00095,.0005],band,mat.fleece,bodice(p),6);
      }
      for(const side of [-1,1]){
        function lapel(u,v){
          const x=.003+.069*v+.018*sin(PI*v),s=.035*sin(PI*v);
          const y=mix(1.188,1.267,v);
          const p=front(side*(x*(1-u)+(.001+.034*v)*u),y+s*(u-.39),.007+.004*sin(PI*u));
          return p;
        }
        cut.grid(9,20,band,mat.fleece,(u,v)=>{
          const p=lapel(u,v);
          return [p,bodice(p),[p[0],p[1]],fade(band,0xc8bddf,.31+.23*v)];
        });
        edge(t=>lapel(0,t),.0024,trim,28);
        edge(t=>lapel(1,t),.0017,trim,28);
        edge(t=>lapel(t,1),.002,trim,12);
      }
      const pocket=(u,v)=>front(.033+.052*u,1.108+.062*v-.007*(1-v)*(2*u-1)**4,.004+.003*sin(PI*u)*sin(PI*v));
      cut.grid(10,9,body,mat.fleece,(u,v)=>{
        const p=pocket(u,v);
        return [p,bodice(p),[p[0],p[1]],v>.8?band:tint(body,1.076)];
      });
      edge(t=>pocket(t,.87),.0023,trim,14);
      for(const u of [0,1])edge(t=>pocket(u,t),.0014,stitch,12);
      edge(t=>pocket(t,0),.0013,stitch,12);
      // Small stitched crescent on the pocket.
      edge(t=>front(.058-.012*cos((t-.5)*4.63),1.137+.012*sin((t-.5)*4.63),.009),.0021,trim,22);
    }else{
      const pocket=(u,v)=>{
        const x=(u*2-1)*(.106-.037*smooth(.12,.88,v));
        return front(x,H+.062+.084*v+.004*sin(PI*u),.004+.006*sin(PI*v)*sin(PI*u));
      };
      if(!winter){
        // A slightly sagging handwarmer pocket with folded entry welts.
        cut.grid(24,10,body,mat.fleece,(u,v)=>{
          const p=pocket(u,v);
          return [p,bodice(p),[p[0],p[1]],tint(body,.965-.035*sin(PI*v))];
        });
        for(const i of [0,1]){
          edge(t=>pocket(i,t),.0041,trim,16);
          edge(t=>pocket(t,i),.0016,0xe1c196,28);
        }
        // Cat applique. The ears, cheek, whiskers and curled tail are
        // individually sewn curves so the embroidery wraps round the chest.
        const patch=(x,y,z=.006)=>front(x,1.151+y,z);
        const dotAt=(x,y,size,c,z=.006)=>{
          const p=patch(x,y,z);cut.bead(p,size,c,mat.fleece,bodice(p),16);
        };
        const rim=(path,r,c,z=.011,n=12)=>edge(t=>patch(...path(t),z),r,c,n);
        const cat=0x346465;
        dotAt(-.003,.001,[.031,.021,.006],cat);
        dotAt(.026,.013,[.016,.014,.005],cat,.008);
        for(const s of [-1,1]){
          const x=.026+.011*s;
          rim(t=>[x+s*.001*t,.02+.012*t],t=>.0065*(1-.93*t),cat,.008,6);
          rim(t=>[.026+s*(.003+.007*t),.014-.0017*sin(t*PI)],.00086,trim,.014,8);
        }
        rim(t=>[-.024-.019*sin(4.8*t),.001+.022*cos(4.8*t)],t=>.0047-.002*t,cat,.006,20);
        rim(t=>[.008+.01*t,-.003+.011*t],.0019,0xe4a162,.013);
        dotAt(.01,-.004,[.0032,.0032,.002],0xe8aa64,.015);
      }
    }
    // Bound crew neck, or a double fold with a rolled rib-knit lip.
    const collarH=winter?.05:sleep?.014:.023;
    cut.grid(56,winter?16:11,trim,mat.rib,(u,v)=>{
      const a=tau*u,k=cos(a);
      const flare=(1-v)*(sleep?.021:.019),lip=winter?.005*sin(v*PI*2-.49):0;
      const r=(winter?.048:.036)+flare+lip;
      const y=(winter?1.251:1.264)+v*collarH-(.004+.009*max(0,k))*(1-v)+.002*cos(a*3);
      let p=[sin(a)*r,y,.008+k*(r+.003)];
      if(!winter){
        const base=1.27-(sleep?.006:.016)*max(0,k)**3;
        p=lerp(shell(a,mix(base,1.274,min(1,v*1.37)),.0018+.0024*sin(PI*v)),p,smooth(.32,1,v));
      }
      const c=id==='duffle'?0xa53d42:winter?fade(band,body,smooth(.21,.43,v)):sleep?band:v<.31?band:trim;
      return [p,weight(top,neck,smooth(1.268,1.303,y)*.72),[u*.29,v*collarH],c];
    },true);
    cut.grid(56,3,band,mat.rib,(u,v)=>{
      const a=tau*u,r=mix(winter?.047:.036,.023,v),y=(winter?1.251:1.264)+collarH+.002*cos(a*3)+.003*sin(v*PI);
      const p=[sin(a)*r,y,.008+cos(a)*(r+.003)];
      return [p,weight(top,neck,smooth(1.268,1.303,y)*.72),[u*.29,v*.019],tint(id==='duffle'?0xbf4a44:winter?body:sleep?band:trim,1-.41*v)];
    },true);
    cut.mark('shirt');

    cut.shoulders=[];
    for(const s of [-1,1]){
      const side=s===1?'.L':'.R';
      const shoulder='UpperArm'+side,arm='Forearm'+side,wrist='Hand'+side;
      const A=cut.pivot(shoulder),B=cut.pivot(arm),C=cut.pivot(wrist);
      const upper=unit(sub(B,A)),lower=unit(sub(C,B)),b=hypot(...sub(B,A)),end=b+hypot(...sub(C,B))-.009;
      const elbow=cut.bend(shoulder,arm,arm,10);
      const cap=winter?.055:id==='trench'?.054:sleep||id==='marine'?.047:.052;
      const rib=day?.037:sleep?.044:winter?.063:.049;
      const radii=[
        [-cap,.0002],[-cap*.79,.60*cap],[-cap*.43,.90*cap],[0,cap],[.045,cap*.966],
        [.103,cap*.89],[.155,cap*.825],[b,cap*.831],[.232,cap*.82],[.286,cap*.80],
        [end-rib-.015,cap*.795],[end-rib,.031],[end-.015,.028],[end,.025]
      ];
      function sleeve(a,d,expand=0){
        const u=smooth(b-.043,b+.046,d);
        const T=unit(lerp(upper,lower,u)),X=unit([-T[1]*s,T[0]*s,0]),Z=mul(cross(T,X),s);
        const center=add(B,mul(d<b?upper:lower,d-b));
        const y=d-b,armhole=smooth(-cap,0,d),endFold=1-smooth(end-rib-.023,end-rib,d);
        const slack=.89+.55*(1-smooth(0,.069,abs(y)))+.97*smooth(.257,.365,d);
        const wrinkle=.00145*sin(6*a+7*d)+.00087*cos(9*a-5*d)+.00143*sin(105*d+2*sin(a*3+5*d))+.00088*sin(163*d-3*cos(a));
        const r=profile(radii,d)[0]+armhole*endFold*slack*wrinkle+expand;
        const p=add(center,add(mul(X,sin(a)*r),mul(Z,cos(a)*(r+.002*armhole))));
        return [p,elbow(u)];
      }
      // A raglan seam on the torso joins the first free ring on the arm.
      // The intermediate rows are eased over the moving clavicle in fit().
      const first=cut.xyz.length/3,rows=12,sides=32,breakAt=.071,stitches=[];
      cut.shoulders.push({first,rows,sides,arm:16*slot(shoulder),clav:16*slot('Clavicle'+side),s,upper,stitches});
      cut.grid(sides,rows+41,body,flavor,(u,v,i,j)=>{
        const a=u*tau,t=min(1,j/rows);
        const d=mix(breakAt,end,max(0,j-rows)/41);
        const [p,w]=sleeve(a,d);
        const az=s*(PI*.5-.922*cos(a)),y=1.211+.059*sin(a);
        const seam=shell(az,y,-.001);
        if(!j){
          const x=(az/tau+.5)*nx,z=(y-H)/(1.278-H)*ny;
          const l=Math.floor(x),k=Math.floor(z);
          stitches.push({offset:6*((nx+1)*k+l),stride:6*(nx+1),u:x-l,v:z-k});
        }
        const shade=1-.062*smooth(end-rib-.021,end-rib,d);
        const c=day||sleep||winter?body:fade(trim,0x86aaa1,smooth(.03,.102,d*t));
        return [t===1?p:lerp(seam,p,t),t===1?w:bodice(seam),[u*.276,1.319-d*t],tint(c,shade)];
      },true);
      const ring=(d,r,c,kind=mat.cord)=>cut.cord(t=>sleeve(tau*t,d,.0024)[0],r,c,kind,sleeve(0,d)[1],30,6);
      cut.grid(28,9,band,sleep?mat.fleece:mat.rib,(u,v)=>{
        const d=mix(end-rib,end,v),[p,w]=sleeve(tau*u,d,.002+.001*sin(PI*v));
        const c=day?id==='marine'&&(v<.17||v>.47&&v<.63)?trim:band:sleep?band:v>.25&&v<.47?trim:winter?band:0x467671;
        return [p,w,[u*.196,d],c];
      },true);
      cut.grid(28,4,band,mat.rib,(u,v)=>{
        const [p,w]=sleeve(tau*u,end,.002-.02*v);
        return [p,w,[u*.19,v*.018],tint(band,1-.45*v)];
      },true);
      ring(end-rib,.0022,sleep?trim:band);
      ring(end,.0019,sleep?trim:band);
      if(!sleep)ring(end-.014,.00135,winter?stitch:trim);
      cut.mark('sleeve'+side);
    }
    const leftHip=cut.bend('Hips','Thigh.L','Thigh.L',12);
    const rightHip=cut.bend('Hips','Thigh.R','Thigh.R',12);
    for(const s of [-1,1]){
      const side=s===1?'.L':'.R';
      const thigh='Thigh'+side,shin='Shin'+side,foot='Foot'+side;
      const A=cut.pivot(thigh),B=cut.pivot(shin),C=cut.pivot(foot);
      const knee=cut.bend(thigh,shin,shin,12);
      const footJoint=slot(foot),lower=slot(shin);
      const cuff=day?.112:sleep?.115:winter?.129:.137,rib=day?.018:sleep?.042:.059;
      const radii=[
        [cuff,sleep?.05:.032,sleep?.052:.035],
        [cuff+rib-.015,sleep?.051:.035,sleep?.053:.038],
        [cuff+rib+.018,sleep?.054:.049,sleep?.056:.052],
        [.27,.052,.055],[.346,.056,.06],[.421,.053,.057],[.482,.056,.061],
        [.546,.06,.066],[.63,.069,.076],[.71,.076,.083],[.78,.081,.09],[.865,.083,.095],[.98,.069,.083]
      ];
      const widths=[[.7,.157,.094],[.776,.161,.099],[.842,.154,.098],[.89,.139,.088],[.925,.123,.078],[.982,.105,.066]];
      // The two halves meet on the centre seam. Give both sides identical
      // weights at the seam, then hand each panel to its own femur. Keep a
      // continuous turned-in gusset between the legs as the knees separate.
      function trouser(a,y,expand=0){
        const i=sin(a),k=cos(a),h=y-B[1],ch=smooth(.686,.772,y);
        const [rx,rz]=profile(radii,y),[width,depth]=profile(widths,y);
        const shinLine=lerp(C,B,clamp((y-C[1])/(B[1]-C[1])));
        const center=h>0?lerp(B,A,clamp(h/(A[1]-B[1]))):shinLine;
        const buckle=1-smooth(0,.085,abs(h+.013)),puff=1-smooth(0,.081,abs(y-cuff-rib-.02));
        const twist=.00145*sin(5*a+s*5*y)+.0013*cos(7*a+6*y)+.00108*sin(3*a-21*y);
        const gather=sin(99*y+3*sin(2*a+4*y))+.46*cos(158*y-4*sin(a));
        const fold=twist+.00165*gather*(.38+1.21*buckle+1.53*puff);
        const r=fold*smooth(cuff+rib-.015,cuff+rib+.028,y)*(1-ch)+expand;
        const inner=smooth(.68,.772,y)*(1-smooth(0,.71,i));
        const outside=max(0,i);
        const drape=.0027*ch*(1-smooth(.836,.932,y))*sin(9*outside+5*y+.63*sin(4*a+47*y));
        const x=s*mix(abs(center[0])+i*(rx+r),outside*(width+drape),ch);
        const z=mix(center[2]+k*(rz+r),k*(depth+drape)-.003,ch);
        const crotch=.018*inner*(1-k*k);
        const p=[x,y-crotch,z];
        let w=knee(1-smooth(-.066,.066,h));
        if(y>.675){
          const turn=1-smooth(.736-.016*k,.931-.032*k,y);
          const left=leftHip(turn),right=rightHip(turn),q=.5*inner*ch;
          const r=s>0?q:1-q;
          w=[left[0],left[1]*(1-r),left[2],left[3]*(1-r),right[0],right[1]*r,right[2],right[3]*r];
        }
        return [p,w];
      }
      const count=32;
      cut.grid(count,78,pants,day?mat.fleece:sleep?mat.flannel:winter?mat.wool:mat.joggers,(u,v)=>{
        const a=tau*u,y=mix(cuff,.977,v);
        const [p,w]=trouser(a,y);
        const shade=1-.094*smooth(.819,.966,y)-.07*max(0,-sin(a))**4-.095*(1-smooth(cuff,cuff+rib+.024,y));
        const arc=s*(u*.389+min(u,.5)*.181*smooth(.631,.831,y));
        return [p,w,[arc,y],tint(pants,shade),(.25-u)*.397];
      },true);
      const color=day?tint(pants,.92):sleep?band:winter?0x2d293e:0x304653;
      cut.grid(count,12,color,sleep?mat.fleece:mat.rib,(u,v)=>{
        const y=mix(cuff,cuff+rib,v),[p,w]=trouser(tau*u,y,.002);
        const stripe=day?false:sleep?v<.08||v>.92:v>.65&&v<.77;
        return [p,w,[u*.243,y],stripe?sleep?trim:winter?0x86738a:0x759196:color];
      },true);
      cut.grid(count,3,color,mat.fleece,(u,v)=>{
        const [p,w]=trouser(tau*u,cuff,.002-.036*v);
        return [p,w,[u*.25,v*.035],tint(color,1-.32*v)];
      },true);
      for(const y of [cuff,cuff+rib]){
        cut.cord(t=>trouser(t*tau,y,.002)[0],.00195,sleep?trim:color,mat.cord,lower,32,6);
      }
      cut.mark('leg'+side);
      // Soft house socks with a fine rib at the ankle, a shaped heel and
      // a contrasting toe. The sole follows the same planted foot as the rig.
      const sock=sleep?0xf0dbd0:winter?0xefd6b9:0xe7d9bf;
      const toe=sleep?0xbc9fb8:winter?0x99485a:0x7eaaa0;
      const sizes=[
        [.001,.023,.066,.034],[.006,.031,.081,.035],[.017,.035,.087,.035],
        [.03,.036,.086,.033],[.042,.034,.08,.028],[.052,.032,.068,.019],
        [.067,.031,.051,.004],[.082,.029,.036,-.006],[.101,.028,.033,-.011],
        [.137,.029,.032,-.01],[.17,.031,.032,-.007]
      ];
      function sole(u){
        const i=sin(tau*u),k=cos(tau*u);
        return [s*.003*max(0,k)+i*.023*(1+.077*k),.066*k];
      }
      cut.grid(32,32,sock,mat.sock,(u,v)=>{
        const y=.001+v*.169,[rx,rz,z]=profile(sizes,y);
        const k=cos(tau*u),i=sin(tau*u),x=s*(abs(C[0])+.003*max(0,k));
        const p=[x+i*rx*(1+.077*k),y,z+k*rz];
        const w=weight(footJoint,lower,smooth(.073,.139,y));
        return [p,w,[p[2],y],sock,sleep?1:winter?2:0];
      },true);
      cut.grid(32,3,toe,mat.sole,(u,v)=>{
        const [x,z]=sole(u);
        return [[C[0]+x*v,.001,.034+z*v],footJoint,[x*v,z*v]];
      },true);
      cut.mark('sock'+side);
    }
    const drift=looseCloth(cut,sleep,winter);
    cut.feet=new Float32Array(6);
    cut.drape=(hero,actor,dt)=>fit(cut,hero,actor,sleep,winter,drift,dt);
    return cut.finish();
  }

  // A short inertial response for the loose lower edges and gathered fabric.
  // Solve the first-order follower exactly for linear travel during a frame.
  // Track the driving point in the room so even a turn on the spot carries
  // momentum. Sleeves are pinned at the shoulder, elbow and wrist opening.
  function looseCloth(cut,sleep,winter){
    const field=new Float32Array(cut.xyz.length/3),areas=[];
    function addZone(name,bone,anchor,rate,gain,amount){
      const [first,last]=cut.zones[name];
      areas.push({first,last,rate,gain,anchor,index:cut.slot(bone)*16,
        lastAt:new Float32Array(3),lag:new Float32Array(3)});
      for(let i=first;i<last;i++)field[i]=amount(cut.xyz[i*3+1]);
    }
    addZone('shirt','Hips',[0,.946,.04],winter?18:14,sleep?.108:.079,y=>1-smooth(.905,1.042,y));
    for(const side of ['.R','.L']){
      const F=cut.pivot('Forearm'+side),H=cut.pivot('Hand'+side);
      addZone('sleeve'+side,'Forearm'+side,lerp(F,H,.54),19,.113,y=>
        smooth(.939,.984,y)*(1-smooth(.996,1.051,y))+.48*smooth(1.051,1.096,y)*(1-smooth(1.108,1.17,y)));
      addZone('leg'+side,'Shin'+side,lerp(cut.pivot('Shin'+side),cut.pivot('Foot'+side),.49),17,.097,y=>
        smooth(.21,.269,y)*(1-smooth(.359,.466,y))+.53*smooth(.496,.566,y)*(1-smooth(.645,.754,y)));
    }
    return (hero,actor,dt)=>{
      const reset=hero.life.cutId!==cut.motionCut||dt>.19||!cut.ready;
      cut.motionCut=hero.life.cutId;cut.ready=true;
      const p=cut.surface;
      for(const {first,last,anchor,index,rate,gain,lastAt,lag} of areas){
        const target=transform(actor,transform(cut.frames.subarray(index),anchor));
        const decay=Math.exp(-dt*rate),response=dt>0?(1-decay)/(dt*rate):1;
        for(let i=0;i<3;i++){
          const delta=lastAt[i]-target[i];
          lag[i]=reset||abs(delta)>.28?0:lag[i]*decay+delta*response;
          lastAt[i]=target[i];
        }
        const scale=min(gain,.008/max(.001,hypot(...lag)));
        const x=scale*(lag[0]*actor[0]+lag[2]*actor[2]),z=scale*(lag[0]*actor[8]+lag[2]*actor[10]);
        const y=scale*lag[1]-.0027;
        for(let j=first;j<last;j++){
          const w=field[j];
          if(!w)continue;
          p[6*j]+=w*x;p[6*j+1]+=w*y;p[6*j+2]+=w*z;
        }
      }
    };
  }

  // Use the same pressure samples as the sofa and pillow shaders. Rounded
  // lips release the shin and cuff progressively beyond the edge of a seat.
  function support(hero,actor){
    const s=hero.seat,seat=s?.place;
    if(!s||!s.down||!seat)return null;
    const {kind}=seat,desk=seat.id==='desk',chair=kind==='chair';
    const sofa=kind==='sofa',sill=kind==='daybed',floor=kind==='floor';
    const loads=hero.life.pressure;
    const angle=seat.face??seat.yaw??0,X=sin(angle),Z=cos(angle);
    const settle=smooth(.21,.92,s.down);
    if(floor)return (x,y)=>max(0,seat.seat-y)*settle;
    const shift=sill&&loads?4.48*loads[2]*(1-smooth(.38,.51,hypot(loads[0]+1.516,loads[1]+4.12)))*smooth(1.231,1.512,-loads[0]):0;
    return (x,y,z)=>{
      const u=actor[12]+x*actor[0]+z*actor[8],v=actor[14]+x*actor[2]+z*actor[10];
      let height=seat.seat,rim=.045,inset=1;
      if(chair){
        const dx=u-seat.x,dz=v-seat.z;
        const across=abs(dx*Z-dz*X),along=abs(dx*X+dz*Z+(desk?.081:.069));
        inset=min((desk?.237:.2155)-across,(desk?.230:.1975)-along);
        rim=desk?.038:.029;
        height+=desk?.011+.024*smooth(.169,.206,across):.003;
      }else if(loads){
        if(sofa){inset=min(u-3.667,-1.224-v,v+3.526);rim=.078}
        else if(sill){inset=-3.8115-v;rim=.051}
        if(inset<-.13)return 0;
        const dx=abs(u-(sofa?4.015:sill?-1.883:-5.433))+(sill?shift*smooth(-1.924,-1.712-shift,u):0);
        const dz=abs(v-(sofa?-1.492:sill?-4.095:-2.313));
        const pillow=1-smooth(-.071,.012,max(dx-(sofa?.2565:sill?.1815:.2165),dz-(sofa?.1865:sill?.237:.355)));
        const blanket=sofa?.020*(1-smooth(.175,.21,abs(v+2.713))):sill?.021*(1-smooth(.22,.261,abs(u+.396))):.015*(1-smooth(.16,.196,abs(u+5.072)));
        let base=(sofa?.409:sill?.4355:.468)+blanket,loft=sofa?.498:sill?.5285:.545;
        for(let i=0;i<36;i+=4){
          const dx=u-loads[i],dz=v-loads[i+1];
          const t=max(0,1-(dx*dx+dz*dz)*loads[i+3]),d=t*t*t*loads[i+2];
          base-=i===8?.19*d:d;loft-=i===8?d:.72*d;
        }
        height=mix(base,max(base,loft),pillow);
      }
      const edge=max(0,rim-inset-.003);
      const lift=height+.003-edge*edge*(.52+.14*edge/rim)/rim-y;
      const below=smooth(seat.seat-.16,seat.seat-.084,y);
      return lift>-.015?.5*(sqrt(lift*lift+.000025)+lift)*settle*smooth(-.015,0,lift)*below:0;
    };
  }

  function joinShoulders(cut){
    const M=cut.frames,p=cut.surface;
    for(const {first,rows,sides,arm,clav,s,upper} of cut.shoulders){
      const stride=6*(sides+1);
      const dir=transform(M.subarray(arm),upper,0);
      const lift=smooth(-.35,.9,dir[0]*M[clav+4]+dir[1]*M[clav+5]+dir[2]*M[clav+6]);
      for(let i=0;i<=sides;i++){
        const a=tau*i/sides,h=sin(a),depth=cos(a);
        const head=6*(first+i),armhole=head+stride*rows;
        const across=s*(.038+.028*h)*(1-.59*lift);
        const rise=.005+.013*lift-.004*h;
        for(let k=0;k<3;k++){
          const start=p[head+k],end=p[armhole+k];
          const p1=start+M[clav+k]*across+M[clav+k+4]*rise+M[clav+k+8]*depth*.004;
          const p2=end-dir[k]*(.053+.018*h);
          for(let j=1;j<rows;j++){
            const t=j/rows,u=1-t;
            p[head+j*stride+k]=u*u*(u*start+3*t*p1)+t*t*(t*end+3*u*p2);
          }
        }
      }
    }
  }
  // Share the changing shoulder normal across the two pieces, even though
  // each sleeve has its own UV seam, yarn direction and independent folds.
  function smoothJoin(cut){
    const p=cut.surface;
    for(const {first,sides,rows,stitches} of cut.shoulders){
      for(let i=0;i<=sides;i++){
        const {offset:a,stride,u,v}=stitches[i],b=a+stride;
        const n=k=>mix(mix(p[a+k],p[a+k+6],u),mix(p[b+k],p[b+k+6],u),v);
        const x=n(3),y=n(4),z=n(5);
        for(let j=0;j<rows*.7;j++){
          const k=6*(first+i+(sides+1)*j)+3;
          const sign=p[k]*x+p[k+1]*y+p[k+2]*z<0?-1:1;
          const w=1-smooth(.08,.7,j/rows);
          const X=mix(p[k],sign*x,w),Y=mix(p[k+1],sign*y,w),Z=mix(p[k+2],sign*z,w);
          const r=1/sqrt(X*X+Y*Y+Z*Z+1e-15);
          p[k]=X*r;p[k+1]=Y*r;p[k+2]=Z*r;
        }
      }
    }
  }
  // Raised floor coverings in apartment.js and game-room.js, in room
  // space. Each row gives the centre, two half extents and top surface.
  const mats=[
    [3.044,-2.36,1.745,1.54,.012],[-1.35,-1.83,.8185,.9015,.012],
    [-4.302,-2.72,1.3675,1.4495,.023],[-.936,-3.273,.84,.39,.008],
    [-3.256,3.642,.4925,.263,.0205],[-3.21,3.15,.89,1.75,.008]
  ];
  function plantSocks(cut,actor,seat,down){
    const {surface:p,xyz}=cut,rug=seat?.kind==='floor';
    for(const name of ['sock.R','sock.L']){
      const [first,last]=cut.zones[name];
      let sole=Infinity;
      for(let j=first*6;j<last*6;j+=6)sole=min(sole,p[j+1]);
      if(sole>.135)continue;
      const load=1-smooth(.024,.135,sole);
      // In the curled pose the toes are raised. Settle only the heel
      // and let the following support pass flatten a small contact patch.
      const gap=rug?sole-seat.seat:0;
      const relax=rug?min(.017,max(0,gap+.003))*smooth(.71,.995,down)*(1-smooth(.02,.052,gap)):0;
      for(let j=first*6;j<last*6;j+=6){
        const y=xyz[j/2+1];
        if(y>=.126)continue;
        const x=actor[12]+p[j]*actor[0]+p[j+2]*actor[8],z=actor[14]+p[j]*actor[2]+p[j+2]*actor[10];
        let top=0;
        for(let i=0;i<mats.length;i++){
          const m=mats[i],inside=min(m[2]-abs(x-m[0]),m[3]-abs(z-m[1]));
          if(inside>-.04)top=max(top,m[4]*smooth(-.04,.006,inside));
        }
        // Fade the correction at the ankle. The same fold can take
        // weight on a rug and a wood floor without moving the knee.
        const lift=rug?min(top,max(0,-gap)):top*load;
        p[j+1]+=(lift-relax)*(1-smooth(.043,.126,y));
      }
    }
  }
  // Anchor the soft floor shadows at the weight-bearing end of each
  // sock. A tilted foot makes contact well behind the old shoe midpoint.
  function contact(cut,actor){
    const {surface:p,feet,zones}=cut;
    for(let k=0;k<6;k+=3){
      const [first,last]=zones[k?'sock.L':'sock.R'];
      let y=Infinity;
      for(let j=first*6;j<last*6;j+=6)y=min(y,p[j+1]);
      let x=0,z=0,sum=0;
      for(let j=first*6;j<last*6;j+=6){
        if(p[j+1]>y+.019)continue;
        const w=1-smooth(.002,.019,p[j+1]-y);
        x+=w*p[j];z+=w*p[j+2];sum+=w;
      }
      feet[k]=actor[12]+(x*actor[0]+z*actor[8])/sum;
      feet[k+1]=y;
      feet[k+2]=actor[14]+(x*actor[2]+z*actor[10])/sum;
    }
  }
  function fit(cut,hero,actor,sleep,winter,drift,dt){
    joinShoulders(cut);
    drift(hero,actor,dt);
    const p=cut.surface,xyz=cut.xyz;
    const hips=cut.slot('Hips')*16,M=cut.frames,down=hero.seat?.down||0;
    const floor=support(hero,actor);
    const [start,end]=cut.zones.shirt;
    const amount=smooth(.23,.88,down)*(1-smooth(.45,.86,hero.seat?.rest||0));
    const tilt=hero.life?.scene.curl||hero.seat?.place.kind==='floor'?1:.54;
    for(let j=start*6;j<end*6;j+=6){
      const i=j/2,y=xyz[i+1];
      if(y>1.053)continue;
      const q=1-smooth(.891,1.045,y),front=smooth(-.024,.076,xyz[i+2]);
      const lift=(sleep?.053:winter?.041:.027)*tilt*front*q*amount;
      p[j]+=M[hips+4]*lift;
      p[j+1]+=M[hips+5]*lift;
      p[j+2]+=M[hips+6]*lift-.003*q*amount;
    }
    const seat=hero.seat?.place,maxY=seat?.seat+.154;
    plantSocks(cut,actor,seat,down);
    for(let j=0;j<p.length;j+=6){
      if(floor&&p[j+1]<maxY)p[j+1]+=floor(p[j],p[j+1],p[j+2]);
      p[j+1]=max(p[j+1],.001);
    }
    contact(cut,actor);
  }

  // Each release material is a single indexed mesh. Keep the head ornament
  // independent from the jacket. Preserve the full hand, including the nails
  // hidden by the gloves. Append ranges to the existing index buffer only.
  function split(piece,name,src,pos,joints,slot){
    const n=piece.index.count,draws=[src],id=piece.id;
    const choices={base:piece};
    if(![0,1,2,4].includes(id))return choices;
    const pin=slot('Head'),knot=slot('Plait.4'),start=slot('Plait.1'),end=slot('PlaitTip');
    function range(key,keep,fabric=false){
      const offset=draws.reduce((v,a)=>v+a.length,0)*2;
      const indices=[],total=fabric?src.length:n;
      let count=0;
      for(let j=0;j<total;j+=3){
        if(j===n)count=indices.length;
        if(keep(src[j],src[j+1],src[j+2]))indices.push(src[j],src[j+1],src[j+2]);
      }
      if(!fabric)count=indices.length;
      choices[key]={...piece,index:{...piece.index,count},offset,
        fabric:fabric?{...piece.fabric,bodyCount:indices.length-count}:null};
      draws.push(indices);
    }
    if(name==='Tailoring'||name==='Linework'){
      const clip=i=>joints[i*4]===pin||joints[i*4]===knot;
      range('dress',i=>!clip(i),true);
      range('clip',clip);
    }else if(name==='Graphite silk'){
      // Classify connected locks, not individual triangles. The upper end
      // of a plait shares the head's weight, but not the scalp's topology.
      const roots=new Uint16Array(pos.length/3);
      for(let j=0;j<roots.length;j++)roots[j]=j;
      function root(i){while(roots[i]!==i)i=roots[i];return i}
      for(let j=0;j<n;j+=3){
        const r=root(src[j]);
        roots[root(src[j+1])]=r;roots[root(src[j+2])]=r;
      }
      const plait=new Set();
      for(let j=0;j<roots.length;j++){
        if(joints[j*4]>=start&&joints[j*4]<=end)plait.add(root(j));
      }
      range('crop',i=>!plait.has(root(i)));
    }else if(name==='Porcelain'){
      const hand=i=>abs(pos[i*3])>.236&&pos[i*3+1]<.903;
      range('hands',(a,b,c)=>hand(a)&&hand(b)&&hand(c));
    }
    if(draws.length>1){
      const packed=new Uint16Array(draws.reduce((v,a)=>v+a.length,0));
      let i=0;
      for(const a of draws){packed.set(a,i);i+=a.length}
      choices.indices=packed;
    }
    return choices;
  }

  function wardrobe(gl,order,slot,masks=[]){
    const cache=new Map(),front=Apt.frontPlait(order,slot);
    let outfitId='',hairId='',view=[],suit,hair;
    function register(piece,mesh,src,source){
      let choices={base:piece};
      if([0,1,2,4].includes(piece.id)){
        const [pos,joints]=source();
        choices=split(piece,mesh.name,src,pos,joints,slot);
      }
      const packed=choices.indices;
      delete choices.indices;
      masks.push(choices);
      return packed||src;
    }
    function get(id,make){
      if(id==='classic')return null;
      if(!cache.has(id)){
        const cut=make(new Tailor(order,slot,gl),id);
        if(make===Apt.wardrobeHair){
          // Settle the free ends first, then project their underside
          // onto the same pillow as the head.
          const [first,last]=cut.zones[id];
          const settle=cut.drape;
          cut.drape=(hero,actor,dt)=>{
            settle?.(hero,actor,dt);
            if(!hero.seat?.rest)return;
            const floor=support(hero,actor);
            if(!floor)return;
            const p=cut.surface,limit=hero.seat.place.seat+.15;
            for(let j=first*6;j<last*6;j+=6){
              if(p[j+1]<limit)p[j+1]+=floor(p[j],p[j+1],p[j+2]);
            }
          };
        }
        cache.set(id,cut);
      }
      return cache.get(id);
    }
    function select(life){
      const next=['lounge','pajamas','winter'].includes(life?.outfit)||Object.hasOwn(Apt.coatCuts||{},life?.outfit)?life.outfit:'classic';
      const style=['bun','loose'].includes(life?.hair)?life.hair:'classic';
      if(next===outfitId&&style===hairId)return next==='classic';
      outfitId=next;hairId=style;
      const before=suit;
      suit=get(next,outfit);hair=style==='bun'?get(style,Apt.wardrobeHair):null;
      if(suit&&suit!==before)suit.ready=false;
      view=[];
      for(const choice of masks){
        const {base}=choice;
        let item=base;
        if(base.id===0||base.id===4)item=suit?hair?null:choice.clip:hair?choice.dress:base;
        if(base.id===2&&hair)item=choice.crop;
        if(base.id===1&&suit)item=choice.hands;
        if(suit&&(base.id===3||base.id===5||base.id===8))continue;
        if(item)view.push(item);
      }
      if(suit?.piece)view.push(suit.piece);
      if(hair?.piece)view.push(hair.piece);
      return !suit;
    }
    function update(frame,hero,actor,dt=0){
      if(hero.life?.hidden){
        if(suit)suit.ready=false;
        return;
      }
      suit?.pose(frame,hero,actor,dt);
      hair?.pose(frame,hero,actor,dt);
    }
    function poseBraid(frame,hero){
      if(hairId!=='loose')return false;
      front(frame,hero);
      return true;
    }
    // The album shares immutable garment cuts, never the fit of live sleeves or hair.
    const fork=()=>wardrobe(gl,order,slot,masks);
    return {register,select,poseBraid,update,fork,get pieces(){return view},get suit(){return suit},get hair(){return hair}};
  }
  Apt.wardrobeMaterials=mat;
  Apt.homeWardrobe=wardrobe;
})();

// Garment UVs are measured in metres. Fade detail by its projected size so
// a wide shot or a third-size reflection never shimmers at the rib pitch.
Apt.wardrobeLight=`
uniform bool homeSuit;
float weaveBand(float d,float halfWidth,float aa){
  return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(d));
}
vec3 houseFabric(vec3 C,vec3 N,vec3 L,float shade){
  int tag=int(silkInfo.y+.5);
  float d=dot(N,L),rim=pow(1.-clamp(N.z,0.,1.),2.55);
  vec3 H=normalize(L+vec3(0.,0.,1.));
  float h=max(0.,dot(N,H));
  if(tag==5){
    float across=u.x+.012*sin(7.*u.y+4.*u.x);
    float lines=cos(119.38*across)+cos(276.46*across-1.2*u.y);
    lines*=1.-smoothstep(.004,.026,fwidth(u.x));
    float curl=sin(50.265*across+.61*sin(4.*u.y));
    float strand=.92+.049*lines+.08*curl+.064*cos(u.x*31.416+.49);
    float bloom=smoothstep(.12,.85,h)*smoothstep(-.35,.64,d);
    float wave=u.y*2.7+.047*curl+.031*lines-.21*N.y+.25*N.x;
    float band=abs(fract(wave+.68)-.5);
    float ink=1.-smoothstep(.051,.134,band);
    float sheen=.36*pow(h,8.)+.31*ink+.15*(1.-smoothstep(.04,.38,band));
    vec3 dye=C*strand*(.76+.34*smoothstep(-.39,.62,d));
    dye+=vec3(.228,.218,.245)*bloom*sheen;
    dye+=vec3(.062,.064,.112)*rim;
    return dye*(1.-.19*shade);
  }
  float lod=max(fwidth(u.x),fwidth(u.y));
  float fine=1.-smoothstep(.00054,.0023,lod);
  vec2 p=u*vec2(266.,378.);
  float yarn=cos(6.283185*(p.y+.49*abs(fract(p.x)-.5)))+.54*cos(6.283185*p.x);
  float panel=texture(knit,u*3.6).r;
  float soft=tag==2||tag==11?.49:tag==6||tag==3||tag==12?1.16:.72;
  C*=1.+soft*(.028*fine*yarn+.125*(panel-.83));
  if(tag==1||tag==6||tag==3){
    float k=tag==1?147.:207.;
    float gain=tag==1?.085:.025;
    float rib=cos(6.283185*k*u.x);
    C*=1.+gain*(rib-.36*rib*rib)*(1.-smoothstep(.14,.58,k*fwidth(u.x)));
  }
  if(tag==2||tag==11){
    // A repeating pair of embroidered moons and four-point stars.
    vec2 cell=u*vec2(11.,12.);
    cell.x+=floor(cell.y)*.5;
    vec2 p=fract(cell)-.5;
    float aa=clamp(lod*6.,.008,.18);
    float moon=1.-smoothstep(.109-aa,.109+aa,length(p));
    moon*=smoothstep(.102-aa,.102+aa,length(p-vec2(.045,.043)));
    vec2 star=abs(fract(cell+vec2(.43,.46))-.5);
    float a=star.x+star.y+23.*star.x*star.y;
    float glint=1.-smoothstep(.087-aa,.087+aa,a);
    vec2 bead=fract(cell+vec2(-.29,.26))-.5;
    float dotMark=1.-smoothstep(.022-aa,.022+aa,length(bead));
    float visible=1.-smoothstep(.009,.031,lod);
    C=mix(C,vec3(1.,.929,.769),(.88*moon+.87*glint+.54*dotMark)*visible);
  }
  if(tag==8){
    vec3 toe=silkInfo.z<.5?vec3(.48,.65,.61):silkInfo.z<1.5?vec3(.74,.62,.73):vec3(.64,.31,.38);
    float cap=smoothstep(.071,.074,u.x+.12*u.y);
    float heel=smoothstep(.028,.033,-u.x-.056*u.y)*(1.-smoothstep(.061,.066,u.y));
    float band=weaveBand(u.y-.103,.003,.001)+weaveBand(u.y-.111,.0017,.001);
    C=mix(C,toe,max(cap,max(heel,band)));
  }
  if(tag==9){
    float d=silkInfo.z,aa=max(.00029,.58*fwidth(d));
    float seam=weaveBand(d+.003,.001,aa);
    C=mix(C,vec3(.385,.545,.529)*(1.+soft*(.028*fine*yarn+.125*(panel-.83))),smoothstep(-aa,aa,d));
    C*=1.-.185*seam;
  }
  if(tag==10||tag==11||tag==12){
    float stripe=silkInfo.z,aa=clamp(.65*fwidth(stripe),.00026,.008);
    vec3 thread=tag==10?vec3(.435,.544,.558):tag==11?vec3(.982,.91,.798):vec3(.361,.318,.405);
    float fabric=weaveBand(stripe,tag==11?.00282:.0021,aa);
    C=mix(C,thread,fabric*(1.-smoothstep(.003,.01,aa)));
    C*=1.-.071*weaveBand(abs(stripe)-.003,.001,aa);
  }
  if(tag==14){
    float pile=cos(6.283185*208.*u.x);
    C*=1.+.112*(pile-.33*pile*pile)*(1.-smoothstep(.001,.0039,lod));
  }
  if(tag==15){
    vec2 grid=abs(fract(u/.057)-.5);
    float aa=clamp(.69*lod/.057,.012,.22);
    vec2 tartan=1.-smoothstep(vec2(.134-aa),vec2(.134+aa),grid);
    vec2 thread=1.-smoothstep(vec2(.027-aa),vec2(.027+aa),abs(grid-.267));
    C=mix(C,vec3(.203,.098,.174),.31*(tartan.x+tartan.y));
    C=mix(C,vec3(.998,.804,.584),max(thread.x,thread.y)*.73*(1.-smoothstep(.004,.012,lod)));
  }
  if(tag==13){
    vec2 p=fract(u*vec2(95.,87.))-.5;
    float aa=clamp(lod*61.,.01,.21);
    float pad=1.-smoothstep(.175-aa,.175+aa,length(p));
    C*=.84+.22*pad*(1.-smoothstep(.003,.01,lod));
  }
  if(tag==3){
    // Knitted yoke, repeated at the same scale on the sleeves.
    float aa=clamp(lod*.55,.00047,.012);
    float width=.071;
    vec2 p=vec2((fract(u.x/width+.5)-.5)*width,u.y-1.156);
    vec2 q=abs(p),r=abs(mat2(.707,.707,.707,-.707)*p);
    float main=min(min(q.x,q.y),min(r.x,r.y));
    float snow=weaveBand(main,.00167,aa)*(1.-smoothstep(.021-aa,.021+aa,length(p)));
    float twig=weaveBand(q.y-q.x-.013,.0023,aa)*(1.-smoothstep(.007-aa,.007+aa,q.x));
    twig=max(twig,weaveBand(q.x-q.y-.013,.0023,aa)*(1.-smoothstep(.007-aa,.007+aa,q.y)));
    float row=max(weaveBand(q.y-.044,.0023,aa),weaveBand(q.y-.051,.0011,aa));
    float zig=weaveBand(q.y-.038+.73*q.x,.0026,aa);
    float pip=weaveBand(q.y+.97*abs(q.x-.035),.007,aa);
    float pattern=max(max(snow,twig),max(row,max(zig,pip)));
    C=mix(C,vec3(.99,.852,.708),pattern*.92*(1.-smoothstep(.011,.025,lod)));
  }
  float light=.755+.195*max(0.,d)+.111*smoothstep(-.09,.32,d)+.041*N.z;
  vec3 tint=mix(vec3(.947,.915,.98),vec3(1.),smoothstep(-.66,.41,d));
  vec3 glint=vec3(.028,.024,.031)*(pow(h,tag==2?15.:8.)+.86*rim);
  if(tag==4)glint+=vec3(.31,.286,.203)*(pow(h,33.)+.23*rim);
  return C*light*tint*(1.-vec3(.158,.175,.147)*shade)+glint*(1.-.7*shade);
}
`;

// The embedded leather choker has a raised bed in the portrait mesh.
// Ease that narrow return into the neck profile when the choker is absent.
// Use the same vertex correction for the self shadow and both scene passes.
Apt.wardrobeSkin=`
  if(surface==10){silk=clayNormal;return p;}
  if(homeSuit&&surface==6&&p.y>1.276&&p.y<1.312){
    float w=smoothstep(1.276,1.284,p.y)*(1.-smoothstep(1.303,1.312,p.y));
    vec2 radius=vec2(.02945,.0324)+.0017*(1.-smoothstep(1.277,1.297,p.y));
    vec2 centre=vec2(0.,.0078);
    vec2 dir=normalize((p.xz-centre)/radius);
    vec2 xz=centre+dir*radius;
    vec3 delta=vec3(xz.x-p.x,0.,xz.y-p.z);
    vec3 n=normalize(vec3(dir.x/radius.x,.41,dir.y/radius.y));
    capNormal=mat3(1.-w)+outerProduct(n,normal)*w;
    skinned+=w*mat3(skinMatrix())*delta;
  }
`;

// The band below the jaw also casts a baked shadow in the portrait atlas.
// Sample its neighbouring bare-neck row for tops without the leather band.
Apt.wardrobeNeck=`
  if(m==6){
    vec2 portraitUV=homeSuit&&resting.y>1.271&&resting.y<1.315?vec2(u.x,.96):u;
    C*=texture(tex,portraitUV).rgb;
  }
`;
