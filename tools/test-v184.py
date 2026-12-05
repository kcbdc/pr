from pathlib import Path
import json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
html=(root/'assets/coinland-arcade.html').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.375,has_touch=True,is_mobile=True)
 def route(r):
  path=r.request.url.split('/assets/',1)[-1].split('?')[0]
  f=root/'assets'/path
  if f.is_file():r.fulfill(path=str(f))
  else:r.abort()
 ctx.route('https://arcade.test/assets/**',route);ctx.route('https://fonts.googleapis.com/**',lambda r:r.abort())
 page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def load(storage=None,game=None):
  # Navigation is blocked in this environment; use real Chromium DOM with a storage shim.
  init=json.dumps(storage or {})
  shim='<base href="https://arcade.test/assets/"><script>const data184='+init+';Object.defineProperty(window,"localStorage",{value:{getItem:k=>Object.hasOwn(data184,k)?data184[k]:null,setItem:(k,v)=>data184[k]=String(v),clear:()=>Object.keys(data184).forEach(k=>delete data184[k])}});</script>'
  content=html.replace('<head>','<head>'+shim)
  if game is not None:content=content.replace('new URLSearchParams(location.search)','new URLSearchParams("?game='+str(game)+'")')
  page.set_content(content,wait_until='domcontentloaded')
 # Each fresh document must have a fresh JS global scope.
 def reload_with(storage=None,game=None):
  global page
  page.close();page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));load(storage,game)
 load();page.evaluate('mute=true')
 assert page.evaluate('cv.width===495&&cv.height===660')
 result=page.evaluate('''()=>{let seed=57;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);let next=null,clock=performance.now(),serial=0;window.requestAnimationFrame=f=>{next=f;return ++serial};window.cancelAnimationFrame=()=>{next=null};let runs=[];for(let i=0;i<12;i++){for(let mode of ['normal','expert']){cur=i;open184(i);$('#mode183').value=mode;$('#go').click();let j=0;for(;j<7200&&cb;j++){if(i===0)P.x=j%120<60?0:360;if(j%18===0&&tapF)tapF(P.x,P.y);if(!cb)break;const f=next;if(!f)throw Error('no RAF '+i);next=null;clock+=1000/60;f(clock);if(pt.length>240||fl.length>80)throw Error('effects limit');}if(cb||!$('#rt'))throw Error('no end '+i);runs.push([i,mode,j,$('#ms').textContent.includes('점수')]);$('#rt').click();if(!cb)throw Error('restart');close184();if(cb||tapF||next||pt.length||fl.length||voices184.size||tones183.length)throw Error('cleanup');}}return runs}''')
 print('24 complete runs, restart, cleanup:',result,flush=True);assert len(result)==24 and all(x[3] for x in result)
 saved=page.evaluate('JSON.parse(localStorage.getItem("coinland2"))');prog=page.evaluate('JSON.parse(localStorage.getItem(key183))');assert len(prog['completed'])==12 and saved['w']>=100
 storage=page.evaluate('({...data184})');reload_with(storage);assert page.evaluate('Object.keys(progress183.completed).length===12');assert page.evaluate('W$')==saved['w']
 # actual touch and pause, escape, no stuck modal
 page.locator('.c').first.tap();page.locator('#go').tap();page.locator('#cv').tap(position={'x':70,'y':150});page.locator('#ps').tap();assert page.locator('#pause175').is_visible();page.locator('#resume175').tap();assert not page.locator('#pause175').is_visible();page.keyboard.press('Escape');assert not page.locator('#ov').is_visible();assert page.evaluate('!$(".wrap").inert&&!cb&&!tapF')
 # Sequential cross-tab state reconciliation, not atomic concurrent writes.
 page.evaluate('localStorage.setItem("coinland2",JSON.stringify({w:1234,b:{0:3},h:{0:90}}));mergeWallet184()');assert page.evaluate('W$===1234&&best[0]===3&&hi[0]>=90')
 page.evaluate('localStorage.setItem("coinland2","{broken");localStorage.setItem(key183,"null")');reload_with(page.evaluate('({...data184})'));assert page.locator('.c').count()==12
 reload_with(game=11);assert page.locator('#ov').is_visible() and '범퍼' in page.locator('#tt').inner_text();page.keyboard.press('Escape');reload_with(game=999);assert not page.locator('#ov').is_visible()
 assert not errors,errors;print('fractional DPR, touch, pause, Escape, persistence, corrupt storage, deep links passed',flush=True);b.close()
