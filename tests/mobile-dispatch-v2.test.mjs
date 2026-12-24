import test from 'node:test';
import assert from 'node:assert/strict';
import {shelfTarget,nextRouteProgress} from '../assets/44e74f88ea44f7a6/mobile-dispatch-v2.mjs';
const shelves=[{index:0,left:10,right:80,top:20,bottom:120},{index:1,left:88,right:158,top:20,bottom:120},{index:2,left:10,right:80,top:134,bottom:234}];
test('direct shelf always wins, even if illegal, so puzzle rules and error feedback are unchanged',()=>{
 assert.equal(shelfTarget(shelves,79,80,()=>false),0);
 assert.equal(shelfTarget(shelves,90,80,i=>i===0),1);
});
test('mobile halo only snaps to nearest legal shelf and never crosses invalid or ambiguous targets',()=>{
 assert.equal(shelfTarget(shelves,86,80,i=>i===1),1);
 assert.equal(shelfTarget(shelves,81,80,i=>i===1),null);
 assert.equal(shelfTarget(shelves,84,80,()=>true),null);
 assert.equal(shelfTarget(shelves,45,131,i=>i===2),2);
 assert.equal(shelfTarget(shelves,85,80,()=>true,0),null);
 assert.equal(shelfTarget(shelves,100,150,()=>true),null);
 assert.equal(shelfTarget(shelves,1000,1000,()=>true),null);
});
test('receipt shows actual progression, with campaign boundary and replays',()=>{
 assert.deepEqual(nextRouteProgress(1,1),{shift:2,page:0,chapterEnd:8,done:1});
 assert.deepEqual(nextRouteProgress(8,8),{shift:9,page:1,chapterEnd:16,done:0});
 assert.deepEqual(nextRouteProgress(1,37),{shift:2,page:0,chapterEnd:8,done:8});
 assert.deepEqual(nextRouteProgress(200,200),{shift:201,page:25,chapterEnd:0,done:0});
});

import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {adSeries,adResult} from '../assets/44e74f88ea44f7a6/rewards-v3.mjs';
test('real failed-ad handler restores no-moves dialog without granting a bonus',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const a=html.indexOf('function finishAd('),b=html.indexOf('function undo()',a);assert.ok(a>=0&&b>a);
 for(const outcome of ['closed','unavailable']){
  const deferred=[],messages=[],modal=[],run=adSeries('extra');
  const ctx=vm.createContext({pendingAd:run,adResult,locked:true,adOpen:true,shelves:[[1]],
   $(){return {hidden:false}},closeModal(){},toast(t){messages.push(t)},hasMoves(){return false},stuck(m){modal.push(m)},queueMicrotask(fn){deferred.push(fn)},addShelf(){assert.fail('Unrewarded ad must not add a shelf')},outcome});
  vm.runInContext(html.slice(a,b)+'finishAd(pendingAd,outcome);',ctx);
  assert.equal(ctx.pendingAd,null);assert.equal(modal.length,0);assert.match(messages[0],/Бонус не начислен/);
  ctx.locked=false;ctx.adOpen=false;deferred[0]();assert.match(modal[0],/Бонус не начислен/);
 }
});
