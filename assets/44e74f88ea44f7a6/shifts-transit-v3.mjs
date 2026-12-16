import {makeShift as previousShift, moveIssue, readyDispatches, shelfCap, canTake} from './shifts.mjs';
export * from './shifts.mjs';
export const SHIFT_REVISION=3;

export function makeShift(index,trace=false,revision=SHIFT_REVISION){
  if(revision<3)return previousShift(index,trace,revision);
  const original=previousShift(index,true,2);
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
