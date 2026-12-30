'use strict';
(()=>{
  const {PI}=Apt;
  Apt.homeSpots=room=>{
    const spots={};
    const add=(name,x,z,yaw)=>spots[name]={name,x,z,yaw};
    const seat=(name,s)=>spots[name]={...add(name,s.standX,s.standZ,s.yaw),seat:s};
    for(const s of room.seats)seat(s.id,s);
    // Lying across the long cushion, feet towards the picture window.
    const sofa=room.sofa;
    seat('longSofa',{...sofa,lieYaw:-PI,lieX:4.033,bedZ:-2.113,restView:sofa.view});
    seat('curl',{...sofa,curl:true,lieYaw:-PI/2,cushionX:4.103,cushionZ:-1.957,
      edgeView:sofa.view,bedX:4,bedZ:-1.92});
    const floorYaw=2.96;
    const x=1.766,z=-3.234;
    seat('floor',{id:'floor',kind:'floor',curl:true,seat:.013,x,z,stand:.59,depth:.42,
      standX:x+Math.sin(floorYaw)*.59,standZ:z+Math.cos(floorYaw)*.59,yaw:floorYaw,lieYaw:floorYaw,
      cushionX:x,cushionZ:z,bedX:x,bedZ:z,view:sofa.view,edgeView:sofa.view});
    const machine=Apt.brewStation;
    add('machine',machine.x,machine.z,machine.yaw);
    add('fridge',4.805,3.402,-.132);
    add('wash',-3.053,3.512,.298);
    add('bath',-4.733,3.069,-.25);
    add('wc',-1.724,2.093,-.05);
    add('door',-.528,4.245,0);
    add('window',1.992,-4.067,3.05);
    // Keep the little camera lens clear of the mullion at x = 2.
    if(Apt.activities.photo)add('panorama',1.488,-4.067,3.077);
    add('mat',1.999,-1.107,-.963);
    add('kitchen',1.027,2.247,1.24);
    add('counter',2.036,1.651,.424);
    add('rug',1.765,-2.143,-.32);
    add('studio',-.795,-2.82,2.89);
    add('bedroom',-3.093,-2.011,-1.68);
    add('nook',-.744,-1.17,-2.1);
    return spots;
  };

  // Sight lines through a few deliberately centred doorway and aisle points
  // keep the route away from jambs. Use the same collision footprint as walk.
  Apt.homePaths=room=>{
    const margin=.319;
    function clear(a,b,r=margin){
      const mx=(a.x+b.x)*.5,mz=(a.z+b.z)*.5,dx=(b.x-a.x)*.5,dz=(b.z-a.z)*.5;
      const ax=Math.abs(dx),az=Math.abs(dz);
      for(const q of room.solids){
        const x=mx-q.x,z=mz-q.z,w=q.w+r,d=q.d+r;
        if(Math.abs(x)>w+ax||Math.abs(z)>d+az)continue;
        if(Math.abs(x*dz-z*dx)<=w*az+d*ax+1e-7)return false;
      }
      return true;
    }
    const via=[
      [-3.2,.667],[-3.2,-.53],[-3.176,-1.273],[-3.113,-3.991],[-4.32,-1.297],
      // Both ends of the desk chair need a clear line into the aisle.
      // With just the door and window nodes she overshoots the chair,
      // brakes mid-stride, then has to turn back into the same aisle.
      [-.56,.62],[-.56,-.61],[-.584,-1.276],[-.539,-1.852],
      [-.558,-2.604],[-.643,-3.197],[-1.136,-2.838],
      [-3.062,1.79],[-3.074,3.017],[-3.718,3.021],[-.514,1.94],[-.52,2.095],[-.47,3.73],
      [.912,.682],[1.55,.93],[1.528,-.918],[1.586,-2.128],[1.644,-4.125],
      // Leave the armrest along the gap in front of the dining chair.
      // Otherwise a trip to the low shelf starts away from the shelf.
      [2.1,-1.553],[2.344,-.871],[2.85,-.625],[3.29,-1.657],[2.309,.629],
      // The two corners of the occupied dining chair. The narrow
      // aisle to the sink is open immediately beside the place setting.
      [2.274,-.644],[3.571,-.631],
      [1.048,1.734],[1.012,3.613],[4.602,3.611],[4.842,2.122],[5.056,-.55],[4.21,-.502]
    ].map(([x,z])=>({x,z})).filter(p=>clear(p,p));
    const cost=(a,b)=>clear(a,b)?Math.hypot(a.x-b.x,a.z-b.z)+.13:Infinity;
    const edges=via.map(a=>via.map(b=>cost(a,b)));
    function plan(a,b){
      if(clear(a,b))return [b];
      const nodes=[...via,b],last=via.length,done=new Set(),prev=[];
      const dist=nodes.map(n=>cost(a,n));
      for(;;){
        let i=-1,best=Infinity;
        for(let j=0;j<=last;j++)if(!done.has(j)&&dist[j]<best){i=j;best=dist[j]}
        if(i<0)return null;
        if(i===last)break;
        done.add(i);
        for(let j=0;j<=last;j++){
          const score=best+(j===last?cost(nodes[i],b):edges[i][j]);
          if(score<dist[j]){dist[j]=score;prev[j]=i}
        }
      }
      const route=[];
      for(let i=last;i!=null;i=prev[i])route.unshift(nodes[i]);
      return route;
    }
    // Pick the clear side of the chair before the seated swivel starts.
    // Compare the walkable paths, including the turn into the first leg.
    function diningExit(seat,target){
      let best=Infinity,heading=seat.yaw;
      for(const yaw of [seat.yaw,seat.face+1.32,seat.face+1.85]){
        const sx=Math.sin(yaw),sz=Math.cos(yaw);
        let p={x:seat.x+sx*seat.stand,z:seat.z+sz*seat.stand};
        const nodes=plan(p,target);
        if(!nodes)continue;
        let cost=0;
        for(const q of nodes){
          const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
          if(!cost&&d>.15)cost+=.17*(1-(dx*sx+dz*sz)/d);
          cost+=d+.08;p=q;
        }
        if(cost<best){best=cost;heading=yaw}
      }
      return heading;
    }
    return {plan,clear,diningExit};
  };
})();
