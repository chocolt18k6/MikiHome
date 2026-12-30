'use strict';
// Book space is shared by the hand, the curling sheet and its printed lines.
// Positive X is the reader's left. The spine stays on the book's Y axis.
(()=>{
  const {PI,sin,cos,clamp,mix,add,sub,mul,dot,unit,transform,times}=Apt;
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const ramp=(t,a,b)=>ease((t-a)/(b-a));
  const lerp=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u));
  const width=.149;
  Apt.leafShape=sheet=>({angle:-.242+sheet*(PI+.484),curl:.418*sin(PI*sheet)});
  // Exact arc length, including the straight-sheet limit.
  Apt.leafEdge=(curl,u)=>{
    const v=u*curl,a=v-curl,d=width*u*(Math.abs(v)<.00001?1:sin(v)/v);
    return [d*cos(a),0,-d*sin(a)];
  };
  Apt.readingHands=({off,basis,align})=>{
    return (limb,r,point,t,sheet)=>{
      const {side:s,palm,hand,tips,thumbs}=limb;
      const left=s>0;
      const lift=left?ramp(t,11.46,12.41)*(1-ramp(t,13.72,15.28)):0;
      // The finger slows down just past the spine. The page carries on
      // under its own momentum while the hand withdraws along a lower arc.
      const v=clamp((sheet-.495)/.19);
      const drive=left?Math.min(sheet,.495)+.19*(v-.5*v*v):0;
      const cross=ramp(drive,.04,.574),back=ramp(t,13.62,14.95);
      const swing=cross*(1-back);
      const home=[s*.192,-.091,.012];
      const fwd=lerp([-s*.254,.665,.74],lerp([-.385,.789,.479],[-.696,.707,.065],swing),lift);
      const across=lerp([0,.75,-.66],lerp([-.052,.46,-.875],[-.082,.041,-1],swing),lift);
      const local=basis(fwd,across);
      const axis=times(local,palm);
      const joints=[];
      // Keep the supporting palm at the lower edge. Only the leading
      // index opens fully. The other fingers follow with increasing curl.
      function finger(chain,dirs){
        let rot=axis,p=transform(axis,off(hand,chain[0]),0);
        for(let j=0;j<3;j++){
          const d=j===2?off(chain[1],chain[2]):off(chain[j],chain[j+1]);
          rot=times(align(transform(rot,d,0),dirs[j]),rot);
          joints.push([chain[j],times(r,rot)]);
          p=add(p,j<2?transform(rot,d,0):mul(unit(dirs[j]),.012));
        }
        return p;
      }
      let pad;
      for(let i=0;i<4;i++){
        const n=.071*(1.5-i);
        const closed=[[-s*(.51+.09*i),.22+n,.813-.074*i],[-s,.12+n,.026-.094*i],[-s,n,-.36-.081*i]];
        const dirs=closed.map((dir,j)=>{
          const a=[.16,.43,.8][j]+[.204,.399,.493][j]*i+
            (i?[.39,.85,1.08][j]*swing*(1-.19*(i-1)):0);
          const sweep=transform(local,[cos(a),.044*(1-i),s*sin(a)],0);
          return lerp(dir,sweep,lift);
        });
        const tip=finger(tips[i],dirs);
        if(!i)pad=tip;
      }
      const {angle,curl}=Apt.leafShape(drive);
      const slide=ramp(drive,.008,.375);
      const radial=1.041-.28*slide;
      const edge=transform(Apt.rotation(angle),Apt.leafEdge(curl,radial),0);
      const tangent=angle+curl*(2*radial-1);
      const clearance=(.0052+.0005*cross)*ramp(drive,0,.062);
      const goal=add(edge,[clearance*sin(tangent),-.100+.077*ramp(drive,.012,.305),
        -.013+clearance*cos(tangent)]);
      const hook=sub(goal,pad);
      const retreat=lerp(hook,[.206,-.111,-.053],back);
      const slideOut=ramp(lift,0,.47)*(1-ramp(lift,.51,1));
      const clear=ramp(lift,.298,.983);
      const wrist=lerp(home,retreat,clear);
      wrist[0]+=.048*slideOut;
      wrist[1]-=.022*sin(PI*lift)+.012*sin(PI*back)*lift;
      wrist[2]+=.014*slideOut-.029*sin(PI*clear)-.025*sin(PI*back)*lift;

      // The thumb comes off the margin first. It clears the outside edge
      // while the index slides under the corner, then opens toward the palm.
      const [a,b,c]=thumbs,start=transform(axis,off(hand,a),0);
      const rest=[-s*.05,.047,.012];
      const open=transform(local,[.047,.034,.018*s],0);
      const loose=left?ramp(t,11.37,12.06)*(1-ramp(t,14.77,15.37)):0;
      const end=lerp(rest,add(start,open),loose);
      const tip=unit(lerp([-s*.74,.54,.17],transform(local,[.89,.24,.39*s],0),loose));
      const target=sub(sub(end,start),mul(tip,.012));
      const l1=Math.hypot(...off(a,b)),l2=Math.hypot(...off(b,c));
      const len=clamp(Math.hypot(...target),Math.abs(l1-l2)+.002,l1+l2-.0005);
      const along=(l1*l1-l2*l2+len*len)/(2*len),toward=unit(target);
      const pole=[s*.09,.37,-.95],out=unit(sub(pole,mul(toward,dot(pole,toward))));
      const lead=add(mul(toward,along),mul(out,Math.sqrt(Math.max(0,l1*l1-along*along))));
      finger(thumbs,[lead,sub(mul(toward,len),lead),tip]);
      return {point:point(wrist),axis:times(r,axis),joints,dir:transform(r,fwd,0),lift};
    };
  };
})();
