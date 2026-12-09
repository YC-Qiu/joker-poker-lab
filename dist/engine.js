import {GAMES,gameDefinition} from './games.js';
// Cards 0..51: suit * 13 + rank (2..A); 52: one fully wild Joker.
export const NAMES = GAMES.joker.categories;
export const DEFAULT_PAYS = GAMES.joker.pays;
export const choose = (n,k) => { let r=1; for(let i=1;i<=k;i++) r=r*(n-i+1)/i; return Math.round(r); };
export function validateHand(hand,game='joker') {
  const {deckSize}=gameDefinition(game);
  if(!Array.isArray(hand)||hand.length!==5||new Set(hand).size!==5||hand.some(c=>!Number.isInteger(c)||c<0||c>=deckSize)) throw Error('请选择当前玩法中的 5 张不同的牌。');
}
export function makeEvaluator(minPair=13,game='joker') {
  const def=gameDefinition(game);
  if(!def.editablePair)minPair=def.minPair;
  if(![11,12,13,14,15].includes(minPair)) throw Error('不支持的高对门槛。');
  const counts=new Uint8Array(13);
  const isDeuces=game==='deuces';
  const jacksMap=[0,-1,-1,1,2,3,4,5,6,7,8,9],bonusMap=[0,-1,-1,1,-1,5,6,7,8,9,10,11],doubleDoubleMap=[0,-1,-1,1,-1,7,8,9,10,11,12,13];
  return cards=>{
    counts.fill(0);
    let wild=0,bits=0,suit=-1,flush=true,max=0,pairs=0,distinct=0,pairRank=0,quadRank=0;
    for(let i=0;i<5;i++) {
      const c=cards[i]; if(c===52||(isDeuces&&c%13===0)){wild++;continue;}
      const r=c%13,s=(c/13)|0; counts[r]++;bits|=1<<r;
      if(suit<0)suit=s;else if(suit!==s)flush=false;
    }
    for(let r=0;r<13;r++) {const n=counts[r];if(n){distinct++;max=Math.max(max,n);}if(n===2){pairs++;pairRank=r+2;}if(n===4)quadRank=r+2;}
    const royal=flush && (bits & 0x1f00)===bits && distinct===5-wild;
    let straight=false;
    if(distinct===5-wild) {
      if((bits&0x100f)===bits)straight=true;
      for(let r=0;r<=8&&!straight;r++)if((bits&(31<<r))===bits)straight=true;
    }
    const full=(!wild&&max===3&&pairs===1)||(wild===1&&pairs===2);
    if(isDeuces){
      if(royal&&!wild)return 0;if(wild===4)return 1;if(royal)return 2;
      if(max+wild>=5)return 3;if(flush&&straight)return 4;
      if(max+wild>=4)return 5;if(full)return 6;if(flush)return 7;
      if(straight)return 8;if(max+wild>=3)return 9;return 10;
    }
    let category=11;
    if(royal&&!wild)category=0;
    else if(max+wild===5)category=1;
    else if(royal)category=2;
    else if(flush&&straight)category=3;
    else if(max+wild===4)category=4;
    else if(full)category=5;
    else if(flush)category=6;
    else if(straight)category=7;
    else if(max+wild===3)category=8;
    else if(pairs===2)category=9;
    else if(!wild&&pairs===1&&pairRank>=minPair)category=10;
    else if(wild&&minPair<=14)for(let r=minPair-2;r<13;r++)if(counts[r]){category=10;break;}
    if(game==='jacks')return jacksMap[category];
    if(game==='bonus'||game==='doubleBonus')return category===4?(quadRank===14?2:quadRank<=4?3:4):bonusMap[category];
    if(game==='doubleDoubleBonus'){
      if(category!==4)return doubleDoubleMap[category];
      let kicker=0;for(let r=0;r<13;r++)if(counts[r]===1){kicker=r+2;break;}
      if(quadRank===14)return kicker<=4?2:4;
      if(quadRank<=4)return kicker===14||kicker<=4?3:5;
      return 6;
    }
    return category;
  };
}
export function enumerate(hand,minPair=13,onProgress=()=>{},game='joker') {
  validateHand(hand,game);
  const def=gameDefinition(game),remaining=def.deckSize-5,allCount=choose(def.deckSize,5);
  const evaluate=makeEvaluator(minPair,game),deck=Array.from({length:def.deckSize},(_,i)=>i).filter(c=>!hand.includes(c)),results=[];
  let visited=0;
  for(let mask=0;mask<32;mask++) {
    const cards=hand.filter((_,i)=>mask&(1<<i)),held=cards.length,hist=Array(def.categories.length).fill(0);
    function draw(start,depth) {
      if(depth===5){hist[evaluate(cards)]++;return;}
      for(let i=start;i<=remaining-(5-depth);i++){cards[depth]=deck[i];draw(i+1,depth+1);}
    }
    draw(0,held);
    const total=choose(remaining,5-held);visited+=total;
    results.push({mask,hist,total});onProgress(visited/allCount);
  }
  return results;
}
export function score(results,pays) {
  if(!Array.isArray(pays)||![10,11,12,14].includes(pays.length)||pays.some(p=>!Number.isFinite(p)||p<0||p>1e9)||pays.at(-1)!==0||results.some(r=>r.hist.length!==pays.length))throw Error('赔率必须与当前玩法对应，且是 0 到 10 亿的数字；未中奖赔付为 0。');
  return results.map(r=>{
    let returned=0,hit=0,profit=0;
    r.hist.forEach((n,i)=>{returned+=n*pays[i];if(pays[i]>0)hit+=n;if(pays[i]>1)profit+=n;});
    const ev=returned/r.total;
    return {...r,ev,net:ev-1,hit:hit/r.total,profit:profit/r.total};
  });
}
export function ranked(results,metric='net') {
  if(!['net','ev','hit','profit'].includes(metric))throw Error('未知排序方式。');
  return [...results].sort((a,b)=>b[metric]-a[metric]||b.ev-a.ev||b.hit-a.hit||a.mask-b.mask);
}
