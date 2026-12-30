'use strict';
(()=>{
  const {seed}=Apt;
  // Times are wall-clock anchors, not animation deadlines. Meals and small
  // chores separate longer blocks. The last evening scene crosses midnight.
  Apt.routine=(day,salt,time)=>{
    const r=seed(Math.imul((day+1)^salt,0x9e3779b1));
    const int=(lo,hi)=>lo+Math.floor(r()*(hi-lo+1));
    const pick=a=>a[int(0,a.length-1)];
    const list=[];
    const add=(minute,id)=>list.push({at:day*1440+minute,id});
    const desk=['deskPC','deskPad','study'];
    const sill=['sillTea','sillRead','sillPhone','sillSide','sillNS','sillView'];
    const read=['sofaBook','sofaProne','sillRead'];
    const sofa=['sofaListen','sofaPhone','sofaSide','sofaBack','sofaNS','sofaNSProne','sofaBook','sofaProne'];
    const tv=['sofaPillow','sofaFilm','sofaFilmSide','sofaCurl','sofaPad','sofaPadSide'];
    const stretch=['reach','shoulder','sway'];
    const small=['window','floor','stroll','text','soda','wc',...stretch];
    const morning=int(408,487),lunch=int(704,778),dinner=int(1086,1154);
    add(int(12,51),'sleep');
    add(morning,pick(['wash','wc']));
    add(morning+int(12,17),pick(stretch));
    add(morning+int(29,33),'fridge');
    add(morning+int(45,48),'dine');
    add(morning+int(69,78),pick(['coffee','coffee','window','floor','sillTea','text','sillView']));
    add(morning+int(96,109),r()<.55?'study':pick([...read,...sill,...desk]));
    if(lunch-morning>245){
      add(lunch-119,pick([...small,'coffee','sillTea']));
      add(lunch-96,pick(r()<.35?['out']:[...desk,...sofa]));
    }
    add(lunch-14,pick(['fridge','wash','wc']));
    add(lunch,'dine');
    add(lunch+int(29,44),pick([...sofa,...sill]));
    add(lunch+int(81,98),r()<.43?pick(['nap','napSide']):pick(small));
    add(lunch+int(122,135),pick(r()<.25?['out']:[...desk,...sill,...read]));
    add(dinner-152,pick(['sofaCookie','sofaChips','sofaCookie','sofaChips','coffee','sillTea','soda','stroll','text','window','wc']));
    add(dinner-132,pick([...sofa,...desk,...tv]));
    add(dinner-37,pick([...stretch,'wc','soda','window']));
    add(dinner-13,'fridge');
    add(dinner,'dine');
    add(dinner+int(34,54),pick(tv));
    add(1284+int(-16,6),pick(['soda','wc','text','stroll']));
    add(1311+int(-8,8),pick([...tv,...desk,...sofa,'sofaListen']));
    add(1378+int(-12,10),'bath');
    add(1416+int(-5,8),pick([...read,'sofaPhone','sillSide','sofaCurl']));
    list.sort((a,b)=>a.at-b.at);
    const base=list.filter((a,i)=>!i||a.id!==list[i-1].id);
    let plans=time&&Apt.weatherAgenda?Apt.weatherAgenda(base,time,salt):base;
    if(Apt.visitAgenda)plans=Apt.visitAgenda(plans,salt,time);
    if(Apt.tableAgenda)plans=Apt.tableAgenda(plans,salt);
    // Keep the same desk appointments, travel and household plans. Use a
    // separate draw so adding a conversation never reshuffles the day.
    for(const event of plans)if(event.id==='study'&&seed(Math.imul(event.at^salt,0x741af12d))()<.36)event.id='deskChat';
    return plans;
  };
})();
