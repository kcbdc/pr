from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
js=(root/'assets/js/gameland-v217.js').read_text().replace("new URL('../gameland/arcade-world-v26.html',document.currentScript.src)","new URL('https://example.invalid/assets/gameland/arcade-world-v26.html')")
room=(root/'assets/js/gameland-room-v218.js').read_text();css=(root/'assets/css/gameland-v217.css').read_text()
fixture=f'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style><div id="world" style="position:relative;width:100%;height:100dvh"></div><script>{room}</script><script>{js}</script><script>window.pauses=0;window.resumes=0;window.game=GameLandV217.mount(document.getElementById("world"),()=>pauses++,()=>resumes++);</script>'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page();page.set_default_timeout(3500);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(fixture);assert page.locator('link[rel=prefetch]').count()==0
 for w,h in [(320,640),(390,844),(844,390),(1280,800)]:
  page.set_viewport_size({'width':w,'height':h})
  for z,num in enumerate([2,2,1,3]):
   page.evaluate(f'game.update(true,{z});game.open({z})');c=page.locator('.v218-room-canvas');c.wait_for(state='visible');page.wait_for_timeout(100)
   assert page.locator('[data-game]').count()==num
   box=page.locator('#v217-game-dialog').bounding_box();assert box['x']>=0 and box['y']>=0 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1
   before=c.evaluate('(c)=>c.toDataURL()');c.focus();page.keyboard.down('ArrowUp');page.wait_for_timeout(170);page.keyboard.up('ArrowUp');after=c.evaluate('(c)=>c.toDataURL()');assert before!=after
   if z==2:
    page.locator('[data-reset]').evaluate('(b)=>b.click()');page.wait_for_timeout(60);c.scroll_into_view_if_needed();b=c.bounding_box();page.mouse.click(b['x']+b['width']*.5,b['y']+b['height']*.442);page.locator('iframe').wait_for();assert '#embed=217&game=rhythm' in page.locator('iframe').get_attribute('src');page.locator('[data-menu-back]').evaluate('(b)=>b.click()');page.locator('.v218-room-canvas').wait_for()
   page.locator('[data-exit]').evaluate('(b)=>b.click()');page.wait_for_function('!game.isOpen()');assert page.locator('iframe').count()==0
  print(f'{w}x{h}: four rooms, movement and rhythm cabinet click PASS',flush=True)
 page.evaluate('game.open(-1)');assert page.locator('[data-game]').count()==8
 for k in ['mole','hoop','shoot','zombie','fish','bub','slug','rhythm']:
  if page.locator(f'[data-game="{k}"]').count()==0:page.locator('.v217-secondary').evaluate('(b)=>b.click()')
  page.locator(f'[data-game="{k}"]').evaluate('(b)=>b.click()');assert page.locator('iframe').get_attribute('src').endswith('#embed=217&game='+k)
  page.locator('[data-menu-back]').evaluate('(b)=>b.click()');assert page.locator('iframe').count()==0
 print('All 8 game routes and cleanup PASS',flush=True)
 page.locator('[data-exit]').evaluate('(b)=>b.click()');page.wait_for_function('pauses===resumes');assert page.locator('link[rel=prefetch]').count()==1
 assert not errors,errors
 browser.close()
