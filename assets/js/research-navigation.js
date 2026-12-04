(function(){'use strict';
const plan=document.getElementById('plan'),nav=plan&&plan.querySelector('nav[aria-label="연구실 바로가기"]');if(!nav)return;
const find=id=>document.getElementById(id),gate=id=>find(id)?.closest('.research-gate');
const groups={pn:[find('pn'),...Array.from(plan.querySelectorAll('.research-gate')).filter(e=>e.querySelector('h3')?.textContent.includes('연구 수행 로드맵'))], 'r134-model':[find('r134-model')], 'research-gt':[gate('research-gt'),gate('research-cost-title'),find('r134-lab'),plan.querySelector('.r148-shortcuts')], 'r134-results':[find('r134-results')], 'r142-sweep':[find('r142-sweep')]};
if(Object.values(groups).some(a=>a.some(e=>!e)))return;
const sweep=find('r142-sweep');find('r134-results').after(sweep); // preserve DOM nodes and event listeners
const links=[...nav.querySelectorAll('a')].filter(a=>groups[a.hash.slice(1)]);const nodes=[...new Set(Object.values(groups).flat())];
function show(key){if(!groups[key])return;for(const e of nodes)e.hidden=!groups[key].includes(e);for(const a of links){if(a.hash==='#'+key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}}
function resolve(id){if(groups[id])return id;const target=find(id);return target&&Object.keys(groups).find(k=>groups[k].some(e=>e.contains(target)));}
function follow(){const k=resolve(location.hash.slice(1));if(k)show(k);}
plan.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const k=resolve(a.hash.slice(1));if(k)show(k);});window.addEventListener('hashchange',follow);show(resolve(location.hash.slice(1))||'pn');
})();
