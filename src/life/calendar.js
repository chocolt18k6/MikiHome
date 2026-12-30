'use strict';
// Resolve the current appointment without advancing animation or touching the rig.
Apt.calendar=(time,salt,life,startAtHome=false)=>{
  let day,weatherMode,agenda,weatherHold,chosenRow,chosenGift,chosenActivity;
  let arrival;
  function scheduled(active){
    const d=Math.floor(time.time/1440);
    if(d!==day||time.mode!==weatherMode){
      // Changing the sky can reorder the next few appointments. Let her
      // finish what she was doing until the next boundary under that sky.
      const keep=weatherMode!==time.mode&&active&&!active.together&&!life.task&&!life.preview&&
        life.next&&active.at<=time.time&&life.next.at>time.time;
      day=d;weatherMode=time.mode;
      agenda=[...Apt.routine(day-1,salt,time).slice(-1),...Apt.routine(day,salt,time),...Apt.routine(day+1,salt).slice(0,1)];
      if(keep)weatherHold={event:active,until:agenda.find(e=>e.at>time.time).at};
    }
    const i=agenda.findIndex(e=>e.at>time.time);
    life.next=agenda[i];
    if(weatherHold&&time.time>=weatherHold.event.at&&time.time<weatherHold.until)return weatherHold.event;
    weatherHold=null;
    // Keep the choice for the whole appointment, including the walk to a
    // book and its pickup. Picking it up clears its old location record.
    const row=agenda[i-1],gift=life.travel?.goods?.latest;
    // Replace just the remaining part of the first hidden slot. Keep the
    // household seed, clock, subsequent trips and overnight sleep intact.
    if(startAtHome){
      startAtHome=false;
      if(['out','private'].includes(Apt.activities[row.id].pose)){
        arrival={at:row.at,id:'sillView'};
      }
    }
    if(arrival&&row.at===arrival.at)return arrival;
    arrival=null;
    if(!gift||life.preview||life.debug)return row;
    if(row!==chosenRow||gift!==chosenGift){
      chosenRow=row;chosenGift=gift;
      chosenActivity=Apt.afterTrip?.(agenda,i-1,life)??row;
    }
    return chosenActivity;
  }
  return {scheduled, release:()=>{weatherHold=null}};
};
