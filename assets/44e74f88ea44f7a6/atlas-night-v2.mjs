import {CHAPTER_LENGTH as CHAPTER_LEN,CAMPAIGN_END} from './rewards.mjs';
export {CHAPTER_LEN};
const WIDTH=360,HEIGHT=590;
const STOPS=[[100,508],[190,474],[263,409],[235,340],[150,292],[83,233],[149,173],[222,108]];
const ROADS=[
 'M100 508 Q139 532 190 474', 'M190 474 C222 446 250 457 263 409',
 'M263 409 Q304 377 235 340', 'M235 340 C212 317 189 319 150 292',
 'M150 292 Q74 288 83 233', 'M83 233 C86 207 121 195 149 173',
 'M149 173 C182 155 177 118 222 108'];
const REGIONS=[
 ['Станционный посёлок','Дорога от почты через мост и сонный лес.','village'],
 ['Медный бор','За лесной переправой загораются новые фонари.','woods'],
 ['Речные ворота','Здесь ночные рейсы пересекают реку.','river'],
 ['Старый тракт','Мимо первых складов и старого маяка.','road'],
 ['Тихая гавань','Последняя стоянка перед дальними маршрутами.','port'],
];
const DISTRICTS=['Дальние деревни','Ветровая переправа','Лесная станция','Почтовый перевал','Береговые склады'];
export function region(page){
 if(REGIONS[page])return REGIONS[page];
 if(page<CAMPAIGN_END/CHAPTER_LEN)return [DISTRICTS[(page-5)%DISTRICTS.length],'Ночные отправления по дальнему тракту.',['river','port','woods','road','village'][page%5]];
 return ['Бесконечный маршрут '+(page-CAMPAIGN_END/CHAPTER_LEN+1),'Смены продолжаются за пределами карты кампании.',['river','port','woods'][page%3]];
}
const tree=(x,y,k=1)=>'<use href="#atlas-tree" transform="translate('+x+' '+y+') scale('+k+')"/>';
const house=(x,y,k=1)=>'<use href="#atlas-house" transform="translate('+x+' '+y+') scale('+k+')"/>';
const boat=(x,y,k=1)=>'<use href="#atlas-boat" transform="translate('+x+' '+y+') scale('+k+')"/>';
const PIN={
 done:'<path d="m3 7 3 3 5-6"/>',
 locked:'<rect x="3.1" y="6" width="7.8" height="6" rx="1.1"/><path d="M4.8 6V4a2.2 2.2 0 0 1 4.4 0v2"/>',
 seal:'<path d="m7 1.6 1.6 3.3 3.6.4-2.6 2.5.6 3.6L7 9.7l-3.2 1.7.6-3.6L1.8 5.3l3.6-.4z"/>',
 current:'<path d="m4 10 3-7 3 7-3-1.6z"/>',
};
const nodeIcon=state=>'<svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+PIN[state]+'</svg>';
function geography(page,state){
 const ink=region(page)[2];
 const coast='M239 590c-19-35 5-65 3-83-2-26-12-43 13-65 22-18 59-23 56-46-4-31-40-56-24-87 21-42 61-53 34-88-33-43-26-54-13-83 19-44-11-83 4-138H360V590z';
 const landmarks={
    village:[house(41,491,1.3),house(66,466,.7),house(39,459,.65),boat(320,262,1)],
    woods:[house(33,482,1),tree(63,479,1.35),tree(37,448,1.2),boat(322,257,1)],
    river:[house(39,486,1.1),boat(324,460,1.3),boat(328,269,1),boat(306,529,.75)],
    road:[house(40,488,1),house(56,458,.77),house(66,478,.8),boat(322,263,.8)],
    port:[house(34,487,1.12),house(62,464,.8),boat(328,270,1.1),boat(305,471,1)],
 }[ink].join('');
 const forest=[[34,142,.9],[50,163,1.3],[70,149,.85],[40,194,.8],[109,96,1.1],[121,75,.7],[97,65,.8],[45,306,.8],[37,340,1.25],[64,363,.9],[85,348,.72],[105,350,.65],[89,396,.95],[117,377,.75],[170,376,1.12],[188,395,.68],[155,424,.83],[315,312,.54],[224,225,.85],[239,208,1.1],[262,236,.72],[221,246,.60],[255,144,.92],[270,161,.63],[29,402,.85],[20,423,.7],[47,550,.85],[130,565,.86],[193,547,1.2],[207,569,.71]];
 return '<svg class="atlas-land" aria-hidden="true" focusable="false" viewBox="0 0 360 590" preserveAspectRatio="none">'+`
 <defs>
   <linearGradient id="atlas-ground" x2="1" y2="1"><stop stop-color="var(--atlas-green)"/><stop offset="1" stop-color="var(--atlas-earth)"/></linearGradient>
   <linearGradient id="atlas-pines" x1="0" x2="1" y2="1"><stop stop-color="#517e70"/><stop offset="1" stop-color="#203d41"/></linearGradient>
   <linearGradient id="atlas-water" x2="1" y2="1"><stop stop-color="#203d60"/><stop offset="1" stop-color="#152a46"/></linearGradient>
   <radialGradient id="atlas-lamp"><stop stop-color="#ffdc8a" stop-opacity=".85"/><stop offset="1" stop-color="#ffa552" stop-opacity="0"/></radialGradient>
   <pattern id="atlas-grain" width="19" height="17" patternUnits="userSpaceOnUse"><path d="M1 5h1m11 7h1m4-8h1m-13 9h1" stroke="#ffe0a8" stroke-opacity=".16" stroke-linecap="round"/></pattern>
   <pattern id="atlas-waves" width="33" height="23" patternUnits="userSpaceOnUse"><path d="M2 5q4-3 9 0t9 0m5 13h4m-21 1h8" stroke="#94cae5" stroke-opacity=".24" stroke-linecap="round" fill="none"/></pattern>
   <g id="atlas-tree"><ellipse cx="1" cy="3" rx="8" ry="3" fill="#192d31" opacity=".58"/><path d="M-1 1v-5h2v5" stroke="#624e3b" stroke-width="2"/><path d="M0-23l6 9H3l6 8H5l5 7H-9l4-7h-3l5-8h-3z" fill="url(#atlas-pines)" stroke="#25434a" stroke-width=".8"/><path d="M0-22v19l-7 2" fill="none" stroke="#80a290" opacity=".45"/></g>
   <g id="atlas-house"><ellipse cx="1" cy="10" rx="16" ry="5" fill="#1e3036" opacity=".7"/><path d="M-11-1h23v10h-23z" fill="#ae734c" stroke="#443233"/><path d="M-15 0 0-12 15 0z" fill="#7e443f" stroke="#372b36"/><path d="M-12-1 0-11l7 6" fill="none" stroke="#c98162"/><path d="M-7 3h4v4h-4zm10-1h4v5H3z" fill="#ffda80"/><circle cx="-4" cy="5" r="13" fill="url(#atlas-lamp)" opacity=".51"/></g>
   <g id="atlas-boat"><path d="M-14 3q5 7 18 7l10-7z" fill="#80514a" stroke="#2d2b37"/><path d="M-1 2v-15M-1-12l10 12H-1" stroke="#eaaf80" fill="#cf9277"/><path d="M-14 13h17m4-2h10" stroke="#a1cbe3" opacity=".36"/></g>
 </defs>
 <rect width="360" height="590" fill="url(#atlas-ground)"/>
 <g fill="none" stroke="#88ac9a" stroke-width=".7" opacity=".22">
   <path d="M-19 60Q74 2 156 66t175 16M-19 75Q74 17 156 81t175 16M-19 90Q74 32 156 96t175 16M-19 105Q74 47 156 111t175 16M-19 193Q39 130 106 164t118 4M-19 207Q39 144 106 178t118 4M-19 221Q39 158 106 192t118 4M-19 331Q83 297 133 344t119 25M-19 347Q83 313 133 360t119 25M-19 363Q83 329 133 376t119 25M-19 486Q64 407 162 457t75 52M-19 500Q64 421 162 471t75 52M-19 514Q64 435 162 485t75 52M-19 528Q64 449 162 499t75 52"/>
 </g>
 <g fill="#e7ca83" opacity=".43"><circle cx="23" cy="155" r="1.5"/><circle cx="70" cy="112" r="2"/><circle cx="116" cy="88" r="1.4"/><circle cx="237" cy="143" r="2"/><circle cx="155" cy="214" r="1.4"/><circle cx="59" cy="338" r="1.8"/><circle cx="199" cy="385" r="1.5"/><circle cx="315" cy="461" r="1.8"/><circle cx="68" cy="432" r="2"/><circle cx="137" cy="531" r="1.5"/></g>
 <path d="M0 119Q56 93 98 127t83-2q58-31 94-18M0 133q56-20 95 1t89 2q50-25 91-19M0 275q54 25 126-8t113 8M0 379q46 30 88 17t67-15m-155 11q59 32 102 17t52-15M0 552q41-27 79-4t108 22"
   fill="none" stroke="#d3ba7d" stroke-opacity=".26" stroke-width="1.2"/>
 <path d="M9 115 33 67l16 24 11-27 13 17 20 34Z" fill="#4a6767" stroke="#2e484a"/>
 <path d="m26 81 7-14 10 15-7-2-4 4zM53 78l7-14 9 12-6-2-3 4z" fill="#b9c9b0" opacity=".67"/>
 <path d="`+coast+`" fill="url(#atlas-water)" stroke="#9e9a6b" stroke-width="4" stroke-linejoin="round"/>
 <path d="`+coast+`" fill="url(#atlas-waves)" stroke="#ffe0a2" stroke-opacity=".22"/>
 <path d="M0 602q34-37 18-68T0 498Z" fill="#293d4d" stroke="#788770" stroke-width="2"/>
 <rect width="360" height="590" fill="url(#atlas-grain)" opacity=".55"/>
 <g>`+forest.map(([x,y,k])=>tree(x,y,k)).join('')+landmarks+`</g>
 <g transform="translate(297 106)">
   <path d="M-3-22l-5 7h16l-5-7z" fill="#a96c53" stroke="#322e35"/>
   <path d="M-6-14h12v8H-6z" fill="#ffd77f"/><path d="M-5-6h10l4 24H-9z" fill="#c3baa0" stroke="#5d5956"/>
   <path d="M-7 5h14l1 5H-8z" fill="#975448"/><circle cy="-10" r="19" fill="url(#atlas-lamp)"/>
   <path d="M8-12l33-14v20L8-10z" fill="#ffe195" opacity=".18"/>
 </g>
 <g transform="translate(41 230)" opacity=".88">
   <path d="M-26-7H19V5H-26z" fill="#a77952" stroke="#493538"/>
   <path d="M-23-8v13m8-13V5m8-13V5m8-13V5m8-13V5M17-8V5" stroke="#65473f" stroke-width="1.35"/>
   <path d="M-26-9H21M-26 6H21" stroke="#e1ae74" stroke-width="1.4"/>
 </g>
 <g transform="translate(311 53)" stroke="#ffe3a1" opacity=".7" fill="none">
   <circle r="17" stroke-width=".8"/><path d="M0-14 3-3l11 3L3 3 0 14-3 3-14 0-3-3Z"/><path d="M0-14v14h-14L-3-3Z" fill="#efb87c" stroke="none"/>
 </g>
 <path d="M23 32h39M23 35h23m275 522h21m-32 6h32" stroke="#ecd6a5" stroke-opacity=".45" stroke-linecap="round"/>
 <path d="M14 24v-10h18m292 0h22v10m0 540v12h-18m-296 0H14v-12" fill="none" stroke="#d3b27e" stroke-opacity=".5" stroke-width="1.2"/>
 <g fill="#ddc59b" font-size="9" font-family="Georgia, serif" letter-spacing="2"><text x="24" y="52" opacity=".58">НОЧНОЙ ТРАКТ</text><text x="305" y="29" opacity=".8">С</text></g>
 <g fill="none" stroke-linecap="round" stroke-linejoin="round">`+ROADS.map((d,i)=>'<path d="'+d+'" stroke="#252437" opacity=".62" stroke-width="13"/><path d="'+d+'" class="atlas-edge'+(state(i)?' lit':'')+'"/>').join('')+`</g>
 </svg>`;
}
export function paintAtlas(container,{page,best,active,practice,milestones,seals=[],open}){
 const base=page*CHAPTER_LEN+1;
 container.dataset.district=region(page)[2];
 container.innerHTML=geography(page,index=>base+index<=best);
 STOPS.forEach(([x,y],i)=>{
   const n=base+i,done=n<=best,current=n===best+1,here=n===(active??best)+1,locked=!done&&!current&&!practice;
   const seal=seals.includes(n); const state=done?'done':current?'current':locked?'locked':'practice';
   const mark=document.createElement('button');mark.type='button';mark.className='atlas-pin '+state+(seal?' has-seal':'')+(here?' here':'');
   mark.style.setProperty('--pin-x',(100*x/WIDTH)+'%');mark.style.setProperty('--pin-y',(100*y/HEIGHT)+'%');
   mark.setAttribute('aria-label','Смена '+n+(done?', пройдена':locked?', закрыта':current?', открыта':'')+(seal?', золотая печать':''));
   mark.disabled=locked;mark.onclick=()=>open(n-1);
   if(here)mark.setAttribute('aria-current','step');
   const medallion=document.createElement('span');medallion.className='atlas-medal';
   const number=document.createElement('strong');number.textContent=n;
   medallion.append(number);
   if(PIN[state]&&!here){const status=document.createElement('span');status.className='atlas-badge';status.innerHTML=nodeIcon(seal?'seal':state);medallion.append(status);}
   mark.append(medallion);
   if(here){
     const van=document.createElement('img');van.src=new URL('./mail-van.webp',import.meta.url).href;van.alt='';van.className='atlas-van';van.draggable=false;mark.append(van);
   }else if(milestones[n]&&done){
     const label=document.createElement('small');label.textContent=milestones[n];mark.append(label);
   }
   container.append(mark);
 });
}
