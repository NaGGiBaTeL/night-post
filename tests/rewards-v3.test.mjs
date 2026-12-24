import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {completionReward,extraShelfSource,normalizeExtraCoupons,adSeries,adResult} from '../assets/44e74f88ea44f7a6/rewards-v3.mjs';
import {nextRouteProgress} from '../assets/44e74f88ea44f7a6/mobile-dispatch-v2.mjs';
import {region,CHAPTER_LEN} from '../assets/44e74f88ea44f7a6/atlas-night-v2.mjs';
import {CAMPAIGN_LENGTH} from '../assets/44e74f88ea44f7a6/shifts-fragile-v4.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=(first,next)=>{const a=html.indexOf(first),b=html.indexOf(next,a);assert.ok(a>=0&&b>a,'entrypoint markers missing');return html.slice(a,b);};
const zero={undo:0,collect:0,extraCoupons:0};
const two={undo:2,collect:2,extraCoupons:2};

test('first clear of each hundredth gives two of all three rewards, not repeat or neighboring shifts',()=>{
 for(const level of [100,200,300,1000,10000]){
  assert.deepEqual(completionReward(level,true),two);
  assert.deepEqual(completionReward(level,false),zero);
  assert.deepEqual(completionReward(level-1,true),zero);
  assert.deepEqual(completionReward(level+1,true),zero);
 }
 for(const level of [0,-100,100.1,NaN,Infinity,'100'])assert.deepEqual(completionReward(level,true),zero);
});

test('older saves initialize the coupon counter to zero without changing accumulated bonuses',()=>{
 assert.equal(normalizeExtraCoupons(undefined),0);
 for(const invalid of [-1,0,2.1,'2',NaN])assert.equal(normalizeExtraCoupons(invalid),0);
 assert.equal(normalizeExtraCoupons(3),3);
 const newSave=vm.runInNewContext(code('const newSave=', 'const MAX_SHIFT_LIVES=')+'newSave();');
 assert.equal(newSave.extraCoupons,0);
 const prior={best:100,undo:3,collect:5};
 const reconciled={...newSave,...prior};reconciled.extraCoupons=normalizeExtraCoupons(reconciled.extraCoupons);
 assert.equal(reconciled.extraCoupons,0);
 assert.equal(reconciled.undo,3);
 assert.equal(reconciled.collect,5);
});

test('the real win entrypoint grants coupons only on first-time frontier clear, not retroactively',()=>{
 let ctx=vm.createContext({
  save:{level:99,best:100,undo:3,collect:5,extraCoupons:0,seals:[],parkedFrontier:null},
  completionReward,nextRouteProgress,region,CHAPTER_LEN,CAMPAIGN_LENGTH,earnsSeal:()=>false, usedBonus:false, shelves:[],history:[],
  store(){}, flushPendingCloud(){}, timedCheckpoint(){}, PLATFORM:{owner:()=>null},
  milestone(){}, $(){return {classList:{toggle(){}}};},
  modal(...args){ctx.receipt=args[1];}, T:{doneText:'ok'}, shiftParcels:12,
 });
 vm.runInContext(code('function win(){','function stuck(')+'win();',ctx);
 assert.equal(ctx.save.extraCoupons,0);
 assert.equal(ctx.save.undo,3);
 assert.equal(ctx.save.collect,5);
 ctx.save.level=199;ctx.save.best=199;
 vm.runInContext('win();',ctx);
 assert.equal(ctx.save.best,200);
 assert.equal(ctx.save.extraCoupons,2);
 assert.equal(ctx.save.undo,5);
 assert.equal(ctx.save.collect,7);
 assert.match(ctx.receipt.join(' '),/\+2 «\+1 полка»/);
 vm.runInContext('win();',ctx);
 assert.equal(ctx.save.extraCoupons,2);
});

test('the real extra-shelf handler prioritizes a coupon, persists once, and falls back to one ad after coupons end',()=>{
 const ctx=vm.createContext({
  save:{extraCoupons:2}, locked:false, pendingAd:null, adOpen:false, extraUsed:false,
  usedBonus:false, shelves:[[]],selected:0, PLATFORM:{supportsAd:()=>true},
  extraShelfSource,ads:[], writes:0, offerAd(kind){ctx.ads.push(kind);},
  render(){}, persist(){ctx.writes++;},
 });
 vm.runInContext(code('function pressExtra(){',"$('board').addEventListener"),ctx);
 vm.runInContext('pressExtra(); pressExtra();',ctx);
 assert.equal(ctx.save.extraCoupons,1);
 assert.equal(ctx.shelves.length,2);
 assert.equal(ctx.usedBonus,true);
 assert.equal(ctx.selected,-1);
 assert.equal(ctx.writes,1);
 assert.equal(ctx.ads.length,0);
 vm.runInContext('extraUsed=false; shelves=[[]]; pressExtra();',ctx);
 assert.equal(ctx.save.extraCoupons,0);
 assert.equal(ctx.shelves.length,2);
 vm.runInContext('extraUsed=false; shelves=[[]]; pressExtra();',ctx);
 assert.deepEqual(ctx.ads,['extra']);
 assert.equal(ctx.shelves.length,1,'must not add until ad completion');
 assert.equal(adSeries('extra').required,1);
 assert.equal(adResult(adSeries('extra'),'unavailable').status,'cancelled');
 assert.equal(adResult(adSeries('extra'),'rewarded').status,'earned');
 vm.runInContext("addShelf('ad'); addShelf('ad');",ctx);
 assert.equal(ctx.shelves.length,2);
 assert.equal(ctx.save.extraCoupons,0);
 assert.equal(extraShelfSource(2,false,false),'coupon');
 assert.equal(extraShelfSource(0,false,false),null);
 assert.equal(extraShelfSource(2,true,true),null);
});
