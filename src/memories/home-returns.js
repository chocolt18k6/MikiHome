'use strict';
// A return is reconstructed from the existing, bounded trip diary. It
// never needs a second copy of the photos, coordinates or a new save slot.
(()=>{
  const groups={
    bread:['bakery','yanaka','market','kawagoe','chinatown','harajuku','laundry'],
    cup:['pottery','soda','daibutsu','hama','ginza','gate'],
    tickets:['dome','live','orchestra','cinema','sumo','baseball','stars'],
    book:['jimbo','library','post','fossil','railway','station','akiba','tochou'],
    toy:['panda','cats','swan','jelly','pool'],
    flowers:['glasshouse','wisteria','lotus','nezu','shiba','showa','meiji','meguro','takao'],
    tram:['tram','enoden','bay','enoshima','odaiba','sumida','haneda','crossing']
  };
  const family=new Map(Object.entries(groups).flatMap(([key,ids])=>ids.map(id=>[id,key])));
  const treats={
    bread:['bakery','sofaCookie','烤面包的香气一直跟到了家里。明早再吃一个。'],
    cup:['parcel','sillTea','新杯子洗干净了，想用它泡一杯茶。'],
    tickets:['parcel','sofaListen','把票根夹在相片下面了。'],
    book:['parcel','sofaBook','把那枚小小的书签夹进了读到一半的书里。'],
    toy:['parcel','sofaFilm','给带回来的小家伙在电视旁边留了个位置。'],
    flowers:['flowers','sillView','回来路上挑了一小束花，放在厨房。'],
    tram:['parcel','sillRead','在车站买了辆小电车，放在电视柜上。']
  };
  Apt.tripTreat=(site,seed=0)=>{
    const key=family.get(site)||'book';
    const [bag,action,note]=treats[key];
    const follow=site==='cinema'?'sofaFilm':site==='akiba'?'deskPad':site==='soda'?'soda':action;
    const model=key==='toy'?(site==='panda'?'panda':site==='cats'?'kitten':'seal'):
      key==='cup'?'pot':key==='book'?'folio':key==='tickets'?'ticket':key;
    return {key,site,seed,bag,model,follow,note};
  };
  Apt.returnedSouvenirs=log=>{
    const goods=Object.create(null);
    for(const [at,id,span,,,seed] of log){
      const entry=Apt.tripTreat(id,seed);
      const slot=entry.key==='toy'||entry.key==='tram'?'figure':entry.key;
      if(!goods[slot])goods[slot]={...entry,at,back:at+span};
      if(!goods.latest)goods.latest=goods[slot];
      if(Object.keys(goods).length>=7)break;
    }
    return goods;
  };
  Apt.afterTrip=(agenda,index,life)=>{
    const base=agenda[index];
    const recent=life.travel?.goods?.latest;
    if(!recent||recent.back>base.at||base.at-recent.back>420||life.debug||life.preview)return base;
    if(Math.floor(recent.at/1440)!==Math.floor(base.at/1440))return base;
    const flexible=e=>['sofaPhone','sofaFilm','sofaNS','sofaSide','sofaBook','sofaProne','sofaPad',
      'sillView','sillRead','sillPhone','sillNS','sillTea','text','floor','deskPC','sofaCookie','sofaChips'].includes(e.id)&&!e.reason;
    if(!flexible(base)||agenda[index+1].at-base.at<18)return base;
    for(let i=index-1;i>=0&&agenda[i].at>=recent.back;i--)
      if(flexible(agenda[i])&&agenda[i+1].at-agenda[i].at>=18)return base;
    let id=recent.follow;
    if(Apt.activities[id]?.pose==='read'){
      if(life.traces?.book?.where==='guest')id='sillRead';
      if(life.traces?.book?.where==='sofa')id='sofaBook';
    }
    if(id===agenda[index+1].id||id===agenda[index-1]?.id)return base;
    return {...base,id,returning:recent.site};
  };
  Apt.bakeryBreakfast=(life,at)=>{
    if(life.closeUp==='bakeryBreakfast')return true;
    if(life.preview||life.debug||at%1440>=625)return false;
    if(life.traces?.provisions?.where==='bakery')return true;
    const fresh=life.travel?.goods?.bread;
    return !!fresh&&Math.floor(at/1440)-Math.floor(fresh.at/1440)===1;
  };
  Apt.brought=(life,key)=>{
    if(life.closeUp==='souvenirShelf'&&key==='figure')return {model:'panda'};
    if(life.closeUp==='newTeacup'&&key==='cup')return {model:'pot'};
    if(life.closeUp==='keptTicket'&&key==='tickets')return {site:'orchestra',seed:42,model:'ticket'};
    const entry=life.travel?.goods?.[key];
    if(!entry||life.visit&&life.visit.at===entry.at||life.task?.visit&&life.task.visit.at===entry.at)return;
    return entry;
  };
})();
