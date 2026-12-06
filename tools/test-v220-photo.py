from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
js=(root/'assets/js/summit-v220.js').read_text(); css=(root/'assets/css/summit-v220.css').read_text()
fixture=f'''<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}body{{margin:0}}</style><div id="world" style="position:relative;height:100dvh;background:#8dc7df"></div><script>{js}</script><script>
let paused=0,resumed=0,navigated=[],fail=false;window.guide=SummitV220.mount(document.querySelector('#world'),{{navigate:v=>navigated.push(v),capture:()=>{{if(fail)throw Error('mock failure');const c=document.createElement('canvas');c.width=960;c.height=540;const x=c.getContext('2d');x.fillStyle='#397eae';x.fillRect(0,0,960,540);x.fillStyle='#58a649';x.fillRect(0,350,960,190);return c;}},pause:()=>paused++,resume:()=>resumed++}});window.setSpot=(id,peak,near)=>guide.update({{id,active:true,available:true,peak,nearSpot:near,onTrail:true}});</script>'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']); page=b.new_page(accept_downloads=True); page.set_default_timeout(4000); errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(fixture.replace('<script>'+js, '<script>window.testStore={};Object.defineProperty(window,"localStorage",{value:{getItem:k=>testStore[k]||null,setItem:(k,v)=>testStore[k]=v}});</script><script>'+js))
 for w,h in [(320,640),(390,844),(844,390),(1280,800)]:
  page.set_viewport_size({'width':w,'height':h});page.evaluate('setSpot(0,false,false)');page.locator('[data-toggle]').click();assert page.locator('[data-photo]').is_disabled();page.locator('[data-climb]').click();assert page.evaluate('navigated.at(-1)') is True
  page.evaluate('setSpot(0,true,false)');page.locator('[data-near]').click();dlg=page.locator('#v220-photo');assert dlg.is_visible();rect=dlg.bounding_box();assert rect['x']>=0 and rect['y']>=0 and rect['x']+rect['width']<=w+1 and rect['y']+rect['height']<=h+1
  c=dlg.locator('canvas');framed=c.evaluate('(c)=>c.toDataURL()');dlg.locator('[data-frame]').click();assert c.evaluate('(c)=>c.toDataURL()')!=framed;assert page.evaluate('guide.count()')==0;dlg.locator('[data-close]').click();assert not dlg.is_visible();print(f'{w}x{h}: panel, navigation, photo preview, framing, close PASS')
 for i in range(6):
  page.evaluate(f'setSpot({i},false,true)');page.locator('[data-near]').click();assert page.evaluate('guide.count()')==i+1
  if i==5:
   with page.expect_download() as ev: page.locator('[data-save]').click()
   dl=ev.value;assert dl.suggested_filename.endswith('.png');assert Path(dl.path()).read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
  page.locator('#v220-photo [data-close]').click()
 page.evaluate('setSpot(5,false,true)');page.locator('[data-near]').click();assert page.evaluate('guide.count()')==6;page.locator('#v220-photo [data-close]').click();assert page.evaluate('paused===resumed');assert page.evaluate('JSON.parse(testStore["pr.summit.photo-passport.v220"])[5]>0');page.evaluate('guide.dispose();guide=SummitV220.mount(document.querySelector("#world"),{capture:()=>{throw Error("mock failure")}})');assert page.evaluate('guide.count()')==6
 page.evaluate('setSpot(1,false,true);fail=true');page.locator('[data-near]').click();assert not page.locator('#v220-photo').is_visible();assert '촬영 실패' in page.locator('[data-state]').inner_text();assert not errors,errors
 print('6/6 passport, duplicate prevention, storage adapter persistence, PNG download and capture failure PASS (mock screenshot)');b.close()
