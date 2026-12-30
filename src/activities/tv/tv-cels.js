'use strict';
// On-screen animation uses screen pixels, seconds and a single 16:9 stage.
// Each shot receives its local time, normalised progress and the reel clock.
Apt.cels=pen=>{
  if(pen.cels)return pen.cels;
  const {c,path,poly,oval,rect,fade,at,alpha,star,step}=pen;
  const {sin,cos,PI,clamp,mix}=Apt;
  const ink='#252036',skin='#ffdfbc',shade='#e69888';
  const loop=(t,n=1)=>t-n*Math.floor(t/n);
  const rand=n=>loop(5473.7*sin(n*327.51+.347));
  const frame=c.createRadialGradient(320,177,131,320,177,400);
  frame.addColorStop(0,'#14112600');frame.addColorStop(1,'#11132b38');
  function reel(id,cuts){
    const end=Apt.programmes[id].length;
    return t=>{
      let i=cuts.length-1;
      while(i&&cuts[i][0]>t)i--;
      const [start,scene]=cuts[i],age=t-start;
      const stop=cuts[i+1]?.[0]??end;
      c.save();scene(age,age/(stop-start),t);c.restore();
      rect(0,0,640,360,frame);
      // Cut between shots. Only fade at the two programme boundaries.
      alpha(1-step(Math.min(t,end-t),0,.57),()=>rect(0,0,640,360,'#222342'));
    };
  }
  function rod(a,b,w,col,line=ink,d=2){
    const p=[...a,...b];
    if(line&&d>0)poly(p,null,line,w+d*2);
    poly(p,null,col,w);
  }
  // A constant-length pair of links. Positive and negative bends choose
  // opposite sides of the line from the joint to the point of contact.
  function hinge(a,b,l,r,sign=1){
    const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.max(.01,Math.hypot(dx,dy));
    const along=clamp((l*l-r*r+d*d)/(2*d),-l,l);
    const h=sign*Math.sqrt(Math.max(0,l*l-along*along));
    return [a[0]+(dx*along-dy*h)/d,a[1]+(dy*along+dx*h)/d];
  }
  const between=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
  const ray=(p,d,a)=>[p[0]+cos(a)*d,p[1]+sin(a)*d];
  function hand(x,y,a=0,s=1,open=0,flip=1,col=skin){
    // Fingers point along +X. The thumb is on the top edge before a flip.
    at(x,y,s,a,()=>{
      oval(0,0,7.1,6.6,col,ink,1.5);
      if(open>.01){
        for(let i=3;i>=0;i--){
          const k=(i-1.45)*.22,p=[3,(i-1.5)*2.8];
          rod(p,ray(p,open*[8.6,10,8.8,6][i],k),2.56,col,ink,.88);
        }
        oval(2,0,4.8,5.45,col);
      }else for(const y of [-2.5,.8,3.6])poly([6,y,3,y+.42],null,'#ba706b',.9);
      oval(-1,-4.1,5.6,2.7,col,ink,1.12,-.33-open*.24);
    },flip);
  }
  function arm(a,b,w,col,shadeColor,bend=1,mid){
    const e=mid||hinge(a,b,35,32,bend);
    rod(a,e,w,col);rod(e,b,w*.84,col);
    oval(...e,w*.47,w*.45,col);
    rod([a[0],a[1]+w*.25],[e[0],e[1]+w*.245],w*.34,shadeColor,null);
    rod([e[0],e[1]+w*.245],[b[0],b[1]+w*.222],w*.244,shadeColor,null);
    return e;
  }
  const blink=(t,seed=0)=>Math.min(1,Math.abs(loop(t+seed,3.33)-1.52)*15,Math.abs(loop(t-seed,7.91)-.67)*14);
  // Cel portrait in a 78 by 90 head frame. Back hair and ribbons are
  // separate layers so shoulders, collars and hands can pass in front.
  function hair(h,t,wind=0){
    const {style,hair,low,light,accent}=h;
    const flow=sin(t*2.4)*.058+wind;
    if(style==='pony'||style==='tail'){
      const side=style==='pony'?-1:1;
      at(side*26,-28,1,side*.25+flow,()=>{
        path('M0 0 C34 -25 53 1 44 48 Q39 69 61 78 Q43 83 33 69 L42 86 C4 77 23 28 -7 9Z',low,ink,2.35);
        path('M1 -2 C21 -14 47 -10 42 31 Q39 2 19 11 Q12 5 1 4Z',hair);
        path('M11 -4 Q34 -14 40 12 Q27 0 11 3Z',light);
        path('M39 27 Q33 56 45 66',null,hair,3.2);
        path('M-8 -4 Q-3 -28 18 -24 L11 -7 Q32 -10 34 3 Q18 10 10 3 L0 16Z',accent,ink,2);
      },side);
    }
    if(style==='bun'||style==='twins'){
      for(const side of style==='bun'?[-1]:[-1,1]){
        oval(side*25,-36,17,16,low,ink,2);
        oval(side*26,-41,12,9,hair);
        oval(side*28,-45,7,2.5,light,null,0,-side*.55);
        oval(side*24,-29,16,4,accent,ink,1.5,side*1.02);
      }
    }
    at(0,-14,1,flow*.37,()=>{
      if(style==='long'||style==='wave'){
        path('M-36 4 Q-37 -25 1 -30 Q40 -28 39 9 C46 55 30 63 59 98 L42 91 L49 104 Q8 120 -37 99 L-55 104 L-46 88 L-58 91 C-40 65 -45 40 -36 4Z',low,ink,2.4);
        path('M-31 -3 L-37 40 Q-34 69 -49 92 Q-28 74 -30 49Z M31 8 Q42 52 48 80 L39 64Z',hair);
        if(style==='wave')for(const s of [-1,1])at(s*30,35,.94,s*flow,()=>{
          path('M0 -16 C32 -9 17 20 22 26 Q42 60 9 75 Q26 58 9 37 Q-4 30 0 5Z',hair,ink,2);
        },s);
      }else{
        path('M-37 1 Q-29 -34 3 -29 Q41 -30 38 14 L42 46 L35 40 L35 51 L23 45 Q-12 55 -41 47 L-37 34 L-42 38Z',low,ink,2.3);
      }
    });
    if(style==='braid')for(const s of [-1,1])at(s*25,15,1,s*.144+flow,()=>{
      for(let j=0;j<6;j++){
        oval(j%2?2:-2,8+j*10,8-j*.48,9,j%2?hair:low,ink,1.4,j%2?.52:-.52);
      }
      path('M-5 57 L6 57 L6 64 L10 74 L-8 74 L-4 63Z',accent,ink,1.6);
    },s);
  }
  function face(h,t,o={}){
    const {style,hair,low,light,accent,iris=accent}=h;
    const {look=0,down=0,smile=0,mouth=0,joy=0,alert=0,scowl=0,turn=0,seed=0}=o;
    const k=(o.lids??blink(t,seed))*(1-joy);
    const tint=h.skin||skin;
    for(const s of [-1,1]){
      oval(32*s,11,6.8,9,tint,ink,1.7,s*.34);
      oval(33*s,11,3,5.7,shade);
    }
    path('M-33 -11 Q-29 -41 3 -35 Q35 -32 34 -2 L31 15 Q28 28 6 36 Q1 38 -4 37 Q-29 27 -31 17Z',tint,ink,2.2);
    path('M-32 -1 L-30 13 Q-29 21 -24 21 L-24 3 Q-17 -6 -11 -5 L-9 0 L-3 -5 L2 1 L8 -7 L15 -3 L27 -4 L31 10 L32 -16 L-30 -15Z','#eea28a');
    at(turn*6,0,1,0,()=>{
      for(const s of [-1,1]){
        const x=s*15.9;
        oval(x*1.24,18,7.2,2.96,smile>.2?'#ef9681':'#f4ad94');
        for(let j=0;j<3;j++)poly([x*1.24+j*3-4,19,x*1.24+j*3-2,16],null,'#db7d77',.83);
        at(x,8,1,.14*scowl*s,()=>{
          const tall=(7.79+1.45*alert)*k;
          poly([-7,-10+scowl*3-2*alert,1,-13-alert*3,8,-11-scowl],null,low,1.9);
          if(k>.15){
            oval(0,0,8.3,tall,'#fffefa');
            const px=look*2.4*s-.83,py=down*k*1.9;
            oval(px,py,5.46,tall,low);
            oval(px,py+1.21*k,4.71,tall*.82,iris);
            oval(px,py-k,3.04,5.79*k,ink);
            oval(px-1.64*s,py-3.1*k,2.08,2.08*k,'#fff');
            oval(px+2.4*s,py+3.18*k,1.27,1.13*k,'#fff5ce');
            poly([-8,-tall*.29,-5,-tall*.82,0,-tall,7,-tall*.72,10,-tall],null,ink,2.6);
            poly([8,-tall*.58,8.2,0],null,ink,1.64);
          }else path(joy>.2?'M-7 2 Q0 -6 8 0 L11 -2':'M-7 0 Q0 4 8 -1 L10 -2',null,ink,2.55);
        },s);
      }
      poly([.2,14,1.71,17,-.36,17.3],null,'#ca7e6e',1.25);
      const y=23.43+down*1.1;
      if(mouth>.048){
        const w=3+4.4*smile+1.92*mouth,h=mouth*6+1;
        oval(.46,y+mouth*1.42,w,h,'#8d4255',ink,1.52);
        oval(1,y+mouth*3.51,w*.69,h*.43,'#f98486');
        if(smile>.32)oval(0,y-mouth*2.2,w*.71,h*.21,'#fff4de');
      }else{
        const dy=smile*3-scowl*1.58;
        poly([-5.2,y-dy*.7,0,y,5.9,y-dy*.79],null,'#74394a',1.77);
      }
    });
    const sway=sin(t*2.49+seed);
    at(0,-1,1,sway*.018,()=>{
      const part=style==='long'||style==='braid'||style==='bun';
      path(part?'M-34 19 C-46 -19 -29 -45 -5 -43 Q32 -50 39 -17 L36 23 L28 4 L25 -11 L18 -4 L20 -13 Q12 -6 -1 -3 L8 -12 L-15 -6 L-13 -13 Q-21 -6 -27 -5 L-30 17Z':
        'M-34 15 C-49 -20 -29 -48 -4 -42 Q6 -47 24 -37 Q39 -28 38 -1 L32 21 Q24 0 27 -7 L22 -2 Q12 -5 8 -19 Q8 -6 -4 -2 L1 -13 Q-9 -2 -24 -1 L-19 -10 L-27 -4 L-30 19Z',hair,ink,2.36);
      path('M-36 -13 Q-32 -34 -6 -38 Q13 -42 30 -26 Q16 -31 9 -27 L5 -33 Q-12 -32 -20 -21 L-21 -26Z',light);
      path('M30 -22 Q37 -7 31 1 L29 -7 Q33 -14 30 -22Z M-32 -14 L-27 -19 L-32 3Z',low);
      path('M-30 -20 L-23 -26 M-18 -29 L-11 -32 M10 -31 L18 -29',null,'#fff6d272',2.34);
      if(style==='short'||style==='wave')path('M-22 -36 Q-10 -56 6 -49 Q0 -49 -3 -41 M26 -30 L41 -25 L33 -21',hair,ink,1.75);
      if(style==='bob'||style==='long'||style==='wave')for(const s of [-1,1])at(s*28,-12,1,(.035*sway+.038)*s,()=>{
        path(style==='bob'?'M2 0 Q13 10 11 44 L1 45 Q6 26 0 17Z':'M1 -3 Q10 4 9 28 Q7 46 14 56 Q-1 45 2 14Z',hair,ink,1.66);
        poly([5,7,7,15,6,20],null,light,2);
      },s);
      if(h.pin==='star')star(29,-15,8,t,accent);
      else if(h.pin)at(28,-13,1,.51,()=>{
        rect(-2,-3,5,15,accent);rect(5,-4,3.5,13,accent);
      });
    });
    if(o.detail)o.detail();
  }
  function mote(t,count,col='#fff7ca',speed=12){
    for(let j=0;j<count;j++){
      const x=loop(rand(j*2.7)*680+sin(j+t*.74)*16,680)-20;
      const y=loop(rand(j*42)*395-t*speed*(.4+rand(j+13)),395)-13;
      const d=1.07+.71*sin(t*2+j*4.677);
      oval(x,y,d,d,col);
    }
  }
  return pen.cels={...pen,ink,skin,shade,loop,rand,reel,rod,hinge,between,ray,arm,hand,blink,hair,face,mote};
};
