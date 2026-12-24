// Resolve an exact shelf first. A small touch halo may help only the unambiguous
// geometrically nearest legal shelf; never jump across an invalid shelf or a tie.
export function shelfTarget(rects,x,y,allowed,slop=12){
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;
  const direct=rects.filter(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom);
  if(direct.length)return direct.length===1?direct[0].index:null;
  if(slop<=0)return null;
  const nearest=rects.map(r=>({index:r.index,d:Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom))})).sort((a,b)=>a.d-b.d);
  const first=nearest[0],second=nearest[1];
  if(!first||first.d>slop||second&&second.d-first.d<3||!allowed(first.index))return null;
  return first.index;
}
// All chapter rewards stay in the existing reward engine; the receipt only
// describes the next accessible shift and the rules of the campaign seal.
export function nextRouteProgress(completed,best,campaignLength=200,chapterLength=8){
  const shift=completed+1,page=Math.floor(completed/chapterLength);
  return {shift,page,chapterEnd:shift<=campaignLength?(page+1)*chapterLength:0,
    done:shift<=campaignLength?Math.min(chapterLength,Math.max(0,best-page*chapterLength)):0};
}
