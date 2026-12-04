from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=b.new_page(); seen=[]; errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
        u=r.request.url
        if u=='https://v147.test/':
            r.fulfill(content_type='text/html',body='<script src="/assets/js/ui-04.js"></script>');return
        f=root/u.removeprefix('https://v147.test/')
        if f.is_file():
            seen.append(f.name);r.fulfill(content_type='application/javascript',body=f.read_bytes());return
        r.abort()
    page.route('https://v147.test/**',route)
    page.goto('https://v147.test/',timeout=15000)
    assert seen==['ui-04.js'],seen
    result=page.evaluate('''async()=>{const a=loadVillageModels(),b=loadVillageModels();const x=await a,y=await b;return {same:a===b&&x===y,n:Object.keys(x).length,cache:(await loadVillageModels())===x};}''')
    assert result=={'same':True,'n':39,'cache':True},result
    assert len(seen)==6,seen
    assert not errors,errors
    print('PASS Chromium intercepted HTTP loader: 5 packs, 39 models, shared cache')
    b.close()
