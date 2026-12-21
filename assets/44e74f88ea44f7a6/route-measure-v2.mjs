export const routeMetricKey='night-post-route-metrics-v2';
export const routeEvents=new Set(['menu_seen','shift_start','first_dispatch','first_life_lost','shift_complete',
  'ad_continue_request','ad_continue_unavailable','ad_continue_closed','ad_continue_rewarded',
  'ad_shelf_request','ad_shelf_unavailable','ad_shelf_closed','ad_shelf_rewarded']);
export function routeMeasure({getStore=()=>localStorage,enabled=()=>true,onEvent=()=>{}}={}){
 let state={marks:{},counts:{}},loaded=false;
 function read(){
  if(loaded)return;
  loaded=true;
  try{const saved=JSON.parse(getStore().getItem(routeMetricKey));if(saved?.marks&&saved?.counts)state=saved;}catch{}
 }
 return (event,shift,{once=true}={})=>{
  if(!enabled()||!routeEvents.has(event)||!Number.isInteger(shift)||shift<0||shift>3)return false;
  read();
  const key=event+':'+shift;
  if(once&&state.marks[key])return false;
  if(once)state.marks[key]=true;
  state.counts[key]=(Number(state.counts[key])||0)+1;
  try{getStore().setItem(routeMetricKey,JSON.stringify(state));}catch{}
  try{onEvent({event,shift});}catch{}
  return true;
 };
}

// Send only the allowlisted event and shift to Night Post's own collector.
const collectorURL='https://budget-tracker.ru/night-post-metrics/v1/events';
export function routeSender({url=collectorURL,store=()=>localStorage,send=fetch,
  newId=()=>crypto.randomUUID(),now=()=>Date.now()}={}){
 const key='night-post-metric-outbox-v2', retention=7*86400000;
 let run=null,retryAfter=0;
 function list(){try{const q=JSON.parse(store().getItem(key));return Array.isArray(q)?q.filter(x=>x.expires>now()):[];}catch{return [];}}
 function write(q){try{store().setItem(key,JSON.stringify(q.slice(-60)));}catch{}}
 function flush(){
  if(!url||run||now()<retryAfter)return run;
  const batch=list().slice(0,20);
  if(!batch.length)return null;
  run=Promise.resolve().then(()=>send(url,{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
    headers:{'Content-Type':'text/plain'},body:JSON.stringify(batch.map(({id,event,shift})=>({id,event,shift}))),
    signal:AbortSignal.timeout(4500),keepalive:true})).then(res=>{
      if(!res.ok)throw Error('offline');
      const sent=new Set(batch.map(x=>x.id));write(list().filter(x=>!sent.has(x.id)));
    }).catch(()=>{retryAfter=now()+60000;}).finally(()=>{run=null;});
  return run;
 }
 return {record({event,shift}){if(!url)return;write([...list(),{id:newId(),event,shift,expires:now()+retention}]);void flush();},flush};
}
