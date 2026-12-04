from pathlib import Path
from playwright.sync_api import sync_playwright
import re
root=Path(__file__).resolve().parent.parent
# Use the actual modal markup and dynamically injected CSS, in production order.
js=(root/'assets/js/village-3d.js').read_text()
style=re.search(r"exhibitStyle.textContent='(.*?)';document.head.appendChild\(exhibitStyle\)",js,re.S)[1]
markup=re.search(r"exhibitDialog.innerHTML='(.*?)';document.body.appendChild\(exhibitDialog\)",js,re.S)[1]
css=(root/'assets/css/coinland-v158.css').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(320,640),(390,844),(844,390),(1280,800)]:
  page=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=w<900)
  page.set_content(f'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{{overflow:hidden}}{css}</style><style>{style}</style><dialog id="v136-exhibit-dialog">{markup}</dialog>')
  page.evaluate('''()=>{const d=document.querySelector('dialog');d.querySelector('h2').textContent='화폐 역사관';d.querySelector('[data-interior]').innerHTML='<canvas style="display:block;width:100%;height:300px;touch-action:none"></canvas>'+ '<p>전시 설명 자료</p>'.repeat(25);d.querySelector('[data-visual]').innerHTML='<p id="last">마지막 설명</p>';d.showModal();d.scrollTop=0;}''')
  d=page.locator('dialog'); assert d.evaluate('e=>e.scrollHeight>e.clientHeight'); assert d.evaluate('e=>getComputedStyle(e).overflowY')=='auto'
  c=page.locator('canvas');assert c.evaluate('e=>getComputedStyle(e).touchAction')=='pan-y'
  # Real wheel scrolling and touch swipe beginning on the canvas.
  c.scroll_into_view_if_needed(); r=c.bounding_box(); before=d.evaluate('e=>e.scrollTop');page.mouse.move(r['x']+r['width']/2,r['y']+min(r['height']/2,100));page.mouse.wheel(0,180);page.wait_for_timeout(200);assert d.evaluate('e=>e.scrollTop')>before
  c.scroll_into_view_if_needed();r=c.bounding_box();before=d.evaluate('e=>e.scrollTop'); x=r['x']+r['width']/2;y=min(r['y']+r['height']-15,h-35);end=max(r['y']+8,15);assert y>end+20
  session=page.context.new_cdp_session(page);session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});
  for i in range(1,9):session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y+(end-y)*i/8}]});page.wait_for_timeout(20)
  session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});page.wait_for_timeout(350);assert d.evaluate('e=>e.scrollTop')>before,(w,h,before,d.evaluate('e=>e.scrollTop'))
  page.locator('#last').scroll_into_view_if_needed(); assert page.locator('#last').evaluate('e=>{const r=e.getBoundingClientRect(),d=e.closest("dialog").getBoundingClientRect();return r.top>=d.top-1&&r.bottom<=d.bottom+1}')
  before=d.evaluate('e=>e.scrollTop');r=d.bounding_box();page.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2);page.mouse.wheel(0,-220);page.wait_for_timeout(200);assert d.evaluate('e=>e.scrollTop')<before
  print(w,h,'wheel + touch scroll OK');page.close()
 b.close()
