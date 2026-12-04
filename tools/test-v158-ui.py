from pathlib import Path
from playwright.sync_api import sync_playwright
from base64 import b64encode
root=Path(__file__).resolve().parent.parent
css='\n'.join((root/x).read_text() for x in ['assets/css/style-20.css','assets/css/ui-v153.css','assets/css/coinland-v158.css'])
img=b64encode((root/'assets/images/57d1dc4cb1775580.webp').read_bytes()).decode()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(320,640),(390,844),(768,1024),(1280,800),(844,390)]:
  page=b.new_page(viewport={'width':w,'height':h})
  page.set_content(f'<style>{css}</style><button id="toTopChar" class="show"><img src="data:image/webp;base64,{img}"></button><div id="world" style="position:relative;height:100vh"><div id="v136-exhibits"><div class="v158-emblem">✧</div><strong>화폐 역사관</strong><button>전시관 입장</button></div></div>')
  page.locator('#toTopChar img').evaluate('(i)=>i.decode()')
  r=page.locator('#toTopChar').evaluate('e=>({radius:getComputedStyle(e).borderRadius,bg:getComputedStyle(e).backgroundColor,overflow:getComputedStyle(e).overflow})')
  d=page.locator('#toTopChar img').evaluate('i=>({w:i.getBoundingClientRect().width,h:i.getBoundingClientRect().height,nw:i.naturalWidth,nh:i.naturalHeight})')
  assert abs(d['h']/d['w']-d['nh']/d['nw'])<.03,(w,d)
  assert r['radius']=='0px' and r['bg']=='rgba(0, 0, 0, 0)' and r['overflow']=='visible',r
  print(w,h,'original aspect ratio OK',round(d['w'],1),round(d['h'],1));page.close()
 b.close()
