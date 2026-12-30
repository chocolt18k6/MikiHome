'use strict';
// Original key art for the little cinema in MikiHome. Shapes live in a
// 700 × 990 paper space, independent of the render buffer and UI language.
(()=>{
  const {tau}=Apt;
  Apt.keyArt=Object.create(null);
  const serif='"Noto Serif JP","Yu Mincho","MS Mincho","Noto Serif CJK JP",serif';
  const sans='"Noto Sans JP","Yu Gothic","Meiryo","Noto Sans CJK JP",sans-serif';
  const roman='Georgia,serif',latin='Arial,sans-serif';
  let grain;
  function stock(){
    if(grain)return grain;
    grain=document.createElement('canvas');
    grain.width=grain.height=144;
    const g=grain.getContext('2d'),p=g.createImageData(144,144),r=Apt.seed(971);
    for(let i=0;i<p.data.length;i+=4){
      const col=r()<.5?0:255;
      p.data[i]=p.data[i+1]=p.data[i+2]=col;p.data[i+3]=Math.floor(r()*10);
    }
    g.putImageData(p,0,0);return grain;
  }
  Apt.drawPoster=(canvas,id,width=784)=>{
    const meta=Apt.posters[id],number=Object.keys(Apt.posters).indexOf(id)+1;
    const render=Apt.keyArt[id];
    if(!render||!meta)throw Error('Unknown print '+id);
    canvas.width=width;canvas.height=Math.round(width*99/70);
    const c=canvas.getContext('2d',{alpha:false});
    c.scale(width/700,canvas.height/990);c.lineJoin='round';c.lineCap='round';
    const random=Apt.seed(297106+number*7121);
    const at=(x,y,s,a,fn,sy=s)=>{
      c.save();c.translate(x,y);c.rotate(a);c.scale(s,sy);fn();c.restore();
    };
    const fade=(opacity,fn)=>{c.save();c.globalAlpha*=opacity;fn();c.restore()};
    const path=(d,color,stroke,w=1)=>{
      const p=new Path2D(d);
      if(color){c.fillStyle=color;c.fill(p)}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
    };
    const clip=(d,fn)=>{c.save();c.clip(new Path2D(d));fn();c.restore()};
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    const dot=(x,y,r,color,h=r,a=0)=>{
      c.beginPath();c.ellipse(x,y,r,h,a,0,tau);c.fillStyle=color;c.fill();
    };
    const rule=(x,y,u,v,color,w=1)=>{
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=color;c.stroke();
    };
    const stops=(g,colors)=>{colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g};
    const wash=(y,z,...colors)=>stops(c.createLinearGradient(0,y,0,z),colors);
    const halo=(x,y,r,...colors)=>stops(c.createRadialGradient(x,y,0,x,y,r),colors);
    const paper=(...colors)=>rect(0,0,700,990,colors.length===1?colors[0]:wash(0,990,...colors));
    function text(value,x,y,size,color,font=serif,weight=600,align='center',max=680){
      c.fillStyle=color;c.font=weight+' '+size+'px '+font;c.textAlign=align;c.textBaseline='middle';
      c.fillText(value,x,y,max);
    }
    function track(word,x,y,size,spacing,color,font=latin,weight=600){
      const letters=Array.from(word);
      letters.forEach((ch,i)=>text(ch,x+spacing*(i-(letters.length-1)/2),y,size,color,font,weight));
    }
    function down(word,x,y,size,color,pitch=size*1.21,font=serif,weight=600){
      for(const ch of word){
        const comma='、。'.includes(ch);
        text(ch,x+(comma?.54*size:0),y-(comma?.58*size:0),size,color,font,weight);
        y+=comma?pitch*.72:pitch;
      }
    }
    function credits(y,ink,accent=ink){
      const date=['7.19','8.31','4.12','9.25','11.2','8.15','2.14','5.4','6.30','6.7','12.6','7.27'][number-1];
      text('劇場アニメーション　「'+meta.title+'」　製作委員会',325,y-8,10.8,ink,sans,500,'center',345);
      text('M I K I   H O M E      •      A N I M A T I O N       /       T E A S E R     '+String(number).padStart(2,'0'),325,y+9,8.4,ink,latin,600);
      rule(135,y-15,135,y+15,ink,1);rule(515,y-15,515,y+15,ink,1);
      text('映 画',86,y-3,17,ink,serif,700);text('C I N E M A',86,y+13,7,ink,latin,700);
      text(date,571,y,30,accent,roman,700);text('公開',634,y+3,15,ink);
    }
    function star(x,y,r,col,angle=0){
      at(x,y,r,angle,()=>path('M0 -1 Q.06 -.12 .81 0 Q.055 .086 0 1 Q-.048 .1 -.81 0 Q-.09 -.1 0 -1',col));
    }
    function stars(n,bottom,col){
      for(let j=0;j<n;j++){
        const x=700*random(),y=bottom*random();
        if(j%14===0)star(x,y,3+random()*6,col);
        else dot(x,y,.35+1.46*random(),col);
      }
    }
    function skyline(y,max,col,lit,span=24){
      let x=-80;
      while(x<750){
        const w=6+random()*span,h=(.13+random()*.87)*max;
        rect(x,y-h,w,h+2,col);
        if(random()<.55){
          rect(x+w*.31,y-h-6,w*.59,8,col);
          if(random()<.32)rule(x+w*.6,y-h-3,x+w*.6,y-h-28,col,1.6);
        }
        if(lit)for(let j=0;j<Math.floor(h/9);j++)for(let k=0;k<Math.floor(w/6);k++)
          if(random()<.29)rect(x+2+6*k,y-h+3+j*9,2.1,3,lit);
        x+=w*(.61+.51*random());
      }
    }
    function petal(x,y,r,a,col){
      at(x,y,r,a,()=>path('M0 0 Q-.95 -.48 -.34 -1.62 L0 -1.32 L.24 -1.63 Q1.05 -.38 0 0',col));
    }
    function gusts(n,colors){
      for(let j=0;j<n;j++)petal(700*random(),970*random(),1+9*random(),random()*tau,colors[j%colors.length]);
    }
    function cloud(x,y,s,col,shade){
      at(x,y,s,0,()=>{
        path('M-100 0 Q-95 -7 -73 -8 Q-69 -20 -43 -14 Q-24 -55 10 -39 Q38 -104 89 -76 Q113 -67 127 -42 Q156 -47 171 -22 Q205 -22 217 -8 L293 -4 Q174 3 23 2Z',col);
        path('M-32 -1Q-16 -21 5 -18Q16 -39 41 -23Q70 -54 93 -38Q106 -54 127 -42Q159 -45 171 -22Q200 -24 217 -8L260 -6Z',shade);
        rect(-141,9,159,2,col);rect(49,14,141,1.8,col);
      });
    }
    const kit={c,meta,random,at,fade,path,clip,rect,rule,dot,wash,halo,paper,text,track,down,credits,
      star,stars,skyline,petal,gusts,cloud,serif,sans,roman,latin};
    Apt.posterCast(kit);render(kit);
    c.fillStyle=c.createPattern(stock(),'repeat');c.fillRect(0,0,700,990);
    return canvas;
  };
})();
