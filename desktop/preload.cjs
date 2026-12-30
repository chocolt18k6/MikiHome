'use strict';
// One-way, boolean lifecycle signal. No Node objects, IPC handles, paths or
// file operations are exposed to the page, even on the packaged origin.
const {ipcRenderer}=require('electron');
let hidden=false;
function signal(){
  if(!document.documentElement)return;
  document.documentElement.toggleAttribute('data-native-hidden',hidden);
  document.dispatchEvent(new Event('miki-visibility'));
}
ipcRenderer.on('miki:background',(_event,value)=>{
  hidden=value===true;
  signal();
});
document.addEventListener('DOMContentLoaded',signal,{once:true});
