import test from 'node:test';
import assert from 'node:assert/strict';
import {makeEvaluator,enumerate,choose,score,ranked,DEFAULT_PAYS,validateHand} from '../dist/engine.js';
import {GAMES} from '../dist/games.js';
const c=(rank,suit=0)=>suit*13+rank-2;
test('known natural and Joker categories, wheel, high pair boundaries',()=>{
  const e=makeEvaluator();
  const cases=[[[c(10),c(11),c(12),c(13),c(14)],0],[[c(7),c(7,1),c(7,2),c(7,3),52],1],[[52,c(11),c(12),c(13),c(14)],2],[[52,c(14),c(2),c(3),c(4)],3],[[52,c(7),c(7,1),c(7,2),c(9)],4],[[52,c(7),c(7,1),c(9),c(9,1)],5],[[52,c(2),c(5),c(9),c(13)],6],[[52,c(14),c(2,1),c(3),c(4)],7],[[52,c(7),c(7,1),c(9),c(13)],8],[[c(7),c(7,1),c(9),c(9,1),c(13)],9],[[52,c(2),c(6,1),c(9),c(13)],10],[[52,c(2),c(6,1),c(9),c(12)],11]];
  for(const [hand,cat] of cases)assert.equal(e(hand),cat,hand.join(','));
  assert.equal(makeEvaluator(12)(cases.at(-1)[0]),10);
  assert.equal(makeEvaluator(15)(cases.at(-2)[0]),11);
});
function referenceNatural(hand,min=13){
  const ranks=hand.map(x=>x%13+2).sort((a,b)=>a-b),groups=Object.values(ranks.reduce((a,x)=>(a[x]=(a[x]||0)+1,a),{})).sort((a,b)=>b-a);
  const flush=hand.every(x=>Math.floor(x/13)===Math.floor(hand[0]/13));
  const straight=new Set(ranks).size===5&&(ranks[4]-ranks[0]===4||ranks.join(',')==='2,3,4,5,14');
  if(flush&&straight&&ranks[0]===10)return 0;
  if(flush&&straight)return 3;if(groups[0]===4)return 4;if(groups[0]===3&&groups[1]===2)return 5;if(flush)return 6;if(straight)return 7;if(groups[0]===3)return 8;if(groups[0]===2&&groups[1]===2)return 9;
  if(groups[0]===2&&ranks.some((r,i)=>i>0&&r===ranks[i-1]&&r>=min))return 10;return 11;
}
test('Joker evaluator agrees with independent substitution oracle',()=>{
  let seed=19263;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
  for(const min of [11,12,13,14,15]){
    const e=makeEvaluator(min);
    for(let trial=0;trial<1200;trial++){
      const base=[];while(base.length<4){const v=random(52);if(!base.includes(v))base.push(v);}
      let expected=11;
      if(base.every(x=>x%13===base[0]%13))expected=1;
      else for(let x=0;x<52;x++){if(base.includes(x))continue;let cat=referenceNatural([...base,x],min);if(cat===0)cat=2;expected=Math.min(expected,cat);}
      assert.equal(e([...base,52]),expected,JSON.stringify({base,min}));
    }
  }
});
test('full enumeration counts, known one-card draw and ranking',()=>{
  const hand=[c(10),c(11),c(12),c(13),c(2,1)],results=enumerate(hand);
  assert.equal(results.length,32);
  assert.equal(results.reduce((sum,r)=>sum+r.total,0),2869685);
  for(const r of results){assert.equal(r.hist.reduce((a,b)=>a+b),r.total);assert.equal(r.total,choose(48,5-r.mask.toString(2).replaceAll('0','').length));}
  const draw=results.find(r=>r.mask===15);assert.equal(draw.total,48);assert.equal(draw.hist[0],1);assert.equal(draw.hist[2],1);
  assert.equal(results[31].total,1);assert.equal(results[31].hist[11],1);
  const scored=score(results,DEFAULT_PAYS);
  for(const r of scored){assert(r.hit>=r.profit);assert(r.hit>=0&&r.hit<=1);assert(r.ev>=0);}
  for(const metric of ['net','ev','hit','profit']){const sorted=ranked(scored,metric);for(let i=1;i<32;i++)assert(sorted[i-1][metric]>=sorted[i][metric]);}
  const zero=score(results,Array(12).fill(0));assert(zero.every(r=>r.ev===0&&r.hit===0&&r.profit===0));
});
test('Double Bonus and Double Double Bonus classify every quad rank and kicker',()=>{
  const db=makeEvaluator(11,'doubleBonus'),ddb=makeEvaluator(11,'doubleDoubleBonus');
  for(let rank=2;rank<=14;rank++)for(let kicker=2;kicker<=14;kicker++){
    if(rank===kicker)continue;
    for(let suit=0;suit<4;suit++){
      const hand=[c(rank),c(rank,1),c(rank,2),c(rank,3),c(kicker,suit)];
      const dbPay=rank===14?160:rank<=4?80:50;
      const ddbPay=rank===14?(kicker<=4?400:160):rank<=4?(kicker===14||kicker<=4?160:80):50;
      assert.equal(GAMES.doubleBonus.pays[db(hand)],dbPay);
      assert.equal(GAMES.doubleDoubleBonus.pays[ddb(hand)],ddbPay);
      assert.equal(ddb([...hand].reverse()),ddb(hand));
    }
  }
});
test('both new variants match full-deck category counts, including kicker splits',()=>{
  const expected={
    doubleBonus:[4,36,48,144,432,3744,5108,10200,54912,123552,337920,2062860],
    doubleDoubleBonus:[4,36,12,36,36,108,432,3744,5108,10200,54912,123552,337920,2062860]
  };
  for(const id of Object.keys(expected)){
    const def=GAMES[id],results=enumerate(def.sample,11,()=>{},id),counts=Array(def.pays.length).fill(0);
    for(const r of results){
      assert.equal(r.hist.reduce((a,b)=>a+b),r.total);
      assert.equal(r.total,choose(47,5-r.mask.toString(2).replaceAll('0','').length));
      r.hist.forEach((n,i)=>counts[i]+=n);
    }
    assert.deepEqual(counts,expected[id]);
    assert.throws(()=>validateHand([0,1,2,3,52],id));
    const list=score(results,def.pays);assert(list.every(r=>Number.isFinite(r.net)&&r.hit>=r.profit));
  }
});
test('DDB four aces discard a high kicker for EV, but retain a bonus kicker',()=>{
  const def=GAMES.doubleDoubleBonus,hand=[c(14),c(14,1),c(14,2),c(14,3),c(9)];
  const scored=score(enumerate(hand,11,()=>{},'doubleDoubleBonus'),def.pays);
  const draw=scored.find(r=>r.mask===15),stand=scored.find(r=>r.mask===31);
  assert.equal(draw.hist[2],12);assert.equal(draw.hist[4],35);
  assert.equal(draw.ev,(12*400+35*160)/47);assert.equal(stand.ev,160);
  assert.equal(ranked(scored)[0].mask,15);
  assert.equal(draw.profit,stand.profit);
  const bonusHand=[...hand.slice(0,4),c(2)];
  const bonusResults=score(enumerate(bonusHand,11,()=>{},'doubleDoubleBonus'),def.pays);
  assert.equal(ranked(bonusResults)[0].mask,31);
  assert.equal(ranked(bonusResults)[0].net,399);
});
test('default ranking maximizes expected profit even when win chance is lower',()=>{
  const results=score([{mask:1,hist:[10,0,0,0,0,0,0,0,0,90],total:100},{mask:2,hist:[0,60,0,0,0,0,0,0,0,40],total:100}],[20,2,0,0,0,0,0,0,0,0]);
  assert.equal(ranked(results)[0].mask,1);
  assert.equal(ranked(results,'profit')[0].mask,2);
  assert.equal(ranked(results,'hit')[0].mask,2);
  assert.deepEqual(ranked(results).map(r=>r.mask),ranked(results,'ev').map(r=>r.mask));
});
test('bad hand and payout input rejected',()=>{
  for(const hand of [[0,0,1,2,3],[1,2,3,4,53],[1,2,3,4],[-1,1,2,3,4]])assert.throws(()=>validateHand(hand));
  const bad=[...DEFAULT_PAYS];bad[0]=NaN;assert.throws(()=>score([],bad));
  assert.throws(()=>makeEvaluator(2));
});
test('Jacks or Better full-deck histogram matches known poker combinations',()=>{
  const results=enumerate([0,14,28,42,12],11,()=>{},'jacks');
  const actual=Array(10).fill(0);results.forEach(r=>r.hist.forEach((n,i)=>actual[i]+=n));
  assert.deepEqual(actual,[4,36,624,3744,5108,10200,54912,123552,337920,2062860]);
  assert.equal(results.reduce((s,r)=>s+r.total,0),2598960);
  assert.throws(()=>validateHand([0,1,2,3,52],'jacks'));
});
test('Bonus Poker distinguishes all three four-of-a-kind tiers',()=>{
  const e=makeEvaluator(11,'bonus');
  for(let rank=2;rank<=14;rank++)assert.equal(e([c(rank),c(rank,1),c(rank,2),c(rank,3),c(rank===2?3:2)]),rank===14?2:rank<=4?3:4);
  const results=enumerate(GAMES.bonus.sample,11,()=>{},'bonus'),counts=Array(12).fill(0);
  for(const r of results)r.hist.forEach((n,i)=>counts[i]+=n);
  assert.equal(counts[2],48);assert.equal(counts[3],144);assert.equal(counts[4],432);
  assert.equal(counts.reduce((s,n)=>s+n),2598960);
});
function referenceDeuces(hand){
  const wild=hand.filter(x=>x%13===0).length;
  if(wild===4)return 1;
  const natural=hand.filter(x=>x%13!==0);let best=10;
  function search(cards){
    if(cards.length<5){for(let card=0;card<52;card++)search([...cards,card]);return;}
    if(cards.every(x=>x%13===cards[0]%13)){best=Math.min(best,3);return;}
    const cat=referenceNatural(cards,15);
    const mapped=cat===0?(wild?2:0):({3:4,4:5,5:6,6:7,7:8,8:9})[cat]??10;
    best=Math.min(best,mapped);
  }
  search(natural);return best;
}
test('Deuces Wild multiple-wild-card evaluator matches independent substitution',()=>{
  const e=makeEvaluator(15,'deuces');
  const cases=[[[c(10),c(11),c(12),c(13),c(14)],0],[[0,13,26,39,c(14)],1],[[0,13,c(12),c(13),c(14)],2],[[0,13,c(7),c(7,1),c(7,2)],3],[[0,13,c(3),c(4),c(5)],4],[[0,13,c(7),c(7,1),c(12)],5],[[0,c(7),c(7,1),c(12),c(12,1)],6],[[0,c(3),c(6),c(9),c(13)],7],[[0,13,c(14),c(3,1),c(4)],8],[[0,13,c(3),c(7,1),c(12)],9],[[c(3),c(3,1),c(7),c(7,1),c(12)],10]];
  for(const [hand,category] of cases)assert.equal(e(hand),category,hand.join(','));
  let seed=726;const random=n=>{seed=(Math.imul(seed,1103515245)+12345)>>>0;return seed%n;};
  for(let wild=0;wild<=3;wild++)for(let i=0;i<(wild===3?8:75);i++){
    const hand=Array.from({length:wild},(_,j)=>j*13);
    while(hand.length<5){const x=random(52);if(x%13!==0&&!hand.includes(x))hand.push(x);}
    assert.equal(e(hand),referenceDeuces(hand),hand.join(','));
  }
});
test('all variants preserve totals and probabilities when discarded wilds cannot return',()=>{
  for(const id of ['deuces','jacks']){
    const def=GAMES[id],results=enumerate(def.sample,def.minPair,()=>{},id);
    for(const r of results){assert.equal(r.hist.reduce((a,b)=>a+b),r.total);assert.equal(r.total,choose(47,5-r.mask.toString(2).replaceAll('0','').length));}
    for(const r of score(results,def.pays)){assert(r.hit>=r.profit);assert(r.hit>=0&&r.hit<=1);assert(r.ev>=0);}
    if(id==='deuces')assert(results.filter(r=>(r.mask&3)===0).every(r=>r.hist[1]===0));
  }
});
