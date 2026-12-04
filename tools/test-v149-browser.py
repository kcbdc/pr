from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':844})
 page.set_content('''<section id="plan"><nav aria-label="연구실 바로가기"><a href="#pn">계획</a><a href="#r134-model">모형</a><a href="#research-gt">실험</a><a href="#r134-results">기록</a><a href="#r142-sweep">조합</a></nav><div id="pn">계획</div><div class="research-gate"><h3>연구 수행 로드맵</h3></div><div class="research-gate"><h3 id="research-gt">실험</h3></div><div class="r148-shortcuts"></div><div class="research-gate"><h3 id="research-cost-title">비용</h3></div><div id="r134-model"><a href="#r142-sweep">가설</a></div><div id="r134-lab">추가</div><div id="r134-results"><section id="r142-sweep"><input value="92"></section></div></section>''')
 page.add_script_tag(path=str(root/'assets/js/research-navigation.js'))
 assert page.locator('#pn').is_visible() and not page.locator('#r142-sweep').is_visible()
 page.locator('nav a[href="#r134-model"]').click(); assert page.locator('#r134-model').is_visible()
 page.locator('#r134-model a').click(); assert page.locator('#r142-sweep').is_visible() and not page.locator('#r134-model').is_visible()
 page.locator('#r142-sweep input').fill('87');page.locator('nav a[href="#research-gt"]').click();assert page.locator('#research-cost-title').is_visible() and not page.locator('#r142-sweep').is_visible()
 page.locator('nav a[href="#r142-sweep"]').click();assert page.locator('#r142-sweep input').input_value()=='87'
 print('PASS isolated Chromium navigation, deep link, preserved input')
 b.close()
