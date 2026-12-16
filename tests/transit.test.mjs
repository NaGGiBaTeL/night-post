import test from 'node:test';
import assert from 'node:assert/strict';
import * as before from '../assets/44e74f88ea44f7a6/shifts.mjs';
import {makeShift, bundleFrom, canTake, moveIssue, readyDispatches} from '../assets/44e74f88ea44f7a6/shifts-transit-v3.mjs';

test('shift 65 starts with empty transit; shift 78 and older revisions are preserved',()=>{
  assert.equal(before.makeShift(64).b[5].length,1);
  assert.equal(makeShift(64).b[5].length,0);
  assert.deepEqual(makeShift(77,true),before.makeShift(77,true));
  for(const n of [24,64,76,77,157,194,199,500]) for(const revision of [1,2]){
    assert.deepEqual(makeShift(n,true,revision),before.makeShift(n,true,revision));
  }
});

test('fresh transit is empty and every certified replay still clears its board',()=>{
  for(let n=0;n<6200;n++){
    const i=n<2200?n:1_000_000+(n-2200)*733;
    const {b,r,solution}=makeShift(i,true);
    if(r.t>=0)assert.equal(b[r.t].length,0,`shift ${i+1}`);
    let shipped=0;
    for(const [a,d] of solution){
      const moving=bundleFrom(b[a]);
      assert.ok(moving.length&&canTake(a,r,shipped));
      assert.equal(moveIssue(moving,b[d],d,r,shipped),null);
      b[a].splice(-moving.length);
      b[d].push(...moving);
      for(const to of readyDispatches(b,r,shipped)){b[to]=[];shipped++;}
    }
    assert.ok(b.every(s=>s.length===0),`shift ${i+1}`);
  }
});
