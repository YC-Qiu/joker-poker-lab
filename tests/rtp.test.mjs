import test from 'node:test';
import assert from 'node:assert/strict';
import {GAMES} from '../dist/games.js';
import {presets,optimalReturn} from '../dist/rtp.js';
import {score} from '../dist/engine.js';

// Independent return tables linked in README. Tolerance is half of the last published unit.
const returns={joker:1.006463,jacks:.99543904,bonus:.991660,doubleBonus:1.001725,doubleDoubleBonus:1.000670,deuces:1.007620};
for(const [game,expected] of Object.entries(returns)){
  test(game+' default table and optimal return',()=>{
    const {pays,minPair}=GAMES[game];
    const list=presets(game);
    assert.deepEqual(list[0].pays,pays);
    for(const t of list){
      assert.equal(t.pays.length,pays.length);
      score([],t.pays);
    }
    const actual=optimalReturn({game,minPair,pays});
    assert.ok(Math.abs(actual-expected)<.00000051,String(actual));
  });
}
test('custom payout, alternate table and pair threshold are recomputed',()=>{
  const table=presets('jacks').find(t=>t.name==='9/5');
  const half=optimalReturn({game:'jacks',pays:table.pays.map(p=>p/2)});
  assert.ok(Math.abs(half*2-.984498)<.000001);
  const nsud=optimalReturn({game:'deuces',pays:presets('deuces')[1].pays});
  assert.ok(Math.abs(nsud-.997283)<.000001);
  const highOnly=optimalReturn({game:'joker',pays:[0,0,0,0,0,0,0,0,0,0,1,0],minPair:15});
  assert.equal(highOnly,0);
});
