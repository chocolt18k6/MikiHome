'use strict';
// Only the compressed routine's seed and small pieces of in-world state live
// here. The clock and observation always start from the real world.
(()=>{
  const key='miki.home.life.v1';
  const names=['traces','memories'];
  const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const freshSeed=()=>Math.floor(Math.random()*4294967296);
  function decode(text){
    if(!text||text.length>16384)return;
    try{
      const x=JSON.parse(text);
      if(x?.v===1&&Number.isInteger(x.seed)&&x.seed>=0&&x.seed<=4294967295)return x;
    }catch{}
  }
  Apt.createHomeStore=(storage,host=globalThis)=>{
    let initial,available=false,dirty=false,timer,retired=false;
    try{
      if(storage===undefined)storage=host.localStorage;
      initial=decode(storage.getItem(key));
      available=true;
    }catch{}
    const seed=initial?.seed??freshSeed();
    const revision=initial?.revision;
    const stale=other=>other?.seed!==seed||other?.revision!==revision;
    function retire(){retired=true;cancel()}
    const sections={},written={};
    for(const name of names){
      const source=initial?.[name];
      sections[name]=record(source)?source:{};
      written[name]=JSON.stringify(sections[name]);
    }
    function cancel(){
      if(timer!==undefined)host.clearTimeout(timer);
      timer=undefined;
    }
    function flush(){
      cancel();
      if(!dirty||!available||retired)return;
      dirty=false;
      try{
        // Merge only fields actually changed here. A second idle tab must
        // not roll back a bookmark or a record made by another active tab.
        const disk=decode(storage.getItem(key));
        if((disk&&stale(disk))||(!disk&&initial)){
          retired=true;
          return;
        }
        const data={v:1,seed,revision};
        let different=!disk;
        for(const name of names){
          const current=JSON.stringify(sections[name]);
          const other=disk?.[name];
          const merged=data[name]=record(other)?{...other}:{};
          if(current===written[name])continue;
          const before=JSON.parse(written[name]);
          for(const [k,v] of Object.entries(sections[name])){
            if(k==='__proto__'||JSON.stringify(before[k])===JSON.stringify(v))continue;
            if(k==='best'&&Number.isFinite(merged.best))merged.best=Math.max(merged.best,v);
            else if(k==='awayTrip'&&v===null&&merged[k]?.[0]!==before[k]?.[0])continue;
            else if(k==='outings'&&name==='memories'&&Apt.mergeOutings)
              merged[k]=Apt.mergeOutings(merged[k],v);
            else merged[k]=v;
          }
          different=true;written[name]=current;
        }
        if(!different)return;
        const encoded=JSON.stringify(data);
        if(encoded.length>16384)throw Error('Unexpected home record size');
        storage.setItem(key,encoded);
        initial=data;
      }catch{available=false}
    }
    function changed(){
      if(!available||retired)return;
      dirty=true;
      // One write per 12 s at most while playing, even when watching TV.
      if(timer===undefined)timer=host.setTimeout(flush,12000);
    }
    function erase(){
      cancel();
      try{storage.removeItem(key)}catch{if(available)return false}
      retired=true;
      return true;
    }
    if(!initial&&available){dirty=true;flush()}
    host.addEventListener?.('pagehide',flush);
    if(host===globalThis&&Apt.windowState)Apt.windowState.subscribe(hidden=>{if(hidden)flush()});
    else host.document?.addEventListener('visibilitychange',()=>{
      if(host.document.hidden)flush();
    });
    host.addEventListener?.('storage',event=>{
      if(event.key!==key&&event.key!==null)return;
      if(stale(decode(event.newValue)))retire();
    });
    return {seed,changed,flush,erase,retire,get available(){return available&&!retired},
      section:name=>Object.hasOwn(sections,name)?sections[name]:null};
  };
})();
