"""Offline Chromium checks. Navigations are blocked in this test environment.
Load actual game HTML and launcher JS directly; do not claim HTTP or 3D verification.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
js=(root/'assets/js/gameland-v217.js').read_text()
css=(root/'assets/css/gameland-v217.css').read_text()
html=(root/'assets/gameland/arcade-world-v26.html').read_text()
# Test fixture replaces only URL resolution to avoid needing an external network.
js=js.replace("new URL('../gameland/arcade-world-v26.html',document.currentScript.src)","new URL('https://example.invalid/assets/gameland/arcade-world-v26.html')")
fixture=f'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style><div id="world" style="position:relative;width:100%;height:100dvh"></div><script>{js}</script><script>window.pauses=0;window.resumes=0;window.game=GameLandV217.mount(document.getElementById("world"),()=>pauses++,()=>resumes++);game.update(true,-1);</script>'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(fixture);page.locator('[data-all]').click();assert page.locator('[data-game]').count()==8
 for k in ['mole','hoop','shoot','zombie','fish','bub','slug','rhythm']:
  page.locator(f'[data-game="{k}"]').click();assert page.locator('iframe').get_attribute('src').endswith('embed=217&game='+k)
  page.locator('[data-menu-back]').click();assert page.locator('iframe').count()==0
 print('All 8 game routes, iframe cleanup: PASS',flush=True)
 page.locator('[data-exit]').click();page.wait_for_function('resumes===1');assert page.evaluate('pauses')==1
 page.evaluate('game.update(false,-1)');assert not page.locator('#v217-game-near').is_visible()
 for w,h in [(320,640),(390,844),(844,390),(1280,800)]:
  page.set_viewport_size({'width':w,'height':h});page.evaluate('game.update(true,1)');page.locator('[data-zone]').click();assert page.locator('[data-game]').count()==2
  b=page.locator('#v217-game-dialog').bounding_box();assert b['x']>=0 and b['y']>=0 and b['x']+b['width']<=w+1 and b['y']+b['height']<=h+1,b
  page.locator('[data-exit]').click();page.wait_for_function('!game.isOpen()');print('Menu viewport',w,h,'PASS',flush=True)
 assert not errors,errors
 page.close()
 # Real source and actual Canvas2D game start; only query string injection to emulate URL routing.
 for k in ['mole','hoop','shoot','zombie','fish','bub','slug','rhythm']:
  gamepage=browser.new_page(viewport={'width':960,'height':620});err=[];gamepage.on('pageerror',lambda e:err.append(str(e)))
  testhtml=html.replace("const q=new URLSearchParams(location.search);if(q.get('embed')!=='217')return;",f"const q=new URLSearchParams('embed=217&game={k}');if(q.get('embed')!=='217')return;")
  gamepage.set_content(testhtml,wait_until='domcontentloaded',timeout=20000)
  gamepage.locator('#entryGo').wait_for(state='visible',timeout=6000)
  assert gamepage.evaluate('chosen')==k
  gamepage.locator('#entryGo').click(timeout=6000);gamepage.locator('#cv').wait_for(state='visible',timeout=6000)
  gamepage.wait_for_timeout(450)
  assert gamepage.evaluate('cur?.k')==k
  assert gamepage.locator('#cv').evaluate('(el)=>!!el.getContext("2d")')
  assert not err,err
  print('Canvas game start',k,'PASS',flush=True);gamepage.close()
 browser.close()
