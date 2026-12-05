from pathlib import Path
import re
r=Path(__file__).resolve().parents[1]
s=(r/'assets/js/interior-v138.js').read_text();css=(r/'assets/css/exhibit-v185.css').read_text();idx=(r/'index.html').read_text()
assert 'renderer.toneMappingExposure=lighting.exposure' in s
assert 'map:floorTex' in s and 'bumpMap:stone' not in s
assert 'Number(T.REVISION)<152' in s
assert 'interior-v138.js?v=203' in idx and 'exhibit-v185.css?v=203' in idx
def lum(h):
 c=[int(h[i:i+2],16)/255 for i in (1,3,5)];return sum(w*(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x,w in zip(c,[.2126,.7152,.0722]))
colors=re.findall(r'v185-simple\[data-gallery="[0-3]"\]\{--gallery-ink:(#[0-9a-f]{6})',css)
assert len(colors)==4 and len(set(colors))==4
for c in colors:
 ratio=1.05/(lum(c)+.05);assert ratio>=4.5;print(c,round(ratio,2))
print('V203 palette and cache checks passed')
