(function(){
function init(){var world=document.getElementById('world'),back=document.getElementById('back'),nav=document.getElementById('v48-explore');if(!world||!back||!nav)return;
var group=document.createElement('div');group.id='v51-nav-group';world.appendChild(group);group.appendChild(back);group.appendChild(nav);
/* proximity panel lives in the top document stacking context, not beneath world icons */
var near=document.getElementById('v35-near-panel'),card=document.getElementById('project-card');
if(near){document.body.appendChild(near);near.style.position='fixed';near.style.zIndex='2147483646';near.style.bottom='max(18px,env(safe-area-inset-bottom,0px))';near.style.maxHeight='min(65dvh,600px)';}
function update(){var visible=!!((near&&getComputedStyle(near).display!=='none')||(card&&card.classList.contains('visible')));document.body.classList.toggle('v51-detail-visible',visible);}
if(near)new MutationObserver(update).observe(near,{attributes:true,attributeFilter:['style','class']});
if(card)new MutationObserver(update).observe(card,{attributes:true,attributeFilter:['class','style']});update();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();