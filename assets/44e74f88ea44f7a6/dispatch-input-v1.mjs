export const GESTURE_DISTANCE=11;

export function isDrag(startX,startY,x,y){
 return (x-startX)**2+(y-startY)**2>=GESTURE_DISTANCE**2;
}

export function shelfStep(positions,index,key){
 const source=positions.find(p=>p.index===index);
 if(!source||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(key))return index;
 if(key==='Home')return positions[0]?.index??index;
 if(key==='End')return positions.at(-1)?.index??index;
 const axis=key==='ArrowLeft'||key==='ArrowRight'?'x':'y', tangent=axis==='x'?'y':'x';
 const dir=key==='ArrowLeft'||key==='ArrowUp'?-1:1;
 return positions.filter(p=>(p[axis]-source[axis])*dir>7).map(p=>({
   index:p.index,priority:Math.abs(p[tangent]-source[tangent])*(axis==='x'?4:.75)+Math.abs(p[axis]-source[axis])
 })).sort((a,b)=>a.priority-b.priority)[0]?.index??index;
}

export function shelfLabel(index,special,top,count,covered=false){
 const title='Полка '+(index+1)+(special?', '+special:'');
 if(covered)return title+', закрыта';
 return !count?title+', пустая':title+', посылок: '+count+(top?', сверху: '+top:'');
}
