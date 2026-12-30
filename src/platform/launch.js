'use strict';
// The browser and the desktop app both use relative URLs. Only a direct
// file: visit needs the user to select the bundled assets/miki folder.
Apt.openCharacter = async (renderer, el) => {
  let files;
  if (location.protocol === 'file:') {
    const picker = el('select');
    el('loading').classList.add('waiting');
    el('message').textContent = '请选择本项目的 assets/miki 文件夹，或用启动器打开。';
    picker.hidden = false;
    files = await new Promise(resolve => {
      picker.querySelector('input').onchange = e => resolve([...e.target.files]);
    });
    picker.hidden = true;
    el('message').textContent = '正在加载角色…';
  }
  return Apt.loadMiki(renderer, files);
};

// One fullscreen state for the settings button, walk shortcut and native F11.
// On the web, leave the browser's own F11 shortcut alone.
Apt.installFullscreen = (button, label) => {
  button.hidden=!document.fullscreenEnabled;
  const update=()=>{
    const text=document.fullscreenElement?'退出全屏':'进入全屏';
    if(label)label.textContent=text;
    button.setAttribute('aria-label',text);
  };
  async function toggle(){
    if(!document.fullscreenEnabled)return;
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{update()}
  }
  button.onclick=toggle;
  document.addEventListener('fullscreenchange',update);
  if(location.protocol==='miki:')addEventListener('keydown',event=>{
    if(event.code==='F11'&&!event.ctrlKey&&!event.altKey&&!event.metaKey){
      event.preventDefault();
      if(!event.repeat)toggle();
    }
  });
  update();
  return toggle;
};
