from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(320,640),(390,844),(844,390),(1280,800)]:
  page=b.new_page(viewport={'width':w,'height':h}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content('<dialog id="v136-exhibit-dialog" style="width:90vw;max-height:85vh;overflow:auto;box-sizing:border-box"><div id="host"></div></dialog>')
  for name in ['163','165','166','167','168','174']: page.add_style_tag(content=(root/f'assets/css/exhibit-v{name}.css').read_text())
  page.evaluate("window.pr138Interior={open(h){h.textContent='3D mock'},close(){}};window.testStorage={getItem(){return this.raw||null},setItem(k,v){this.raw=v}};Object.defineProperty(window,'localStorage',{value:window.testStorage});")
  for name in ['163','166-fx','167-progress','165']:
   js=(root/f'assets/js/exhibit-v{name}.js').read_text().replace('document.currentScript.src',"'https://example.invalid/assets/js/exhibit-v163.js'")
   page.add_script_tag(content=js)
  for i in range(4):
   page.evaluate('(i)=>{const d=document.querySelector("dialog");if(!d.open)d.showModal();window.pr138Interior.open(document.querySelector("#host"),i)}',i)
   assert page.locator('.v165-game').is_visible()
   assert page.locator('.v163-hall').count()==1
   assert page.evaluate('document.querySelector("dialog").scrollWidth <= document.querySelector("dialog").clientWidth+1')
   page.locator('.v163-nav button').nth(1).click();assert not page.locator('.v165-game').is_visible()
   page.locator('.v163-nav button').nth(0).click();assert page.locator('.v165-game').is_visible()
   page.locator('.v167-progress').scroll_into_view_if_needed()
   page.evaluate('window.pr138Interior.close()');assert page.locator('.v163-hall').count()==0
  assert not errors,errors
  print(f'{w}x{h}: four halls, tabs, scrolling target, close passed');page.close()
 b.close()
