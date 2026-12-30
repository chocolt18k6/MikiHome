'use strict';
// The same coastal railway print as the rest of the year. These inks
// and cut-paper foregrounds change along with the objects in the rooms.
Apt.festivalPalette={
  christmas:['#334971','#7897bc','#ffc7a1','#fff2ce','#855568','#202f4d','#badddd','#fffdf3'],
  valentine:['#983962','#f490a2','#ffd1b6','#fff2ca','#9e5d76','#442743','#b71c44','#ffdfbe'],
  birthday:['#745f9c','#e99799','#ffde99','#fff5c9','#a2759a','#492e56','#f9606c','#f2b052'],
  qixi:['#2d3069','#5766a5','#bbaaed','#ffedc6','#675893','#202044','#82d6ca','#ffe197'],
  lunar:['#762240','#d84938','#ffaf54','#fff5bb','#902e37','#49213b','#ff743a','#ffdf82']
};
Apt.festivalSky=(season,{c,oval,rect,path,line,random,night,ink,light,x,y})=>{
  const {PI,tau,sin,cos}=Apt;
  const cream='#fff2c6',gold='#ffcf61',pink='#fc9098',red='#d82745';
  const palette=[red,cream,gold,'#84d9c6','#ce9bdf',pink];
  function local(u,v,r,tilt,draw){
    c.save();c.translate(u,v);c.scale(r,r);c.rotate(tilt);draw();c.restore();
  }
  function star(u,v,r,tint=cream,n=4){
    path(Array.from({length:2*n},(_,i)=>{
      const a=i*PI/n,s=i%2?r*(n===4?.27:.514):r;
      return [u+s*sin(a),v-s*cos(a)];
    }),tint);
  }
  function balloons(love){
    function balloon(u,v,r,tint,tilt){
      local(u,v,r,tilt,()=>{
        for(const s of [-1,1])line(21*s,23,10*s,63,2,ink);
        path([[-13,58],[13,58],[10,73],[-10,73]],ink);
        rect(-12,60,24,3,cream);
        if(love){
          c.fillStyle=tint;c.beginPath();c.moveTo(0,-28);
          c.bezierCurveTo(-31,-66,-79,-21,0,37);
          c.bezierCurveTo(79,-21,31,-66,0,-28);c.fill();
          oval(-21,-24,5,9,cream,-2.42);
          oval(-26,-13,2,3,cream);
        }else{
          oval(0,-5,36,42,tint);oval(0,-4,24,41,cream);oval(0,-4,12,41,tint);
          rect(-14,32,28,8,ink);rect(-14,34,28,2,cream);
          for(let j=-1;j<=1;j++)star(21*j,-7,7,j?tint:cream,5);
        }
      });
    }
    balloon(828,107,1.19,love?'#be1b44':red,.106);
    balloon(747,144,.556,love?pink:'#58aca5',-.127);
    balloon(185,127,.76,love?'#ec4470':'#ae72be',-.16);
    balloon(260,60,.42,red,.131);
    if(love){
      for(let i=0;i<16;i++){
        local(953*random(),187*random(),.54+.58*random(),random()*1.36-.7,()=>{
          const color=i%3===0?red:cream;
          oval(-3.4,0,4,7,color,-.68);oval(3.4,0,4,7,color,.68);
        });
      }
      for(const side of [-1,1]){
        const base=side<0?0:960;
        for(let i=0;i<6;i++){
          const u=base-side*random()*113,v=135+random()*251;
          line(base-side*31,386,u,v,6,ink);
          for(let j=0;j<4;j++)oval(u-24*side,v+42+j*17,8,26,ink,side*(j%2?-1.1:1.09));
          for(let k=0;k<8;k++)oval(u+14*cos(k*PI/4),v+14*sin(k*PI/4),14,11,k%2?red:pink,k*PI/4);
          oval(u,v,9,10,cream);
        }
      }
    }else{
      const p=u=>[u*960,-3+178*u*(1-u)];
      for(let j=0;j<19;j++){
        const [a,h]=p(j/19),[d,g]=p((j+1)/19);
        line(a,h,d,g,3,ink);
        path([[a,h],[d,g],[(a+d)/2,h+39]],palette[(j*5+2)%6]);
      }
      for(let j=0;j<52;j++)local(random()*960,random()*236,.54+random(),random()*PI,
        ()=>rect(0,0,3,10,palette[j%6]));
      // Little date banner near the railway bridge.
      local(780,283,1,-.068,()=>{
        for(const s of [-1,1])line(96*s,-18,96*s,112,5,ink);
        rect(-104,-13,208,66,ink);rect(-98,-8,196,56,cream);
        oval(-59,20,12,18,ink);oval(-59,20,7,13,cream);
        line(-24,2,-36,22,5,ink);line(-36,23,-12,23,5,ink);line(-18,8,-18,38,5,ink);
        oval(4,22,4,4,red);
        for(const a of [32,61]){
          line(a-9,10,a,1,5,ink);line(a,1,a,38,5,ink);line(a-7,38,a+7,38,5,ink);
        }
      });
    }
  }
  if(season==='christmas'){
    // Fir trees in the foreground, snow along every bough.
    for(const [u,v,r] of [[117,389,.74],[23,404,1.24],[801,412,.658],[923,406,1.22]]){
      local(u,v,r,0,()=>{
        rect(-7,-123,14,124,ink);
        for(let j=0;j<4;j++){
          const w=111-j*18,h=-27-42*j;
          path([[-w,h],[0,h-119],[w,h]],ink);
          path([[-w*.816,h-18],[0,h-119],[w*.893,h-13],[8,h-51]],'#dfecf8');
          for(let i=0;i<5;i++)oval((i-2)*w*.32,h-9-(i-2)**2*3,4,4,i%2?red:gold);
        }
        star(0,-272,21,gold,5);
      });
    }
    // Two reindeer pull a little sleigh in front of the moon.
    local(x-85,y+3,1,-.167,()=>{
      for(let i=0;i<27;i++)star(-174+random()*168,random()*31,1+random()*6,cream);
      path([[-31,8],[23,8],[36,-4],[25,20],[-21,20]],ink);
      line(-22,25,24,25,4,ink);line(24,25,34,19,3,ink);
      line(-11,20,-11,25,3,ink);line(11,20,11,25,3,ink);
      oval(-14,1,16,14,ink);oval(7,-3,8,11,ink);oval(9,-16,6,6,ink);
      path([[3,-19],[11,-20],[0,-28]],red);
      for(let i=0;i<2;i++){
        const u=59+i*53,v=-4-5*i;
        line(u-31,v+7,u+13,v-1,1.7,ink);
        oval(u,v,15,6,ink);
        line(u+9,v,u+15,v-12,6,ink);oval(u+17,v-11,7,4,ink);
        for(const s of [-1,1]){
          line(u+12,v-12,u+12+8*s,v-22,2,ink);
          line(u+10*s,v+3,u+18*s,v+9,3,ink);
          line(u+5*s,v+1,u+13*s,v+13,2.5,ink);
        }
        if(i)oval(u+24,v-11,2.7,2.7,red);
      }
    });
  }else if(season==='valentine'||season==='birthday')balloons(season==='valentine');
  else if(season==='qixi'){
    // Starlight along the Milky Way, with two birds flying in from the reeds.
    for(let j=0;j<830;j++){
      const t=random(),u=249+632*t,v=12+147*t*t+20*sin(t*tau*1.4)+(random()+random()-1)*50;
      const r=.44+random()*1.47;
      oval(u,v,r,r,j%8===0?gold:'#fff0caab');
    }
    for(const [u,v,r] of [[415,64,18],[603,122,14],[541,61,6],[352,52,7]]){
      oval(u,v,r*1.51,r*1.51,'#fff8bf23');star(u,v,r*1.36,cream);star(u,v,r*.62,gold);
    }
    for(const s of [-1,1]){
      const base=s>0?960:0;
      for(let i=0;i<4;i++){
        const u=base-s*(97+43*i),v=49*i+26;
        line(base,-19,u,v,5,ink);
        for(let j=0;j<8;j++){
          const a=.32+random()*.68;
          oval(base*(1-a)+u*a,v*a+(j%2?7:-15),31,6,ink,s*(j%2?-1.1:.54));
        }
        local(u,v,1,s*(i%2?.129:-.089),()=>{
          line(0,0,0,21,2,gold);
          rect(-11,19,22,72,palette[2+i]);
          for(let j=0;j<5;j++)rect(-4,27+j*12,7+(j%2)*3,3,ink);
        });
      }
    }
  }else if(season==='lunar'){
    for(const [u,v,r,tint] of [[204,81,66,cream],[511,58,41,gold],[818,158,51,cream]]){
      for(let j=0;j<34;j++){
        const t=j*tau/34,k=r*(.635+.364*(j%2));
        line(u+k*.47*sin(t),v+k*.47*cos(t),u+k*sin(t),v+k*cos(t),2,tint);
        oval(u+k*sin(t)*1.17,v+k*cos(t)*1.17,2,2,tint);
      }
      star(u,v,11,gold);
    }
    for(const [u,v,r] of [[58,85,1.11],[146,157,.61],[901,103,1.26],[787,45,.652]]){
      local(u,v,r,0,()=>{
        line(0,-232,0,77,3,ink);oval(0,0,49,41,ink);
        oval(0,0,45,39,'#df3025');oval(0,0,34,39,'#f05227');oval(0,0,15,39,'#ff8140');
        for(const s of [-1,1]){
          rect(-21,37*s-6,42,12,ink);rect(-17,37*s-2,34,4,gold);
        }
        oval(0,52,6,6,gold);
        path([[0,55],[-9,103],[9,103]],red);
        rect(-7,81,14,3,gold);
      });
    }
  }
  // Keep the foreground cool beside the brightest sunset inks.
  if(night)rect(0,0,960,400,ink+'0d');
};
