'use strict';
Apt.archivePanel = (el, store, enabled) => {
  const section=el('archive'), picker=el('import-file'), note=el('archive-status');
  let archive, pending='';
  try { archive=Apt.archives(localStorage) } catch {}
  const ready=()=>archive && store.available && enabled();
  function clear(){
    pending='';
    el('confirm-record').hidden=true;
    note.textContent='';
    picker.value='';
    el('restore-record').hidden=!archive?.previous();
  }
  function refresh(){
    section.hidden=!ready();
    clear();
  }
  function inspect(text,undo=false){
    clear();
    if(!ready())return;
    try{
      const file=archive.validate(text),m=file.life.memories;
      const when=file.exportedAt?new Date(file.exportedAt).toLocaleDateString('zh-CN')+' · ':'';
      note.textContent=when+(m.outings?.length||0)+' 趟旅行 · 最高分 '+(m.best||0)+'。'+
        (undo?'将恢复上次导入前的记录。':'确认后会替换本地记录'+(file.preferences?'和日常设置':'')+'，可撤回一次。')+
        '页面会重新载入，当前专注会结束。';
      pending=JSON.stringify(file);
      el('confirm-record').hidden=false;
    }catch(e){note.textContent=e.message}
  }
  el('export-record').onclick=()=>{
    clear();
    if(!ready())return;
    try{
      store.flush();
      const file=archive.current();
      const data=new Blob([JSON.stringify(file,null,2)],{type:'application/json'});
      const link=document.createElement('a');
      link.href=URL.createObjectURL(data);
      link.download='MikiHome-'+new Date().toISOString().slice(0,19).replace(/:/g,'-')+'.json';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      note.textContent='请选择存放 JSON 文件的位置，或在下载目录中查看。';
    }catch{note.textContent='暂时无法导出，请检查本地存储。'}
  };
  el('import-record').onclick=()=>{clear();if(ready())picker.click()};
  picker.onchange=async()=>{
    const file=picker.files[0];
    if(!file||!ready())return;
    if(file.size>65536){note.textContent='文件过大，请选择由 MikiHome 导出的 JSON 存档。';return}
    try {inspect(await file.text())} catch {note.textContent='读取失败，请重新选择存档。'}
  };
  el('restore-record').onclick=()=>inspect(JSON.stringify(archive.previous()),true);
  el('confirm-import').onclick=()=>{
    if(!pending||!ready())return;
    try {
      store.flush();
      if(!store.available)throw Error('生活记录已在其他窗口更新，请重新打开。');
      archive.restore(pending);
      store.retire();
      location.reload();
    }catch(e){clear();note.textContent=e.message}
  };
  el('cancel-import').onclick=clear;
  el('panel').addEventListener('close',clear);
  return {refresh, forget:()=>archive?.forgetUndo()};
};
