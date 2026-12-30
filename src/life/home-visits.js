'use strict';
// Keep the original opportunities to leave the apartment. Reserve a longer
// block for an occasional destination and give unused time back to home life.
(()=>{
  const errands=Apt.nearbyStops={
    groceries:['超市买菜','citrus'],bread:['附近的便利店','bakery'],mail:['快递取件处','parcel'],
    flowers:['街角花店','flowers'],park:['附近散步',''],river:['河岸慢跑道',''],
    fruit:['水果店','citrus'],stationery:['文具店','parcel']
  };
  const keys=Object.keys(errands);
  Apt.visitAgenda=(rows,salt,time)=>{
    const meals=rows.filter(e=>e.id==='dine');
    if(meals.length!==3)return rows;
    const [breakfast,lunch,dinner]=meals.map(e=>e.at);
    let result=rows,used=false;
    for(const outing of rows.filter(e=>e.id==='out')){
      const rng=Apt.seed(Math.imul(outing.at^salt,0x8fa61ef3));
      const morning=outing.at<lunch;
      const stop=morning?lunch-14:dinner-37;
      const earliest=(morning?breakfast:lunch)+(morning?52:64);
      const i=result.indexOf(outing);
      if(i<0)continue;
      const end=result[i+1].at;
      const special=!used&&rng()<(morning?.254:.426)&&stop-earliest>=122;
      if(!special){
        const errand=keys[Math.floor(rng()*keys.length)];
        const length=30+Math.floor(rng()*34),finish=Math.min(outing.at+length,end-15);
        const after={at:Math.max(finish,outing.at+26),id:result[i+1].id==='text'?'window':'text'};
        const fill=after.at<=end-12?[{...after,id:end-after.at>39?'sillPhone':after.id}]:[];
        if(fill[0]?.id===result[i+1].id)fill[0].id='sofaPhone';
        result=[...result.slice(0,i),{...outing,errand},...fill,...result.slice(i+1)];
        continue;
      }
      // Anchor mornings at lunch, afternoons before dinner. This never
      // moves a meal, the evening bath or the next morning's wake time.
      const span=morning?125+Math.floor(rng()*39):187+Math.floor(rng()*75);
      const at=Math.max(earliest,Math.min(outing.at,stop-span));
      const back=Math.min(stop,Math.max(end+28,at+span));
      const before=result.slice(0,i).filter(e=>e.at<=at-13);
      const following=result.slice(i+1).filter(e=>e.at>=back);
      const tail=following[0];
      const pause=tail.at<back+16?[]:[{at:back,id:tail.id==='wash'?'text':'wash'}];
      result=[...before,{id:'out',at,special:true},...pause,...following];
      used=true;
    }
    return result;
  };

  const outer=Apt.outerwear={
    marine:{label:'海风 · 水手衫',hair:'bun'},
    petal:{label:'春庭 · 花边开衫',hair:'loose'},
    trench:{label:'秋光 · 灯芯绒夹克',hair:'classic'},
    duffle:{label:'初雪 · 牛角扣大衣',hair:'loose'}
  };
  Apt.outerFor=(event,salt,time)=>{
    if(!event)return 'classic';
    const weather=time.weatherAt?.(event.at+24)||time.weather||{};
    const r=Apt.seed(Math.imul(event.at^salt,0x7f63ce59));
    // A separate stream keeps changes to the closet out of the itinerary.
    if(r()<(event.errand?.774:.652))return 'classic';
    const temp=weather.temp??18;
    if(temp<10||weather.snow>.01)return 'duffle';
    if(temp>=24)return 'marine';
    if(temp<17||weather.rain>.04)return 'trench';
    return 'petal';
  };
})();
