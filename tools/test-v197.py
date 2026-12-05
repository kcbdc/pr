from pathlib import Path
import re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
s=(root/'assets/js/daily-info-npc.js').read_text();css=(root/'assets/css/daily-info-npc.css').read_text();world=(root/'assets/js/village-3d.js').read_text()
assert 'terrain(.96,.24,.58,mat.grass)' in world and 'new T.Mesh(new T.ShapeGeometry(sh),turfMesh.material)' in world
assert 'daily-info-npc.css?v=197' in world and 'village-3d.js?v=197' in (root/'assets/js/ui-07.js').read_text()
def luminance(h):
 v=[int(h[i:i+2],16)/255 for i in (1,3,5)];return sum(a*b for a,b in zip([x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v],[.2126,.7152,.0722]))
colors=re.findall(r"accent:'(#[0-9a-f]{6})',soft:'(#[0-9a-f]{6})',deep:'(#[0-9a-f]{6})'",s)
assert len(colors)==13
assert all(1.05/(luminance(c)+.05)>=4.5 for a,b,c in colors)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(320,640),(390,844),(844,390),(1280,800)]:
  page=browser.new_page(viewport={'width':w,'height':h});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content('<div id="world" style="width:100vw;height:100vh"><div id="v92-talk"><strong>마을 주민 5</strong><p></p><div></div></div></div>')
  page.add_style_tag(content=css)
  page.evaluate('window.fetch=async()=>({ok:true,json:async()=>({}),text:async()=>""})')
  page.add_script_tag(content=s)
  page.wait_for_selector('#v112-page-count, .v112-page-count')
  keys=set()
  for i in range(11):
   page.locator('[data-carousel=next]').click(force=True)
   keys.add(page.locator('#v92-talk').get_attribute('data-topic'))
   assert page.locator('.v112-page-card').evaluate('(e)=>getComputedStyle(e).color')=='rgb(255, 255, 255)'
   assert page.locator('.v112-page-card').evaluate('(e)=>getComputedStyle(e).backgroundColor')!='rgba(0, 0, 0, 0)'
   assert page.locator('#v92-talk').evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
  assert len(keys)==11,keys
  assert not errors,errors
  print(w,h,'11 topics, colored buttons, no horizontal overflow');page.close()
 browser.close()
print('13 topic deep backgrounds meet 4.5:1 contrast against white')
