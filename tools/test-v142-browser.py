from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(__file__).resolve().parent.parent; s=(p/'index.html').read_text(); s=s[s.index('<section id="plan">'):s.index('<section id="record">')]
for n in ['134','136','137','138','139','140']:s=s.replace(f'<script src="./assets/js/research-v{n}.js?v=142"></script>','<script>'+(p/f'assets/js/research-v{n}.js').read_text()+'</script>')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); c=b.new_context(accept_downloads=True,viewport={'width':390,'height':844}); page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e))); page.set_content('<meta charset=utf-8><script>var store={};Object.defineProperty(window,"localStorage",{value:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v}}});</script>'+s);panel=page.locator('section').filter(has=page.get_by_role('heading',name='실험 조건 일괄 시뮬레이션',exact=True)).last
 panel.locator('[data-var]').select_option('q');panel.locator('[data-second]').select_option('m');panel.locator('[data-step]').select_option('5');panel.locator('[data-run]').click();assert panel.locator('[data-results] tbody tr').count()==231;page.locator('#research-required').check();panel.locator('[data-run]').click();assert '자동 처리 모형 조건 0개' in panel.locator('[role=status]').inner_text();
 with page.expect_download() as dl:panel.locator('[data-export]').click()
 assert len(Path(dl.value.path()).read_text().splitlines())==232
 with page.expect_download() as dl:panel.locator('[data-report]').click()
 assert 'V142' in Path(dl.value.path()).read_text();panel.locator('[data-second]').select_option('q');panel.locator('[data-run]').click();assert panel.locator('[data-export]').is_disabled();page.locator('#research-save').evaluate('(e)=>e.click()');assert page.evaluate('JSON.parse(localStorage.getItem("pr-research-v134")).length')==1;panel.locator('[data-var]').select_option('d');panel.locator('[data-second]').select_option('s');panel.locator('[data-third]').select_option('m');panel.locator('[data-run]').click();assert panel.locator('[data-results] tbody tr').count()==500;assert panel.locator('[data-heat] td').count()==441;assert '9261개 조건' in panel.locator('[role=status]').inner_text();
 with page.expect_download() as dl:panel.locator('[data-export]').click()
 assert len(Path(dl.value.path()).read_text().splitlines())==9262
 assert page.evaluate('JSON.parse(localStorage.getItem("pr-research-v134")).length')==1;assert not errors,errors;print('PASS Chromium: 231 rows, mandatory approval, CSV, report, duplicate variable rejection, mock storage, 9261 rows, heatmap, 390px');b.close()
