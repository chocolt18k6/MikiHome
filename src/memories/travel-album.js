'use strict';
(()=>{
  // Intersect the paper in world space, so both the fixed camera's limits
  // and a free camera can be changed without adding screen hotspots.
  Apt.pickTravelPrint=(room,life,cam,u,v)=>{
    const {travel}=life;
    if(!travel.shots.length)return;
    const [x,y,z]=cam.eye,m=cam.view;
    const ray=[0,4,8].map(k=>m[k]*u*cam.lens[0]+m[k+1]*v*cam.lens[1]-m[k+2]);
    if(x> -2.43&&x<.36&&z<-.033&&ray[0]<-.01){
      let best=Infinity,hit;
      for(const [i,card] of room.tripCards.entries()){
        if(!travel.shots[i])break;
        const [cx,cy,cz]=card.center;
        const d=(cx-x)/ray[0];
        if(d<.038||d>5.16)continue;
        const p=cz-z-ray[2]*d,q=y+ray[1]*d-cy;
        const c=Math.cos(card.a),s=Math.sin(card.a);
        const left=(p*c+q*s)/card.w,up=(q*c-p*s)/card.w+.079;
        const score=Math.max(Math.abs(left),Math.abs(up)*.84);
        if(score<best&&score<.654){hit=travel.shots[i];best=score}
      }
      if(hit)return hit;
      // A precise tap is hard in the wide doorway view. The surrounding
      // cork opens the most recent print, leaving the large window photo.
      const d=(-2.278-x)/ray[0],px=-2.297-z-ray[2]*d,py=y+ray[1]*d;
      if(d>0&&Math.abs(px)<.31&&py>1.41&&py<2.182&&!(px>.036&&py>1.863))return travel.shots[0];
    }
    if(x<.41||!travel.pins.length)return;
    const door=Apt.rotation(1.518*life.fridge,4.439,3.983);
    const local=Apt.sub(cam.eye,[door[12],0,door[14]]);
    const ax=[door[0],0,door[2]],az=[door[8],0,door[10]];
    const depth=Apt.dot(ray,az);
    if(depth<.042)return;
    const d=(-.047-Apt.dot(local,az))/depth;
    if(d<.036||d>10.89)return;
    const h=y+ray[1]*d,w=Apt.dot(local,ax)+Apt.dot(ray,ax)*d;
    for(const [i,[sx,sy,,r]] of Apt.magnetSlots.entries())
      if(Math.hypot(sx-w,sy-h)<r*1.45)return travel.pins[i];
  };
  // Reuse the actual enamel design for the small album label.
  function badgeIcon(canvas,id){
    if(canvas.dataset.id===id)return;
    canvas.dataset.id=id;
    const mesh=new Apt.Batch();
    Apt.tripBadge(mesh,id,[0,0,0,1]);
    const {data,indices}=mesh,ctx=canvas.getContext('2d');
    const triangles=[];
    for(let i=0;i<indices.length;i+=3){
      const face=[indices[i]*10,indices[i+1]*10,indices[i+2]*10];
      const [a,b,c]=face;
      triangles.push([data[a+2]+data[b+2]+data[c+2],face]);
    }
    triangles.sort((a,b)=>b[0]-a[0]);
    ctx.clearRect(0,0,96,96);ctx.lineWidth=.84;
    for(const [,face] of triangles){
      ctx.beginPath();
      for(const p of face)ctx.lineTo(48-46*data[p],48-46*data[p+1]);
      ctx.closePath();
      const p=face[0],tint=[6,7,8].map(k=>Math.round(255*data[p+k]));
      ctx.fillStyle=ctx.strokeStyle='rgb('+tint.join(',')+')';ctx.fill();ctx.stroke();
    }
  }
  Apt.outingAlbum=({el,life,room,canvas,camera,enter})=>{
    const dialog=el('outings'),gallery=life.travel,select=el('trip-places');
    const image=el('trip-image'),favorite=el('trip-favorite');
    const pad=n=>String(n).padStart(2,'0');
    const date=t=>new Date(t*60000).toISOString().slice(0,16).replace('T',' ');
    const weather=['晴','多云','薄雾','雨','雪'];
    let index=0,photos=[],starts=[],touch,press,revision=-1;
    function status(){
      if(revision===gallery.revision)return;
      revision=gallery.revision;
      const head=gallery.shots[0];
      el('saved-outings').textContent=head?gallery.shots.length+' 张照片 · '+gallery.pins.length+' 枚冰箱贴':'等她带回第一张照片';
      el('last-outing').textContent=head?head.site.name:'';
      // She may return while the album is open. Fill an empty album, or
      // leave the reader on the very same print as the new pair arrives.
      if(dialog.open&&gallery.browsing&&head?.key!==photos[0]?.key)fill(photos[index]);
    }
    function pinLabel(shot){
      const sample=gallery.samples||life.debug;
      const pin=shot.pin||gallery.pins.some(p=>p.id===shot.id);
      favorite.hidden=!pin;
      if(!pin)return;
      const on=gallery.pinned.includes(shot.id);
      favorite.setAttribute('aria-pressed',on);
      favorite.disabled=sample;
      const suffix=sample?'冰箱贴':on?'取消固定':'固定到冰箱';
      el('pin-name').textContent=shot.site.pin;
      el('pin-action').textContent=suffix;
      const oldest=gallery.pinned.length===6&&Apt.tripPlaces[gallery.pinned[5]];
      favorite.title=sample?'退出调试后恢复原有收藏':oldest&&!on?
        '固定后会替换最早固定的「'+oldest.pin+'」，那枚冰箱贴仍在相册里。':
        '冰箱门上有六个位置。固定的优先，空位展示最近带回的纪念品。';
      badgeIcon(el('pin-icon'),shot.id);
    }
    function turn(n,same=false){
      if(!photos.length)return;
      index=(n+photos.length)%photos.length;
      const shot=photos[index],when=date(shot.taken);
      select.value=String(starts.findLastIndex(i=>i<=index));
      el('trip-place').textContent=shot.site.name;
      const by=shot.look?shot.look.pose.selfie?' · 自拍':' · 路人帮拍':'';
      el('trip-area').textContent=shot.site.area+' · '+weather[shot.sky]+by;
      el('trip-date').textContent=when.replaceAll('-','.');
      el('trip-date').dateTime=when.replace(' ','T');
      const memory=shot.frame===1&&Apt.tripTreat?.(shot.id)?.note;
      el('trip-note').textContent=shot.note+(memory?' '+memory:'');
      el('trip-count').textContent=pad(index+1)+' / '+pad(photos.length);
      pinLabel(shot);
      image.setAttribute('aria-label',shot.site.area+'，'+shot.site.name+'。'+shot.note);
      if(same)return;
      image.classList.add('developing');
      el('trip-pending').hidden=false;
      gallery.enlarge={shot,canvas:image,ready:()=>{
        el('trip-pending').hidden=true;image.hidden=false;image.classList.remove('developing');
      }};
    }
    function fill(initial){
      const previous=photos[index];
      photos=gallery.shots.slice();
      select.replaceChildren();
      starts=[];
      for(let j=0;j<photos.length;j++){
        const s=photos[j];
        if(s.frame!==0)continue;
        starts.push(j);
        const pose=photos[j+1]?.look?.pose;
        const by=pose?(pose.selfie?'　自拍':'　路人帮拍'):'';
        select.add(new Option(date(s.taken).slice(0,10)+'　'+s.site.area+' · '+s.site.name+by,starts.length-1));
      }
      dialog.classList.toggle('empty',!photos.length);
      el('album-blank').hidden=!!photos.length;
      el('print-copy').hidden=!photos.length;
      el('album-preview').hidden=!life.debug;
      el('album-preview').textContent=gallery.samples?'调试样片':'调试预览';
      const next=Math.max(0,photos.findIndex(s=>s.key===initial?.key));
      const same=previous&&previous.key===photos[next]?.key;
      if(!same){el('trip-pending').hidden=true;image.hidden=true}
      turn(next,same);
    }
    function open(initial){
      enter();gallery.browsing=true;
      fill(initial);dialog.showModal();
    }
    el('open-outings').onclick=()=>open();
    el('album-close').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{
      if(dialog.open)return;
      gallery.browsing=false;gallery.enlarge=null;touch=null;photos=[];status();
    });
    dialog.addEventListener('click',e=>{
      if(e.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
    });
    favorite.onclick=()=>{
      const shot=photos[index];gallery.toggle(shot.id);pinLabel(shot);
    };
    select.onchange=()=>turn(starts[Number(select.value)]);
    el('older-print').onclick=()=>turn(index-1);
    el('newer-print').onclick=()=>turn(index+1);
    dialog.addEventListener('keydown',e=>{
      if(e.target===select||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
      e.preventDefault();turn(index+(e.key==='ArrowRight'?1:-1));
    });
    image.onpointerdown=e=>{
      if(!e.isPrimary||e.button)return;
      touch=[e.clientX,e.clientY];image.setPointerCapture(e.pointerId);
    };
    image.onpointercancel=()=>{touch=null};
    image.onpointerup=e=>{
      if(!touch||!e.isPrimary)return;
      const dx=e.clientX-touch[0],dy=e.clientY-touch[1];touch=null;
      if(Math.abs(dy)>Math.abs(dx)+9)return;
      if(Math.abs(dx)>24)turn(index+(dx<0?1:-1));
      else if(Math.abs(dx)<7)turn(index+1);
    };
    function pick(e){
      if(!gallery.shots.length)return;
      const rect=canvas.getBoundingClientRect();
      return Apt.pickTravelPrint(room,life,camera(),
        (e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height);
    }
    canvas.addEventListener('pointermove',e=>{
      if(press&&Math.hypot(press.x-e.clientX,press.y-e.clientY)>6)press=null;
      if(e.pointerType==='mouse')canvas.toggleAttribute('data-print',!e.buttons&&!!pick(e));
    });
    canvas.addEventListener('pointerdown',e=>{
      press=e.isPrimary&&!e.button?{x:e.clientX,y:e.clientY,id:e.pointerId,shot:pick(e)}:null;
    });
    canvas.addEventListener('pointercancel',()=>{press=null});
    canvas.addEventListener('pointerup',e=>{
      if(press?.shot&&press.id===e.pointerId&&Math.hypot(press.x-e.clientX,press.y-e.clientY)<7)open(press.shot);
      press=null;
    });
    return {open,status,dialog};
  };
})();
