from pathlib import Path
root=Path(__file__).resolve().parents[1]
js=(root/'assets/js/interior-v138.js').read_text()
css=(root/'assets/css/exhibit-v185.css').read_text()
idx=(root/'index.html').read_text()
assert 'scene.background=new T.Color(0xe3d7c8)' in js
assert 'renderer.toneMappingExposure=.84' in js
assert 'const schemes=[{floor:0x9d7958' in js
assert 'const coatColor=index===0?0x8e7457' in js
assert 'V202: reference-inspired natural museum tone' in css
assert 'interior-v138.js?v=202' in idx
assert 'exhibit-v185.css?v=202' in idx
print('V202 exhibit checks passed')
