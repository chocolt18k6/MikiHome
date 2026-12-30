'use strict';
// A series of paper landscapes for the idle monitor. Repaint only at
// a change of daylight, season or date and after a full-screen activity.
(()=>{
  const {PI,tau,sin,cos}=Apt;
  const print={
    ...Apt.festivalPalette,
    spring:['#706da5','#fda5ac','#ffe3bd','#fff1e0','#c6819a','#493c66','#fa9daf','#ffd1c9'],
    summer:['#3273a9','#73c8ce','#ffe6b7','#fff7bc','#408ba3','#213f60','#2c756c','#97c965'],
    autumn:['#65548a','#f88c6b','#ffce7e','#ffeda6','#b4454a','#3a2846','#e44929','#fc9628'],
    winter:['#465382','#87a4ce','#f4d7c0','#edf9ff','#687caa','#263e60','#cce7ec','#fdfeff'],
    newyear:['#8e334f','#e25e53','#fff0b4','#fff7ca','#935069','#3b2945','#e54c48','#ffdd9c']
  };
  function paint(c,{season,day},period){
    const night=period===2,snow=season==='winter'||season==='christmas';
    const random=Apt.seed(day^0x3467ae);
    const [sky,glint,light,sun,hill,ink,leaf,petal]=print[season];
    const line=(x,y,X,Y,r,color)=>{
      c.strokeStyle=color;c.lineWidth=r;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
    };
    const oval=(x,y,rx,ry,color,a=0)=>{
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fill();
    };
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    const path=(points,color)=>{
      c.fillStyle=color;c.beginPath();
      for(const [x,y] of points)c.lineTo(x,y);
      c.closePath();c.fill();
    };
    const gradient=(y1,y2,colors)=>{
      const g=c.createLinearGradient(0,y1,0,y2);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
    };
    const horizon=246,sign=(day%2)?1:-1;
    const daylight=night?['#151633',sky,hill]:period?[sky,glint,light]:[glint,light,sun];
    rect(0,0,960,400,gradient(0,horizon,daylight));
    const x=night?623:period?683:672,y=(night?91:period?123:78)+13*sin(day*.761);
    for(let i=0;i<7;i++)oval(x,y,58+i*9,58+i*9,sun+'0c');
    oval(x,y,55,55,night?'#ffefc8':sun);
    if(night)for(let i=0;i<94;i++){
      const X=960*random(),Y=135*random(),r=.4+1.4*random();
      if(i%12===0){line(X,Y-3*r,X,Y+3*r,r,light);line(X-2*r,Y,X+2*r,Y,r,light)}
      else oval(X,Y,r,r,'#f4f4ffb5');
    }
    for(let i=0;i<41;i++){
      const X=random()*1000,Y=random()*183+29;
      const w=35+random()*69;
      rect(X-w/2,Y,w,1.8+random()*3,night?'#dddfff28':sun+'5f');
      if(i%4===0)rect(X-w,Y+8,w*.63,1.4,light+'66');
    }
    // The coastal silhouette has three overlapping woodcut layers.
    const top=325+(day%3)*30;
    path([[0,241],[top-182,188],[top-85,155],[top-18,94],[top+20,94],[top+71,144],
      [top+161,182],[680,223],[895,211],[960,280],[0,280]],sky);
    path([[top-85,155],[top-18,94],[top+20,94],[top+71,144],[top+34,123],
      [top+39,140],[top+12,117],[top+6,134],[top-5,115],[top-49,149],[top-37,125]],night?'#adafc4':sun);
    path([[top-23,102],[top-64,164],[top-111,188],[top-29,121],[top-21,122]],glint+'75');
    for(let j=0;j<3;j++){
      const ridge=[];
      for(let x=0;x<=968;x+=8){
        const h=191+j*23+19*cos(x*.009+j*.71)+7*sin(x*.021+j*2.1)+5*random();
        ridge.push([x,h]);
      }
      path([...ridge,[960,265],[0,265]],[hill+'ce',ink+'af',ink][j]);
    }
    for(let i=0;i<48;i++){
      const X=i*21,Y=204+34*random(),w=8+23*random();
      rect(X,Y,w,horizon-Y,ink);rect(X+3,Y-8,3,8,ink);
      for(let j=0;j<3;j++)if(random()>.5)rect(X+3+5*j,Y+3,2.6,2.6,light);
    }
    rect(0,horizon,960,155,gradient(horizon,400,night?[sky,ink]:[glint,sky]));
    for(let i=0;i<144;i++){
      const y=horizon+random()*158;
      rect(random()*960,y,7+random()*82,random()*1.7+.5,random()>.5?light+'55':ink+'51');
      if(i%3===0)rect(x+random()*100-67,y,6+random()*32,2,sun+'b8');
    }
    for(let j=0;j<5;j++){
      const X=498+37*j,Y=118-24*sin(j*.53+day*.019)+7*random();
      line(X-7,Y-3,X,Y+1,1.9,ink);line(X,Y+1,X+9,Y-5,1.9,ink);
    }
    // A single local train crosses the inlet in successive prints.
    rect(0,295,960,10,ink);rect(0,293,960,2,sun);
    for(let j=0;j<8;j++){
      const X=18+j*135;
      rect(X,301,17,104,ink);line(X,336,X-37,302,6,ink);line(X+16,336,X+53,302,6,ink);
    }
    const offset=night?157:period?364:256;
    for(let i=0;i<3;i++){
      const X=offset+i*114,Y=258;
      rect(X,Y,110,31,ink);rect(X+5,Y-3,97,5,ink);rect(X+4,Y+3,102,22,light);
      rect(X+4,Y+18,102,6,season==='summer'?'#287980':'#d35546');
      for(let j=0;j<10;j++){
        rect(X+8+j*9.7,Y+6,7,9,night?'#ffb756':sky);
        if(j%4===1)rect(X+8+j*9.7,Y+16,7,10,ink+'96');
      }
      for(const j of [20,89])oval(X+j,Y+31,5,5,ink);
    }
    for(let i=0;i<6;i++){
      const X=45+173*i;
      rect(X,208,3.5,89,ink);rect(X-11,206,25,4,ink);
      c.strokeStyle=ink;c.lineWidth=1.7;c.beginPath();c.moveTo(X,206);
      c.quadraticCurveTo(X+86,226,X+173,206);c.stroke();
    }
    // The frame is overhung with blossom, maple, leaves or powdered snow.
    function twig(X,Y,angle,radius,depth){
      const X1=X+cos(angle)*radius,Y1=Y+sin(angle)*radius;
      line(X,Y,X1,Y1,Math.max(1.6,radius*.104),ink);
      if(depth>0){
        twig(X1,Y1,angle-.52,radius*.687,depth-1);
        twig(X1,Y1,angle+.442,radius*.638,depth-1);
      }else{
        for(let i=0;i<22;i++){
          const q=random()*tau,s=random()*47;
          const u=X1+cos(q)*s,v=Y1+sin(q)*s*.762;
          const tone=i%3===0?petal:leaf;
          if(snow)oval(u,v,7,3.7,tone);
          else if(season==='spring'||season==='newyear'){
            for(let j=0;j<5;j++)oval(u+4*cos(tau*j/5),v+4*sin(tau*j/5),4,3,tone,tau*j/5);
            oval(u,v,1.7,1.7,'#ffe699');
          }else oval(u,v,3.8,10,tone,q);
        }
      }
    }
    c.lineCap='round';
    const festive=Apt.festivalSky&&Object.hasOwn(Apt.festivalPalette,season);
    if(festive)Apt.festivalSky(season,{c,oval,rect,path,line,random,night,ink,light,x,y});
    else{twig(-42,-12,.39,113,3);twig(1003,-58,PI-.68,128,3)}
    for(let i=0;i<(!festive||snow?53:0);i++){
      const X=random()*960,Y=random()*400;
      oval(X,Y,1.4+random()*1.6,snow?2.5:4.6,(i%2?leaf:petal)+'be',sign*(1.82*random()-.5));
    }
    path([[0,350],[93,336],[213,353],[342,397],[697,394],[827,365],[960,331],[960,400],[0,400]],ink);
    // Fine grain breaks up large fields of flat colour at full resolution.
    for(let i=0;i<2700;i++)rect(random()*960,random()*400,random()*2.8,1,random()>.5?'#fff1cd1c':'#13162214');
  }
  const panels=new WeakMap();
  Apt.wallpaper=hero=>{
    const {life}=hero;
    if(!life?.memory)return;
    let panel=panels.get(hero);
    if(life.screen==='study'||life.scene.spot==='desk'&&hero.game.active){
      if(panel)panel.off=true;
      return;
    }
    if(!panel){
      const canvas=document.createElement('canvas');canvas.width=960;canvas.height=400;
      panel={canvas,ctx:canvas.getContext('2d',{alpha:false})};panels.set(hero,panel);
    }
    const {minute,memory}=life;
    const period=minute<355||minute>=1120?2:minute>920?1:0;
    const key=memory.day+'/'+memory.season+'/'+period;
    if(key!==panel.last){paint(panel.ctx,memory,period);panel.last=key}
    else if(!panel.off)return null;
    panel.off=false;return panel.canvas;
  };
})();
