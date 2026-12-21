import {canTake,moveIssue,readyDispatches} from './shifts-fragile-v4.mjs';
export const firstMailEnabled=({level,best,legacy,old})=>
  level===0&&best===0&&!legacy&&(!old||old.firstMail===true);

// Small, bounded search on the existing first board. Never alters a saved board.
export function firstMailHint(board,rules,shipped,selected=-1){
  if(shipped||!board.length||board.length>5||board.flat().length>8)return null;
  const seen=new Set([JSON.stringify(board)]),states=[{board,first:null}];
  for(let head=0;head<states.length&&head<3000;head++){
    const state=states[head], b=state.board;
    for(let from=0;from<b.length;from++){
      if(!b[from].length||!canTake(from,rules,shipped)||(!state.first&&selected>=0&&from!==selected))continue;
      const value=b[from].at(-1);
      for(let to=0;to<b.length;to++){
        if(to===from||moveIssue(value,b[to],to,rules,shipped))continue;
        const next=b.map((s,i)=>i===from?s.slice(0,-1):i===to?[...s,value]:s);
        const first=state.first??[from,to];
        if(readyDispatches(next,rules,shipped).length)return first;
        const key=JSON.stringify(next);
        if(!seen.has(key)){seen.add(key);states.push({board:next,first});}
      }
    }
  }
  return null;
}
