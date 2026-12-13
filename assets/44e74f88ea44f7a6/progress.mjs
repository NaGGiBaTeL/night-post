export const OLD_LOCAL_KEY='night-mail-v1';
export const LOCAL_KEY='night-mail-routes-v2';
export const OLD_CLOUD_KEY='save';
export const CLOUD_KEY='save_routes_v2';
const val=(x,k)=>Number.isSafeInteger(x?.[k])&&x[k]>=0?x[k]:null;
const when=x=>val(x,'t')??0;
function position(board,expected,base,extra){
 if(!Array.isArray(board)||(board.length!==base&&!(extra&&board.length===base+1)))return false;
 const seen=new Set();for(const shelf of board){if(!Array.isArray(shelf)||shelf.length>4)return false;for(const entry of shelf){if(!Array.isArray(entry)||entry.length!==2)return false;const [id,v]=entry;if(!Number.isSafeInteger(id)||id<0||id>=expected.length||v!==expected[id]||seen.has(id))return false;seen.add(id);}}
 if((expected.length-seen.size)%4)return false;
 const missing=new Map();expected.forEach((v,id)=>{if(!seen.has(id)){const c=Math.floor(v%100/3);missing.set(c,(missing.get(c)||0)+1);}});return [...missing.values()].every(n=>n%4===0);
}
const shippedAt=(board,total)=>(total-board.reduce((n,s)=>n+s.length,0))/4;
export function migrateLegacyGame(g,level,makeLegacyShift){
 if(g?.level!==level)return null;let shift;try{shift=makeLegacyShift(level);}catch{return null;}if(!shift?.b?.length)return null;
 const expected=shift.b.flat(),base=shift.b.length,extraUsed=g.extraUsed===true;
 if(!position(g.shelves,expected,base,extraUsed)||g.shelves.length!==base+Number(extraUsed))return null;
 const shipped=shippedAt(g.shelves,expected.length),legacyUndos=val(g,'undos')??0;
 const history=Array.isArray(g.history)?g.history.slice(-30).filter(x=>position(x,expected,base,extraUsed)).map(x=>({legacyBefore:x,shippedBefore:shippedAt(x,expected.length)})):[];
 const shown=Array.isArray(g.shown)?[...new Set(g.shown.filter(id=>Number.isSafeInteger(id)&&id>=0&&id<expected.length))]:[];
 return {format:2,legacy:true,legacyUndos,level,shelves:g.shelves,shown,history,shipped,extraUsed,usedBonus:true};
}
export function higherCheckpoint(a,b){
 const av=val(a,'level'),bv=val(b,'level');
 if(av===null)return bv===null?null:b;
 if(bv===null)return a;
 return av>bv||av===bv&&when(a)>=when(b)?a:b;
}
export function validGame(game){
 return !!game&&val(game,'level')!==null&&Array.isArray(game.shelves)&&Array.isArray(game.history)&&Array.isArray(game.shown)&&val(game,'shipped')!==null;
}
export function preserveFrontier(save){
 if(validGame(save.game)&&save.game.level===save.best)save.parkedFrontier=save.game;
}
export function gameForShift(save,level){
 if(validGame(save.game)&&save.game.level===level)return save.game;
 const parked=save.parkedFrontier;
 return level===save.best&&validGame(parked)&&parked.level===level?parked:null;
}
export function continueLevel(save){
 return gameForShift(save,save.best)?.level??(validGame(save.game)?save.game.level:null);
}
export function shelfRules(extra,total){
 return {n:-1,e:-1,c:-1,t:-1,s:-1,p:-1,last:-1,dual:[],total,...extra};
}
export function timedCheckpoint(save,owner){
 if(typeof owner!=='string'||!owner||val(save,'best')===null||save.best===0)return null;
 return {owner,best:save.best,sound:save.sound!==false,t:when(save)};
}
export function pendingForPlayer(save,owner){
 const pending=save.pendingCloud;
 return typeof owner==='string'&&owner&&pending?.owner===owner&&val(pending,'best')!==null&&pending.best>0&&pending.best<=save.best?pending:null;
}
export function reconcileProgress({localNew,localOld,cloudOld,defaults,makeLegacyShift}){
 const n=val(localNew,'best'),l=val(localOld,'level'),c=val(cloudOld,'level'),best=Math.max(0,n??0,l??0,c??0);
 const save={...defaults,...(n!==null?localNew:null),best};for(const k of ['undo','collect'])save[k]=val(save,k)??0;
 save.seals=Array.isArray(save.seals)?[...new Set(save.seals.filter(v=>Number.isSafeInteger(v)&&v>0&&v<=best))]:[];
 const prefs=[localNew,localOld,cloudOld].filter(x=>typeof x?.sound==='boolean').sort((a,b)=>when(b)-when(a));if(prefs.length)save.sound=prefs[0].sound;
 save.t=Math.max(when(localNew),when(localOld),when(cloudOld));
 const current=val(localNew,'level');if(n===best&&current!==null&&current<=best){save.level=current;save.game=localNew.game?.level===current?localNew.game:null;}else{save.level=best;save.game=l===best?migrateLegacyGame(localOld.game,best,makeLegacyShift):null;}
 if(!validGame(save.game)||save.game.level!==save.level)save.game=null;
 if(!validGame(save.parkedFrontier)||save.parkedFrontier.level!==best)save.parkedFrontier=null;
 return save;
}
export function cloudPayload(save,knownRemote){
 const best=val(save,'best'),remote=val(knownRemote,'level');
 return best===null||(remote!==null&&best<=remote)?null:{level:best,sound:save.sound!==false,t:when(save)};
}
