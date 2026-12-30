'use strict';
// Night Relay runs on the monitor. The same fixed step drives keyboard,
// touch and the optional over-the-shoulder camera.
Apt.arcade=()=>{
  let buffer=0,distance=0,vy=0;
  const g={active:false,over:false,frame:0,height:0,score:0,best:0,gate:0,
    stop(){g.active=g.over=false;g.height=0;vy=buffer=0;g.frame++},
    press(){
      if(!g.active||g.over){
        g.active=true;g.over=false;g.score=0;g.height=0;g.gate=468;
        distance=vy=buffer=0;g.frame++;return;
      }
      if(!g.height)vy=7;
    },
    update(dt){
      if(!g.active||g.over)return;
      buffer+=dt;
      while(buffer>=1/60&&!g.over){
        buffer-=1/60;
        g.height=Math.max(0,g.height+vy);vy=g.height>0?vy-.42:0;
        const speed=Math.min(4.4,2.72+g.score*.076);
        distance+=speed;g.gate-=speed;g.frame++;
        if(Math.abs(g.gate-99)<17&&g.height<19){g.over=true;break}
        if(g.gate< -20){
          g.gate=496;g.score++;g.best=Math.max(g.score,g.best);
        }
      }
    },
    get distance(){return distance}
  };
  return g;
};

// Original layered pixel art, drawn locally. Static parts of the skyline
// are baked once. The screen stays on its title scene until a run starts.
Apt.monitor=()=>{
  const make=()=>{const c=document.createElement('canvas');c.width=480;c.height=200;return c};
  const panel=make(),land=make(),rng=Apt.seed(114);
  let ctx=land.getContext('2d'),last=-1;
  const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.floor(x),Math.floor(y),w,h)};
  const gradient=ctx.createLinearGradient(0,0,0,163);
  for(const [h,c] of [[0,'#191940'],[.32,'#634999'],[.59,'#e66494'],[.82,'#ffac7d'],[1,'#624395']])
    gradient.addColorStop(h,c);
  rect(0,0,480,200,gradient);
  for(let i=0;i<107;i++){
    const x=rng()*480,y=rng()*70;
    rect(x,y,1,1,'#f3cdff');if(i%13===0){rect(x-2,y,5,1,'#fff2bf');rect(x,y-2,1,5,'#fff2bf')}
  }
  for(let i=0;i<33;i++)rect(rng()*472,40+rng()*71,8+Math.floor(rng()*57),2,'#f8a8c04a');
  for(let y=-49;y<=49;y++){
    const r=Math.floor(Math.sqrt(49*49-y*y));
    if(y<4||y%8>2)rect(328-r,78+y,2*r,1,y<1?'#ffe59e':'#ffbc79');
  }
  for(const layer of [0,1,2]){
    const shade=['#a55191','#5b457f','#2e325c'][layer];
    for(let x=0;x<480;x+=2){
      const h=20*Math.sin(.018*x+layer)+7*Math.cos(x*.058)+4*Math.sin(x*.1+layer);
      const y=Math.floor(101+13*layer+.12*(120-Math.abs(x-328))+h+rng()*3);
      rect(x,y,2,166-y,shade);
    }
  }
  for(let x=0;x<480;){
    const w=6+Math.floor(12*rng()),y=120+Math.floor(35*rng());
    rect(x,y,w,167-y,'#212344');rect(x+3,y-4,3,5,'#212344');
    for(let j=0;j<8;j++)rect(x+1+rng()*(w-2),y+3+rng()*(160-y),2,1,j%2?'#f69a86':'#9386d6');
    x+=w+1;
  }
  const text=(s,x,y,size,c)=>{
    ctx.font='900 '+size+'px monospace';ctx.fillStyle=c;ctx.fillText(s,x,y);
  };
  ctx=panel.getContext('2d');
  const fox=[
    '             o   o ',
    '            ofo ofo',
    'w           offfffo',
    'wwf   oooooofffkffo',
    ' wffooofffffffffwww',
    '  ffffffffffffwwww ',
    '   oooffffffwwwo   ',
    '     koooooook     '];
  const colors={o:'#ab4652',f:'#ff8938',w:'#fff7cd',k:'#21182f'};
  return (game,reset=false)=>{
    if(!reset&&last===game.frame)return null;
    last=game.frame;ctx.drawImage(land,0,0);
    const d=game.active?game.distance:0;
    rect(0,166,480,34,'#15182f');rect(0,166,480,3,'#83f6f4');
    for(let i=0;i<16;i++){
      rect(i*36-d%36,171,30,3,'#465493');
      rect(i*36-(d*1.5)%36,190,23,2,'#343572');
    }
    const y=146-Math.round(game.height),stride=game.height?3:Math.round(3*Math.cos(d*.24));
    for(let i=0;i<fox.length;i++)for(let j=0;j<fox[i].length;j++){
      const c=colors[fox[i][j]];if(c)rect(76+j*2,y+i*2,2,2,c)
    }
    rect(88-stride,y+16,6,4,colors.k);rect(99+stride,y+16,6,4,colors.k);
    if(game.active){
      const x=game.gate;
      for(let i=0;i<22;i++){
        const a=Math.round(1+i*.38);rect(x-a,144+i,a*2,1,'#45dadb');rect(x-a,144+i,2,1,'#dffffa')
      }
      rect(0,0,480,26,'#11162ab3');
      text('NIGHT RELAY',12,18,15,'#f7d9ac');
      text('SCORE '+game.score,200,18,15,'#edfffa');
      text('BEST '+game.best,383,18,15,'#88e9ff');
      if(game.over){
        rect(144,62,191,50,'#161930ed');text('RUN OVER',181,85,24,'#ffb792');
        text('Q   /   RETRY',185,104,14,'#fdf4dd');
      }
    }else{
      text('NIGHT',26,62,41,'#28203d');text('RELAY',26,99,41,'#28203d');
      text('NIGHT',23,59,41,'#fff0d4');text('RELAY',23,96,41,'#80fff4');
      rect(25,109,121,15,'#2b2449');text('Q   PRESS START',32,120,11,'#ffe2b3');
    }
    return panel;
  };
};
