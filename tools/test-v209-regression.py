from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
mock='''class Vec{set(...v){this.v=v;return this}};class Obj{constructor(){this.children=[];this.position=new Vec;this.rotation={x:0,y:0,z:0};this.scale=new Vec;this.userData={}}add(...o){this.children.push(...o)}traverse(f){f(this);this.children.forEach(o=>o.traverse?.(f))}dispose(){}};class Mesh extends Obj{constructor(g,m){super();this.geometry=g;this.material=m}};class Light extends Obj{constructor(){super();this.target=new Obj}};class Mat extends Obj{constructor(a){super();Object.assign(this,a)}};class Camera extends Obj{updateProjectionMatrix(){}lookAt(){}};class Renderer{constructor(){this.domElement=document.createElement('canvas')}setPixelRatio(){}setSize(){}render(scene){window.renders++;let n=0;scene.traverse(o=>{if(o.geometry)n++});window.meshCount=n}dispose(){window.disposals++}forceContextLoss(){}};window.renders=0;window.disposals=0;const T={WebGLRenderer:Renderer,Scene:Obj,Color:Obj,PerspectiveCamera:Camera,HemisphereLight:Light,DirectionalLight:Light,AmbientLight:Light,SpotLight:Light,Mesh,Group:Obj,Sprite:Mesh,MeshStandardMaterial:Mat,MeshBasicMaterial:Mat,SpriteMaterial:Mat,CanvasTexture:Obj,Raycaster:class{setFromCamera(){}intersectObjects(){return[]}},Vector2:Vec};for(const name of ['BoxGeometry','TorusGeometry','CylinderGeometry','SphereGeometry','PlaneGeometry'])T[name]=class extends Obj{};class Shape{constructor(){this.holes=[]}absarc(){}moveTo(){}lineTo(){}closePath(){}};T.Shape=Shape;T.Path=Shape;T.ExtrudeGeometry=class extends Obj{};T.CubeTexture=class extends Obj{};window.THREE=T;''' 
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(320,640),(390,844),(844,390),(1280,800)]:
  page=b.new_page(viewport={'width':w,'height':h});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content('<dialog id="v136-exhibit-dialog" style="width:90vw;max-height:90vh;overflow:auto;box-sizing:border-box;padding:0"><div class="v156-ex-shell"><section class="v156-ex-hero"><h2>전시관</h2><div class="v156-ex-actions"><button data-close>나가기</button></div></section><div class="v156-ex-body"><div class="v156-ex-media">old</div><div class="v156-ex-summary"><div data-chips>old</div><div data-highlights>old</div><div id="host" data-interior></div></div></div></div></dialog>')
  for name in ['163','165','166','167','168','174','185']:page.add_style_tag(content=(root/f'assets/css/exhibit-v{name}.css').read_text())
  page.add_style_tag(content=(root/'assets/css/coinland-v158.css').read_text())
  page.evaluate("window.testStorage={getItem(){return this.raw||null},setItem(k,v){this.raw=v}};Object.defineProperty(window,'localStorage',{value:window.testStorage});")
  page.add_script_tag(content=mock)
  for name in ['interior-v138','exhibit-v163','exhibit-v166-fx','exhibit-v167-progress','exhibit-v165','exhibit-v188','exhibit-v185']:
   page.add_script_tag(content=(root/f'assets/js/{name}.js').read_text().replace('document.currentScript.src',f"'https://example.invalid/assets/js/{name}.js'"))
  for i in range(4):
   page.evaluate('(i)=>{const d=document.querySelector("dialog");if(!d.open)d.showModal();window.pr138Interior.open(document.querySelector("#host"),i)}',i)
   assert page.locator('.v185-room canvas').is_visible(),page.locator('.v185-room').inner_text()
   page.wait_for_function('window.meshCount > 100')
   assert page.evaluate('''()=>{const d=document.querySelector('dialog');return [...d.querySelectorAll('button')].filter(b=>b.getClientRects().length).every(b=>{const c=getComputedStyle(b);return c.color!==c.backgroundColor&&c.opacity==='1'})}''')
   assert not page.locator('.v165-game').is_visible()
   assert not page.locator('.v156-ex-media').is_visible()
   assert page.locator('.v185-topics button').count()==3
   assert not page.locator('.v185-advanced .v158-interior-controls').is_visible()
   assert not page.locator('.v167-progress').is_visible()
   page.locator('.v185-topics button').nth(1).click();assert page.locator('.v185-topics button').nth(1).get_attribute('aria-pressed')=='true'
   page.locator('.v189-demo').click();assert '1/3 체험' in page.locator('.v185-description').inner_text();page.locator('.v185-topics button').nth(2).click();page.locator('.v189-demo').click();assert '2/3 체험' in page.locator('.v185-description').inner_text();page.locator('.v185-room-actions button').filter(has_text='안내원 만나기').click();assert '전시물 세 가지' in page.locator('.v185-description').inner_text();page.locator('.v185-records summary').click();assert page.locator('.v167-progress').is_visible();page.locator('.v185-records summary').click()
   page.locator('.v195-extras summary').click()
   page.get_by_role('button',name='자동 카메라 투어',exact=True).click();assert '갤러리 투어' in page.locator('.v185-description').inner_text()
   page.get_by_role('button',name='투어 중지',exact=True).click()
   page.get_by_role('button',name='가까운 보물 조사',exact=True).click();assert '먼저' in page.locator('.v185-description').inner_text()
   page.get_by_role('button',name='숨은 메달 단서',exact=True).click()
   page.get_by_role('button',name='가까운 보물 조사',exact=True).click();assert '숨은 보물 발견' in page.locator('.v185-description').inner_text()
   assert page.get_by_role('button',name='메달 발견 완료',exact=True).is_disabled()
   page.locator('.v195-extras summary').click()
   page.locator('.v185-primary').click();assert page.locator('.v165-game').is_visible();assert not page.locator('.v185-room').is_visible()
   def click(label):page.locator('.v165-game button').filter(has_text=label).first.click()
   def finish():
    if i==0:
     for label in ['조개 화폐','상평통보','은행권']:click(label)
    elif i==1:
     click('꽃');page.locator('.v188-game input[type=range]').evaluate('(el)=>{el.value=70;el.dispatchEvent(new Event("input",{bubbles:true}))}')
     click('압인하기')
     with page.expect_download() as dl: click('기념주화 이미지 저장')
     assert dl.value.suggested_filename=='coinland-souvenir.png'
     from PIL import Image
     with Image.open(dl.value.path()) as img: assert img.size==(1024,1024)
     for label in ['숨은 그림','홀로그램','미세문자']:click(label)
    elif i==2:
     for label in ['거래 검증','자금 이전','결과 확인']:click(label)
    else:
     for label in ['누락 확인','중복 확인','사람 검토 요청']:click(label)
   finish();assert '최초 완료' in page.locator('.v165-game [role=status]').inner_text()
   click('다시 도전');finish();assert '이미 보상 획득' in page.locator('.v165-game [role=status]').inner_text()
   assert page.evaluate('JSON.parse(window.testStorage.raw).done.filter(Boolean).length')==i+1
   page.locator('.v185-back').click();assert page.locator('.v185-room canvas').is_visible()
   assert page.evaluate('document.querySelector("dialog").scrollWidth <= document.querySelector("dialog").clientWidth+1')
   page.evaluate('window.pr138Interior.close()');assert page.locator('.v185-hall').count()==0
  page.evaluate('window.pr138Interior.open(document.querySelector("#host"),0);document.querySelector(".v185-room canvas").dispatchEvent(new Event("webglcontextlost",{cancelable:true}))');assert page.locator('.v185-fallback').is_visible();page.evaluate('window.pr138Interior.close()');assert page.locator('.v185-hall').count()==0
  page.evaluate('window.THREE=null;window.pr138Interior.open(document.querySelector("#host"),0)');assert page.locator('.v185-fallback').is_visible();page.locator('.v185-topics button').nth(2).click();assert '은행권' in page.locator('.v185-description').inner_text();page.locator('.v185-primary').click();assert page.locator('.v165-game').is_visible();page.evaluate('window.pr138Interior.close()');assert page.locator('.v185-hall').count()==0
  assert not errors,errors
  print(f'{w}x{h}: 4 halls, 3D mock (including extrusion and environment branches), topics, mission, records, fallback, close passed');page.close()
 b.close()
