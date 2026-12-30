'use strict';
// Keep the same pixel portrait in the taskbar, browser tab and loading view.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path');
const {root}=require('./project.cjs');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage();
    const sizes=[16,20,24,32,40,48,64,96,128,256];
    const base64=await page.evaluate(async ({source,sizes})=>{
      const image=new Image();
      image.src='data:image/png;base64,'+source;
      await image.decode();
      const pixels=document.createElement('canvas');
      pixels.width=pixels.height=128;
      const grid=pixels.getContext('2d');
      grid.imageSmoothingEnabled=false;
      grid.drawImage(image,0,0,pixels.width,pixels.height);
      return sizes.map(n=>{
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=n;
        const ctx=canvas.getContext('2d');
        // Hint the silhouette at small sizes and keep whole pixels in the
        // large Windows tiles. The eyes must not drop out at 16 and 20 px.
        ctx.beginPath();ctx.roundRect(0,0,n,n,Math.round(n*.20));ctx.clip();
        if(n%pixels.width===0){
          ctx.imageSmoothingEnabled=false;
          ctx.drawImage(pixels,0,0,n,n);
        }else{
          ctx.imageSmoothingQuality='high';
          ctx.drawImage(image,0,0,n,n);
        }
        return canvas.toDataURL().split(',')[1];
      });
    },{source:fs.readFileSync(path.join(root,'desktop/portrait.png')).toString('base64'),sizes});
    const header=Buffer.alloc(6+16*sizes.length),pngs=[];
    header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4);
    let ptr=header.length;
    sizes.forEach((n,i)=>{
      const png=Buffer.from(base64[i],'base64'),offset=6+i*16;
      header[offset]=header[offset+1]=n%256;
      header.writeUInt16LE(1,offset+4);header.writeUInt16LE(32,offset+6);
      header.writeUInt32LE(png.length,offset+8);header.writeUInt32LE(ptr,offset+12);
      ptr+=png.length;pngs.push(png);
    });
    fs.writeFileSync(path.join(root,'desktop/mark.ico'),Buffer.concat([header,...pngs]));
    fs.writeFileSync(path.join(root,'assets/MikiHome.png'),pngs.at(-1));
    fs.mkdirSync(path.join(root,'reports'),{recursive:true});
    fs.writeFileSync(path.join(root,'reports/icon.png'),pngs.at(-1));
    const proof=await page.evaluate(async data=>{
      const c=document.createElement('canvas');c.width=650;c.height=282;
      const g=c.getContext('2d');g.fillStyle='#fff7ee';g.fillRect(0,0,c.width,c.height);
      g.fillStyle='#191820';g.fillRect(0,141,386,141);
      let x=12;
      for(const [i,src] of data.entries()){
        const im=new Image();im.src='data:image/png;base64,'+src;await im.decode();
        if(i===data.length-1)g.drawImage(im,387,13);
        if(im.width>96)continue;
        for(const center of [70,211])g.drawImage(im,x,center-im.width/2);
        x+=im.width+5;
      }
      return c.toDataURL().split(',')[1];
    },base64);
    fs.writeFileSync(path.join(root,'reports/icon-sizes.png'),Buffer.from(proof,'base64'));
    console.log(sizes.length,'portrait sizes built.');
  }finally{await browser.close()}
})();
