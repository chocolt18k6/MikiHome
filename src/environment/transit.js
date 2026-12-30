'use strict';
// Tokaido, Shimbashi – Hamamatsucho and the Shiodome guideway.
// Reduced from MLIT National Land Numerical Information, Railway 2024,
// CC BY 4.0. See README.md for projection, offsets and attribution.
(()=>{
  const {sin,cos,rotation}=Apt;
  const lines=[
    {deck:10.7,width:11.6,tracks:2,points:[
      [718,-1171],[789,-1111],[849,-1052],[927,-952],[954,-899],[979,-852],
      [1004,-789],[1030,-702],[1092,-471],[1098,-449],[1139,-266],[1184,96],
      [1188,119],[1200,186],[1210,275],[1217,357],[1218,434],[1205,559],
      [1193,688],[1192,731],[1201,775],[1201,840],[1192,919],[1181,977],
      [1174,1027],[1182,1066],[1186,1087],[1196,1124],[1259,1254],[1337,1431]
    ]},
    {deck:5.6,width:20,tracks:4,points:[
      [690,-1140],[759,-1080],[849,-991],[889,-932],[922,-874],[975,-738],
      [1005,-656],[1027,-559],[1055,-436],[1083,-274],[1088,-248],[1098,-203],
      [1163,107],[1170,140],[1184,247],[1193,317],[1190,386],[1193,477],
      [1175,633],[1168,773],[1158,953],[1160,1065],[1163,1087],[1168,1112],
      [1177,1137],[1191,1167],[1234,1254],[1308,1422],[1318,1444]
    ]},
    {deck:16.4,width:9.1,tracks:2,points:[
      [1495,-536],[1536,-473],[1538,-469],[1551,-447],[1555,-439],[1557,-432],
      [1560,-424],[1562,-402],[1563,-384],[1561,-356],[1558,-341],[1554,-327],
      [1547,-313],[1539,-297],[1530,-284],[1513,-266],[1481,-241],[1396,-179],
      [1372,-162],[1346,-147],[1318,-133],[1304,-128],[1289,-122],[1230,-107],
      [1205,-101],[1198,-97],[1181,-92],[1178,-87],[1176,-79],[1176,-68],
      [1183,-31],[1214,79],[1232,154],[1239,191],[1242,214],[1246,244],
      [1251,309],[1254,332],[1257,352],[1262,369],[1270,389],[1279,405],
      [1289,419],[1314,453],[1366,518],[1420,588],[1407,687],[1241,801],
      [1239,833]
    ]}
  ];
  const sea=-Apt.observer.height;
  // Subdivide corners, then resample by *distance* rather than index:
  // the train keeps a constant speed through sparsely surveyed curves.
  for(const line of lines){
    let a=line.points.map(p=>Apt.cityPosition(...p));
    for(let n=0;n<3;n++){
      const next=[a[0]];
      for(let j=1;j<a.length;j++){
        const left=a[j-1],right=a[j];
        const k=Math.min(.25,13/Math.hypot(right[0]-left[0],right[1]-left[1]));
        for(const f of [k,1-k])next.push([Apt.mix(left[0],right[0],f),Apt.mix(left[1],right[1],f)]);
      }
      next.push(a.at(-1));a=next;
    }
    const d=[0];
    for(let i=1;i<a.length;i++)d.push(d.at(-1)+Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]));
    line.length=d.at(-1);
    function sample(q){
      let lo=0,hi=d.length-1;
      while(hi-lo>1){
        const j=(hi+lo)>>1;
        if(q<d[j])hi=j;else lo=j;
      }
      const f=(q-d[lo])/(d[hi]-d[lo]);
      return [Apt.mix(a[lo][0],a[hi][0],f),Apt.mix(a[lo][1],a[hi][1],f)];
    }
    line.at=(q,s=0)=>{
      const [x,z]=sample(q),l=sample(q-2.3),r=sample(q+2.3);
      const angle=Math.atan2(r[0]-l[0],r[1]-l[1]);
      return [x+s*cos(angle),z-s*sin(angle),angle];
    };
  }

  // Clearance under elevated tracks and across the depot. The road
  // model has real crossings, so its trees cannot use height alone.
  const spans=[];
  for(const {points,width,deck} of lines){
    for(let i=1;i<points.length;i++){
      const [x,z]=Apt.cityPosition(...points[i-1]);
      const [X,Z]=Apt.cityPosition(...points[i]),dx=X-x,dz=Z-z;
      spans.push({x,z,dx,dz,inv:1/(dx*dx+dz*dz),half:width*.5,bottom:deck-2.18});
    }
  }
  Apt.trackClearance=(x,z,pad)=>{
    let height=Infinity;
    for(const s of spans){
      const a=x-s.x,b=z-s.z;
      const t=Apt.clamp((a*s.dx+b*s.dz)*s.inv);
      if((a-s.dx*t)**2+(b-s.dz*t)**2<(s.half+pad)**2)height=Math.min(height,s.bottom);
    }
    return height;
  };

  // Service lanes, planting pockets and plazas between the measured
  // footprints. They are an impression of the ground level at this scale.
  Apt.avenueBeds=[
    [1190,-73,38],[1194,-82,47],[1201,-87,34],[1209,-88,31],
    [1222,-94,43],[1229,-94,44],[1236,-95,37],[1243,-94,38],
    [1204,-7,32],[1207,-2,33],[1210,3,39],[1220,5,46],[1227,5,32],
    [1235,11,54],[1244,12,44],[1251,16,44],[1258,16,54],[1266,16,39],
    [1275,14,54],[1284,12,45],[1299,-36,45],[1295,-45,38],[1297,-53,38],
    [1268,46,42],[1263,41,36],[1264,28,38],[1273,29,41],[1278,39,47],
    [1196,-245,41],[1204,-246,38],[1214,-246,47],[1222,-249,43],
    [1143,-213,36],[1139,-209,32],[1142,-225,43],[1146,-247,38]
  ];
  Apt.railGround=c=>{
    const paint=(pts,width,ink,dash=[])=>{
      c.beginPath();c.moveTo(...pts[0]);
      for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
      c.strokeStyle=ink;c.lineWidth=width;c.setLineDash(dash);c.stroke();
    };
    const access=(pts,w)=>{
      paint(pts,w+3.7,'#c1bcaf');paint(pts,w,'#595a5d');
      paint(pts,.86,'#c2bfb0',[4.6,8.9]);
    };
    const way=(pts,w)=>{
      paint(pts,w+.89,'#afad9e');paint(pts,w,'#bdb3a4');
      paint(pts,.83,'#868483',[1.78,1.46]);
    };
    for(const [i,{points,width}] of lines.entries()){
      paint(points,width+2.24,i===2?'#7b7973':'#66635e');
      paint(points,1.71,'#535453',[5.3,9.75]);
    }
    const verge=[[1086,-257],[1102,-175],[1134,-33],[1169,135],[1186,260],[1189,417],[1185,513]];
    paint(verge,31.8,'#6c6963');
    // Match the bend in the west side of the right of way.
    const west=[[1070,-237],[1089,-148],[1121,4],[1143,105],[1156,153],[1165,234],[1175,338],[1173,464]];
    access(west,5.62);
    const service=[[1103,-249],[1125,-150],[1148,-21],[1172,107],[1191,232],[1199,344],[1198,465]];
    paint(service,11,'#858178');
    paint(service,6,'#65625e');paint(service,2.4,'#a29b85',[3,6.3]);
    paint([[1116,-216],[1126,-139],[1145,-22],[1170,117],[1190,246]],1.37,'#b1ac9c');
    paint([[1119,-217],[1129,-140],[1148,-23],[1173,116],[1193,245]],1.17,'#b1ac9c');
    access([[1173,-104],[1212,-114],[1269,-128],[1301,-135]],11);
    access([[1278,-127],[1292,-86],[1296,-39],[1298,-6],[1298,20],[1324,62],[1379,131]],6.7);
    way([[1199,-4],[1234,5],[1262,8],[1297,7]],9);
    way([[1201,15],[1230,26],[1257,17],[1296,11]],6);
    way([[1217,39],[1241,52],[1260,64],[1283,93],[1295,127]],4);
    way([[1242,-11],[1245,-51],[1243,-71],[1245,-91],[1273,-97]],6);
    way([[1192,-78],[1212,-85],[1257,-98],[1287,-103]],8);
    paint([[1200,-3],[1222,7],[1281,17]],8,'#5b7547');
    paint([[1260,23],[1268,47],[1283,44]],14.1,'#627a50');
    paint([[1194,-81],[1208,-90],[1243,-97]],6,'#5e7a41');
    for(const [e,n,r] of Apt.avenueBeds){
      c.beginPath();c.arc(e,n,r*.092,0,Apt.tau);c.fillStyle='#627852';c.fill();
    }
    c.setLineDash([]);
  };

  // Station halls and pedestrian bridges at the two ends of the run.
  // These footprints include the tracks. Leave a clear undercroft with
  // at least 5.3 m over the commuter railheads instead of solid walls.
  const concourse=new Map([
    [3025,16.96],[3383,15.86],[3075,11.38],[3645,11.36],[3185,11.73],[3659,11.21],
    [3660,10.96],[3715,10.92],[3648,11.11],[3572,11.84],[3138,16.8]
  ]);
  Apt.railHall=(b,solid,i,x,z,angle,w,d,h)=>{
    const bottom=concourse.get(i);
    if(!bottom)return false;
    b.local(x,z,angle,()=>{
      const shell=h-bottom;
      solid(0,sea+h-shell/2,0,w,shell,d,0xbfbcb1,shell>3.7?15:0,0x929598,16);
      solid(0,sea+bottom,0,w+.79,.347,d+.83,0x474c52);
      // Roof ventilation monitors. These run along the long side.
      const long=w>d;
      const bay=Math.max(w,d)*.91,span=Math.min(w,d);
      for(const s of [-1,1]){
        const offset=span*.236*s;
        solid(long?0:offset,sea+h+.258,long?offset:0,long?bay:span*.166,.491,long?span*.166:bay,
          0x787e7c,0,0xc9c7bc);
      }
    });
    return true;
  };

  function platforms(b,solid,line,lo,hi){
    const count=Math.ceil((hi-lo)/14.2),d=(hi-lo)/count;
    const y=sea+line.deck;
    for(let j=0;j<count;j++){
      const [x,z,a]=line.at(lo+(j+.5)*d);
      b.local(x,z,a,()=>{
        const steel=j%2?0xc9c9c5:0xacaaa4;
        solid(0,y+2.71,0,.445,5.44,.509,0x5c5b58);
        solid(0,y+5.18,0,27.3,.27,.48,0x494b4c);
        solid(0,y+5.62,0,28.61,.62,d+.094,0x565a58,0,steel,16);
        for(const s of [-1,1]){
          solid(s*11.83,y+.24,0,4.16,1.69,d+.048,0x50555a,0,0x9a9897);
          solid(s*10.1,y+1.102,0,.43,.044,d,0xe9c475);
          solid(s*12.34,y+3.02,0,.395,4.34,.46,0x808184);
          solid(s*10.84,y+4.96,0,.31,.21,d*.893,0xd8dfda,5,0xd8dfda,5);
          solid(s*7,y+5.99,0,1.29,.15,d-.45,0x9f9d95,0,0x9eacae);
        }
      });
    }
  }

  // Decks, concrete coping, suspended cross-beams and station canopies
  // stay in the static city draw. Track space is packed as u, metres, line
  // so the sleepers and rail heads bend continuously around a curve.
  Apt.tracks=(b,solid)=>{
    for(const [i,line] of lines.entries()){
      const {length,at,tracks,width,deck}=line;
      const count=Math.ceil(length/6.4),top=sea+deck,edge=width/2;
      const samples=Array.from({length:count+1},(_,j)=>{
        const [x,z,a]=at(j*length/count);
        return [x,z,cos(a),-sin(a)];
      });
      function strip(x0,y0,x1,y1,c,m=0){
        const start=b.data.length;
        b.grid(1,count,c,m,(u,v)=>{
          const [x,z,c,s]=samples[Math.round(v*count)],dx=u?x1:x0;
          const n=y0===y1?[0,1,0]:[Math.sign(x0)*c,0,Math.sign(x0)*s];
          return [[x+dx*c,top+(u?y1:y0),z+dx*s],n];
        });
        if(m===26)for(let j=0;j<=count;j++)for(let k=0;k<2;k++){
          const p=start+(j*2+k)*10+6;
          b.data[p]=k*tracks;
          b.data[p+1]=j*length/count;
          b.data[p+2]=i;
        }
      }
      strip(-edge,0,edge,0,0,26);
      for(const s of [-1,1]){
        const x=edge*s;
        strip(x,-2.02,x,.61,0x817e79);
        strip(x,.61,x-.34*s,.61,0xd5d1c7);
        strip(x-.34*s,.61,x-.34*s,0,0x847f78);
        if(i!==2){
          const t=s*width*.26;
          strip(t-.037,5.14,t+.037,5.14,0x463f39);
        }
      }
      for(let q=13;q<length-11;q+=31.1){
        const [x,z,a]=at(q);
        if(Math.hypot(x,z)>1050)continue;
        b.local(x,z,a,()=>{
          // Shared overhead beam where the guideway crosses the tracks.
          const bridge=i===2&&q>646&&q<949;
          const span=bridge?14:0;
          solid(-span*.5,top-2.17,0,Math.max(width-.75,span+2.3),1.24,1.91,0x8f8d84);
          solid(-span,sea+deck*.5-1,0,width*.285,deck-1.6,1.85,0xaaa498);
          if(i===2)return;
          for(const s of [-1,1])solid(s*(edge-.167),top+3.45,0,.225,6.91,.227,0x6c706d);
          solid(0,top+6.43,0,width+.56,.36,.36,0x807971);
          if(q<680||q>2240)return;
          for(const s of [-1,1])solid(s*width*.26,top+5.71,0,.15,1.39,.176,0x685f55);
        });
      }
      if(i===1){
        platforms(b,solid,line,786,997);
        platforms(b,solid,line,1981,2226);
        // Small maintenance sheds and electrical cabinets in the strip
        // between the parallel viaducts. Clear of the running envelope.
        const rand=Apt.seed(1370);
        for(let q=1019;q<1468;q+=26+rand()*10){
          const [x,z,a]=line.at(q,-14.63);
          b.local(x,z,a,()=>{
            const length=6.42+rand()*9.73;
            const roof=rand()<.5?0x919794:0x90a5ab;
            if(rand()>.454){
              solid(0,sea+1.92,0,5.17,3.78,length,0x9c9384,0,roof,16);
              solid(0,sea+4.03,0,5.61,.52,length+.63,0x717876,0,roof);
              solid(-1.27,sea+4.54,-.234*length,1.18,.68,1.9,0xe0ded2);
            }else{
              solid(-1.23,sea+.42,0,3.4,.84,length*.86,0x726e61);
              for(let j=-1;j<=1;j++)
                solid(-1.23,sea+1.54,j*length*.248,2.17,1.56,length*.187,0x817d76,0,0xc8c0b5);
            }
            solid(-1,sea+2.88,length*.69,.248,5.76,.248,0x595657);
            solid(-1,sea+5.648,length*.69,.974,.481,.974,0xe2d092,5,0xe2d092,5);
          });
        }
      }
      // Shiodome station and its platform roof on the elevated line.
      if(i===2){
        const [x,z,a]=at(1283);
        b.local(x,z,a,()=>{
          for(const s of [-1,1]){
            solid(6*s,top+1.06,0,3,.83,81,0xbcb4a5);
            solid(7.4*s,top+3.2,0,.3,5.4,81,0x84999d,15);
          }
          solid(0,top+6.12,0,16,.81,84,0x8f9497,0,0xaeaeb1,16);
          solid(0,top+6.65,0,5.62,.44,78,0x718a96);
        });
      }
    }
  };

  // A short service between the station roofs. The two directions have
  // independent headways. Distance has a continuous derivative at the
  // ends of both ramps. The train is stationary under cover at the seam.
  const cars=8,run=99,ramp=18;
  Apt.trainPoses=(seconds,minutes,out)=>{
    let count=0;
    if(minutes>=48&&minutes<300)return 0;
    const line=lines[1];
    for(const sign of [1,-1]){
      const t=sign===1?(seconds+31)%151:(seconds+137)%189;
      if(t>=run)continue;
      const f=t<ramp?t*t/(2*ramp):t>run-ramp?run-ramp-(run-t)**2/(2*ramp):t-ramp*.5;
      const q=1496+sign*(f/(run-ramp)-.5)*1190;
      for(let j=0;j<cars;j++){
        const mid=q+sign*(j-3.5)*20;
        const [x,z]=line.at(mid-7.4,sign*2.5),[X,Z]=line.at(mid+7.4,sign*2.5);
        const m=rotation(Math.atan2(sign*(X-x),sign*(Z-z)),(x+X)*.5,(z+Z)*.5);
        m[13]=sea+line.deck+.16;
        out.set(m,count++*16);
      }
    }
    return count;
  };
  Apt.commuter=(gl,program)=>{
    const b=new Apt.Batch();
    const part=(x,y,z,w,h,d,c,m=27)=>b.box(x,y,z,w,h,d,c,m);
    part(0,.67,0,2.68,.84,18.65,0x48494c);
    part(0,2.29,0,3.05,2.98,19.48,0xc6cbcf);
    part(0,3.85,0,2.85,.23,19.4,0xc4c7c6);
    part(0,4,0,2.45,.16,19,0xb7b6b1);
    part(0,1.97,0,1.36,2.56,20.06,0x404347);
    for(const s of [-1,1]){
      part(0,4.17,s*4.67,1.99,.32,4.2,0x859095);
      part(0,4.35,s*4.67,1.34,.062,3.27,0x565e62);
      part(1.54*s,1.91,0,.05,.39,19.48,0x308d82);
      part(1.54*s,3.46,0,.056,.126,19.48,0x479981);
      for(let j=-2;j<=2;j++)part(1.539*s,2.72,j*4.04,.05,1.06,2.58,0x394858,28);
      for(let j=-1.5;j<2;j++){
        part(1.559*s,2.14,j*4.04,.05,2.15,1.39,0xa8acae);
        part(1.588*s,2.67,j*4.04,.03,.94,1.12,0x475461,28);
      }
      part(0,2.6,9.77*s,2.68,1.26,.08,0x354651);
      for(const side of [-1,1])part(side*1.15,1.78,s*9.784,.36,.31,.12,s<0?0xdf4a33:0xfff5d6,29);
    }
    const draw=b.upload(gl,'instances'),poses=new Float32Array(cars*2*16);
    const slot=gl.getUniformLocation(program,'cars[0]');
    return (seconds,minutes)=>{
      const n=Apt.trainPoses(seconds,minutes,poses);
      if(n){
        gl.uniformMatrix4fv(slot,false,poses,0,n*16);
        draw(n);
      }
    };
  };
})();
