// Cards use the same suit order and rank offsets as engine.js.
const suits = [
  ['黑桃','黑陶','黑逃','黑桃儿','♠','spades','spade'],
  ['红桃','紅桃','红心','紅心','红陶','红逃','♥','hearts','heart'],
  ['梅花','梅华','梅花儿','梅花牌','梅花色','草花','草化','草头','♣','clubs','club'],
  ['方块','方塊','方片','方砖','方鑽','方钻','方快','方框','方片儿','♦','diamonds','diamond']
];
const ranks = [
  ['二','两','兩','贰','2','two'],['三','3','three'],['四','4','four'],
  ['五','5','five'],['六','6','six'],['七','7','seven'],['八','8','eight'],['九','9','nine'],
  ['十','拾','10','ten'],['j','杰','傑','勾','钩','鉤','沟','丁','十一','11','jack'],
  ['q','丘','球','圈','皮蛋','十二','12','queen'],['k','凯','开','凱','老k','十三','13','king'],
  ['a','诶','哎','尖','尖儿','一','幺','1','十四','14','ace']
];
const aliases = groups=>new Map(groups.flatMap((group,i)=>group.map(word=>[word,i])));
const suitIndex=aliases(suits),rankIndex=aliases(ranks);
const pattern=words=>[...words].sort((a,b)=>b.length-a.length).join('|');
const marker=new RegExp(pattern([...suitIndex.keys(),'鬼牌','小丑牌','小丑','大王','小王','王牌','joker','鬼']),'gu');

export function parseSpokenHand(transcript,game='joker'){
  const text=transcript.normalize('NFKC').toLowerCase()
    .replace(/\b(ace|two|three|four|five|six|seven|eight|nine|ten|jack|queen|king|[ajqk]|10|[2-9])\s+of\s+(spades?|clubs?|hearts?|diamonds?)\b/gu,'$2 $1')
    .replace(/\band\b/gu,'')
    .replace(/[\s，。；：、,.!?！？;:、\-]+/gu,'')
    .replace(/(?:第[一二三四五12345]张(?:牌)?(?:是)?|然后是|然后|还有|以及|最后是|最后|和|跟|再来|一张)/gu,'');
  const parts=[...text.matchAll(marker)];
  const hand=Array(5).fill(null);
  let error='';
  if(parts.length>5)return {hand,count:0,error:'听到超过 5 张，请重新报牌。',complete:false};
  for(const [i,part] of parts.entries()){
    const token=part[0];
    const value=text.slice(part.index+token.length,parts[i+1]?.index)
      .replace(/^(?:的|牌|儿)/u,'').replace(/(?:结束|完毕|好了|吧|啊|了)$/u,'');
    let card;
    if(suitIndex.has(token)){
      if(!rankIndex.has(value)){error||='有点数没听清，请点空位补牌。';continue;}
      card=suitIndex.get(token)*13+rankIndex.get(value);
    }else{
      if(game!=='joker'){error||='当前玩法没有 Joker，请点空位补牌。';continue;}
      if(value){error||='Joker 后有未识别的内容，请检查手牌。';continue;}
      card=52;
    }
    if(hand.includes(card)){error||='有重复牌，请点空位补牌。';continue;}
    hand[i]=card;
  }
  const count=hand.filter(card=>card!==null).length;
  if(!count)error||='没听清牌名，请再试一次。';
  else if(count<5)error||='已录入 '+count+' 张，请点空位补牌。';
  return {hand,count,error,complete:count===5};
}

export function startDictation(Recognition,{onPreview,onFinish,onError,game,lang='zh-CN'}){
  const rec=new Recognition();
  rec.lang=lang;
  rec.continuous=true;
  rec.interimResults=true;
  rec.maxAlternatives=1;
  let active=true,stopping=false,heard='',timer,silence;
  const close=()=>{
    active=false;
    clearTimeout(timer);
    clearTimeout(silence);
    try{rec.abort();}catch{}
  };
  function finish(){
    if(!active)return;
    close();
    onFinish(heard);
  }
  function failed(code){
    if(!active)return;
    close();
    onError(code,heard);
  }
  function stop(){
    if(!active||stopping)return;
    stopping=true;
    clearTimeout(timer);
    timer=setTimeout(finish,1800);
    try{rec.stop();}catch{finish();}
  }
  rec.onresult=event=>{
    if(!active)return;
    // The result list is cumulative. Interim entries may be replaced or removed.
    const results=Array.from(event.results);
    clearTimeout(silence);
    heard=results.map(r=>r[0].transcript).join(' ');
    onPreview(heard);
    if(heard && results.every(r=>r.isFinal)){
      if(parseSpokenHand(heard,game).complete)finish();
      else if(!stopping)silence=setTimeout(stop,3500);
    }
  };
  rec.onend=finish;
  rec.onerror=e=>failed(e.error);
  rec.onnomatch=()=>failed('no-speech');
  timer=setTimeout(stop,20000);
  try{rec.start();}catch{failed('start');return null;}
  return {stop,cancel:close};
}
