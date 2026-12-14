import {locateCards,makeTemplates,readCards,splitRow} from './recognize.js';

export function setupPhoto({start,preview,accept,close,error}){
  const $=s=>document.querySelector(s);
  const dialog=$('#photo-dialog'),file=$('#photo-file'),canvas=$('#preview');
  const ctx=canvas.getContext('2d');
  let image,templates,origin;
  function draw(boxes){
    ctx.putImageData(image,0,0);
    ctx.lineWidth=Math.max(2,canvas.width/250);
    ctx.strokeStyle='#ffbb30';
    for(const {x,y,w,h} of boxes)ctx.strokeRect(x,y,w,h);
  }
  function read(boxes){
    draw(boxes);
    preview(readCards(image,boxes,templates));
  }
  function detect(){
    const boxes=locateCards(image);
    if(boxes)read(boxes);
    else{
      draw([]);
      preview(Array(5).fill(null));
    }
  }
  $('#photo').onclick=$('#rephoto').onclick=()=>file.click();
  file.onchange=async()=>{
    const blob=file.files[0];
    if(!blob)return;
    file.value='';
    start();
    const url=URL.createObjectURL(blob);
    try{
      const img=new Image();
      img.src=url;
      await img.decode();
      const scale=Math.min(1,1800/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.round(img.naturalWidth*scale);
      canvas.height=Math.round(img.naturalHeight*scale);
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      image=ctx.getImageData(0,0,canvas.width,canvas.height);
      const ref=document.createElement('canvas');
      ref.width=144;ref.height=100;
      templates??=makeTemplates(ref.getContext('2d',{willReadFrequently:true}));
      detect();
      if(!dialog.open)dialog.showModal();
    }catch{dialog.close();error();}
    finally{URL.revokeObjectURL(url);}
  };
  function point(e){
    const r=canvas.getBoundingClientRect();
    const scale=Math.min(r.width/image.width,r.height/image.height);
    const clamp=(n,max)=>Math.max(0,Math.min(n,max));
    return {x:clamp((e.clientX-r.left-r.width/2)/scale+image.width/2,image.width),
      y:clamp((e.clientY-r.top-r.height/2)/scale+image.height/2,image.height)};
  }
  function region(e){
    const {x,y}=point(e);
    return {x:Math.min(x,origin.x),y:Math.min(y,origin.y),w:Math.abs(x-origin.x),h:Math.abs(y-origin.y)};
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);origin=point(e);};
  canvas.onpointermove=e=>{if(origin)draw(splitRow(region(e)));};
  canvas.onpointerup=e=>{
    if(!origin)return;
    const box=region(e);
    origin=null;
    if(box.w<90||box.h<25){detect();return;}
    const crop=ctx.createImageData(image.width,image.height);
    const x0=Math.floor(box.x),x1=Math.ceil(box.x+box.w);
    for(let y=Math.floor(box.y);y<box.y+box.h;y++){
      const i=4*(y*image.width+x0);
      crop.data.set(image.data.subarray(i,i+4*(x1-x0)),i);
    }
    read(locateCards(crop)||splitRow(box));
  };
  canvas.onpointercancel=()=>{origin=null;detect();};
  $('#detect').onclick=detect;
  $('#close-photo').onclick=()=>dialog.close();
  $('#accept-photo').onclick=()=>{accept();dialog.close();};
  dialog.onclose=()=>{origin=image=null;canvas.width=canvas.height=1;close();};
}
