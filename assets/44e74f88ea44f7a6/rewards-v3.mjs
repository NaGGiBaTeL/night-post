export * from './rewards.mjs';

export const HUNDRED_SHIFT_REWARD=100;
export function completionReward(shift,firstClear){
  const count=firstClear&&Number.isSafeInteger(shift)&&shift>=HUNDRED_SHIFT_REWARD&&shift%HUNDRED_SHIFT_REWARD===0?2:0;
  return {undo:count,collect:count,extraCoupons:count};
}
export function normalizeExtraCoupons(coupons){
  return Number.isSafeInteger(coupons)&&coupons>0?coupons:0;
}
export function extraShelfSource(coupons,alreadyUsed,adAvailable){
  if(alreadyUsed)return null;
  if(normalizeExtraCoupons(coupons))return 'coupon';
  return adAvailable?'ad':null;
}
