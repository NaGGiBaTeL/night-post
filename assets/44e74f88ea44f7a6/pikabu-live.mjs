import {OLD_CLOUD_KEY,CLOUD_KEY,cloudPayload,higherCheckpoint} from './progress.mjs';
function timed(task,ms,fallback){
 let id;return Promise.race([Promise.resolve().then(task),new Promise(resolve=>{id=setTimeout(()=>resolve(fallback),ms);})]).finally(()=>clearTimeout(id));
}
export function isPikabu(ref,search){
 const p=new URLSearchParams(search);
 if(p.get('platform')==='pikabu'||p.get('pikabu')==='true'&&p.get('_platform-key')==='pikabu')return true;
 try{return new URL(ref).hostname==='games.pikabu.ru';}catch{return false;}
}
export function platformClient({win=window,doc=document,deadline=6000,showTimeout=120000}={}){
 let sdk=null,boot=null,write=Promise.resolve(),blocked=false,adBusy=false,cloudReadable=false;
 async function init(){
  if(!isPikabu(doc.referrer,win.location.search))return null;
  try{
   sdk=await timed(async()=>{
    if(!win.PkbSDK)await new Promise((ok,fail)=>{
     const script=doc.createElement('script');script.async=true;script.src='https://games.pikabu.ru/sdk/sdk.js';script.onload=ok;script.onerror=fail;doc.head.append(script);
    });
    return win.PkbSDK?.init();
   },deadline,null);
  }catch{sdk=null;}
  return checkpoint();
 }
 function checkpoint(){
  if(!sdk?.storage)return null;
  try{
   const prev=higherCheckpoint(sdk.storage.get(OLD_CLOUD_KEY),sdk.storage.get(CLOUD_KEY));cloudReadable=true;return prev;
  }catch{cloudReadable=false;return null;}
 }
 return {
  init(){return boot??=init();},
  owner(){const id=sdk?.player?.id;return typeof id==='string'&&id?id:null;},
  ready(){try{sdk?.gameStarted();}catch{}},
  supportsAd(){const ad=sdk?.ads?.rewarded;return ad?.isSupported===true&&typeof ad.canShow==='function'&&typeof ad.show==='function';},
  async rewarded(){
   if(adBusy||!this.supportsAd())return 'unavailable';
   adBusy=true;
   try{
    const ad=sdk.ads.rewarded;
    if(await timed(()=>ad.canShow(),deadline,false)!==true)return 'unavailable';
    const result=await timed(()=>ad.show(),showTimeout,null);
    if(result?.rendered!==true)return 'unavailable';
    return result.reward===true?'rewarded':'closed';
   }catch{return 'unavailable';}finally{adBusy=false;}
  },
  save(progress,onResult,owner=null){
   const snapshot={best:progress.best,t:progress.t,sound:progress.sound};
   write=write.catch(()=>{}).then(async()=>{
    if(!sdk?.storage||!cloudReadable||blocked||owner!==null&&owner!==this.owner())return {status:'skipped'};
    try{
     const current=higherCheckpoint(sdk.storage.get(OLD_CLOUD_KEY),sdk.storage.get(CLOUD_KEY));
     const next=cloudPayload(snapshot,current); if(!next)return {status:'current'};
     // Keep the legacy cloud record intact. Only advance the new checkpoint.
     sdk.storage.set(CLOUD_KEY,next);
     const result=await sdk.storage.flush();
     if(result?.success!==true){
      if(result?.reason==='REVISION_CONFLICT')blocked=true;
      onResult?.(result?.reason||'SAVE_FAILED');
      return {status:'failed'};
     }
     return owner!==null&&owner!==this.owner()?{status:'skipped'}:{status:'saved'};
    }catch{onResult?.('SAVE_FAILED');return {status:'failed'};}
   });
   return write;
  }
 };
}
