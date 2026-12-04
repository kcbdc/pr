from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import re
root=Path(__file__).resolve().parent.parent
soup=BeautifulSoup((root/'index.html').read_text(),'html.parser')
plan=soup.select_one('#plan'); scripts=[]
for s in plan.select('script'):
 scripts.append((root/s['src'].split('?')[0]).read_text() if s.has_attr('src') else s.string or '');s.decompose()
scripts.append((root/'assets/js/research-navigation.js').read_text())
css='\n'.join((root/link['href'].split('?')[0]).read_text() for link in soup.select('link[rel=stylesheet]') if link['href'].startswith('./') and (root/link['href'].split('?')[0]).exists())
pn=re.search(r"E\('pn'\)\.innerHTML=.*?\.join\(''\);",(root/'assets/js/ui-02.js').read_text()).group(0)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(320,640),(360,800),(390,844),(412,915),(768,1024),(1280,800),(844,390)]:
  page=b.new_page(viewport={'width':w,'height':h});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content('<style>'+css+'</style>'+str(plan));page.add_script_tag(content='const E=i=>document.getElementById(i);'+pn)
  for js in scripts:page.add_script_tag(content=js)
  nav=page.locator('#plan nav[aria-label="연구실 바로가기"]');assert nav.locator('a').all_text_contents()==['연구계획','연구모형','실험']
  assert page.locator('#pn').is_visible() and not page.locator('#r134-results').is_visible() and not page.locator('#r142-sweep').is_visible()
  for key in ['r134-model','research-gt']:
   nav.locator(f'a[href="#{key}"]').click();assert page.locator('#'+key).is_visible()
   assert not page.locator('#pn').is_visible();assert not page.locator('#r134-results').is_visible()
   bad=page.evaluate('''()=>{const n=document.querySelector('#plan nav[aria-label="연구실 바로가기"]');const nr=n.getBoundingClientRect();const es=[...document.querySelectorAll('#plan .research-gate a,#plan .research-gate button,#plan .r148-shortcuts a,#plan nav a')].filter(e=>e.getClientRects().length);return es.filter(e=>{const r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||r.height<40||(!n.contains(e)&&r.top<nr.bottom-1)}).map(e=>e.textContent)}''');assert not bad,(w,key,bad)
  page.locator('#research-q').fill('87');nav.locator('a[href="#pn"]').click();nav.locator('a[href="#research-gt"]').click();assert page.locator('#research-q').input_value()=='87'
  assert not errors,errors
  print('PASS',w,h,flush=True);page.close()
 b.close()
