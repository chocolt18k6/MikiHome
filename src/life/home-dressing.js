'use strict';
(()=>{
  const outfits=['auto','classic','lounge','pajamas','winter',...Object.keys(Apt.outerwear||{})];
  const styles=['auto','classic','bun','loose'];
  const rates=['rare','normal','off'];
  Apt.dailyPreferences=(prefs={})=>({
    outfit:outfits.includes(prefs?.outfit)?prefs.outfit:'auto',
    hair:styles.includes(prefs?.hair)?prefs.hair:'auto',
    frequency:rates.includes(prefs?.frequency)?prefs.frequency:'rare'
  });

  const stylesByOutfit={classic:'classic',lounge:'bun',winter:'bun',pajamas:'loose'};
  for(const [id,cut] of Object.entries(Apt.outerwear||{}))stylesByOutfit[id]=cut.hair;
  // Used for an outing already in progress at launch, before the first
  // wardrobe update. The same mapping resolves the two automatic choices.
  Apt.wardrobeLook=(prefs={},fallback='classic')=>{
    const outfit=Object.hasOwn(stylesByOutfit,prefs.outfit)?prefs.outfit:fallback;
    return {outfit,hair:styles.slice(1).includes(prefs.hair)?prefs.hair:stylesByOutfit[outfit]};
  };
  // The outfit follows her morning wash, return and bath. Settle on a
  // choice at the cut or behind a closed door. A clock tick, camera pan,
  // snow shower or indoor nap must never change a visible costume.
  Apt.homeDressing=(hero,time,salt)=>{
    const {life}=hero;
    let day,mode,morning,evening,bath,daywear,homewear;
    let auto,cut,closed=false;
    function pick(){
      const d=Math.floor(life.now/1440);
      if(day!==d||mode!==time.mode){
        day=d;mode=time.mode;
        const start=d*1440;
        const list=Apt.routine(d,salt,time);
        morning=list.find(e=>e.at>=start+360)?.at??start+465;
        // She walks back through the door still in her day clothes.
        // If there was an outing, the next wash is the earliest change.
        const first=list.find(e=>e.id==='out');
        const outing=list.findLast(e=>e.id==='out')?.at;
        evening=list.find(e=>e.id==='wash'&&e.at>(outing??start+1000))?.at??Infinity;
        bath=list.find(e=>e.id==='bath')?.at??start+1380;
        const weather=time.weatherAt(start+1080);
        const cold=weather.temp<13||weather.snow>.01;
        const r=Apt.seed(Math.imul(d^salt,0x41c64e6d));
        homewear=cold?'winter':'lounge';
        daywear=first?(Apt.outerFor?.(first,salt,time)||'classic'):r()<.6?'classic':homewear;
      }
      const now=life.now;
      if(life.scene.id==='sleep'||life.scene.id==='bath'&&life.private||now>=bath||now<morning)return 'pajamas';
      if(life.scene.id==='out')return life.visit?.look?.outfit||daywear;
      if(now>=evening)return homewear;
      return daywear;
    }
    return (prefs,force=false)=>{
      const backstage=life.hidden&&(life.private||life.away);
      if(cut!==life.cutId||backstage&&!closed||force){
        cut=life.cutId;
        // In the catalogue she can model a specific look across all
        // activities. Sleep includes the wake-up and goodnight close-ups.
        auto=life.preview?(life.scene.id==='sleep'?'pajamas':'classic'):pick();
      }
      closed=backstage;
      life.outfit=prefs.outfit==='auto'?auto:prefs.outfit;
      life.hair=prefs.hair==='auto'?stylesByOutfit[life.outfit]:prefs.hair;
    };
  };
})();
