import {isRibbon} from './shifts.mjs';
const town=v=>Math.floor((v%100)/3);
export function parcelVisuals(stack){
  const visuals=[];
  for(let i=0;i<stack.length;i++){
    const current=stack[i],next=stack[i+1];
    const attached=next&&isRibbon(current.v)&&isRibbon(next.v)&&town(current.v)===town(next.v);
    visuals.push(attached?[current,stack[++i]]:[current]);
  }
  return visuals;
}
