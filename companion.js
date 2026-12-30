'use strict';
(async()=>{
  const el=id=>document.getElementById(id),canvas=el('scene'),panel=el('panel');
  const hud=el('hud'),views=el('views');
  const show=(node,on)=>node.toggleAttribute('hidden',!on);
  const pad=n=>String(n).padStart(2,'0');
  const key='miki.home.v1';
  let prefs={};
  try{prefs=JSON.parse(localStorage.getItem(key))||{}}catch{}
  try{
    const forecast=new URLSearchParams(location.search).has('offline')?null:Apt.tokyoNow();
    const room=Apt.apartment(true),walk=Apt.walk(room),{hero}=walk;
    const renderer=Apt.renderer(canvas,room),{clock}=renderer;
    const [miki,now]=await Promise.all([Apt.openCharacter(renderer,el),forecast]);
    const store=Apt.homeStore=Apt.createHomeStore();
    const time=clock.environment=Apt.homeTime(clock,now,new Date(),store.seed^0x37d01234);
    time.setDuration(prefs.duration);
    const daily=Apt.dailyPreferences(prefs.daily);
    const home=Apt.household(room,walk,time,store.seed,daily,{startAtHome:true}),{life}=home;
    const memories=Apt.homeMemories(hero),dress=Apt.homeDressing(hero,time,store.seed);
    const snapshots=Apt.homeSnapshots(hero,time);
    let choices=daily,season='auto';
    life.debug=false;
    dress(choices);
    const sound=Apt.soundPreferences(prefs.sound);
    const audio=Apt.homeAudio(room,sound,message=>{
      el('audio-note').textContent=message;show(el('audio-note'),!!message);
    });
    let debug=false,all=Apt.dailyViews,dailyState,tab='general';
    const viewBy=id=>all.find(v=>v.id===id);
    // Preserve the room when restoring a manually selected legacy camera.
    function restoreView(id){
      const daily={view:'kitchen',tv:'sofa',pillow:'living',table:'kitchen',
        fridge:'living',desk:'sill',sleep:'bed'};
      return viewBy(id)||(all===Apt.dailyViews&&viewBy(daily[id]))||all[0];
    }
    const targetView=()=>all===Apt.views?Apt.viewFor(life):Apt.dailyViewFor(life);
    // Frame her current activity once. Following is opt-in for each visit.
    let follow=false,showClock=prefs.clock!==false;
    let view=restoreView(targetView()),autoId='',cutWait=0;
    const free=Apt.freeCamera(canvas),look=Apt.fixedLook(canvas,()=>free.active?null:view);
    let activity=performance.now(),previewFollow=false,showing='';
    let shotHome=null,skyHome=null;
    let hour='',symbol='',lastPanel=-1,lastHint='',lastScene='';
    const camera=()=>Apt.fixedView(free.active?free.pose():look.pose(view),canvas.width/canvas.height);
    const drawer=el('open'),indicator=el('elsewhere');
    const album=Apt.outingAlbum({el,life,room,canvas,camera,enter:()=>{
      free.clear();look.clear();menu(false);
    }});
    function save(){
      try{localStorage.setItem(key,JSON.stringify({duration:time.duration,clock:showClock,sound,daily}))}catch{}
    }
    // The fitting room and seasonal controls work on a temporary copy.
    // Changing an outfit there never replaces the normal user settings.
    const titleOf=(id,value)=>el(id).querySelector('option[value="'+value+'"]').textContent;
    const archives=Apt.archivePanel(el,store,()=>!debug);
    function dailyControls(){
      archives.refresh();
      for(const id of ['outfit','hair','frequency'])el(id).value=choices[id];
      el('season').value=season;
      show(el('fitting'),debug);
      show(el('dress-note'),!debug);
      show(el('shared'),!debug);
      show(el('forget'),!debug&&store.available);
      el('forget').open=false;
      lastPanel=-1;
    }
    function recordLabels(){
      album.status();
      const status=memories.status();
      el('current-look').textContent=titleOf('outfit',life.outfit)+' · '+titleOf('hair',life.hair);
      el('season-name').textContent=status.season;
      el('saved-book').textContent='《'+status.book+'》 第 '+status.page+' 页';
      el('saved-show').textContent=status.programme?
        status.programme+'　'+pad(Math.floor(status.seconds/60))+':'+pad(status.seconds%60):'还没开始看';
      el('saved-game').textContent=status.best?status.best+' 分':'还没有记录';
      el('saved-photo').textContent=snapshots.status()||'还没有留影';
      el('frequency-note').textContent=choices.frequency==='off'?
        '她会专心做自己的事，不再朝镜头回应或为你多放一杯饮料。':
        '她会在空闲时抬眼、挥手，或在对面多放一杯热饮。无需回应。';
      el('kept-note').textContent=debug?'调试和特写不会改写日常记录。退出调试会恢复原来的穿搭设置。':
        store.available?'进度和屋里的物品保存在本机。换设备或切换到桌面版前，可以先导出一份存档。':
        '本地记录不可写或已在其他窗口替换。请重新打开后再试。';
      show(el('forget'),!debug&&store.available);
    }
    for(const id of ['outfit','hair','frequency'])el(id).onchange=e=>{
      choices[id]=e.target.value;
      if(id!=='frequency')dress(choices,true);
      if(!debug)save();
      lastPanel=-1;updateUI();
    };
    const decorShots=new Set(['festiveRoom','festiveTable','keepsake','hanging','wallpaper','quilt']);
    const decorNote=el('decor-note'),defaultNote=decorNote.textContent;
    function describeDecor(){
      const detail=Apt.festivalNotes[season];
      decorNote.textContent=detail?detail+'可在「特写」里看各处细节。':defaultNote;
    }
    el('season').onchange=e=>{season=e.target.value;describeDecor();lastPanel=-1};
    el('see-decor').onclick=()=>inspect(decorShots.has(life.closeUp)?life.closeUp:'festiveRoom');
    el('keep').onclick=()=>{el('forget').open=false;el('forget').querySelector('summary').focus()};
    el('erase').onclick=()=>{
      if(debug||!el('forget').open)return;
      if(store.erase()){archives.forget();location.reload()}
      else el('kept-note').textContent='浏览器未允许清除本地记录。';
    };
    const soundButtons=el('sound-groups').children;
    const notices=Apt.homeNotices(el('notice'));
    const focus=Apt.focusPanel({el,home,notice:notices.show,awaken,beforeOpen(){
      free.clear();look.clear();menu(false);
    }});
    function soundSettings(change=false){
      el('audio-enabled').checked=sound.enabled;
      el('volume').value=sound.volume;
      el('volume-value').textContent=sound.volume+'%';
      el('volume').setAttribute('aria-valuetext',sound.volume+'%');
      el('sound').toggleAttribute('data-muted',!sound.enabled||!sound.volume);
      for(const b of soundButtons)b.setAttribute('aria-pressed',sound[b.dataset.sound]);
      if(change){audio.configure();save()}
    }
    function enableSound(enabled){
      sound.enabled=enabled;
      if(enabled){
        if(!sound.volume)sound.volume=Apt.soundPreferences().volume;
        if(!sound.ambience&&!sound.actions&&!sound.voice)sound.ambience=true;
      }
      soundSettings(true);
    }
    el('audio-enabled').onchange=e=>enableSound(e.target.checked);
    el('volume').oninput=e=>{
      sound.volume=+e.target.value;
      if(sound.volume&&!sound.enabled)enableSound(true);
      else soundSettings(true);
    };
    for(const b of soundButtons)b.onclick=()=>{
      const name=b.dataset.sound;
      sound[name]=!sound[name];
      if(sound[name]&&!sound.enabled)enableSound(true);
      else soundSettings(true);
    };
    soundSettings();
    function awaken(){
      activity=performance.now();hud.classList.remove('quiet');
    }
    function menu(open){
      show(views,open);show(el('free-help'),free.active&&!open);el('current').setAttribute('aria-expanded',String(open));awaken();
    }
    function refresh(){
      el('debug').checked=debug;
      show(el('end-sky'),debug&&!!skyHome);
      hud.classList.toggle('watching-sky',!!skyHome);
      hud.toggleAttribute('data-debug',debug);
      for(const id of ['debug-badge','tools','camera-set','cloth-set','monitor-set','instructions'])show(el(id),debug);
      el('free').textContent=free.active?'返回固定视角':'自由视角';
      el('free-view')?.setAttribute('aria-pressed',free.active);
      canvas.classList.toggle('free',free.active);
      if(free.active)look.clear();
      canvas.toggleAttribute('data-look',!free.active);
      show(el('free-help'),free.active&&views.hidden);
      el('follow-mode').checked=follow&&!free.active;el('show-clock').checked=showClock;
      hud.classList.toggle('no-clock',!showClock);
      el('pause').checked=time.paused;show(el('hold'),time.paused);
      el('sky').value=time.mode;
      el('phase').value=time.phaseOverride??'auto';
      for(const node of el('duration').children)node.setAttribute('aria-pressed',+node.value===time.duration);
      for(const node of views.querySelectorAll('button[data-view]'))node.setAttribute('aria-pressed',!free.active&&node.dataset.view===view.id);
      el('track').hidden=follow&&!free.active;
      const detail=Apt.closeUps[life.closeUp];
      el('view-title').textContent=free.active?(shotHome&&detail?'特写 · '+detail.label:'自由视角'):view.group+' · '+view.title;
      hud.classList.toggle('inspecting',!!detail);
      show(el('replay'),!!detail);
      show(el('resume'),life.preview);
      lastPanel=-1;lastHint='';
    }
    function switchTo(id,manual=false,instant=false){
      const target=viewBy(id);
      if(!target)return;
      shotHome=null;
      free.reset(null);
      if(view!==target||manual||instant)look.reset();
      if(manual){follow=false;previewFollow=false;menu(false)}
      if(view!==target||instant){
        view=target;
        if(!matchMedia('(prefers-reduced-motion:reduce)').matches)
          el('dissolve').animate([{opacity:.47},{opacity:0}],{duration:440,easing:'ease-out'});
      }
      refresh();
    }
    function step(n){
      switchTo(all[(all.indexOf(view)+n+all.length)%all.length].id,true);
    }
    function match(){
      if(free.active)return;
      const target=targetView()||view.id;
      switchTo(target);cutWait=0;autoId=target;
    }
    function followNow(){free.reset(null);look.reset();follow=true;menu(false);match()}
    function followRoom(dt){
      if(free.active||(!follow&&!(life.preview&&previewFollow)))return;
      const id=targetView();
      if(!id||look.dragging){cutWait=0;return}
      if(id!==autoId){autoId=id;cutWait=0}
      if(id===view.id||life.away||life.private)return;
      cutWait+=dt;
      const travelling=['walk','arrive'].includes(life.phase);
      const delay=all===Apt.dailyViews?(travelling?2.35:.66):(travelling?1.23:.43);
      if(cutWait>delay)switchTo(id);
    }
    function appendViews(){
      views.replaceChildren();
      const groups=new Map();
      for(const v of all){
        if(!groups.has(v.room)){
          const row=document.createElement('div');
          row.innerHTML='<span><svg><use href="#'+v.room+'"/></svg>'+v.group+'</span>';
          views.append(row);groups.set(v.room,row);
        }
        const b=document.createElement('button');
        b.dataset.view=v.id;b.textContent=v.title;
        b.onclick=()=>switchTo(v.id,true);
        groups.get(v.room).append(b);
      }
      if(debug){
        const freeButton=document.createElement('button');
        freeButton.id='free-view';freeButton.textContent='自由视角';
        freeButton.onclick=toggleFree;views.append(freeButton);
      }
      const b=document.createElement('button');
      b.id='track';b.innerHTML='<svg><use href="#follow"/></svg>随她切换';b.onclick=followNow;views.append(b);
    }
    function category(name){
      tab=debug||name==='daily'?name:'general';
      for(const button of el('sections').children)button.setAttribute('aria-pressed',button.dataset.tab===tab);
      for(const node of panel.querySelectorAll('[data-pane]'))show(node,node.dataset.pane===tab);
      const showWeather=debug?tab==='environment':tab==='general';
      show(el('conditions'),showWeather);
      show(el('day-length'),!debug&&tab==='general');
      show(el('source'),showWeather);
      show(panel.querySelector('footer'),showWeather);
      if(tab==='daily')dailyControls();
      if(panel.open){lastPanel=-1;updateUI()}
      panel.querySelector('.content').scrollTop=0;
    }
    function toggleFree(){
      if(!debug)return;
      shotHome=null;
      free.reset(free.active?null:look.pose(view));
      if(!free.active&&(follow||life.closeUp))match();
      panel.close();menu(false);refresh();updateUI();
    }
    function useAngles(){
      const previous=view.id;
      all=debug&&el('angles').value==='original'?Apt.views:Apt.dailyViews;
      const manualId=debug?previous:dailyState.view;
      view=restoreView(follow?(targetView()||previous):manualId);
      look.restore(!debug&&view.id===dailyState.view?dailyState.angles:undefined);
      autoId='';cutWait=0;
      appendViews();refresh();updateUI();
    }
    function clothMode(enabled){
      if(debug&&life.outfit!=='classic'){
        choices.outfit='classic';
        dress(choices);
        el('outfit').value='classic';lastPanel=-1;
      }
      miki.cloth.enabled=enabled;
      el('cloth-mode').value=enabled?'physics':'original';
      if(debug&&!panel.open)notices.show(enabled?'裙摆与飘带　布料物理':'裙摆与飘带　原版');
    }
    el('cloth-mode').onchange=e=>clothMode(e.target.value==='physics');
    function viewSky(id){
      if(!debug)return;
      skyHome??={pose:free.active?free.pose():null};
      time.setSpectacle(id);
      free.reset(Apt.spectacleView(id));panel.close();menu(false);refresh();awaken();
    }
    function leaveSky(){
      if(!skyHome)return;
      time.setSpectacle('auto');free.reset(skyHome.pose);skyHome=null;refresh();awaken();
    }
    function setDebug(enabled){
      leaveSky();
      // Take over the current framing before switching to the inspection presets.
      shotHome=null;
      free.reset(enabled?look.pose(view):null);
      debug=life.debug=enabled;
      home.setTracePreview?.(debug);
      choices=debug?{...daily}:daily;season='auto';
      panel.classList.toggle('debug',debug);
      el('sections').querySelector('[data-tab="general"]').textContent=debug?'视听':'常规';
      el('sections').querySelector('[data-tab="daily"]').textContent=debug?'穿搭':'穿搭与日常';
      if(debug){
        dailyState={follow,view:view.id,angles:look.angles};
        el('angles').value='original';
      }else{
        clothMode(true);
        follow=dailyState.follow;
        if(life.preview)home.resume();
        previewFollow=false;
        time.setWeather('auto');time.setMoon(null);time.paused=false;symbol='';
      }
      if(!debug)dress(choices,true);
      dailyControls();
      describeDecor();category(debug?'environment':'general');
      useAngles();
      if(debug)menu(false);
    }
    function appendScenes(){
      const entries=Object.entries(Apt.closeUps);
      const decor=[...decorShots].map(id=>[id,Apt.closeUps[id]]);
      for(const [label,test] of [
        ['相伴',cut=>cut.memory&&!cut.focus],
        ['节日与四季',null],
        ['出门带回',cut=>cut.outing],
        ['家里的变化',(cut,id)=>!decorShots.has(id)&&!cut.outing&&(cut.trace||cut.memory&&cut.focus)],
        ['坐姿与侧卧',cut=>cut.profile],
        ['日常片段',cut=>!cut.trace&&!cut.memory&&!cut.outfit&&!cut.profile],
        ['',cut=>cut.outfit]
      ]){
        const grid=el(label?'moments':'looks');
        if(label){
          const title=document.createElement('h3');
          title.textContent=label;grid.append(title);
        }
        const list=test?entries.filter(([id,cut])=>test(cut,id)):decor;
        for(const [key,cut] of list){
          const b=document.createElement('button');
          b.textContent=cut.label;b.value=key;
          if(cut.outfit){
            const name=document.createElement('span'),caption=document.createElement('small');
            name.textContent=titleOf('outfit',cut.outfit);
            caption.textContent=cut.label;
            name.append(caption);b.replaceChildren(name);
          }
          b.onclick=()=>inspect(key);
          grid.append(b);
        }
      }
      for(const [name,items] of [['dish',Apt.dishes],['programme',Apt.programmes],['poster',Apt.posters]]){
        for(const [id,{label}] of Object.entries(items))el(name).add(new Option(label,id));
      }
      el('try-dish').onclick=()=>inspect('service');
      el('try-tv').onclick=()=>inspect('tvShow');
      el('try-poster').onclick=()=>inspect('poster');
      const local=document.createElement('optgroup');
      local.label='日常短途 · 不带回照片';
      for(const [id,[name]] of Object.entries(Apt.nearbyStops))local.append(new Option(name,'near-'+id));
      el('destination').append(local);
      for(const name of Apt.tripGroups){
        const group=document.createElement('optgroup');
        group.label=name;
        for(const site of Object.values(Apt.tripPlaces))if(site.group===name)
          group.append(new Option(site.area+' · '+site.name,site.id));
        el('destination').append(group);
      }
      for(const selfie of [true,false]){
        const group=document.createElement('optgroup');
        group.label=selfie?'自拍':'路人帮拍';
        for(const pose of Apt.tripStances)if(pose.selfie===selfie)
          group.append(new Option(group.label+' · '+pose.label,pose.id));
        el('trip-pose').append(group);
      }
      el('out-test').onclick=()=>{
        jump('out');
        // The dedicated trip preview should start at the front door even
        // when the inspection camera is still looking at the corkboard.
        if(free.active||all===Apt.dailyViews){
          free.reset(Apt.views.find(v=>v.id==='hall'));
          refresh();updateUI();
        }
      };
      el('test-board').onclick=()=>inspect('travelBoard');
      el('test-pins').onclick=()=>inspect('travelMagnets');
      el('test-album').onclick=()=>{
        inspect('travelBoard',false,true);
        const shots=life.travel.shots;
        album.open(shots[1]?.look?shots[1]:shots[0]);
      };
      const list=el('catalog');
      const hint=el('trip-hint'),defaultHint=hint.textContent;
      el('destination').onchange=()=>{
        const id=el('destination').value;
        const errand=id.startsWith('near-')&&Apt.nearbyStops[id.slice(5)];
        const empty=!!errand&&!errand[1];
        list.querySelector('[value="unpack"]').disabled=empty;
        el('trip-pose').disabled=!!errand;
        hint.textContent=!errand?defaultHint:empty?
          '这趟只出去走走，空手回来，不拍照。选其他地点可以看拆包。':
          '这趟只在附近办事，不拍照。在「打理房间」里点拆包，可以看到她带回来的东西。';
      };
      const sections=[
        ['客厅',s=>s.room==='living'&&s.spot!=='sofa'],
        ['客厅沙发',s=>s.spot==='sofa'],
        ['餐厨',s=>s.room==='kitchen'],
        ['游戏房',s=>s.room==='studio'],
        ['主卧与门厅',s=>s.room==='hall'||s.room==='bed']
      ];
      for(const [name,filter] of [...sections.map(([name,pick])=>[name,s=>!s.chore&&pick(s)]),['打理房间',s=>s.chore]]){
        const title=document.createElement('h3');
        title.textContent=name;list.append(title);
        for(const item of Object.values(Apt.activities).filter(filter)){
          const b=document.createElement('button');
          b.textContent=item.label;b.value=item.id;
          b.onclick=()=>jump(item.id);
          list.append(b);
        }
      }
    }
    function fitting(){
      life.travel.fitting=Apt.wardrobeLook(choices);
      life.travel.choice=el('trip-pose').value;
    }
    function variantFor(id){
      if(id==='changePoster')return el('poster').value;
      if(id==='out'||id==='unpack')return el('destination').value;
      const scene=Apt.activities[id];
      return id==='dine'||scene.spot==='fridge'?el('dish').value:scene.screen==='film'?el('programme').value:'';
    }
    function inspect(key,replay=false,allSamples=false){
      leaveSky();
      if(!debug||!Apt.closeUps[key])return;
      if(!replay&&!shotHome)shotHome={pose:free.active?free.pose():null};
      const {outfit,scene}=Apt.closeUps[key];
      if(outfit&&!replay){choices.outfit=outfit;choices.hair='auto';dailyControls()}
      const trip=Apt.closeUps[key].outing;
      const selected=el('destination').value;
      const selection=selected.startsWith('near-')?'':selected;
      if(trip)fitting();
      home.inspect(key,trip?(allSamples?'*':'')+selection:variantFor(scene));
      dress(choices);
      if(!replay)free.reset(Apt.closeUpView(key,hero));
      previewFollow=false;
      panel.close();menu(false);refresh();updateUI();
      canvas.focus({preventScroll:true});
    }
    function leaveShot(){
      if(!shotHome)return;
      free.reset(shotHome.pose);shotHome=null;
    }
    function jump(id){
      leaveSky();leaveShot();
      if(id){
        if(id==='out')fitting();
        home.preview(id,el('approach').checked,variantFor(id));
        previewFollow=true;match();
      }
      else{home.jump();previewFollow=false;if(follow)match()}
      refresh();updateUI();panel.close();awaken();
    }
    function seek(){
      if(!el('seek').reportValidity())return;
      const [h,m]=el('seek').value.split(':').map(Number);
      time.set(Math.floor(time.time/1440)*1440+h*60+m);
      jump('');
    }
    function skip(){
      if(!debug)return;
      leaveShot();home.skip();previewFollow=false;
      if(follow)match();
      refresh();updateUI();panel.close();awaken();
    }
    function moon(){
      const {phase,lit,moon:dir,moonlight}=time.astro;
      const right=Apt.unit(Apt.cross(dir,[0,1,0])),up=Apt.cross(right,dir);
      const sign=phase<.5?1:-1;
      const tilt=Math.atan2(-sign*Apt.dot(moonlight,up),sign*Apt.dot(moonlight,right));
      el('crescent').setAttribute('transform','rotate('+(tilt*180/Math.PI)+' 12 12)');
      const side=phase<.5?1:0;
      const sweep=lit>.5?side:1-side;
      const r=Math.max(.001,9*Math.abs(1-2*lit));
      el('crescent').setAttribute('d','M12 3A9 9 0 0 '+side+' 12 21A'+r+' 9 0 0 '+sweep+' 12 3Z');
    }
    function updateUI(){
      notices.departure(life.departure,life.seconds);
      focus.update();
      if(showing!==life.preview){showing=life.preview;refresh()}
      if(album.dialog.open)album.status();
      const date=time.date,w=time.weather,astro=time.astro;
      const hh=pad(date.getUTCHours())+':'+pad(date.getUTCMinutes());
      const icon=w.snow>w.rain&&w.snow>.028?'snow':w.rain>.028?'rain':w.mist>.61?'mist':w.cloud>.69?'cloud':
                 astro.sun[1]<-.05?'moon':w.cloud>.36?'cloud':'sun';
      if(hour!==hh||symbol!==icon){
        hour=hh;symbol=icon;
        el('clock').textContent=hh;
        show(el('sky-icon'),icon!=='moon');show(el('moon'),icon==='moon');
        if(icon!=='moon')el('sky-icon').firstElementChild.setAttribute('href','#'+icon);
        else moon();
      }
      const target=targetView();
      const elsewhere=!follow&&all===Apt.dailyViews&&target&&target!==view.id&&life.phase==='stay';
      const place=life.away&&life.visit?.name;
      const hint=life.room+'/'+target+'/'+elsewhere+'/'+(place||'');
      if(lastHint!==hint){
        lastHint=hint;
        const away=life.away||life.private;
        const visible=away||(!free.active&&target!==view.id&&(view.room!==life.room||elsewhere));
        show(indicator,visible);
        const label=place?'外出 · '+place:away?Apt.rooms[life.room]:'她在'+Apt.rooms[life.room];
        indicator.classList.toggle('away',!!place);
        indicator.setAttribute('aria-label',label);indicator.setAttribute('aria-disabled',String(away||!target));
        indicator.querySelector('use').setAttribute('href','#'+life.room);
        indicator.querySelector('span').textContent=place||label;
      }
      const programme=life.scene.screen==='film'?life.programme:'';
      const meal=life.dish||life.pantryDish;
      const now=life.scene.id+meal+programme+life.closeUp+life.preview+life.outfit+life.hair+life.memory.season;
      if(panel.open&&(lastPanel!==Math.floor(time.time)||lastScene!==now)){
        lastPanel=Math.floor(time.time);lastScene=now;
        el('today').textContent=(date.getUTCMonth()+1)+' 月 '+date.getUTCDate()+' 日　'+hh+'　'+(time.source?'东京时间':'本机时间');
        el('weather').textContent=w.name+'　·　'+astro.name+'　月面照亮 '+Math.round(astro.lit*100)+'%';
        el('source').textContent=time.mode!=='auto'?'天气已固定，选「自然变化」可恢复。':
          time.source?'启动时同步了东京天气，随后按当月气候变化。':'启动时未取得东京天气，使用本机时钟和东京当月气候。';
        const detail=Apt.closeUps[life.closeUp];
        const label=detail?'特写　'+detail.label:(life.preview?'正在预览　':'日程　')+life.scene.label;
        el('activity').textContent=label+(meal?(life.dish?' · ':' · 备餐 ')+Apt.dishes[meal].label:
          programme?' · '+Apt.programmes[programme].label:'');
        for(const b of panel.querySelectorAll('.cuts button[value]'))b.setAttribute('aria-pressed',b.value===life.closeUp);
        if(tab==='daily')recordLabels();
        show(el('cloth-note'),debug&&life.outfit!=='classic');
        if(debug){
          const next=home.skipTarget(),d=new Date(next.at*60000);
          const day=Math.floor(next.at/1440)>Math.floor(time.time/1440)?'明天 ':'';
          el('upcoming').textContent='下一项　'+day+pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())+'　'+Apt.activities[next.id].label;
        }
        for(const b of el('catalog').querySelectorAll('button'))b.setAttribute('aria-pressed',b.value===life.scene.id);
      }
    }
    function openSettings(){
      free.clear();look.clear();menu(false);el('seek').value=hour;refresh();
      panel.showModal();updateUI();
    }
    Apt.moonNames.forEach((name,index)=>el('phase').add(new Option(name,index)));
    appendViews();appendScenes();dailyControls();category('general');refresh();
    el('debug').onchange=e=>setDebug(e.target.checked);
    el('debug-badge').onclick=openSettings;
    el('angles').onchange=useAngles;
    el('free').onclick=toggleFree;el('skip').onclick=skip;
    for(const b of el('sections').children)b.onclick=()=>category(b.dataset.tab);
    drawer.onclick=openSettings;
    el('dismiss').onclick=()=>panel.close();
    panel.addEventListener('close',()=>{el('forget').open=false;awaken()});
    panel.addEventListener('click',e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close()});
    el('duration').onclick=e=>{
      if(!e.target.value)return;
      time.setDuration(+e.target.value);refresh();save();
    };
    el('pause').onchange=e=>{time.paused=e.target.checked;refresh()};
    el('go').onclick=seek;
    el('bow-test').onclick=()=>viewSky('rainbow');
    el('fire-test').onclick=()=>viewSky('fireworks');
    el('end-sky').onclick=leaveSky;
    el('sky').onchange=e=>{leaveSky();time.setWeather(e.target.value);lastPanel=-1;updateUI()};
    el('phase').onchange=e=>{
      leaveSky();time.setMoon(e.target.value==='auto'?null:Number(e.target.value));
      symbol='';lastPanel=-1;updateUI();
    };
    el('follow-mode').onchange=e=>{shotHome=null;free.reset(null);follow=e.target.checked;previewFollow=follow;if(follow)match();refresh()};
    el('show-clock').onchange=e=>{showClock=e.target.checked;refresh();save()};
    Apt.installFullscreen(el('fullscreen'),el('fullscreen').firstElementChild);
    el('replay').onclick=()=>inspect(life.closeUp,true);
    el('resume').onclick=()=>{leaveShot();home.resume();previewFollow=false;refresh();updateUI();awaken()};
    el('prev').onclick=()=>step(-1);el('next').onclick=()=>step(1);
    el('current').onclick=()=>menu(views.hidden);
    canvas.addEventListener('pointerdown',()=>menu(false));
    indicator.onclick=()=>{if(!life.away&&!life.private)switchTo(targetView(),true)};
    addEventListener('blur',()=>{free.clear();look.clear()});
    addEventListener('keyup',free.key);
    addEventListener('keydown',e=>{
      awaken();
      if(album.dialog.open||focus.open||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
      if(e.code==='KeyM'&&!e.target.closest('input[type="time"],select')){
        e.preventDefault();
        if(!e.repeat){
          enableSound(!sound.enabled||!sound.volume);
          if(!panel.open)notices.show(sound.enabled?'声音已开启　'+sound.volume+'%':'已静音');
        }
        return;
      }
      if(panel.open)return;
      if(skyHome&&e.code==='Escape'){leaveSky();return}
      if(free.key(e)||look.key(e)){e.preventDefault();return}
      if(debug&&life.closeUp&&e.code==='Space'&&!e.target.closest('button,input,select,a')){
        e.preventDefault();if(!e.repeat)inspect(life.closeUp,true);return;
      }
      if(e.repeat)return;
      if(debug&&e.code==='KeyF'){toggleFree();return}
      if(debug&&e.code==='KeyB'){clothMode(!miki.cloth.enabled);return}
      if(debug&&e.code==='KeyN'){skip();return}
      if(free.active&&e.code==='KeyR'){free.reset();return}
      if(e.key==='ArrowLeft')step(-1);
      if(e.key==='ArrowRight')step(1);
      if(e.key==='Escape'){if(views.hidden&&free.active)toggleFree();else menu(false)}
      if(e.code==='KeyS')openSettings();
    });
    for(const name of ['pointermove','pointerdown','focusin'])addEventListener(name,awaken);
    const display=Apt.installGraphics(el,canvas,renderer);
    const resident=Apt.residentFrame({home,dress,snapshots,memories,hero,time,free,followRoom,camera,miki,audio,renderer});
    const currentView=()=>view;
    function frame(stamp){
      const quiet=stamp-activity>6300&&!focus.open&&!panel.open&&views.hidden;
      const elapsed=display.begin(stamp,Apt.quietRate(life,time.weather,quiet,quiet&&!document.hasFocus()));
      if(elapsed!==null){
        resident(elapsed,{view:currentView,choices,season,debug},display.meter);
        updateUI();
        if(!panel.open&&!focus.open&&views.hidden&&stamp-activity>6200&&!life.preview)hud.classList.add('quiet');
        display.finish(stamp);
      }
      requestAnimationFrame(frame);
    }
    frame(performance.now());
    el('loading').hidden=true;hud.hidden=false;awaken();
    if(sound.enabled&&sound.volume&&(sound.ambience||sound.actions||sound.voice)&&
       (window.AudioContext||window.webkitAudioContext)){
      const hideGreeting=notices.show('轻点画面开启声音',4300);
      const dismiss=()=>{
        hideGreeting();
        for(const name of ['pointerdown','keydown'])removeEventListener(name,dismiss,true);
      };
      for(const name of ['pointerdown','keydown'])addEventListener(name,dismiss,true);
    }
  }catch(error){
    console.error(error);
    el('message').textContent=error.message;
    el('loading').hidden=false;
  }
})();
