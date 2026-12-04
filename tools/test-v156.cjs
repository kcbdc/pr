const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const js=fs.readFileSync(path.join(root,'assets/js/village-3d.js'),'utf8');
const ui07=fs.readFileSync(path.join(root,'assets/js/ui-07.js'),'utf8');
const index=fs.readFileSync(path.join(root,'index.html'),'utf8');

assert(js.includes('MONEY HERITAGE'), '화폐 역사관 premium kicker missing');
assert(js.includes('MINT & SECURITY'), '제조·보안관 premium kicker missing');
assert(js.includes('FUTURE FINANCE'), '미래 금융관 premium kicker missing');
assert(js.includes('AI DECISION LAB'), 'AI 연구관 premium kicker missing');
assert(js.includes('v156-exhibit-prompt'), 'premium exhibit prompt style missing');
assert(js.includes('실내 전시 미리보기'), 'interior preview section missing');
assert(js.includes('Premium Futuristic'), 'premium futuristic highlight missing');
assert(ui07.includes('assets/js/village-3d.js?v=156'), 'ui-07 cache bust not updated');
assert(index.includes('./assets/js/ui-07.js?v=156'), 'index cache bust not updated');
console.log('V156 checks passed');
