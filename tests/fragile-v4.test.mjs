import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../assets/44e74f88ea44f7a6/shifts-fragile-v4.mjs';
import * as old from '../assets/44e74f88ea44f7a6/shifts-transit-v3.mjs';
const kind=v=>(v%100)%3, city=v=>Math.floor((v%100)/3);
const valid=(s,r)=>s.length<=4&&s.every((v,k)=>
  k===0||!(k>1&&kind(s[k-1])===1&&kind(s[k-2])===1)&&
  kind(v)!==2&&!(kind(v)===0&&s.slice(0,k).some((q,j)=>kind(q)===1&&s.slice(j+1,k).some(p=>kind(p)===0))));
const exactRules=r=>({n:-1,e:-1,t:-1,s:-1,p:-1,last:-1,dual:[],...r});
test('stacked fragile pairs reject all loads only in revision 4',()=>{
 const r=exactRules({fragilePair:true});
 for(const value of [0,[0],1,[1],2,100,[100],101,[101]])assert.equal(g.moveIssue(value,[1,101],0,r),'fragilePair');
 assert.equal(g.moveIssue([200,200],[1,1],0,r),'fragilePair');
 assert.equal(g.moveIssue(1,[1],0,r),null,'second fragile remains legal');
 assert.equal(g.moveIssue(0,[1],0,r),null,'one ordinary remains legal');
 assert.equal(g.moveIssue(0,[1,0],0,r),'fragile','existing load limit preserved');
 assert.equal(g.moveIssue(2,[0],0,r),'heavyBottom');
 assert.equal(g.moveIssue(0,[1,1],0,exactRules()),null);
 assert.equal(g.moveIssue([200,200],[1,1],0,exactRules()),'fragile');
});
test('an existing pair formed after Collect prevents a subsequent placement without restricting collection',()=>{
 const r=exactRules({fragilePair:true});
 const original=[1,3,4,7];
 assert.ok(valid(original,r));
 const after=original.filter(v=>city(v)!==1);
 assert.deepEqual(after,[1,7]);
 assert.equal(g.moveIssue(6,after,0,r),'fragilePair');
 assert.equal(g.moveIssue(0,[1,1,0],0,r),'fragilePair','pair below the top also blocks new placement');
 assert.equal(g.moveIssue(6,after.slice(0,-1),0,r),'city','removing the top parcel clears the fragile condition');
});
test('old in-progress boards preserve numeric values, routing and placements exactly',()=>{
 for(const rev of [1,2,3])for(const i of [0,6,24,30,39,65,136,157,180,194,199,560,10366]){
   assert.deepEqual(g.makeShift(i,true,rev),old.makeShift(i,true,rev));
 }
});
test('every campaign and 3,000 endless witnesses preserve both fragile restrictions, transit and shipping order',()=>{
 let doubles=0,sameTown=0,specialPairs=0,witnessPairs=0;
 for(let i=0;i<3200;i++){
  const index=i<2300?i:1e6+i*713;
  const {b,r:raw,solution}=g.makeShift(index,true);
  const r=exactRules(raw);
  assert.equal(r.fragilePair,true);
  if(r.t>=0)assert.equal(b[r.t].length,0,'transit starts empty: '+(index+1));
  assert.ok(b.every(s=>valid(s,r)), 'invalid initial stack: '+(index+1));
  if(b.some(s=>s.length>=2&&kind(s.at(-1))===1&&kind(s.at(-2))===1)){
   doubles++;
   if(b.some(s=>s.length>=2&&kind(s.at(-1))===1&&kind(s.at(-2))===1&&city(s.at(-1))===city(s.at(-2)))){
    sameTown++;if(r.dual.length||r.last>=0||b.flat().some(g.isRibbon))specialPairs++;
   }
  }
  let shipped=0;
  for(const [a,d] of solution){
   const group=g.bundleFrom(b[a]);assert.ok(group.length&&g.canTake(a,r,shipped));
   assert.equal(g.moveIssue(group,b[d],d,r,shipped),null, 'invalid witness move: '+(index+1));
   b[a].splice(-group.length);b[d].push(...group);
   assert.ok(valid(b[d],r), 'invalid destination: '+(index+1));
   if(b[d].length>=2&&kind(b[d].at(-1))===1&&kind(b[d].at(-2))===1&&city(b[d].at(-1))===city(b[d].at(-2)))witnessPairs++;
   const hits=g.readyDispatches(b,r,shipped);
   const ids=hits.map(x=>city(b[x][0]));if(r.dual.some(c=>ids.includes(c)))assert.ok(r.dual.every(c=>ids.includes(c)));
   for(const hit of hits){
    if(shipped===0&&r.p>=0)assert.equal(city(b[hit][0]),r.p);
    if(city(b[hit][0])===r.last)assert.equal(shipped,r.total-1);
    shipped++;b[hit]=[];
   }
  }
  assert.ok(b.every(s=>!s.length),'unsolved shift: '+(index+1));
 }
 assert.ok(doubles>100&&sameTown>10&&specialPairs>0&&witnessPairs>100,[doubles,sameTown,specialPairs,witnessPairs].join(','));
 console.log({doubles,sameTown,specialPairs,witnessPairs});
});
