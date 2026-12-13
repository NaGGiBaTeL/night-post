export const CHAPTER_LENGTH=8;
import {CAMPAIGN_LENGTH} from './shifts.mjs';
export const CAMPAIGN_END=CAMPAIGN_LENGTH;
const AD_TARGETS=Object.freeze({undo:1,collect:3,extra:1});

export function chapterEnd(shift){
  return Number.isInteger(shift)&&shift>0&&shift<=CAMPAIGN_END&&shift%CHAPTER_LENGTH===0;
}
export function completionReward(shift,firstClear){
  const reward={undo:0,collect:0};
  if(!firstClear)return reward;
  if(chapterEnd(shift))return {undo:1,collect:1};
  const since=shift-CAMPAIGN_END;
  if(since>0&&since%10===0)reward[since%20===10?'undo':'collect']=1;
  return reward;
}
export function earnsSeal(shift,usedBonus){
  return chapterEnd(shift)&&!usedBonus;
}
export function adSeries(kind){
  const required=Object.hasOwn(AD_TARGETS,kind)?AD_TARGETS[kind]:0;
  if(!required)throw RangeError('Unknown reward');
  return {kind,required,completed:0,status:'waiting'};
}
export function adResult(series,result){
  if(series.status!=='waiting')return series;
  if(result!=='rewarded')return {...series,completed:0,status:'cancelled'};
  const completed=series.completed+1;
  return {...series,completed,status:completed===series.required?'earned':'waiting'};
}
