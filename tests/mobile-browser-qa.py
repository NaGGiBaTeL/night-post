import os, threading, functools, http.server, tempfile, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Silent(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
httpd=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Silent,directory=root)); threading.Thread(target=httpd.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(httpd.server_port)+'/index.html'
allowed='http://127.0.0.1:'+str(httpd.server_port)+'/'
mock='''window.adMode='closed'; window.PkbSDK={init:async()=>({ads:{rewarded:{isSupported:true,canShow:async()=>window.adMode!=='unavailable',show:async()=>({rendered:true,reward:window.adMode==='rewarded'})}},gameStarted(){}})};'''
qa_count=0; screenshots=Path(os.environ.get('NIGHT_POST_QA_SCREENSHOTS', tempfile.mkdtemp(prefix='night-post-qa-')));screenshots.mkdir(parents=True,exist_ok=True)
def check(p,assertion):
 global qa_count
 assert assertion,p;qa_count+=1;print('PASS',p,flush=True)
def bounds(p,i):return p.locator(f'.shelf[data-i="{i}"]').bounding_box()
def center(p,i):
 r=bounds(p,i);return r['x']+r['width']/2,r['y']+r['height']/2

def tap(p,i):p.touchscreen.tap(*center(p,i))
def drag(cdp,x,y,x2,y2):
 def evt(kind,a,b):cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':([] if kind=='touchEnd' else [{'x':a,'y':b,'id':0}])})
 evt('touchStart',x,y);evt('touchMove',(x+x2)/2,(y+y2)/2);evt('touchMove',x2,y2);evt('touchEnd',x2,y2)

def state(p):
 return p.evaluate('''() => ({ lives:document.querySelector('#shift-lives').getAttribute('aria-label'), selected:document.querySelector('.shelf.sel')?.dataset.i??null, boxes:[...document.querySelectorAll('.shelf')].map(e=>[...e.querySelectorAll('.box')].map(b=>b.dataset.id)), modal:document.querySelector('#modal').classList.contains('on') })''')
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('NIGHT_POST_CHROMIUM') or shutil.which('chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--mute-audio'])
 for w,h in [(320,600),(390,780)]:
  ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
  requests=[]
  def route(r):
   if r.request.url.startswith(allowed):r.continue_()
   else:requests.append(r.request.url);r.abort()
  ctx.route('**/*',route);ctx.add_init_script(mock);p=ctx.new_page();errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
  p.goto(base+'?platform=pikabu');p.locator('#main-continue').wait_for();p.locator('#main-continue').tap();p.locator('.shelf[data-i="0"]').wait_for()
  check(f'{w}x{h}: initial 3 shelves and 8 parcels',p.locator('.shelf').count()==3 and p.locator('.shelf .box').count()==8)
  initial=state(p);tap(p,1);check(f'{w}: touch source + legal indication',state(p)['selected']=='1' and p.locator('.shelf[data-i="2"].legal-drop-target').count()==1)
  r=bounds(p,2);p.touchscreen.tap(r['x']-1,r['y']+r['height']/2);check(f'{w}: 1px outside target halo lands legally',len(state(p)['boxes'][2])==1 and state(p)['lives']==initial['lives'])
  tap(p,1);before=state(p);cdp=ctx.new_cdp_session(p);a=center(p,2);b=center(p,0);drag(cdp,*a,*b);check(f'{w}: slipped placement cancels without move/life',state(p)['boxes']==before['boxes'] and state(p)['selected']=='1' and state(p)['lives']==before['lives'])
  # Re-drag selected source onto its lawful target near the edge.
  a=center(p,1);r=bounds(p,2);drag(cdp,*a,r['x']-1,r['y']+r['height']/2);check(f'{w}: selected parcel can be dragged to expanded legal shelf',len(state(p)['boxes'][2])==2)
  # Remaining certified solution for shift 1.
  for a,b in [(0,1),(0,2),(0,1),(0,2)]:
   tap(p,a);tap(p,b);p.wait_for_timeout(120)
  p.locator('#card.shift-receipt').wait_for(timeout=5000)
  check(f'{w}: completed shift shows preview next cities',p.locator('.next-route').inner_text().find('Смена 2')>=0 and 'Горный' in p.locator('.next-route').inner_text() and 'Звёздный' in p.locator('.next-route').inner_text())
  check(f'{w}: chapter progress 1/8 and seal condition',p.locator('.next-route progress').get_attribute('value')=='1' and 'без бонусов' in p.locator('.next-route').inner_text())
  btn=p.get_by_role('button',name='Следующая смена'); br=btn.bounding_box();check(f'{w}: next CTA visible without page clipping',br['y']>=0 and br['y']+br['height']<=h)
  p.screenshot(path=str(screenshots/f'receipt-{w}x{h}.png'))
  btn.tap();p.wait_for_function('document.querySelector("#level").textContent.includes("Смена 2")',timeout=8000);check(f'{w}: next opens shift 2','Смена 2' in p.locator('#level').text_content())
  p.reload();p.locator('#main-continue').wait_for();check(f'{w}: save persists frontier', '2' in p.locator('#main-continue').inner_text());p.locator('#main-continue').tap();
  # +1 shelf optional ad unavailable, closed, earned (all SDK mock).
  bcount=p.locator('.shelf').count();p.evaluate('window.adMode="unavailable"');p.locator('#extra').tap();p.get_by_role('button',name='Смотреть ролик 1 / 1').tap();p.locator('#modal').wait_for(state='hidden');check(f'{w}: unavailable does not grant shelf',p.locator('.shelf').count()==bcount and 'Реклама недоступна' in p.locator('#toast').inner_text())
  p.evaluate('window.adMode="closed"');p.locator('#extra').tap();p.get_by_role('button',name='Смотреть ролик 1 / 1').tap();p.locator('#modal').wait_for(state='hidden');check(f'{w}: closed does not grant shelf',p.locator('.shelf').count()==bcount and 'Серия прервана' in p.locator('#toast').inner_text())
  p.evaluate('window.adMode="rewarded"');p.locator('#extra').tap();p.get_by_role('button',name='Смотреть ролик 1 / 1').tap();p.locator('#modal').wait_for(state='hidden');check(f'{w}: rewarded mock gives exactly one shelf',p.locator('.shelf').count()==bcount+1 and p.locator('#extra').is_disabled())
  p.screenshot(path=str(screenshots/f'board-{w}x{h}.png'))
  check(f'{w}: no JavaScript page errors',not errs);ctx.close()
  # Separate fresh context for explicit invalid placement + lives + restart after failed revive.
  ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');ctx.route('**/*',route);ctx.add_init_script(mock);p=ctx.new_page();p.goto(base+'?platform=pikabu');p.locator('#main-continue').wait_for();p.locator('#main-continue').tap();tap(p,0);tap(p,1);
  check(f'{w}: explicit illegal placement gives first forgiveness and red feedback',state(p)['lives']=='Жизни: 3 из 3' and p.locator('.shelf[data-i="1"].placement-error').count()==1 and 'Без штрафа' in p.locator('#toast').inner_text())
  check(f'{w}: forgiven miss clears selection and highlights',state(p)['selected'] is None and not p.locator('.legal-drop-target,.drop-hover,.drop-hover-invalid').count())
  for _ in range(6):tap(p,1)
  check(f'{w}: repeated taps on the bad shelf do not cost lives',state(p)['lives']=='Жизни: 3 из 3' and state(p)['selected'] is None)
  tap(p,0);tap(p,1)
  check(f'{w}: deliberately reselecting and missing costs one life and deselects',state(p)['lives']=='Жизни: 2 из 3' and state(p)['selected'] is None and 'Выбери посылку снова' in p.locator('#toast').inner_text())
  for _ in range(6):tap(p,1)
  check(f'{w}: further repeated taps cannot drain remaining lives',state(p)['lives']=='Жизни: 2 из 3' and state(p)['selected'] is None)
  # Drag wrong source to target: clear floating parcel and drag highlights on release.
  cdp=ctx.new_cdp_session(p);a=center(p,0);b=center(p,1);drag(cdp,*a,*b)
  check(f'{w}: invalid drag costs one life and clears selection/ghost',state(p)['lives']=='Жизни: 1 из 3' and state(p)['selected'] is None and not p.locator('#parcel-ghost').is_visible() and not p.locator('.drop-hover,.drop-hover-invalid').count())
  # A fresh legal move remains available and does not cost a life.
  tap(p,1);tap(p,2)
  check(f'{w}: legal reselect and move still works',state(p)['lives']=='Жизни: 1 из 3' and len(state(p)['boxes'][2])==1)
  tap(p,0);tap(p,1)
  p.get_by_role('button',name='Реклама: продолжить').wait_for();p.evaluate('window.adMode="unavailable"');p.get_by_role('button',name='Реклама: продолжить').tap();p.wait_for_function('document.querySelector("#card").innerText.includes("Реклама недоступна")');check(f'{w}: failed revive stays non-rewarding, restart is primary',p.locator('#card button').first.inner_text()=='Начать заново' and 'Реклама недоступна' in p.locator('#card').inner_text())
  p.get_by_role('button',name='На карту',exact=True).tap();p.locator('#main-continue').wait_for();check(f'{w}: failed revive permits free map exit',p.locator('#main-menu').is_visible())
  p.locator('#main-continue').tap();p.get_by_role('button',name='Реклама: продолжить').wait_for();p.evaluate('window.adMode="closed"');p.get_by_role('button',name='Реклама: продолжить').tap();p.wait_for_function('document.querySelector("#card").innerText.includes("Ролик не досмотрен")');p.get_by_role('button',name='Начать заново').tap();check(f'{w}: failed revive permits free restart and restores three lives',state(p)['lives']=='Жизни: 3 из 3')
  check(f'{w}: all external requests intercepted, including telemetry',all(u.startswith('https://budget-tracker.ru/night-post-metrics/v1/events') for u in requests));ctx.close()
 browser.close()
print(f'Browser checks: {qa_count} passed; no real ad or telemetry requests sent. Screenshots: {screenshots}')
httpd.shutdown()
