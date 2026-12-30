'use strict';
// Signed time from the take-off cue, in seconds, shared by the game
// and the hand rig. The gate travels in pixels per 60 Hz step.
Apt.jumpTime=game=>{
  const speed=Math.min(4.4,2.72+game.score*.076);
  return (99+16*speed-game.gate)/(speed*60);
};
Apt.coldCan=[4.706,1.183,4.066];
Apt.bitePeriod=9.6;
Apt.mealCycle=age=>age%Apt.bitePeriod;
// Close the lips around the food first. The lower jaw can still move
// behind them as she chews, slowing and settling before the next bite.
Apt.biteFace=(life,k,open,chew,t,crisp=false)=>{
  const pressure=k*chew;
  const beat=(crisp?9.36:8.42)*t-.212*t*t+.18*Math.sin(3.16*t);
  const drop=(.5-.5*Math.cos(beat))**1.31;
  const weight=pressure*(.92+.08*Math.cos(beat*.44));
  life.jawDrop=weight*drop;
  life.jawShift=weight*Math.sin(beat-.47)*(.47+.53*drop);
  life.mouth=k*open+.072*weight*drop;
  life.lipPress=k*open*.26+pressure*(.044+.159*(1-drop));
  life.lipEase=.68*k*open+.31*pressure;
};
Apt.setCupAt=8.86;
Apt.mealCup=life=>{
  const {phase,age,gestureStart}=life;
  const t=phase==='stay'?age:phase==='finish'?gestureStart:phase==='rise'?11:0;
  const ease=x=>{x=Apt.clamp(x);return x*x*(3-2*x)};
  // Only once, between the first and second bites. Slide slightly inward,
  // away from the edge. The mug stays put through the rest of the meal.
  const reach=ease((t-6.76)/1.19)*(1-ease((t-9.04)/1.14));
  const fingers=ease((t-7.236)/.538)*(1-ease((t-9.244)/.532));
  const up=ease((t-8.056)/.296)*(1-ease((t-8.574)/(Apt.setCupAt-8.574)));
  const slide=ease((t-8.164)/.581);
  const look=ease((t-6.43)/.73)*(1-ease((t-8.92)/.88));
  return {reach,fingers,look,at:[3.467+.029*slide,.841+.014*up,.178+.022*slide]};
};
Apt.plate=[3.387,.842,.4];
