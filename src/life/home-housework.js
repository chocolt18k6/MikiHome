'use strict';
// Short errands have their own route, rather than occupying a whole slot
// on the calendar. Each starts by reserving a real object. Its old record
// survives the walk to storage, even if the page is closed halfway there.
(()=>{
  const {PI}=Apt;
  const jobs=Apt.chores;
  Apt.homeHousework=(life,time,salt,spots,continuity)=>{
    const place=(name,x,z,yaw)=>spots[name]={name,x,z,yaw};
    place('clearPlace',3.553,-.268,-.26);
    place('armEnd',3.888,-.626,3.066);
    place('armSnack',3.794,-.63,-3.045);
    place('sink',1.491,3.726,0);
    place('recycling',.957,3.706,0);
    place('lowShelf',1.158,-3.903,-PI/2);
    place('provisions',2.169,3.705,0);
    place('bedFoot',-3.232,-2.614,-1.593);
    place('vacStart',1.927,-3.223,.061);
    place('vacEnd',1.791,-1.95,.109);
    place('laundryAt',3.527,1.861,0);
    place('unpackAt',3.601,1.858,0);
    place('gallery',.826,-1.151,-PI/2);
    let lastDuty=-Infinity;
    function offer(previous,next){
      if(!previous||jobs[previous.id]||life.preview||life.debug||life.task||life.hidden||!life.next)return;
      const was=previous.id;
      const available=(life.next.at-time.time)*time.duration/24;
      // Never delay a trip, meal or long rest to start housework.
      if(['sleep','out','bath','wc','dine'].includes(next.id)||available<16)return;
      const left=life.traces||{},minute=time.time%1440,d=Math.floor(time.time/1440);
      const r=Apt.seed(Math.imul(salt^previous.at,0x6837bed1));
      const choose=id=>({id,at:Math.floor(time.time),stop:next.at});
      if(was==='out'&&left.bag&&life.visit?.bag!==''&&available>30)return choose('unpack');
      if(left.table&&available>=38&&(was==='dine'||next.id==='work'))return choose('cleanDishes');
      if(life.focus?.active||next.together||['private','sleep'].includes(Apt.activities[next.id].pose))return;
      if(minute<391||minute>1350||time.time-lastDuty<12)return;
      if(left.quilt&&minute<580&&available>19)return choose('makeBed');
      if(available<24)return;
      const options=[];
      if(left.bag&&was!=='out'&&available>=34)options.push('unpack');
      if(left.table&&available>=38)options.push('cleanDishes');
      if(left.tea&&available>=47&&next.id!=='sillTea'&&(was!=='sillTea'||r()<.29))options.push('clearTea');
      if(left.soda&&available>=33&&next.id!=='soda'&&(was!=='soda'||r()<.36))options.push('recycle');
      if(left.snack&&available>=37&&Apt.activities[next.id].pose!=='snack'&&(Apt.activities[was].pose!=='snack'||r()<.26))options.push('clearSnack');
      if(left.book&&available>=47&&Apt.activities[was].pose!=='read'&&Apt.activities[next.id].pose!=='read'&&r()<.64)
        options.push(left.book.where==='guest'?'shelveNook':'shelveSofa');
      if(options.length&&r()<.81)return choose(options[0]);
      // Wait for a quiet interval at home. A print never disappears just
      // because a timer ran out. She must walk over and turn the roller.
      if(available>42&&minute>=543&&minute<1230&&(!left.poster||left.poster.end<=life.traceTime)&&
        Apt.seed(Math.imul(previous.at^salt,0x6c62f821))()<.157)return choose('changePoster');
      if(available<58||minute<560||minute>1120||was==='dine')return;
      if(lastDuty<d*1440+545||r()<.094){
        const type=((d^salt)>>>0)%5;
        if(type===0||type===3)return choose('foldLinen');
        if(type===1||type===4)return choose('cleanRug');
        if(!left.table)return choose('wipePlace');
      }
    }
    function start(event,immediate){
      const spec=jobs[event.id];
      life.task=null;
      if(!spec)return;
      const demo=!!life.preview;
      const packageDemo=demo&&spec.kind==='bag';
      const errand=packageDemo&&event.variant?.startsWith('near-')?Apt.nearbyStops?.[event.variant.slice(5)]:null;
      const site=packageDemo&&!errand?(Object.hasOwn(Apt.tripPlaces||{},event.variant)?event.variant:'panda'):'';
      const treat=site&&Apt.tripTreat?.(site);
      const kind=spec.kind,where=errand?.[1]||treat?.bag||spec.where;
      if(demo&&kind)continuity.put(kind,where,kind==='tea'?.31:kind==='book'?.53:1);
      const record=life.traces?.[kind];
      life.task={...spec,stage:0,demo,treat:treat||event.visit?.treat,where:record?.where??where,
        value:record?.value??1,visit:event.visit??null,arrived:false,span:spec.take};
      if(spec.id==='changePoster')life.task.roll=Apt.choosePoster(life,event,salt);
      if(!demo)lastDuty=time.time;
    }
    function reset(){life.task=null}
    function atStation(){
      const job=life.task;
      if(job.stage){
        if(job.kind==='tea'||job.kind==='table')continuity.remove('drying','washed');
        if(job.kind==='book')continuity.remove('shelved');
        if(job.kind==='snack')continuity.remove('pantry');
      }
      job.arrived=true;
      job.span=job.stage?job.finish:job.take;
    }
    function advance(t){
      const job=life.task;
      if(t<job.span)return;
      if(!job.stage&&job.to){
        job.stage=1;
        job.arrived=false;
        return spots[job.to];
      }
      if(job.kind)continuity.remove(job.kind);
      if(job.kind==='bag'&&['flowers','citrus','bakery'].includes(job.where))continuity.put('provisions',job.where);
      if(job.kind==='book')continuity.put('shelved',job.where==='guest'?'lowShelf':'lowShelfTurned',job.value);
      if(job.kind==='snack')continuity.put('pantry',job.where);
      if(job.kind==='table'){continuity.remove('washed');continuity.put('drying','sink')}
      if(job.kind==='tea'){continuity.remove('drying');continuity.put('washed','sink')}
      if(job.id==='foldLinen')continuity.put('folded','laundryAt');
      if(job.roll)continuity.put('poster',job.roll.to,job.roll.last,job.roll.hold);
      life.task=null;
      return true;
    }
    return {offer,start,atStation,advance,reset};
  };
})();
