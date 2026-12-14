// Detect white card faces on a darker background. Coordinates are image pixels.
export function locateCards({width:w,height:h,data}){
  const mask=new Uint8Array(w*h),queue=new Int32Array(w*h);
  for(let i=0;i<mask.length;i++){
    const k=i*4;
    mask[i]=Math.min(data[k],data[k+1],data[k+2])>154&&data[k+3]>128;
  }
  const faces=[];
  for(let i=0;i<mask.length;i++){
    if(!mask[i])continue;
    let left=w,right=0,top=h,bottom=0,count=1;
    queue[0]=i;mask[i]=0;
    const visit=j=>{if(mask[j]){mask[j]=0;queue[count++]=j;}};
    for(let p=0;p<count;p++){
      const j=queue[p],x=j%w,y=Math.floor(j/w);
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
      if(x)visit(j-1);
      if(x<w-1)visit(j+1);
      visit(j-w);visit(j+w);
    }
    const width=right-left+1,height=bottom-top+1;
    if(width>=24&&width/height>.42&&width/height<1.05&&count>width*height*.46)
      faces.push({x:left,y:top,w:width,h:height});
  }
  faces.sort((a,b)=>a.x-b.x);
  let best=null,area=0;
  for(const f of faces){
    const row=faces.filter(g=>Math.abs(g.y-f.y)<f.h*.2&&Math.abs(g.w-f.w)<f.w*.24&&Math.abs(g.h-f.h)<f.h*.23);
    if(row.length!==5||f.w*f.h<=area)continue;
    if(row.slice(1).some((g,i)=>g.x-row[i].x<f.w*.8||g.x-row[i].x>f.w*1.8))continue;
    area=f.w*f.h;best=row;
  }
  return best;
}
export function splitRow({x,y,w,h}){
  return Array.from({length:5},(_,i)=>({x:x+i*w/5,y,w:w/5,h}));
}

const N=24;
function glyph(pixels){
  if(pixels.length<6)return null;
  let x0=Infinity,x1=0,y0=Infinity,y1=0;
  for(const [x,y] of pixels){
    x0=Math.min(x0,x);x1=Math.max(x1,x);
    y0=Math.min(y0,y);y1=Math.max(y1,y);
  }
  const w=x1-x0+1,h=y1-y0+1,grid=new Float32Array(N*N);
  if(h<4||w<2)return null;
  // Area-average to a fixed grid so the same shape works at different scales.
  for(const [x,y] of pixels){
    const a=(x-x0)*N/w,b=(y-y0)*N/h,c=a+N/w,d=b+N/h;
    for(let i=Math.floor(a);i<Math.min(N,c);i++)
      for(let j=Math.floor(b);j<Math.min(N,d);j++)
        grid[j*N+i]+=(Math.min(i+1,c)-Math.max(i,a))*(Math.min(j+1,d)-Math.max(j,b));
  }
  return {grid,aspect:w/h};
}
export function makeTemplates(ctx){
  const templates=[];
  for(const font of ['Arial','Times New Roman','Courier New','Georgia','Verdana','Segoe UI Symbol']){
    for(const weight of ['normal','bold']){
      ctx.font=weight+' 66px "'+font+'"';
      for(const [id,text] of ['2','3','4','5','6','7','8','9','10','J','Q','K','A','♠','♥','♣','♦'].entries()){
        ctx.clearRect(0,0,144,100);
        ctx.fillText(text,4,74);
        const {data}=ctx.getImageData(0,0,144,100),pixels=[];
        for(let i=0;i<data.length;i+=4)if(data[i+3]>120)pixels.push([(i/4)%144,Math.floor(i/576)]);
        const shape=glyph(pixels);
        if(shape)templates.push({id,...shape});
      }
    }
  }
  return templates;
}
function classify(pixels,templates,suit,red){
  const shape=glyph(pixels);
  if(!shape)return null;
  const scores=new Map();
  for(const {id,aspect,grid} of templates){
    if((id>=13)!==suit||(suit&&Boolean((id-13)%2)!==red))continue;
    let d=0;
    for(let i=0;i<grid.length;i++)d+=(grid[i]-shape.grid[i])**2;
    const score=d/grid.length+.045*Math.abs(Math.log(aspect/shape.aspect));
    scores.set(id,Math.min(score,scores.get(id)??Infinity));
  }
  const [first,second]=[...scores].sort((a,b)=>a[1]-b[1]);
  if(!first||first[1]>.225||(second&&second[1]-first[1]<.006))return null;
  return first[0];
}

function readFace({data,width,height},box,templates,center){
  const rows=[],left=Math.round(box.x+box.w*.025),top=Math.round(box.y+box.h*.02);
  const right=Math.min(width,Math.round(box.x+box.w*(center ? .975:.45)));
  const bottom=Math.min(height,Math.round(box.y+box.h*(center ? .92:.58)));
  // Find the first two separate ink bands: rank above suit.
  for(let y=top;y<bottom;y++){
    const line=[];
    for(let x=left;x<right;x++){
      const k=(y*width+x)*4,r=data[k],g=data[k+1],b=data[k+2];
      const red=r-g>48&&r-b>25;
      if(red||(r+g+b<326&&Math.max(r,g,b)-Math.min(r,g,b)<85))line.push([x,y,red]);
    }
    if(line.length>=Math.max(1,Math.floor(box.w*.009))){
      if(!rows.length||y>rows.at(-1).at(-1)[1]+1)rows.push([]);
      rows.at(-1).push(...line);
    }
  }
  const [rank,suit]=rows.filter(row=>row.at(-1)[1]-row[0][1]>=Math.max(3,box.h*.036));
  if(!rank||!suit)return null;
  const red=suit.filter(p=>p[2]).length>suit.length/2;
  const r=classify(rank,templates,false,red),s=classify(suit,templates,true,red);
  return r===null||s===null?null:(s-13)*13+r;
}
export function readCards(image,boxes,templates){
  const seen=new Set();
  return boxes.map(box=>{
    const card=readFace(image,box,templates,false)??readFace(image,box,templates,true);
    if(seen.has(card))return null;
    seen.add(card);
    return card;
  });
}
