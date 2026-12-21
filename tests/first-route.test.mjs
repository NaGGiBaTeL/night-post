import test from 'node:test';
import assert from 'node:assert/strict';
import {firstMailEnabled,firstMailHint} from '../assets/44e74f88ea44f7a6/first-mail-v1.mjs';
import {makeShift,moveIssue,readyDispatches} from '../assets/44e74f88ea44f7a6/shifts-fragile-v4.mjs';
import {routeMeasure,routeMetricKey} from '../assets/44e74f88ea44f7a6/route-measure-v1.mjs';
test('First-mail hint reaches a legal dispatch without changing the existing board',()=>{
 const {b,r}=makeShift(0,true);
 const initial=JSON.stringify(b);const board=structuredClone(b);
 for(let i=0;i<8;i++){
   const [a,d]=firstMailHint(board,r,0); assert.deepEqual(firstMailHint(board,r,0,a),[a,d]); assert.equal(moveIssue(board[a].at(-1),board[d],d,r),null);
   board[d].push(board[a].pop());
   if(readyDispatches(board,r,0).length){assert.equal(JSON.stringify(b),initial);return;}
 }
 assert.fail('Hints did not reach a dispatch');
});
test('replays, legacy and unmodified saves retain old rules',()=>{
 assert.equal(firstMailEnabled({level:0,best:0}),true);
 assert.equal(firstMailEnabled({level:0,best:0,old:{firstMail:true}}),true);
 assert.equal(firstMailEnabled({level:0,best:0,old:{}}),false);
 assert.equal(firstMailEnabled({level:0,best:0,legacy:true}),false);
 assert.equal(firstMailEnabled({level:0,best:2}),false);
});
test('milestones are deduped across reloads while rewarded attempts are counted',()=>{
 const disk=new Map();const getStore=()=>({getItem:k=>disk.get(k),setItem:(k,v)=>disk.set(k,v)});
 const seen=[]; const options={getStore,onEvent:e=>seen.push(e)};
 const first=routeMeasure(options);
 assert.equal(first('shift_start',1),true);
 assert.equal(routeMeasure(options)('shift_start',1),false);
 assert.equal(first('identity',1),false);
 assert.equal(first('shift_start',4),false);
 first('ad_shelf_request',1,{once:false});first('ad_shelf_request',1,{once:false});
 assert.deepEqual(JSON.parse(disk.get(routeMetricKey)).counts,{'shift_start:1':1,'ad_shelf_request:1':2});
 assert.deepEqual(seen[0],{event:'shift_start',shift:1});
});
import {platformClient} from '../assets/44e74f88ea44f7a6/pikabu-live.mjs';
test('Pikabu rewarded ads grant only a rendered, completed ad; cancel and failure remain non-rewarding',async()=>{
 const ad={isSupported:true,canShow:async()=>true,show:async()=>({rendered:true,reward:true})};
 const api=platformClient({win:{location:{search:'?platform=pikabu'},PkbSDK:{init:async()=>({ads:{rewarded:ad}})}},doc:{referrer:''},deadline:40,showTimeout:40});
 await api.init();
 assert.equal(await api.rewarded(),'rewarded');
 ad.show=async()=>({rendered:true,reward:false});
 assert.equal(await api.rewarded(),'closed');
 ad.show=async()=>({rendered:false,reason:'NOT_SUPPORTED'});
 assert.equal(await api.rewarded(),'unavailable');
 ad.canShow=async()=>false;ad.show=async()=>assert.fail('Denied show was called');
 assert.equal(await api.rewarded(),'unavailable');
 ad.canShow=async()=>true;ad.show=()=>new Promise(()=>{});
 assert.equal(await api.rewarded(),'unavailable');
 ad.show=async()=>({rendered:true,reward:true});
 assert.equal(await api.rewarded(),'rewarded');
});
