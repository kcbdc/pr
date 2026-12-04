from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(__file__).resolve().parent.parent
s=(p/'index.html').read_text();s=s[s.index('<section id="plan">'):s.index('<section id="record">')]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);c=b.new_context(accept_downloads=True,viewport={'width':390,'height':844});page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 for n in ['134','136','137','138','139']:
  s=s.replace(f'<script src="./assets/js/research-v{n}.js?v=144"></script>','<script>'+(p/f'assets/js/research-v{n}.js').read_text()+'</script>')
 s=s.replace('<script src="./assets/js/research-v140.js?v=144"></script>','')
 page.set_content('<meta charset=utf-8><script>var store={};Object.defineProperty(window,"localStorage",{value:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v}}});</script>'+s)
 page.evaluate("""async src=>{const u=URL.createObjectURL(new Blob([src],{type:'application/javascript'}));await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=u;s.onload=resolve;s.onerror=reject;document.head.append(s);});}""",(p/'assets/js/research-v140.js').read_text());panel=page.locator('#r142-sweep');panel.wait_for()
 panel.locator('[data-var]').select_option('q');panel.locator('[data-second]').select_option('d');panel.locator('[data-third]').select_option('s');panel.locator('[data-fourth]').select_option('m');panel.locator('[data-step]').select_option('5');panel.locator('[data-run]').click();page.wait_for_function("document.querySelector('#r142-sweep [role=status]').textContent.includes('101871개 조건')",timeout=15000)
 panel.locator('[data-save-condition]').click();panel.locator('[data-step]').select_option('20');panel.locator('[data-run]').click();page.wait_for_function("document.querySelector('#r142-sweep [role=status]').textContent.includes('864개 조건')",timeout=15000);panel.locator('[data-save-condition]').click();assert panel.locator('[data-presets] option').count()==2
 panel.locator('[data-presets]').select_option('0');panel.locator('[data-load-condition]').click();page.wait_for_function("document.querySelector('#r142-sweep [role=status]').textContent.includes('101871개 조건')",timeout=15000)
 with page.expect_download() as dl:panel.locator('[data-export]').click()
 assert len(Path(dl.value.path()).read_text().splitlines())==101872
 with page.expect_download() as dl:panel.locator('[data-report]').click()
 assert 'V144' in Path(dl.value.path()).read_text()
 assert not errors,errors;print('PASS worker, presets, CSV, report');b.close()
