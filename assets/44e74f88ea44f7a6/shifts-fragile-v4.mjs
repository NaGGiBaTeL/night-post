// Night Post: deterministic levels constructed by reversing legal game moves.
import {makeShift as previousShift} from './shifts-transit-v3.mjs';
export const CAP=4;
const absent=-1;
const town=v=>Math.floor((v%100)/3);
const kind=v=>(v%100)%3;
// The hundreds digit carries two independent flags: hidden (1), ribbon (2).
export const isHidden=v=>Math.floor(v/100)%2===1;
export const isRibbon=v=>Math.floor(v/200)%2===1;
export function bundleFrom(stack){
  const v=stack.at(-1);
  if(v===undefined)return [];
  if(!isRibbon(v))return [v];
  const below=stack.at(-2);
  return below!==undefined&&isRibbon(below)&&town(v)===town(below)?[below,v]:[];
}
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;

export const SHIFT_REVISION=4;
export const CAMPAIGN_LENGTH=200;
const LEGACY_MILESTONES=Object.freeze({
  fragile:4,heavy:7,transit:10,sealed:14,hidden:17,priority:20,short:24,express:30,ribbon:34,last:44,dual:54,
});
export const MILESTONES=Object.freeze({
  fragile:4,heavy:12,transit:25,sealed:40,hidden:58,priority:77,short:96,express:116,
  ribbon:137,last:158,dual:181,combo:195,ribbonDouble:200,
});
export function shiftRules(index,revision=SHIFT_REVISION){
  const shift=Math.max(0,Number(index)||0)+1;
  if(revision===1){
    return {
      ...Object.fromEntries(Object.entries(LEGACY_MILESTONES).map(([id,at])=>[id,shift>=at])),
      ribbon:shift===34||shift>34&&shift%3!==2,
      last:shift>=44&&(shift-44)%4===0,
      dual:shift>=54&&(shift-54)%5===0,
    };
  }
  const m=MILESTONES, first=(key)=>shift===m[key], next=(key)=>shift===m[key]+1;
  const finale=first('ribbonDouble'), combination=first('combo');
  const rhythm=(key,interval)=>shift>=m[key]&&(shift-m[key])%interval===0;
  const express=first('express')||next('express')||shift>m.express+1&&shift%4===2;
  const last=combination||finale||rhythm('last',7);
  const dual=combination||finale||rhythm('dual',8)||shift>CAMPAIGN_LENGTH&&shift%7===1;
  const ribbonDouble=finale||shift>CAMPAIGN_LENGTH&&shift%10===0;
  return {
    fragile:shift>=m.fragile, heavy:shift>=m.heavy,
    transit:first('transit')||next('transit')||shift>m.transit+1&&shift%4!==0,
    sealed:first('sealed')||next('sealed')||shift>m.sealed+1&&(shift%4===0||shift>=130&&shift%5===0),
    hidden:first('hidden')||next('hidden')||shift>m.hidden+1&&shift%4!==0,
    priority:first('priority')||next('priority')||shift>m.priority+1&&shift%4===1,
    short:!express&&(first('short')||next('short')||shift>m.short+1&&shift%4===0),
    express, ribbon:ribbonDouble||first('ribbon')||next('ribbon')||shift>m.ribbon+1&&shift%3!==2,
    last,dual,combo:combination,ribbonDouble,
  };
}
export function shelfCap(index,r={}){
  return index===r.t?1:index===r.n?2:CAP;
}
export function canTake(index,r={},shipped=0){
  return (r.s??-1)!==index||shipped>0;
}
const matches=(list,c)=>list.every(v=>town(v)===c);
function stackWeightIssue(value,dst,fragilePair=false){
  if(fragilePair&&dst.some((v,i)=>i>0&&kind(v)===1&&kind(dst[i-1])===1))return 'fragilePair';
  if(kind(value)===2&&dst.length)return 'heavyBottom';
  if(kind(value)!==0)return null;
  let ordinary=0;
  for(let i=dst.length-1;i>=0;i--){
    const k=kind(dst[i]);
    if(k===0) ordinary++;
    if(k===1&&ordinary>=1)return 'fragile';
  }
  return null;
}
export function moveIssue(value,dst,index,r={},shipped=0){
  if(!canTake(index,r,shipped))return 'sealed';
  const bundle=Array.isArray(value)?value:[value];
  const cap=shelfCap(index,r), c=town(bundle[0]);
  if(!bundle.length||bundle.length>2||bundle.length===1&&isRibbon(bundle[0])||
     bundle.length===2&&!bundle.every(v=>Number.isSafeInteger(v)&&isRibbon(v)&&town(v)===c&&kind(v)===0))return 'ribbonCapacity';
  if(dst.length+bundle.length>cap)return bundle.length===2?'ribbonCapacity':index===r.t?'transitFull':index===r.n?'shortShelf':'full';
  if(index===r.e&&c!==r.c)return 'expressShelf';
  if(dst.length&&town(dst.at(-1))!==c)return 'city';
  const evolving=dst.slice();
  for(const v of bundle){
    const issue=stackWeightIssue(v,evolving,r.fragilePair);
    if(issue)return issue;
    evolving.push(v);
  }
  if(shipped===0&&integer(r.p,0,6)&&c!==r.p&&index!==r.t&&cap===CAP&&evolving.length===CAP&&matches(evolving,c))return 'priority';
  return null;
}
const isFullTown=(dst,index,r,shipped)=>canTake(index,r,shipped)&&shelfCap(index,r)===CAP&&dst.length===CAP&&matches(dst,town(dst[0]));
export function dispatchReady(dst,index,r={},shipped=0){
  return isFullTown(dst,index,r,shipped)&&(shipped>0||!integer(r.p,0,6)||town(dst[0])===r.p);
}
export function readyDispatches(board,r={},shipped=0){
  const byTown=new Map();
  board.forEach((s,i)=>{if(isFullTown(s,i,r,shipped))byTown.set(town(s[0]),i);});
  const result=[];
  const take=c=>{if(byTown.has(c)){result.push(byTown.get(c));byTown.delete(c);}};
  const dual=Array.isArray(r.dual)&&r.dual.length===2?r.dual:[];
  if(shipped===0&&integer(r.p,0,6)){
    if(!byTown.has(r.p))return result;
    if(dual.includes(r.p)){
      if(!dual.every(c=>byTown.has(c)))return result;
      take(r.p);dual.forEach(take);
    }else if(r.p!==r.last)take(r.p);
    else return result;
  }
  for(const c of byTown.keys())if(c!==r.last&&!dual.includes(c))take(c);
  if(dual.length&&dual.every(c=>byTown.has(c)))dual.forEach(take);
  // Logical cascade: earlier entries depart before last, with the same move.
  if(Number.isInteger(r.total)&&shipped+result.length>=r.total-1)take(r.last);
  return result;
}
const physicallyValid=(list,r)=>list.every((v,i)=>!stackWeightIssue(v,list.slice(0,i),r.fragilePair));
function randomFor(index,salt=0){
  let x=2166136261;
  for(const char of 'night-rules-v2:'+index+':'+salt)x=Math.imul(x^char.charCodeAt(0),16777619)>>>0;
  return n=>((x=(Math.imul(x,1664525)+1013904223)>>>0)>>>8)%n;
}
function shuffle(values,rand){
  const a=values.slice();
  for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
const indexes=n=>Array.from({length:n},(_,i)=>i);
const availableTownIds=indexes(7);
function config(index,revision,strict){
  const shift=index+1, on=shiftRules(index,revision);
  const legacy=revision===1;
  const size=legacy?(shift<=2?2:shift<9?3:shift<16?4:shift<28?5:shift<55?6:7):
    (shift<=8?2:shift<31?3:shift<64?4:shift<101?5:shift<152?6:7);
  const count=size+(legacy?(shift<=2?1:shift<10?2:3):(shift<=3?1:shift<25?2:3));
  const rand=randomFor(index);
  const used=shuffle(indexes(count),rand), ids=shuffle(availableTownIds,rand).slice(0,size);
  // One specialised shelf besides transit; express and short alternate on late shifts.
  const exp=legacy?on.express&&(shift===30||shift%3!==1):on.express;
  const r={n:on.short&&!exp?used.pop():absent,e:exp?used.pop():absent,c:absent,
    t:on.transit?used.pop():absent,s:on.sealed?used.pop():absent,p:on.priority?ids[0]:absent};
  r.c=exp?ids.at(-1):absent;
  if(strict)r.fragilePair=true;
  const groups=ids.map((city,i)=>{
    const variants=on.fragile?
      [[0,0,1,0],strict?[0,0,1,1]:[0,1,1,0],[0,0,0,0],[0,0,1,0]]:
      [[0,0,0,0]];
    const forcedFragile=shift===(legacy?LEGACY_MILESTONES.fragile:MILESTONES.fragile)&&i===0;
    let types=(forcedFragile?variants[0]:variants[rand(variants.length)]).slice();
    // Teach heavy parcels explicitly on the first enabled shift.
    if(on.heavy&&(i===0||rand(3)!==0))types[0]=2;
    if(legacy)return types.map(k=>city*3+k+(on.hidden&&rand(100)<Math.min(43,15+Math.floor((shift-17)/4))?100:0));
    const hiddenChance=Math.min(43,14+Math.floor((shift-MILESTONES.hidden)/6));
    return types.map((k,j)=>city*3+k+(on.hidden&&(rand(100)<hiddenChance||shift===MILESTONES.hidden&&i===0&&j===1)?100:0));
  });
  return {r,groups,count,shift,revision};
}
function generate(board,r,groups,rand,shift,revision){
  const solution=[], seen=new Set();
  for(let k=groups.length-1;k>=0;k--){
    const shipped=k, group=groups[k], c=town(group[0]);
    const targets=shuffle(indexes(board.length).filter(i=>!board[i].length&&canTake(i,r,shipped)&&shelfCap(i,r)===CAP&&(i!==r.e||c===r.c)),rand);
    // Deferring the sealed shelf until late reverse stages keeps first shipment meaningful.
    const options=[];
    for(const d of targets){
      for(const a of indexes(board.length)){
        if(a===d||!canTake(a,r,shipped)||board[a].length>=shelfCap(a,r)||a===r.e&&c!==r.c)continue;
        const before=[...board[a],group.at(-1)];
        if(!physicallyValid(before,r)||before.length===CAP&&matches(before,c))continue;
        options.push({a,d,score:(board[a].length?5:0)+(a===r.s&&!board[a].length?6:0)+(d===r.e?3:0)+rand(10)});
      }
    }
    options.sort((a,b)=>b.score-a.score);
    if(!options.length)return null;
    const {a,d}=options[0];
    board[d]=group.slice(0,-1);board[a].push(group.at(-1));solution.unshift([a,d]);
    seen.add(JSON.stringify(board));
    const steps=revision===1?(shift<=2?1:3+Math.min(13,Math.floor(shift/4))+rand(5)):
      (shift<=3?1:2+Math.min(18,Math.floor((shift-4)/11))+rand(shift<30?3:5));
    for(let step=0;step<steps;step++){
      const candidates=[];
      for(let d=0;d<board.length;d++){
        if(!board[d].length||!canTake(d,r,shipped))continue;
        // Put this box back onto any legal prior origin, including mixed-town stacks.
        // The inverse forward move must be legal, and may not accidentally dispatch.
        const dest=board[d].slice(0,-1), v=board[d].at(-1), c=town(v);
        if(moveIssue(v,dest,d,r,shipped))continue;
        for(let a=0;a<board.length;a++){
          if(a===d||!canTake(a,r,shipped)||board[a].length>=shelfCap(a,r)||a===r.e&&c!==r.c)continue;
          if(!board[a].length&&board[d].length===1)continue;
          const before=[...board[a],v];
          if(!physicallyValid(before,r)||before.length===CAP&&matches(before,c))continue;
          const next=board.map((stack,i)=>i===a?before:i===d?dest:stack);
          // Keep open working shelves for additional groups inserted later in reverse.
          if(next.filter(stack=>stack.length).length>groups.length-k+1)continue;
          const sig=JSON.stringify(next);
          if(seen.has(sig))continue;
          const score=(board[a].length&&town(board[a].at(-1))!==c?7:0)+(a===r.s&&!board[a].length?6:0)+(a===r.t&&!board[a].length?2:0)+rand(14);
          candidates.push({a,d,next,sig,score});
        }
      }
      if(!candidates.length)break;
      candidates.sort((a,b)=>b.score-a.score);
      const pick=candidates[0];
      board=pick.next;seen.add(pick.sig);solution.unshift([pick.a,pick.d]);
    }
  }
  return {b:board,solution};
}
function fallback({r,groups,count}){
  const b=indexes(count).map(()=>[]), targets=[], used=new Set();
  // Prioritised group is at groups[0]; a sealed destination must belong to a later group.
  for(let i=0;i<groups.length;i++){
    const c=town(groups[i][0]);
    const target=c===r.c&&r.e>=0?r.e:i===1&&r.s>=0?r.s:
      indexes(count).find(j=>j!==r.t&&j!==r.n&&j!==r.e&&j!==r.s&&!used.has(j));
    if(target===undefined)throw Error('Missing standard shelf');
    used.add(target);targets.push(target);b[target]=groups[i].slice(0,-1);
  }
  const staging=indexes(count).filter(j=>!used.has(j)&&j!==r.s&&j!==r.e);
  const solution=[];
  let cursor=0;
  while(cursor<groups.length){
    const src=staging.shift();
    if(src===undefined)throw Error('Missing buffer shelf');
    const end=Math.min(groups.length,cursor+shelfCap(src,r));
    for(let i=end-1;i>=cursor;i--){
      const v=groups[i].at(-1);
      // A fallback buffer holds at most one parcel from each city; make its tops ordinary.
      // Generated fragile/hidden labels in the other three parcels are unchanged.
      b[src].push(town(v)*3+(v>=100?100:0));
    }
    for(let i=cursor;i<end;i++)solution.push([src,targets[i]]);
    cursor=end;
  }
  return {b,solution};
}
function checkCertificate(b,r,solution){
  const state=b.map(s=>s.slice());
  let shipped=0;
  for(const [a,d] of solution){
    const bundle=bundleFrom(state[a]??[]);
    if(a===d||!bundle.length||!canTake(a,r,shipped)||moveIssue(bundle,state[d],d,r,shipped))return false;
    state[a].splice(-bundle.length);
    state[d].push(...bundle);
    const ready=readyDispatches(state,r,shipped);
    for(const to of ready){state[to]=[];shipped++;}
  }
  return state.every(s=>!s.length);
}
function queuesFor(weights,capacities,payloads,r){
  const remaining=capacities.slice(), placement=[], stacks=capacities.map(()=>[]);
  const place=i=>{
    if(i===weights.length)return true;
    const visited=new Set();
    for(let b=0;b<remaining.length;b++){
      const cap=remaining[b], old=stacks[b];
      const key=r.fragilePair?cap+':'+old.map(kind).join(''):cap;
      if(cap<weights[i]||visited.has(key))continue;
      visited.add(key);
      const next=[...payloads[i],...old];
      if(!physicallyValid(next,r))continue;
      remaining[b]-=weights[i];placement[i]=b;stacks[b]=next;
      if(place(i+1))return true;
      remaining[b]+=weights[i];stacks[b]=old;
    }
    return false;
  };
  return place(0)?placement:null;
}
function makeSpecialTrial(index,cx,on,trace,attempt=0){
  const rand=randomFor(index,73+attempt), count=cx.count, groups=cx.groups.map(s=>s.slice());
  const r={...cx.r,total:groups.length,last:on.last?town(groups.at(-1)[0]):-1,
    dual:on.dual?[town(groups[1][0]),town(groups[2][0])]:[]};
  const ribbonCount=on.ribbon?(cx.revision===1?(cx.shift>=63&&rand(3)===0?2:1):(on.ribbonDouble?2:1)):0;
  // Preserve fragile rules: neither of a tied pair's two lower parcels can be fragile.
  const ribbonRows=shuffle(indexes(groups.length),rand).slice(0,ribbonCount);
  for(const i of ribbonRows){
    const s=groups[i], c=town(s[0]);
    s[1]=c*3+(isHidden(s[1])?100:0);
    s[2]=c*3+200; s[3]=c*3+200;
  }
  const weights=groups.map(s=>bundleFrom(s).length);
  const target=[], taken=new Set();
  for(let i=0;i<groups.length;i++){
    const c=town(groups[i][0]);
    const d=c===r.c&&r.e>=0?r.e:i===1&&r.s>=0?r.s:
      indexes(count).find(j=>j!==r.t&&j!==r.n&&j!==r.e&&j!==r.s&&!taken.has(j));
    if(d===undefined)throw Error('Missing target for special shift '+cx.shift);
    target[i]=d;taken.add(d);
  }
  const staging=shuffle(indexes(count).filter(j=>!taken.has(j)&&j!==r.s&&j!==r.e),rand);
  const fit=()=>queuesFor(weights,staging.map(j=>shelfCap(j,r)),groups.map((s,i)=>s.slice(-weights[i])),r);
  let bins=fit();
  // Always keep tied parcels together. If fragile payloads compete for too few buffers,
  // keep as many real two-fragile stacks as possible before considering a larger shelf.
  function relaxFragile(){
    for(const s of groups){
      const v=s.at(-1);
      if(kind(v)!==1)continue;
      s[s.length-1]=town(v)*3+(isHidden(v)?100:0);
      if((bins=fit()))return;
    }
  }
  if(!bins)relaxFragile();
  // A short shelf can provide insufficient overall parking capacity for tied pairs.
  if(!bins&&r.n>=0){r.n=-1;bins=fit();}
  if(!bins)throw Error('Missing buffer capacity for special shift '+cx.shift);
  let b=indexes(count).map(()=>[]);
  const solution=[];
  for(let i=0;i<groups.length;i++){
    const s=groups[i], w=weights[i], a=staging[bins[i]];
    b[target[i]]=s.slice(0,-w);
    solution.push([a,target[i]]);
  }
  for(let i=groups.length-1;i>=0;i--){
    const w=weights[i], a=staging[bins[i]];
    b[a].push(...groups[i].slice(-w));
  }
  // Increase difficulty with reverse legal bundle moves. Each reverse step generates an
  // explicit inverse legal forward move. No completed shelf can appear in the prefix.
  const defaultBoard=b.map(s=>s.slice()), defaultSolution=solution.slice();
  const seen=new Set([JSON.stringify(b)]), lastEndpoints=[];
  const depth=cx.revision===1?5+Math.min(16,Math.floor((cx.shift-34)/6))+rand(5):
    17+Math.min(22,Math.floor((cx.shift-MILESTONES.ribbon)/4))+rand(6);
  for(let k=0;k<depth;k++){
    const options=[];
    for(let d=0;d<count;d++){
      if(!canTake(d,r,0))continue;
      const bundle=bundleFrom(b[d]);
      if(!bundle.length)continue;
      const rest=b[d].slice(0,-bundle.length), city=town(bundle[0]);
      if(moveIssue(bundle,rest,d,r,0))continue;
      for(let a=0;a<count;a++){
        if(a===d||!canTake(a,r,0)||a===r.e&&city!==r.c||b[a].length+bundle.length>shelfCap(a,r))continue;
        if(!b[a].length&&!rest.length)continue;
        const prior=[...b[a],...bundle];
        if(!physicallyValid(prior,r)||isFullTown(prior,a,r,0))continue;
        const next=b.map((s,i)=>i===a?prior:i===d?rest:s);
        const key=JSON.stringify(next);
        if(seen.has(key))continue;
        const mixed=b[a].length&&town(b[a].at(-1))!==city;
        const reward=bundle.length===2?3:0;
        const recent=lastEndpoints.includes(a)&&lastEndpoints.includes(d)?4:0;
        options.push({a,d,next,key,score:(mixed?5:0)+reward-recent+rand(12)});
      }
    }
    if(!options.length)break;
    options.sort((a,b)=>b.score-a.score);
    const {a,d,next,key}=options[0];
    b=next;seen.add(key);solution.unshift([a,d]);
    lastEndpoints.splice(0,2,a,d);
  }
  let validSolution=solution;
  if(!checkCertificate(b,r,validSolution)){b=defaultBoard;validSolution=defaultSolution;}
  if(!checkCertificate(b,r,validSolution))throw Error('No valid solution for special shift '+cx.shift);
  return {b,r,...(trace?{solution:validSolution}:{})};
}

function makeSpecial(index,cx,on,trace){
  if(cx.revision===1)return makeSpecialTrial(index,cx,on,trace);
  let best=null,high=-Infinity;
  // Search a few certified scrambles; favor genuinely mixed shelves, not loops in
  // a solution transcript. Keep the first teaching shift focused on its new rule.
  const teaching=Object.values(MILESTONES).slice(8,11).includes(cx.shift);
  const attempts=teaching?3:cx.shift<150?5:8;
  for(let i=0;i<attempts;i++){
    const attempt=makeSpecialTrial(index,cx,on,true,i);
    const mixed=attempt.b.reduce((n,stack)=>n+stack.slice(1).filter((v,j)=>town(v)!==town(stack[j])).length,0);
    const score=mixed*2+Math.min(attempt.solution.length,35)*.70;
    if(score>high){high=score;best=attempt;}
  }
  return {b:best.b,r:best.r,...(trace?{solution:best.solution}:{})};
}

function makeCoreShift(index,trace,revision){
  if(!Number.isSafeInteger(index)||index<0)index=0;
  // Old saves can deliberately retain their old deterministic layout/index/rules.
  // The familiar opening also stays unchanged for both revisions.
  const strict=revision>=4;
  if(index<3)revision=1;
  const cx=config(index,revision,strict), {r,groups,count,shift}=cx;
  const on=shiftRules(index,revision);
  if(on.ribbon||on.last||on.dual){
    return makeSpecial(index,cx,on,trace);
  }
  // Legible opening: teach the empty buffer with the familiar original layout.
  if(index===0){
    const b=[[3,0,3,0],[0,0,3,3],[]];
    const solution=[[1,2],[1,2],[0,1],[0,2],[0,1],[0,2]];
    return {b,r,...(trace?{solution}:{})};
  }
  let best=null, bestScore=-Infinity;
  for(let attempt=0;attempt<(shift<5?2:4);attempt++){
    const trial=generate(indexes(count).map(()=>[]),r,groups,randomFor(index,attempt+1),shift,revision);
    if(!trial||r.s>=0&&!trial.b[r.s].length||!checkCertificate(trial.b,r,trial.solution))continue;
    const mixed=trial.b.filter(stack=>stack.length&&!matches(stack,town(stack[0]))).length;
    const score=trial.solution.length+mixed*4+(trial.b[r.s]?.length?9:0);
    if(score>bestScore){best=trial;bestScore=score;}
  }
  const result=best??fallback(cx);
  if(!checkCertificate(result.b,r,result.solution))throw Error('Unsolvable shift '+shift);
  return {b:result.b,r,...(trace?{solution:result.solution}:{})};
}



export function makeShift(index,trace=false,revision=SHIFT_REVISION){
  if(revision<4)return previousShift(index,trace,revision);
  const original=makeCoreShift(index,true,revision);
  const {b,r,solution}=original;
  const result=(board,moves)=>({b:board,r,...(trace?{solution:moves}:{})});
  const t=r.t;
  if(!b[t]?.length)return result(b,solution);

  // Prefer opening with the first certified move already done, but never
  // remove a shipment or advance any other rules for the player.
  const [a,d]=solution[0];
  const parcel=b[t][0];
  if(a===t){
    const board=b.map((stack,i)=>i===t?[]:i===d?[...stack,parcel]:stack);
    if(!readyDispatches(board,r,0).length)return result(board,solution.slice(1));
  }

  // Put the parcel on a regular shelf when possible. Returning it to transit
  // is a legal first move and restores the original certified layout exactly.
  const placements=b.map((stack,i)=>({stack,i})).sort((a,b)=>a.stack.length-b.stack.length);
  for(const {stack,i} of placements){
    if(i===t||i===r.e||!canTake(i,r,0)||stack.length>=shelfCap(i,r)||moveIssue(parcel,stack,i,r,0))continue;
    const board=b.map((s,j)=>j===t?[]:j===i?[...s,parcel]:s);
    if(!readyDispatches(board,r,0).length)return result(board,[[i,t],...solution]);
  }
  // Prefer a certified playable shift over an unverified rearrangement.
  return result(b,solution);
}
