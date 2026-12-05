from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
html=(root/'assets/coinland-arcade.html').read_text().replace('<head>','<head><base href="https://arcade.test/assets/">')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.route('https://fonts.googleapis.com/**',lambda r:r.abort());page.route('https://arcade.test/assets/arcade-v183.js*',lambda r:r.fulfill(path=str(root/'assets/arcade-v183.js'),content_type='application/javascript'));page.route('https://arcade.test/assets/arcade-art/**',lambda r:r.fulfill(path=str(root/'assets/arcade-art'/r.request.url.split('/')[-1].split('?')[0]),content_type='image/webp'))
 page.set_content(html,wait_until='domcontentloaded');page.evaluate('mute=true')
 result=page.evaluate('''()=>{let seed=123;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);const out=[];for(let i=0;i<12;i++){cur=i;tapF=null;P={x:180,y:400};pt=[];fl=[];let result=null;const f=G[i][5]((s,th)=>{if(result===null)result={s,th}});for(let j=0;j<2400&&result===null;j++){time183+=1/60;if(i===0)P.x=j%120<60?0:360;if(j%18===0&&tapF)tapF(P.x,P.y);f(1/60);fx(1/60)}out.push({i,result});}return out}''')
 print(result);assert all(x['result'] is not None for x in result),result
 print(page.evaluate('''()=>{progress183={completed:{},challenge:{},expert:{}};record183(0,40,[10,20,30]);record183(0,40,[10,20,30]);record183(1,0,[10,20,30]);upd();return {count:Object.keys(progress183.completed).length,master:Object.keys(progress183.challenge).length,text:document.querySelector('#progress183').textContent}}'''))
 assert page.evaluate('Object.keys(progress183.completed).length===2&&Object.keys(progress183.challenge).length===1');assert not errors,errors
 b.close()
