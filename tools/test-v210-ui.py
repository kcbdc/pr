from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
css=(root/'assets/css/daily-info-npc.css').read_text()
s=(root/'assets/js/daily-info-npc.js').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(320,640),(390,844),(844,390),(1280,800)]:
  page=b.new_page(viewport={'width':w,'height':h});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content('<div id="world" style="width:100vw;height:100vh"><div id="v92-talk"><strong>마을 주민 5</strong><p></p><div></div></div></div>')
  page.add_style_tag(content=css);page.evaluate('window.fetch=async()=>({ok:true,json:async()=>({}),text:async()=>""})');page.add_script_tag(content=s)
  page.wait_for_selector('.v112-page-count')
  for i in range(11):
   page.locator('[data-carousel=next]').click(force=True)
   assert page.locator('#v92-talk').evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
  page.evaluate('''()=>{const d=document.querySelector('#v111-chat-dock');d.hidden=false;const l=d.querySelector('.v111-chat-log');l.innerHTML='<div class="v111-chat-msg user">오늘 세종 날씨 알려줘</div><div class="v111-chat-msg assistant">날씨 안내원 하늘이가 세종·대전·오송의 최신 날씨를 확인하고 있어요. 아래 정보창에서 지역별 기온과 강수확률을 확인해 주세요.</div>'}''')
  result=page.evaluate('''()=>{const d=document.querySelector('#v111-chat-dock'),r=s=>d.querySelector(s).getBoundingClientRect(),m=d.querySelector('.v111-chat-msg.assistant'),cs=getComputedStyle(m);return {display:getComputedStyle(d).display,logForm:r('.v111-chat-form').top-r('.v111-chat-log').bottom,formHints:r('.v111-chat-hints').top-r('.v111-chat-form').bottom,line:parseFloat(cs.lineHeight)/parseFloat(cs.fontSize),padding:parseFloat(cs.paddingTop),hint:r('.v111-chat-hints button').height,field:r('input').height,overflow:d.scrollWidth>d.clientWidth+2}}''')
  assert result['display']=='grid' and result['logForm']>=12 and result['formHints']>=12 and result['line']>=1.7 and result['padding']>=11 and result['hint']>=40 and result['field']>=46 and not result['overflow'],result
  style=page.locator('#v92-talk').evaluate('e=>({bg:getComputedStyle(e).backgroundColor,opacity:getComputedStyle(e).opacity,filter:getComputedStyle(e).backdropFilter})')
  assert style=={'bg':'rgb(255, 255, 255)','opacity':'1','filter':'none'},style
  assert not errors,errors
  print(w,h,result);page.close()
 b.close()
