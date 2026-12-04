(function(){'use strict';
const plan=document.getElementById('plan'),nav=plan&&plan.querySelector('nav[aria-label="연구실 바로가기"]');if(!nav)return;
const find=id=>document.getElementById(id),gate=id=>find(id)?.closest('.research-gate');
const groups={pn:[find('pn'),plan.querySelector('.lead'),...Array.from(plan.querySelectorAll('.research-gate')).filter(e=>e.querySelector('h3')?.textContent.includes('연구 수행 로드맵')),plan.querySelector('.w > .note')], 'r134-model':[find('r134-model')], 'research-gt':[gate('research-gt'),gate('research-cost-title'),find('r134-lab'),plan.querySelector('.r148-shortcuts')]};
for(const id of ['r134-results','r142-sweep']){const e=find(id);if(e)e.hidden=true;}
for(const a of plan.querySelectorAll('a[href="#r134-results"],a[href="#r142-sweep"],a[href="#world"]'))a.remove();
const links=[...nav.querySelectorAll('a')].filter(a=>groups[a.hash.slice(1)]);const nodes=[...new Set(Object.values(groups).flat().filter(Boolean))];
function show(key){if(!groups[key])return;for(const e of nodes)e.hidden=!groups[key].includes(e);for(const a of links){if(a.hash==='#'+key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}}
function resolve(id){if(groups[id])return id;const target=find(id);return target&&Object.keys(groups).find(k=>groups[k].some(e=>e&&e.contains(target)));}
function follow(){const k=resolve(location.hash.slice(1));if(k)show(k);else if(['plan','r134-results','r142-sweep'].includes(location.hash.slice(1)))show('pn');}
plan.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const k=resolve(a.hash.slice(1));if(k)show(k);});window.addEventListener('hashchange',follow);show(resolve(location.hash.slice(1))||'pn');
})();
