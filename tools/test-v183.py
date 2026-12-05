from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
html=(root/'assets/coinland-arcade.html').read_text().replace('<head>','<head><base href="https://arcade.test/assets/">')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(320,640),(390,844),(844,390),(1280,800)]:
  page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=2); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.route('https://fonts.googleapis.com/**',lambda r:r.abort())
  page.route("https://arcade.test/assets/arcade-v183.js*",lambda r:r.fulfill(path=str(root/"assets/arcade-v183.js"),content_type="application/javascript"))
  page.route('https://arcade.test/assets/arcade-art/**',lambda r:r.fulfill(path=str(root/'assets/arcade-art'/r.request.url.split('/')[-1].split('?')[0]),content_type='image/webp'))
  page.set_content(html,wait_until='domcontentloaded');assert page.evaluate("Arcade183.frames===8");assert page.locator('.c').count()==12;assert not page.locator('#ov').is_visible()
  for i in range(12):
   page.locator('.c').nth(i).scroll_into_view_if_needed();page.wait_for_function('(i)=>document.querySelectorAll(".ic img")[i]?.naturalWidth===1200',arg=i);page.locator('.c').nth(i).click();page.wait_for_function('document.querySelector(".art176-intro")?.naturalWidth===1200');page.locator('#go').click();page.wait_for_timeout(100)
   assert page.evaluate('cv.width===720&&cv.height===960')
   rect=page.locator('#cv').bounding_box();assert abs(rect['width']/rect['height']-.75)<.02
   page.locator('#ps').click();assert page.locator('#pause175').is_visible();page.locator('#resume175').click();assert not page.locator('#pause175').is_visible()
   page.locator('#cl').click();assert not page.locator('#ov').is_visible();assert page.evaluate('cb===null&&tapF===null')
  assert not errors,errors
  print(w,h,'12 game starts/pause/resume/close passed',flush=True);page.close()
 b.close()
