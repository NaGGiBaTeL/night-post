import {test} from 'node:test';
import assert from 'node:assert/strict';
import {completionReward,earnsSeal,adSeries,adResult} from '../assets/44e74f88ea44f7a6/rewards-v2.mjs';

test('only first completion of every 100th shift grants exactly one bonus',()=>{
  for(let n=1;n<=2200;n++){
    const r=completionReward(n,true);
    assert.equal(r.undo+r.collect,Number(n%100===0),String(n));
    assert.deepEqual(completionReward(n,false),{undo:0,collect:0});
  }
  assert.deepEqual(completionReward(100,true),{undo:1,collect:0});
  assert.deepEqual(completionReward(200,true),{undo:0,collect:1});
  assert.deepEqual(completionReward(300,true),{undo:1,collect:0});
});
test('existing ads and decorative achievement seals stay unchanged',()=>{
  assert.equal(earnsSeal(8,false),true);
  assert.equal(adSeries('undo').required,1);
  assert.equal(adSeries('collect').required,3);
  assert.equal(adResult(adSeries('undo'),'closed').status,'cancelled');
});
