from pathlib import Path
import re
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup
root=Path(__file__).resolve().parent.parent
html=(root/'index.html').read_text(); soup=BeautifulSoup(html,'html.parser'); world=soup.select_one('#world'); js=(root/'assets/js/village-3d.js').read_text()
css='\n'.join((root/'assets/css'/f'style-{i:02}.css').read_text() for i in range(1,24))+'\n'+(root/'assets/css/research-v146.css').read_text()+'\n'+(root/'assets/css/ui-v153.css').read_text()
coin=re.search(r"coinStudy.innerHTML='([^']*)'",js).group(1); mp=re.search(r"map.innerHTML='(<summary[^']*v133-map-status[^']*)'",js).group(1)
hud=str(world.select_one('.hud-top')); hero=str(world.select_one('.hero-bottom')); nav='<div id="v51-nav-group"><button id="back" class="bubble">마을 전체로</button><nav id="v48-explore"><button>자동탐색</button><button aria-pressed="true">직접탐색</button></nav></div>'
fixture=f'''<style>{css}</style><div id="world" class="overview" data-view="three"><canvas id="scene"></canvas>{hud}{hero}{nav}<details id="v133-map">{mp}</details><details id="v153-coin-study" hidden>{coin}</details><div id="map-panel"><button id="map-close">닫기</button></div></div><section id="plan"><div class="w"><h2>박사과정 연구 계획</h2><nav aria-label="연구실 바로가기">'''+''.join(f'<a href="#pn">{v}</a>' for v in ['연구계획','연구모형','실험','기록·분석','조합 분석','3D 연구마을'])+'''</nav><p class="lead">핵심 질문은 공공 지급결제입니다.</p></div></section>'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(320,640),(360,800),(390,844),(412,915),(768,1024),(1280,800),(844,390)]:
  page=b.new_page(viewport={'width':w,'height':h});page.set_content(fixture);page.add_script_tag(path=str(root/'assets/js/ui-v153.js'));page.add_script_tag(content="const $=id=>document.getElementById(id);"+js[js.index("var map=$('map-panel');"):js.index("function mapScaleX()")])
  navbox=page.locator('#plan nav').bounding_box();lead=page.locator('#plan .lead').bounding_box();assert navbox['y']+navbox['height']<=lead['y']+1,(w,'nav overlap')
  for mode in ['overview','walk']:
   page.evaluate("mode=>{document.querySelector('#world').className=mode;document.body.classList.toggle('immersive',mode==='walk');document.querySelector('#v153-coin-study').hidden=mode!=='walk';}",mode)
   page.wait_for_timeout(80)
   result=page.evaluate('''()=>{let els=[...document.querySelectorAll('#v153-dock #back,#v153-dock #v48-explore button,#v153-dock .counter,#v153-dock .top-actions button,#v153-dock .top-actions select,#v153-dock .v153-utilities>details>summary,#v153-full')].filter(e=>e.getClientRects().length);let r=els.map(e=>({name:e.id||e.textContent,box:e.getBoundingClientRect().toJSON()}));let world=document.querySelector('#world').getBoundingClientRect();return {outside:r.filter(e=>e.box.left<world.left-1||e.box.right>world.right+1),overlap:r.flatMap((a,i)=>r.slice(i+1).filter(b=>Math.min(a.box.right,b.box.right)-Math.max(a.box.left,b.box.left)>1&&Math.min(a.box.bottom,b.box.bottom)-Math.max(a.box.top,b.box.top)>1).map(b=>[a.name,b.name]))};}''');assert not result['outside'] and not result['overlap'],(w,mode,result)
   if mode=='walk':
    page.locator('#v153-coin-study > summary').click();assert page.locator('#v153-coin-study .v153-panel').is_visible();assert page.locator('#v153-coin-study .v153-panel summary').first.evaluate('(e)=>getComputedStyle(e).color')=='rgb(22, 54, 71)'
    page.locator('#map-toggle').click();page.wait_for_timeout(50);assert not page.locator('#v153-coin-study .v153-panel').is_visible();assert page.locator('#v133-map .v153-panel').is_visible();assert not page.locator('#v133-map > summary').is_visible();assert page.locator('#map-toggle').get_attribute('aria-expanded')=='true';page.locator('#map-toggle').click();assert not page.locator('#v133-map .v153-panel').is_visible()
  page.evaluate("document.querySelector('#world').className='overview';document.body.classList.remove('immersive')");page.locator('#map-start').click();assert page.locator('#map-panel').evaluate("e=>e.classList.contains('open')");assert page.locator("#weather,#v153-perf,#v153-full,[aria-label='그래픽 품질'],[aria-label='현지 시간 연동']").count()==0
  page.close();print('PASS',w,h,flush=True)
 b.close()
