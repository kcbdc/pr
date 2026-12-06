from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
js=(root/'assets/js/gameland-v217.js').read_text().replace("new URL('../gameland/arcade-world-v26.html',document.currentScript.src)","new URL('https://example.invalid/assets/gameland/arcade-world-v26.html')")
room=(root/'assets/js/gameland-room-v218.js').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page();page.set_default_timeout(4000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(f'<div id="world"></div><script>{room}</script><script>{js}</script><script>window.p=0;window.r=0;window.game=GameLandV217.mount(document.querySelector("#world"),()=>p++,()=>r++);</script>')
 for i in range(4):
  page.evaluate(f'game.open({i});document.querySelector("[data-exit]").click();game.open({i})');page.wait_for_timeout(120)
  assert page.evaluate('game.isOpen()');assert page.locator('.v218-room-canvas').count()==1;assert page.locator('[data-game]').count()==[2,2,1,3][i]
  page.evaluate('document.querySelector("[data-exit]").click()');assert not page.evaluate('game.isOpen()')
 assert page.evaluate('p===r');assert not errors,errors;print('4 halls: same-task close/reopen, delayed close event guard, room and pause/resume balance PASS');b.close()
