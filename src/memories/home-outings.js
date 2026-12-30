'use strict';
// The itinerary is a passenger of the existing out/return action. It has
// its own random stream and cannot add, remove or extend any appointments.
(()=>{
  const places=Apt.tripPlaces,ordinary=Apt.tripGroups[3];
  // Stable codes go in the local diary. Use a separate stream so neither
  // the extra picture nor a change of clothes can affect her next outing.
  const outfits=['classic','lounge','pajamas','winter'],styles=['classic','bun','loose'];
  // Keep all published codes stable. 512+ is the second rack, with
  // the same 4 x 3 outfits and hair slots per stance.
  const outside=['marine','petal','trench','duffle'];
  const stances=Apt.tripStances=[
    ['peace','比个耶','路过这里，忍不住也给自己拍了一张。'],
    ['hello','向镜头招手','试着朝镜头那边挥了挥手。'],
    ['wink','眨眼点脸颊','想学着做个鬼脸，结果只眨了下眼睛。'],
    ['breeze','风吹发梢','头发有一缕不太听话，索性就这样拍了。'],
    ['grin','笑弯眼睛','按下快门前突然想起一件好笑的事。'],
    ['hush','手指轻轻抵唇','悄悄把这一刻也拍下来。'],
    ['turn','回眸','有人叫我看镜头，刚转过头就拍好了。'],
    ['heart','双手比心','借了人家的手帮忙拍，终于能把这颗心比完整了。'],
    ['guide','介绍身旁的风景','特意往旁边挪了一步，想让你也看见这里。'],
    ['cheers','双手比耶','帮忙拍照的人也比了个耶，我就比了两个。'],
    ['wish','双手轻合','本来在想许个什么愿好，刚好听见快门声。'],
    ['look','侧身远望','没留意到镜头，反而很喜欢这一张。']
  ].map(([id,label,note],i)=>({id,label,note,selfie:i<6,code:i+1}));
  const encode=(look,pose)=>{
    const n=outside.indexOf(look.outfit);
    return (n>=0?513+n:1+outfits.indexOf(look.outfit))+4*styles.indexOf(look.hair)+12*pose;
  };
  const decode=n=>{
    const rack=n>=513, k=n-(rack?513:1);
    if(!Number.isInteger(n)||k<0||k>=12*(stances.length+1))return null;
    return {outfit:(rack?outside:outfits)[k%4],hair:styles[Math.floor(k/4)%3],pose:stances[Math.floor(k/12)-1]};
  };
  function photographed(entry,look,log,salt,choice='',sample=false){
    if(entry[7])return entry;
    const rng=Apt.seed(Math.imul(entry[0]^salt,0x59168b31)^Math.imul(entry[5],73471));
    let pose=stances.find(p=>p.id===choice);
    const recent=log.slice(0,3).map(e=>decode(e[7])?.pose);
    const trip=log.find(e=>e[1]===entry[1]&&e[7]);
    if(!pose&&choice!=='view'&&(sample||choice==='selfie'||choice==='help'||
        recent.length===3&&!recent.some(Boolean)||rng()<(recent[0] ? .16 : .47))){
      const self=choice==='selfie'||choice!=='help'&&rng()<.51;
      const pool=stances.filter(p=>p.selfie===self&&!recent.includes(p)&&decode(trip?.[7])?.pose!==p);
      pose=pool[Math.floor(rng()*pool.length)];
    }
    return [...entry.slice(0,6),entry[6]??entry[0],encode(look,pose?.code||0)];
  }
  // Store a recipe per completed outing, not images. The local civil minute
  // of departure identifies the same outing after a reload or in another tab.
  // [scheduled start, destination, original minutes, sky, keepsake, framing,
  //  optional display order, optional appearance and portrait code]
  // Older six- and seven-field recipes always keep just their two landscapes.
  const order=e=>e[6]??e[0];
  const valid=e=>Array.isArray(e)&&(e.length===6||
    (e.length===7||e.length===8&&decode(e[7]))&&Number.isSafeInteger(e[6])&&Math.abs(e[6])<1e9)&&
    Number.isSafeInteger(e[0])&&Math.abs(e[0])<1e8&&
    typeof e[1]==='string'&&Object.hasOwn(places,e[1])&&Number.isInteger(e[2])&&e[2]>0&&e[2]<=1440&&
    Number.isInteger(e[3])&&e[3]>=0&&e[3]<5&&(e[4]===0||e[4]===1)&&
    Number.isInteger(e[5])&&e[5]>=0&&e[5]<65536;
  Apt.validOuting=valid;
  Apt.mergeOutings=(...logs)=>{
    const times=new Map();
    for(const list of logs)if(Array.isArray(list))for(const e of list)
      if(valid(e)&&!times.has(e[0]))times.set(e[0],e);
    // Always retain the latest 40 outings and a permanent set from each
    // older place, favouring the visit that brought home its enamel pin.
    const entries=[...times.values()].sort((a,b)=>order(b)-order(a)||b[0]-a[0]);
    const saved=new Map();
    for(const e of entries)if(!saved.has(e[1])||(!saved.get(e[1])[4]&&e[4]))saved.set(e[1],e);
    return entries.filter((e,i)=>i<40||saved.get(e[1])===e);
  };
  const sky=w=>w?.snow>.02?4:w?.rain>.027?3:w?.mist>.58?2:w?.cloud>.52?1:0;
  const month=at=>new Date(at*60000).getUTCMonth()+1;
  function pack(at,span,salt,time,log,fixed='',forcePin=false){
    const random=Apt.seed(Math.imul(at^salt,0x77210d15)^0xe92177);
    const w=time.weatherAt?.(at+span*.53)||time.weather,weather=sky(w),m=month(at);
    const visited=new Set(log.map(v=>v[1])),last=log.slice(0,6);
    const previous=places[log[0]?.[1]];
    let destination=places[fixed],best=Infinity;
    if(!Object.hasOwn(places,fixed)){
      // Weighted sampling without touching the planner's generator.
      for(const site of Object.values(places)){
        if(last.some(e=>e[1]===site.id)||site.far&&span<190||site.matinee&&(at%1440<720||span<145))continue;
        let p=visited.has(site.id)?1:3.4;
        if(site.group===previous?.group)p*=.44;
        if(site.far)p*=1.98;
        if(site.matinee)p*=span<51?.27:1.73;
        if(span<51&&(site.group===ordinary||site.id==='shiba'))p*=2.8;
        if(site.indoor&&(weather>1||w?.temp>27||w?.temp<8))p*=2.5;
        if(site.id==='lotus'&&(m===7||m===8)||site.id==='swan'&&m===4||
          site.id==='takao'&&m===11||site.id==='market'&&at%1440<720)p*=2.4;
        if(site.id==='wisteria'&&(m===4||m===5)||site.id==='meguro'&&(m===3||m===4)||
          site.id==='showa'&&m===11||site.id==='nezu'&&(m===4||m===5))p*=2.65;
        if(site.id==='baseball'&&(m<3||m>10))p*=.17;
        const score=-Math.log(1-random())/p;
        if(score<best){best=score;destination=site}
      }
    }
    const previousVisit=log.find(e=>e[1]===destination.id);
    const owns=log.some(e=>e[1]===destination.id&&e[4]);
    const pin=forcePin||!owns&&(!log.length||!log.slice(0,3).some(e=>e[4])||random()<(destination.far?.71:.46));
    // One bit of the framing seed selects the caption pair. Alternate
    // on repeat visits even after older entries have left the album.
    let seed=Math.floor(random()*65536);
    if(previousVisit&&(previousVisit[5]&1)===(seed&1))seed^=1;
    return [at,destination.id,span,weather,+pin,seed];
  }
  Apt.tripRecipe=pack;
  const otherNotes={
    ginza:['从对街回望，整栋楼沿着转角弯了过去。','路上听见报时声，原来已经这个点了。'],
    meiji:['大鸟居底下，来来往往的人看起来好小。','忍不住从最上面一排开始数，数到一半就忘了。'],
    nezu:['石阶上落的光，像一截一截的梯子。','绕到另一头，才发现这里还有一位安静的守卫。'],
    akiba:['刚出站，招牌就已经多得看不过来了。','转动把手时的咔嗒声，听着总是很开心。'],
    yanaka:['本来只想路过，闻到炸肉饼的香味又往下走了。','它把两只前爪都收好了，坐得很端正。'],
    meguro:['站在桥中央，水面上的光刚好晃进镜头。','顺着河岸散步，走到下一个路口才舍得回头。'],
    jimbo:['给自己留了半个小时逛书店，果然完全不够。','一整箱旧书里，藏着一张折起来的小纸条。'],
    haneda:['迎着风站了一会儿，跑道那头又来了一架。','机身上的一排小窗户，像一串省略号。'],
    hama:['沿着木桥慢慢走，湖心的茶屋一点点近了。','茶碗捧在手里刚刚好，坐在这里会忘记时间。'],
    wisteria:['一边过桥一边回头，这里比想象中更安静。','越过藤架，桥上的人一下子变得好小。'],
    tochou:['拍到最上面的时候，脖子都有点酸了。','趴在展望室的窗边，看小小的车慢慢挪动。'],
    panda:['小熊猫在木头上走了个来回，我也跟着走了个来回。','看起来蓬蓬松松的，好想摸摸它的尾巴。'],
    showa:['走到尽头，又想把这条路倒过来走一遍。','一路骑到这里，停下来看看花。'],
    sumo:['沿着彩旗走到门口，进场的人已经排成了一列。','人还没坐满，场地中央已经亮起来了。'],
    orchestra:['从二层望下去，舞台像被木头温柔地围住了。','散场后还记得第一声低音，写在这里怕忘了。'],
    cinema:['座位是软软的红绒布，坐下就舍不得起来了。','买了小份还是吃不完，下次要一起分。'],
    fossil:['如果它还在散步，这个展厅装得下吗？','外面一圈的纹路也保存下来了，看了好久。'],
    baseball:['坐到看台上，才发现本垒离外野这么远。','散场的时候，隔壁的小朋友也捧着一只这样的手套。'],
    bakery:['面包刚出炉，架子上还空着一小块。','刚拿起来，纸袋里就落了一点酥皮。'],
    laundry:['听着滚筒匀匀地转，坐在长椅上发了一会儿呆。','刚烘好的毛巾又蓬起来了。'],
    pottery:['本来只想看一看，到最后两只手都沾满了泥。','转盘停下来，才发现自己把杯子做成了小碗。'],
    soda:['店里放着轻轻的音乐，连说话都想小声一点。','最喜欢冰淇淋碰到苏打水，边上结出一圈小冰碴。'],
    enoshima:['从树叶间看到了灯塔顶上的一小截。','站在岛上朝岸边望，刚走过的桥变得好细。'],
    chinatown:['过了这座门，街两边都是让人走不动路的香味。','包子烫得只能两只手换着拿。'],
    daibutsu:['绕过树丛的一瞬间，刚好看见大佛的脸。','试着比了一下，这只草鞋比我还高。'],
    railway:['绕到车头，想象了一下它冒着白烟的样子。','小小的窗户外面，就是司机每天看见的风景。'],
    shiba:['在长椅上坐了一会儿，抬起头就能看见塔尖。','走到塔底才发现，红色的钢架也能把天空分成这么多小块。'],
    gate:['等了好一会儿，终于有人在我按快门的时候回过头来。','站得太近了，照片里几乎装不下一个「雷」字。'],
    crossing:['原本只想走到对街，结果跟着人群拐了个弯。','绿灯的时间，原来够我从照片的这个角走到那个角。'],
    station:['从地下绕出来，迎面就是一整排红砖墙。','仰头看着窗框发呆，差点忘了自己要往哪儿走。'],
    sumida:['在河边买了罐热茶，把它喝完的时候刚好来了一艘船。','船明明已经开远了，桥下的水还在晃。'],
    harajuku:['拱门上的彩球像一串糖果，害我一路都在想吃甜的。','拍完才发现，最上面那颗草莓已经歪了。'],
    odaiba:['风把刘海吹得乱七八糟。还好，拍的是桥。','绕到沙滩这头，海面比刚才看起来更近了。'],
    tram:['花丛后面冒出一对车灯，快门按得刚刚好。','上车的时候挑了最后一排，能一路看着站台往后退。'],
    swan:['本来想租条小船，坐在岸边看别人划也很开心。','这几只的表情好像都不太一样。'],
    lotus:['走到栏杆旁边，弁天堂才从树后面露出来。','在小桥上停了一下，听见身后有自行车铃响。'],
    cats:['我也跟着举了一下手。','离开前又折回来，就为了给这一只拍个特写。'],
    glasshouse:['进门的时候镜头起了雾，等了一会儿才拍清楚。','这片叶子比我在家里用的抱枕还要大。'],
    dome:['跟着拿应援棒的人走，很快就找到了入口。','灯暗下去的时候，旁边的人轻轻吸了一口气。'],
    live:['鼓手落下第一拍时，脚底的地板也跟着颤了一下。','记住了这把红色的吉他，倒没记住乐队的名字。'],
    jelly:['明明是白天，这边却像到了深夜。','这张拍了三次，总算等到它把小伞撑开。'],
    stars:['靠在椅背上，听着讲解慢慢找星星。','把座位边上的灯遮住，才看清那几颗很暗的星。'],
    library:['沿着书架一排排找，带走了一本原本没打算借的书。','这一页夹着秋天的颜色。'],
    post:['路过邮筒的时候，听见一封信轻轻落进了箱底。','把明信片翻到背面，试着想了想第一句要写什么。'],
    market:['一家店刚掀开门帘，里面就传来了招呼声。','捧在手里暖暖的，一口就吃掉了最喜欢的那一角。'],
    pool:['下水之前在池边坐了一会儿，水比想象中暖。','沿着浮标来回游了几趟，最后一趟特别慢。'],
    bay:['隔着几栋楼，先看见了半圈彩色的小车厢。','等这只小车厢转到最高处，刚好把最后一口汽水喝完。'],
    enoden:['道口的铃一响，旁边举着相机的人全都站直了。','只来得及拍下车头。窗边坐着的人也在看海。'],
    kawagoe:['钟声响起来的时候，好几个人和我一起抬了头。','走过两家店以后，还是折回去买了那包红薯点心。'],
    takao:['车厢停稳的时候，前一排的小朋友才舍得把脸从窗上挪开。','在栏杆边站了好一会儿，山里的风有一点凉。']
  };
  // Keep the original words when opening a saved print in a new season.
  function note(site,at,sky,seed,frame){
    const notes=seed&1?site.notes:otherNotes[site.id];
    if(frame)return notes[1];
    const d=new Date(at*60000),m=d.getUTCMonth()+1;
    const spring=m===4||m===3&&d.getUTCDate()>15,autumn=m>=10&&m<=12;
    if(site.id==='meguro'&&spring)return '花瓣顺着水慢慢漂到桥底下，忍不住跑到另一边去等。';
    if(site.id==='showa'&&m===11)return '银杏把整条路染成了金色，鞋底还粘着一片小扇子。';
    if(site.id==='wisteria'&&(m===4||m===5))return '一串串藤花垂下来，轻轻碰到了我的肩膀。';
    if(site.id==='lotus'&&m>=6&&m<=9)return '沿着池边慢慢走，莲花一朵接一朵，水里还藏着弁天堂的倒影。';
    if(site.id==='swan'&&spring)return '樱花落到湖面，天鹅船慢悠悠地把花瓣推开了。';
    if(site.id==='shiba'&&spring)return '把两边的樱花都装进相框，塔尖也刚好放得下。';
    if(site.id==='station'&&autumn)return '广场边的叶子和车站的红砖，快要变成同一种颜色了。';
    if(site.id==='takao'&&m===11)return '缆车从一片红叶里钻出来，整扇车窗都是秋天。';
    if(site.id==='crossing'&&sky===3)return '绿灯一亮，各种颜色的伞就从四面八方凑到了一起。';
    if(site.id==='station'&&sky===4)return '广场上刚落了一层薄雪，红砖比平时更显眼了。';
    if(site.id==='gate'&&sky===3)return '石板路湿漉漉的，我把伞往后挪了一点，才拍全了屋檐。';
    if(site.id==='bay'&&sky===2)return '雾里的楼有点淡，摩天轮的颜色倒更显眼了。';
    if(seed%4===2){
      if(site.id==='library')return '挑了靠窗的位子，原本只想读两页，回过神已经读完一章了。';
      if(site.id==='live')return '本来想站得远一点，试音一响，还是往前走了几步。';
      if(site.id==='jelly')return '跟着一只水母慢慢往上看，等它落下来的时候，旁边又多了一只。';
      if(site.id==='pool')return '换场的铃刚响过，池子忽然安静下来，水面上只剩窗户和小旗。';
      if(site.id==='tram')return '站在花丛旁等车，听到铃声的时候，手指已经放在快门上了。';
    }
    return notes[0];
  }
  Apt.tripPair=([at,id,span,sky,pin,seed])=>{
    const site=places[id];
    return [0,1].map(frame=>({
      at,id,site,span,sky,pin,seed,frame,key:[at,id,frame,sky,span,seed].join('/'),
      taken:at+Math.min(span-1,Math.floor((frame?.694:.314)*span)),note:note(site,at,sky,seed,frame)
    }));
  };
  Apt.tripPrints=entry=>{
    const photos=Apt.tripPair(entry),look=decode(entry[7]);
    if(look?.pose){
      const {at,span,key}=photos[0];
      const side=(photos[0].seed&4)?1:-1;
      photos.splice(1,0,{...photos[0],frame:2,key:key+'/p'+entry[7],look,side,
        taken:at+Math.min(span-1,Math.floor(.513*span)),note:look.pose.note});
    }
    return photos;
  };
  Apt.homeOutings=(life,time,salt,daily,startAtHome=false)=>{
    const store=Apt.homeStore,record=store?.section('memories')||{};
    let real=Apt.mergeOutings(record.outings),trial,display,plan,lastTrial,debug=false;
    const favorites=Array.isArray(record.pinnedTrips)?record.pinnedTrips:[];
    let pinned=[...new Set(favorites.filter(id=>real.some(e=>e[1]===id&&e[4])))].slice(0,6);
    const collection=life.travel={revision:0,shots:[],pins:[],samples:false,pinned:[]};
    collection.toggle=id=>{
      if(debug||life.debug||display||!collection.pins.some(p=>p.id===id))return;
      pinned=pinned.includes(id)?pinned.filter(k=>k!==id):[id,...pinned].slice(0,6);
      record.pinnedTrips=pinned;
      store?.changed();expose();
    };
    function expose(){
      const log=display||trial||real;
      collection.shots=log.flatMap(Apt.tripPrints);
      collection.goods=Apt.returnedSouvenirs?.(log);
      const known=new Set();
      collection.pins=collection.shots.filter(s=>{
        if(!s.pin||s.frame||known.has(s.id))return false;
        known.add(s.id);return true;
      });
      collection.samples=!!display;
      collection.pinned=display?[]:pinned.slice();
      const rank=shot=>collection.pinned.includes(shot.id)?collection.pinned.indexOf(shot.id):7;
      collection.pins.sort((a,b)=>rank(a)-rank(b));
      collection.revision++;
    }
    function mode(value){
      if(value===debug)return;
      debug=value;
      trial=debug?real.slice():null;lastTrial='';
      display=null;expose();
    }
    function sample(id){
      // A separate board for inspecting all destinations, including
      // magnets. No daylight, history, or real randomness is advanced.
      const keys=Object.keys(places),k=Math.max(0,keys.indexOf(id));
      const day=Math.floor(time.time/1440);
      display=[];
      for(let j=0;j<keys.length;j++){
        const site=keys[(k+j*7)%keys.length];
        const entry=pack((day-j)*1440+844,113,salt,{weather:time.weather},[],site,true);
        const look=Apt.wardrobeLook(collection.fitting||life);
        display.push(photographed(entry,look,display,salt,collection.choice,true));
      }
      expose();
    }
    function start(event){
      if(display){display=null;expose()}
      plan=null;life.visit=null;
      if(life.debug&&['travelBoard','travelMagnets'].includes(life.closeUp)){
        const id=event.variant||'';
        if(id.startsWith('*'))sample(id.slice(1));
        else if(!trial?.length||id&&id!==lastTrial)sample(id);
        return;
      }
      if(life.scene.pose!=='out')return;
      const temp=!!(debug||life.debug||life.preview);
      // Only the preview uses a nominal window. A real visit copies the
      // exact interval between existing agenda entries without changing it.
      const duration=life.preview?194:Math.max(1,Math.floor((life.next?.at??event.at+1)-event.at));
      const log=temp?trial||real:real;
      const inProgress=record.awayTrip;
      const entry=!temp&&(log.find(e=>e[0]===event.at)||
        valid(inProgress)&&inProgress[0]===event.at&&inProgress);
      const local=event.errand||(life.preview&&event.variant?.startsWith('near-')?event.variant.slice(5):null);
      const nearby=!entry&&local&&Apt.nearbyStops?.[local];
      if(nearby){
        plan={trial:temp,errand:local};
        life.visit={name:nearby[0],bag:nearby[1],errand:local,duration,at:event.at};
      }else{
        const recipe=entry||pack(event.at,duration,salt,time,log,life.preview?event.variant:'',!!life.preview);
        plan={trial:temp,booked:!!entry,choice:life.preview?collection.choice:'',entry:recipe};
        const site=places[recipe[1]];
        life.visit={name:site.area+' · '+site.name,site:site.id,look:decode(recipe[7]),at:event.at,duration,
          treat:Apt.tripTreat?.(site.id,recipe[5]),bag:Apt.tripTreat?.(site.id,recipe[5])?.bag||'parcel'};
      }
    }
    function departed(immediate=false){
      // A debug walk first resets at the exit, then walks from the hall.
      // Capture the dressed, visible actor on the actual crossing only.
      if(!plan||immediate&&life.preview||plan.errand)return;
      if(!plan.booked){
        const day=Math.floor(plan.entry[0]/1440);
        const event=immediate&&Apt.outerFor&&Apt.routine(day,salt,time).find(e=>e.id==='out');
        const look=Apt.wardrobeLook(immediate?daily:life,event?Apt.outerFor(event,salt,time):'classic');
        life.visit.look=look;
        plan.entry=photographed(plan.entry,look,plan.trial?trial||real:real,salt,plan.choice);
        plan.booked=true;
      }
      if(plan.trial||debug||life.debug)return;
      const [at]=plan.entry;
      if(real.some(e=>e[0]===at)||record.awayTrip?.[0]===at)return;
      // Remember that she actually crossed the threshold. Closing the
      // tab on an empty home doesn't turn this into a missed visit.
      record.awayTrip=plan.entry;store?.changed();
    }
    function keep(entry){
      if(record.awayTrip?.[0]===entry[0]){
        record.awayTrip=null;
        store?.changed();
      }
      if(real.some(e=>e[0]===entry[0]))return;
      // A long session can run ahead of the real calendar. Keep the new
      // pair at the front, without changing its printed date or identity.
      const item=entry.slice();
      if(real.length&&entry[0]<=order(real[0]))item[6]=order(real[0])+1;
      real=record.outings=Apt.mergeOutings(real,record.outings,[item]);
      store?.changed();
    }
    function returned(){
      // Called once, after she has stepped inside and closed the door.
      const trip=plan;plan=null;
      if(!trip||trip.errand)return;
      if(trip.trial||debug||life.debug){
        if(!debug&&!life.debug)return;
        lastTrial=trip.entry[1];
        // Even a repeated test at the same paused minute gets the front pair.
        trial=[trip.entry,...Apt.mergeOutings(trial||real).filter(e=>e[0]!==trip.entry[0])].slice(0,40+Object.keys(places).length);
      }else keep(trip.entry);
      expose();
    }
    // Recover only a real, unfinished departure from a previous session.
    // Time spent with the application closed never generates new trips.
    const prior=record.awayTrip;
    if(valid(prior)&&time.time>=prior[0]+(startAtHome?0:prior[2]))keep(prior);
    expose();
    return {start,departed,returned,mode};
  };
})();
