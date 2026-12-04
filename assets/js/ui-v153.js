(function(){'use strict';
window.pr153Dock=function(root){
 if(!root||!root.querySelector('#v153-perf'))return;
 let dock=root.querySelector('#v153-dock');if(!dock){dock=document.createElement('div');dock.id='v153-dock';dock.setAttribute('aria-label','마을 조작 도구');root.append(dock);}
 let tools=dock.querySelector('.v153-utilities');if(!tools){tools=document.createElement('div');tools.className='v153-utilities';dock.append(tools);}
 const nav=root.querySelector('#v51-nav-group'),hud=root.querySelector('.hud-top');if(nav&&nav.parentNode!==dock)dock.prepend(nav);if(hud&&hud.parentNode!==dock)dock.insertBefore(hud,tools);
 for(const id of ['v133-map','v153-coin-study','v153-perf','v153-full']){const el=root.querySelector('#'+id);if(el&&el.parentNode!==tools){el.style.cssText='';tools.append(el);}}
 if(!dock.dataset.bound){dock.dataset.bound='1';dock.addEventListener('toggle',e=>{if(e.target.parentNode!==tools||!e.target.open)return;for(const other of tools.querySelectorAll(':scope > details'))if(other!==e.target)other.open=false;},true);dock.addEventListener('click',e=>{if(e.target.closest('#map-toggle,#map-start'))for(const d of tools.querySelectorAll(':scope > details'))d.open=false;});root.addEventListener('pointerdown',e=>{if(e.target===root.querySelector('#scene')||e.target.closest('#map-start,#plaza-launch'))for(const d of tools.querySelectorAll(':scope > details'))d.open=false;});new MutationObserver(()=>{for(const d of tools.querySelectorAll(':scope > details[hidden]'))d.open=false;}).observe(tools,{subtree:true,attributes:true,attributeFilter:['hidden']});if(window.ResizeObserver){const resize=new ResizeObserver(()=>root.style.setProperty('--v153-panel-space',Math.max(80,root.clientHeight-dock.offsetHeight-100)+'px'));resize.observe(dock);resize.observe(root);}}
};
const root=document.getElementById('world');if(root){window.pr153Dock(root);new MutationObserver(()=>{if(root.querySelector('#v153-perf')&&(!root.querySelector('#v153-dock')||root.querySelector(':scope > #v51-nav-group')))window.pr153Dock(root);}).observe(root,{childList:true});}
})();
