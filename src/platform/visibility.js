'use strict';
Apt.visibilityFor = doc => {
  const subscriptions=new Set();
  const current=()=>!!(doc.hidden||doc.documentElement?.hasAttribute('data-native-hidden'));
  let hidden=current();
  function changed(){
    const next=current();
    if(next===hidden)return;
    hidden=next;
    for(const fn of subscriptions)fn(next);
  }
  doc.addEventListener('visibilitychange',changed);
  doc.addEventListener('miki-visibility',changed);
  return {get hidden(){return hidden},subscribe(fn){subscriptions.add(fn);return ()=>subscriptions.delete(fn)}};
};
if(typeof document!=='undefined')Apt.windowState=Apt.visibilityFor(document);
