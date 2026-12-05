from pathlib import Path
root=Path(__file__).resolve().parents[1]
js=(root/'assets/js/interior-v138.js').read_text()
css=(root/'assets/css/exhibit-v185.css').read_text()
index=(root/'index.html').read_text()
assert 'scene.background=new T.Color(0xe9f0f5)' in js
assert 'renderer.toneMappingExposure=simple?1.36:1.42' in js
assert 'const ambient=new T.AmbientLight' in js
assert 'const coatColor=' in js
assert 'const tablet=block' in js
assert 'V187: brighter premium gallery' in css
assert 'interior-v138.js?v=187' in index
assert 'exhibit-v185.css?v=187' in index
print('V187 checks passed')
