import {CHAPTER_LEN as SPAN,region,paintAtlas} from './atlas-night-v2.mjs';
import {CAMPAIGN_END} from './rewards.mjs';
const CHAPTERS=CAMPAIGN_END/SPAN;
const els=id=>document.getElementById(id);
const PLAYER='night-post-preview-player-v1';
function playerId(){
  try{
    let id=localStorage.getItem(PLAYER);
    if(!id){id=crypto.randomUUID();localStorage.setItem(PLAYER,id);}
    return id;
  }catch{return '';}
}
let player, outbox=0, syncPromise=null;
export function queueScore(shift,practice){
  if(practice||!Number.isSafeInteger(shift)||shift<1)return Promise.resolve();
  player??=playerId();
  if(!player)return Promise.resolve();
  outbox=Math.max(outbox,shift);
  if(!syncPromise)syncPromise=(async()=>{
    while(outbox){
      const target=outbox;
      try{
        const res=await fetch('/api/progress',{method:'POST',headers:{'Content-Type':'application/json','X-Night-Player':player},body:JSON.stringify({shift:target}),signal:AbortSignal.timeout(4500)});
        if(!res.ok)break;
        if(outbox===target)outbox=0;
      }catch{break;}
    }
  })().finally(()=>{syncPromise=null;});
  return syncPromise;
}
export function attachMenu({progress,openShift,milestones,practice,ranking=true}){
  let page=0, rankPage=1, view='map', generation=0;
  const section=els('main-menu'), game=els('app');
  const map=els('shift-map'), leaders=els('leader-panel');
  const button=(container,text,fn,cls='',disabled=false)=>{
    const el=document.createElement('button'); el.type='button'; el.textContent=text; el.className=cls; el.disabled=disabled; el.onclick=fn; container.append(el);return el;
  };
  function renderMap(){
    const d=progress(), base=page*SPAN+1, maxPage=Math.max(CHAPTERS,Math.floor(Math.max(0,d.best)/SPAN)+1);
    const metrics=els('menu-metrics');
    const stats=[['Смен пройдено',d.best],['Назад',d.undo],['Собрать',d.collect]];
    if(d.extraCoupons)stats.push(['+1 полка',d.extraCoupons]);
    metrics.replaceChildren(...stats.map(([label,value])=>{
      const item=document.createElement('span'),count=document.createElement('strong');count.textContent=value;
      item.append(count,label);return item;
    }));
    const [district]=region(page);
    els('chapter-title').textContent=district;
    els('shift-range').textContent='Смены '+base+'–'+(base+SPAN-1)+(base>CAMPAIGN_END?' · ∞':'');
    const chooser=els('chapter-jump');
    chooser.replaceChildren();
    for(let i=0;i<CHAPTERS;i++){
      const opt=document.createElement('option');opt.value=String(i);opt.textContent='Глава '+(i+1)+' / '+CHAPTERS;chooser.append(opt);
    }
    const inf=document.createElement('option');inf.value=String(CHAPTERS);inf.textContent='Бесконечный маршрут';chooser.append(inf);
    chooser.value=String(Math.min(page,CHAPTERS));
    els('page-prev').disabled=page===0;
    els('page-next').disabled=page>=maxPage;
    paintAtlas(els('shift-grid'),{page,best:d.best,active:d.active,practice,milestones,seals:d.seals,open:openShift});
    const resume=els('main-continue');const n=(d.active??d.best)+1;
    els('route-now').textContent=`Смена № ${n}`;
    const action=d.active===null?'Начать смену':'Продолжить смену';
    resume.setAttribute('aria-label',`${action} ${n}`);
    const caption=document.createElement('span'),arrow=document.createElement('b');
    caption.textContent=action+' '+n;arrow.textContent='→';arrow.setAttribute('aria-hidden','true');
    resume.replaceChildren(caption,arrow);
    resume.onclick=()=>openShift(n-1);
  }
  async function renderLeaders(){
    const run=++generation, c=els('ranking-entries'), msg=els('ranking-status');
    c.replaceChildren();msg.textContent='Загружаю результаты…';els('rank-prev').disabled=true;els('rank-next').disabled=true;
    player??=playerId();
    await queueScore(progress().best,practice);
    try{
      const data=await fetch('/api/leaderboard?page='+rankPage,{headers:player?{'X-Night-Player':player}:{},signal:AbortSignal.timeout(5000)}).then(r=>{if(!r.ok)throw Error('offline');return r.json();});
      if(run!==generation||view!=='leaders'||section.hidden)return;
      if(!Array.isArray(data.entries))throw Error('invalid leaderboard');
      els('rank-prev').disabled=rankPage===1;els('rank-next').disabled=!data.hasMore;
      msg.textContent=data.entries.length?'По числу закрытых смен.':'Пока никто не закрыл смену.';
      for(const row of data.entries){
        const li=document.createElement('li');if(row.you)li.className='is-you';
        for(const [text,cls] of [[row.rank,'rank-number'],[row.name+(row.you?' · вы':''),'rank-name'],[row.shift,'rank-score']]){
          const el=document.createElement('span');el.className=cls;el.textContent=text;li.append(el);
        }
        c.append(li);
      }
    }catch{if(run===generation&&view==='leaders')msg.textContent='Рейтинг сейчас недоступен. Попробуй обновить.';}
  }
  function select(next){
    view=next;
    map.hidden=next!=='map';leaders.hidden=next!=='leaders';
    els('tab-map').setAttribute('aria-pressed',String(next==='map'));els('tab-leaders').setAttribute('aria-pressed',String(next==='leaders'));
    if(next==='map')renderMap();else renderLeaders();
  }
  els('tab-map').onclick=()=>select('map');els('tab-leaders').onclick=()=>{if(ranking)select('leaders');};
  els('refresh-ranking').onclick=()=>{if(ranking)renderLeaders();};
  els('rank-prev').onclick=()=>{if(rankPage>1){rankPage--;renderLeaders();}};
  els('rank-next').onclick=()=>{rankPage++;renderLeaders();};
  els('chapter-jump').onchange=e=>{page=Number(e.target.value);renderMap();};
  els('page-prev').onclick=()=>{if(page>0)page--;renderMap();};
  els('page-next').onclick=()=>{page++;renderMap();};
  return {
    show(){const d=progress();page=Math.floor(Math.max(0,d.active??d.best)/SPAN);game.hidden=true;section.hidden=false;section.scrollTop=0;select('map');els('main-continue').focus({preventScroll:true});},
    hide(){generation++;section.hidden=true;game.hidden=false;}
  };
}
