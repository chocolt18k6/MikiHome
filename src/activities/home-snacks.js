'use strict';
// A biscuit or a curved crisp. A single pinch frame carries the fingertips,
// the snack and its bite point. Keep the remaining pieces in the carton.
(()=>{
  const {PI,clamp,mix,sin,cos,transform,add,sub,unit,material:M}=Apt;
  const rise=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  const wave=(x,a,b,c,d)=>rise(x,a,b)*(1-rise(x,c,d));
  const pinch=[.035,.022,.057];
  // Both the free hand beside the carton and the hand about to take a
  // biscuit start in the same relaxed pinch. Share the finger targets too.
  Apt.snackGrip=(axis,crisps,grasp=0)=>({
    r:axis,wrist:[0,0,0],dir:[0,0,1],across:[0,1,0],
    input:{kind:'pinch',pinch,width:crisps?.002:.005,grasp},close:grasp
  });
  Apt.snackTime=life=>{
    // Picking up the carton has its own clock. Looking down for the first
    // bite while reaching sideways made the head snap when the clock reset.
    const age=life.phase==='collect'?0:life.phase==='finish'?life.gestureStart:life.age;
    const period=life.scene.crisps?17.4:23.8;
    const t=age%period;
    const take=wave(t,1.54,3.04,9.16,10.72);
    const lift=wave(t,3.12,5.75,8.12,9.66);
    const bite=wave(t,5.38,5.86,6.12,6.89)+wave(t,7.2,7.78,8.07,8.81);
    const chew=wave(t,5.96,6.29,7.1,7.55)+wave(t,7.96,8.31,10.84,12.24);
    const gone=rise(t,7.96,8.26);
    const watch=wave(t,1.09,2.12,3.78,5.23);
    return {t,take,lift,bite,chew,gone,watch};
  };
  Apt.snackHands=({life,snack,k,arms,arm,angles,blend,lerp,mouth,item})=>{
    const {t,take,lift,bite,gone,watch,chew}=snack;
    const {crisps}=life.scene;
    const center=[.071-.018*watch,.221+.027*watch+.004*life.moment.breath,.251-.021*watch];
    const box=item(crisps?'crisps':'cookies',center,angles(),k);
    // The carton has the same taper as her teacup. The little finger
    // supports its base while the other three fingers cradle the side.
    const wrist=[.068,-.027,-.035],dir=[-.264,.626,.746],across=[0,.771,-.637];
    arm(1,box(wrist),dir,[.63,-1,-.28],0,0,k);
    const left=arms.get(1);
    left.across=across;
    left.cup={r:angles(),wrist,dir,across,close:rise(k,.36,.94),input:{kind:'mug'},cup:true};
    const start=angles(.92,.154,-1.12),end=angles(.923,-.78,.392);
    const rotate=rise(lift,.17,.92);
    const r=blend(start,end,rotate);
    const up=wave(t,3.12,4.08,8.51,9.61);
    const pin=box([-.013,.073,-.011]);
    const edge=.034-.011*rise(t,5.94,6.22);
    const lip=add(mouth(),[-.003,-.002,.002]);
    const goal=sub(lip,transform(r,[edge,0,crisps?8*edge*edge:0],0));
    const p=lerp(pin,goal,lift);
    const air=sin(PI*lift);
    p[2]+=.053*air+.057*(1-bite)*lift;
    p[0]-=.054*air+.018*lift*(1-bite);
    p[1]+=.057*(up-lift)-.04*(1-bite)*lift;
    // Between nibbles the bite mark is on the far edge, the near edge
    // stays under the same two finger pads.
    const size=t<5.98?'Whole':'Nibble';
    const refill=rise(t,14.39,16.78);
    if(gone<1||refill>0){
      item((crisps?'chip':'biscuit')+(refill?'Whole':size),refill?add(pin,[0,-.055*(1-refill),0]):p,refill?start:r,
        k*(refill||1-gone));
    }
    const grasp=wave(t,2.16,3.1,8.43,9.36);
    const grip=sub(p,transform(r,pinch,0));
    const rest=[-.164,.136,.238];
    const target=lerp(rest,grip,take);
    target[0]-=.044*sin(PI*take);
    target[1]+=.156*sin(PI*take);
    target[2]+=.036*sin(PI*take);
    const axis=blend(angles(.33,.182,-1.05),r,take);
    arm(-1,target,transform(axis,[0,0,1],0),[-.829,-1,-.286],0,.109,k);
    const right=arms.get(-1);
    right.across=transform(axis,[0,1,0],0);
    right.food=Apt.snackGrip(axis,crisps,grasp);
    Apt.biteFace(life,k,.303*bite*(1-chew)**2,chew,t-5.96,crisps);
  };
  Apt.snackThings=build=>{
    const rim=0xffefcc,caramel=0xb65e2a,chip=0xf3b542;
    for(const crisp of [false,true]){
      const name=crisp?'chip':'biscuit';
      function piece(b,bitten){
        const radius=crisp?.024:.022,offset=.012,thick=crisp?.002:.005;
        const bend=(x,y)=>crisp?(8*x*x-10*y*y):0;
        const color=crisp?0xffcf60:0xe5a04b;
        // A scalloped bite is cut into the far edge of the disc.
        const xy=(u,v)=>{
          const a=2*PI*u;
          const cut=bitten?.55*rise(cos(a),.512,.96)*(1+.054*cos(12*a)):0;
          const r=radius*v*(1-cut+.028*sin(15*a));
          return [offset+r*cos(a),r*sin(a)];
        };
        for(const s of [-1,1]){
          b.grid(44,7,color,24,(u,v)=>{
            const [x,y]=xy(u,v);
            const round=rise(v,.84,1);
            const p=[x,y,bend(x,y)+s*thick*(1-.37*round)];
            return [p,unit([round*cos(2*PI*u)-(crisp?16*x*s:0),round*sin(2*PI*u)+(crisp?20*y*s:0),s])];
          });
        }
        b.grid(44,1,crisp?chip:caramel,24,(u,v)=>{
          const [x,y]=xy(u,1);
          return [[x,y,bend(x,y)+thick*.64*(2*v-1)],[cos(u*PI*2),sin(u*PI*2),0]];
        });
        for(let j=0;j<12;j++){
          const a=j*2.4,r=.005+.011*j/12,x=offset+r*cos(a),y=r*sin(a);
          if(bitten&&x>.021)continue;
          const d=crisp?.00094:.0023;
          for(const s of [-1,1])b.ball(x,y,bend(x,y)+s*thick,d,d,d*.54,crisp?rim:0x663123,24,6);
        }
      }
      build(name+'Whole',b=>piece(b,false));
      build(name+'Nibble',b=>piece(b,true));
      build(crisp?'crisps':'cookies',b=>{
        const tone=crisp?0xe8a446:0xba5e61;
        b.rod([0,-.057,0],[0,.056,0],.037,tone,0,36,.043,false);
        b.cyl(0,-.054,0,.037,.006,rim,0,32);
        b.rod([0,.056,0],[0,-.052,0],.041,rim,0,36,.035,false);
        for(const [y,r] of [[-.048,.0379],[.05,.0431],[.056,.0434]]){
          b.rod([0,y-.0018,0],[0,y+.0018,0],r,rim,0,32,r+.00013,false);
        }
        for(let j=0;j<10;j++){
          const a=j*PI/5;
          b.local(.0402*sin(a),.0402*cos(a),a,()=>{
            b.ball(0,.012,0,.007,.007,.0016,rim,0,10);
            b.ball(0,.012,.001,.004,.004,.001,crisp?0x478773:caramel,0,8);
          });
        }
        // Back row stays below the active pinch and clear of her thumb.
        for(let j=0;j<4;j++){
          const a=j*PI*.42;
          b.local(.016*cos(a),.012+.011*sin(a),j*.84,()=>{
            b.ball(0,.044+.005*cos(j*3.4),0,.021,.023,crisp?.003:.006,crisp?chip:0xce8446,24,16);
            if(!crisp)for(let i=0;i<4;i++)b.ball(.011*cos(1.81*i),.049+.011*sin(1.81*i),.004,.0024,.0026,.0018,0x512c25,0,8);
          });
        }
      });
    }
  };
})();
