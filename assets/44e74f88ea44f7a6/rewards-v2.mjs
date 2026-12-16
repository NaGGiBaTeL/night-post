export * from './rewards.mjs';

export function completionReward(shift,firstClear){
  const reward={undo:0,collect:0};
  if(!firstClear||!Number.isSafeInteger(shift)||shift<100||shift%100!==0)return reward;
  reward[shift%200===100?'undo':'collect']=1;
  return reward;
}
