"""Run real project HTML and assets in Chromium, via intercepted HTTP origin.
No external requests or API writes. Optional strict local Three.js check.
"""
import argparse, json, mimetypes, os, shutil
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
args=argparse.ArgumentParser(); args.add_argument('--require-webgl',action='store_true'); opts=args.parse_args()
origin='http://pr-v151.test'; errors=[]; missing=[]; external=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or p.chromium.executable_path,args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':390,'height':844})
    def serve(route):
        u=urlsplit(route.request.url)
        if u.netloc!='pr-v151.test':
            external.append(u.netloc); return route.abort()
        f=(root/unquote(u.path).lstrip('/')).resolve()
        if u.path=='/': f=root/'index.html'
        if route.request.method!='GET' or not f.is_relative_to(root) or not f.is_file():
            missing.append(u.path); return route.fulfill(status=404,body='Not available in static test')
        route.fulfill(path=str(f),content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
    page.route('**/*',serve); page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin+'/',wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function("typeof window.startVillage3D === 'function'",timeout=15000)
    page.evaluate('window.startVillage3D()')
    page.wait_for_function("window.__pr137Loader && ['loaded','fallback'].includes(window.__pr137Loader.scene)",timeout=90000)
    assert page.locator('#plan').count()==1
    page.wait_for_timeout(1000)
    info=page.evaluate('''()=>({title:document.title,loader:window.__pr137Loader,three:window.THREE?.REVISION||null,ready:window.__pr138WorldReady===true,menus:document.querySelectorAll('#plan nav a').length,webgl:typeof window.stage4Diagnostics==='function'?window.stage4Diagnostics():null})''')
    if info['ready']:
        info['routes']=page.evaluate('window.v140RouteDiagnostics()'); assert len(info['routes'])==30 and all(r['ok'] for r in info['routes'])
        info['layout']=page.evaluate('window.v139LayoutDiagnostics()')
    else:
        assert page.locator('#pr149-retry').count()==1
    print(json.dumps({'site':info,'pageErrors':errors,'missingPaths':sorted(set(missing)),'blockedExternalHosts':sorted(set(external))},ensure_ascii=False,indent=2))
    browser.close()
    if errors: raise SystemExit(1)
    if opts.require_webgl and not info['ready']: raise SystemExit(2)
