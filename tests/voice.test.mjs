import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSpokenHand,startDictation} from '../dist/voice.js';
import {validateHand} from '../dist/engine.js';
import {GAMES} from '../dist/games.js';

test('spoken and typed ranks use the same card IDs in all games',()=>{
  for(const game of Object.keys(GAMES)){
    for(const phrase of ['黑桃 Ａ，红桃十，梅花三，方块 k，黑桃五。','黑桃尖 红心10 草花3 方片十三 黑桃5','♠A ♥10 ♣3 ♦K ♠5']){
      const result=parseSpokenHand(phrase,game);
      assert.deepEqual(result.hand,[12,21,27,50,3]);
      assert.ok(result.complete);
      validateHand(result.hand,game);
    }
  }
  assert.deepEqual(parseSpokenHand('鬼牌 黑桃勾 梅花圈 红桃凯 方片两').hand,[52,9,36,24,39]);
  assert.deepEqual(parseSpokenHand('黑桃十一红桃十二梅花十三方块十四小王').hand,[9,23,37,51,52]);
});

test('ambiguous, duplicate, extra or unavailable cards never trigger full-hand calculation',()=>{
  for(const [phrase,game,hand] of [
    ['黑桃三 红桃二 黑桃三 方片五 梅花十','joker',[1,13,null,42,34]],
    ['黑桃三 鬼牌 方片五 梅花十 红桃五','deuces',[1,null,42,34,16]],
    ['红桃五 鬼牌 黑桃A 小王 梅花Q','joker',[16,52,12,null,36]],
    ['红桃五 方片 黑桃十','jacks',[16,null,8,null,null]],
    ['黑桃15黑桃三方片K红桃六梅花Q','bonus',[null,1,50,17,36]],
    ['黑桃A黑桃2黑桃3黑桃4黑桃5黑桃6','joker',Array(5).fill(null)],
    ['没听到','joker',Array(5).fill(null)]
  ]){
    const parsed=parseSpokenHand(phrase,game);
    assert.equal(parsed.complete,false);
    assert.ok(parsed.error);
    assert.deepEqual(parsed.hand,hand);
  }
});

function mockSession(){
  let rec;
  const finished=[],errors=[],previews=[];
  class Recognition{
    constructor(){rec=this;}
    start(){}
    stop(){this.onend();}
    abort(){this.onend();}
    report(...entries){
      this.onresult({results:entries.map(([transcript,isFinal])=>Object.assign([{transcript}],{isFinal}))});
    }
  }
  const session=startDictation(Recognition,{game:'joker',onFinish:text=>finished.push(text),onPreview:text=>previews.push(text),onError:code=>errors.push(code)});
  return {rec,session,finished,errors,previews};
}
test('interim guesses can change while final phrases accumulate exactly once',()=>{
  const {rec,finished,previews}=mockSession();
  const first=['方块10 黑桃J',true];
  rec.report(first,['梅花八红桃三鬼牌',false]);
  assert.equal(finished.length,0);
  rec.report(first,['梅花八红桃五鬼牌',true]);
  rec.onend();
  assert.equal(previews.length,2);
  assert.deepEqual(finished,['方块10 黑桃J 梅花八红桃五鬼牌']);
});
test('cancel and permission errors ignore late events and leave the original hand alone',()=>{
  for(const code of ['not-allowed','network','cancel']){
    const {rec,session,finished,errors}=mockSession();
    if(code==='cancel')session.cancel();else rec.onerror({error:code});
    rec.report(['黑桃A红桃十梅花三方块K黑桃五',true]);
    rec.onend();
    assert.deepEqual(finished,[]);
    assert.deepEqual(errors,code==='cancel'?[]:[code]);
  }
});
test('manual stop keeps a partial hand for correction',()=>{
  const {rec,session,finished}=mockSession();
  rec.report(['方块10',true],['黑桃J',false]);
  session.stop();
  assert.deepEqual(finished,['方块10 黑桃J']);
});
