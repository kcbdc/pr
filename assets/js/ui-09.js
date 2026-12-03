
(function(){'use strict';
var world=document.getElementById('world'),area=document.getElementById('island-art'),layer=document.getElementById('art-layer');
if(!area||!layer)return;
var image=document.getElementById('art-scene'),z=1,offset=0,maxX=0,drag=null;
function layout(){var w=area.clientWidth,h=area.clientHeight;
 if(!w||!h)return;
 var lw=Math.min(w,h*(1672/941)),lh=lw*(941/1672);z=1;offset=0;
 layer.style.width=lw+'px';layer.style.height=lh+'px';
 clamp();render();}
function clamp(){var room=Math.max(0,(layer.offsetWidth*z-area.clientWidth)/2);maxX=room;offset=Math.max(-maxX,Math.min(maxX,offset));}
function render(){layer.style.transform='translate(-50%,-50%) translateX('+offset+'px) scale('+z+')';}
function zoom(step){z=1;offset=0;clamp();render()}
document.getElementById('art-plus').addEventListener('click',function(){zoom(.22)});
document.getElementById('art-minus').addEventListener('click',function(){zoom(-.22)});
document.getElementById('art-home').addEventListener('click',function(){z=1;offset=0;clamp();render()});
area.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,axis:null,type:e.pointerType};});
area.addEventListener('pointermove',function(e){if(!drag||drag.id!==e.pointerId)return;
 var dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.axis){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;
 drag.axis=Math.abs(dx)>Math.abs(dy)*1.2?'x':'y';
 if(drag.axis==='x'){try{area.setPointerCapture(e.pointerId)}catch(err){}}}
 if(drag.axis==='x'){offset=0;render()}
 drag.last=e.clientX;
},{passive:false});
function end(){drag=null}
area.addEventListener('pointerup',end);area.addEventListener('pointercancel',end);
area.querySelectorAll('.art-pin').forEach(function(b){b.addEventListener('click',function(e){e.stopPropagation();area.querySelectorAll('.art-pin').forEach(function(p){p.classList.remove('active')});b.classList.add('active');
 window.dispatchEvent(new CustomEvent('island:select',{detail:{index:Number(b.dataset.project)}}));
 var card=document.getElementById('project-card');
 // If the 3D rendering code hasn't initialized, keep the map useful by linking to the project list.
 if(!card.classList.contains('visible')){var projects=document.getElementById('projects');if(projects)projects.scrollIntoView({behavior:'smooth'});}
 });});
function three(){world.dataset.view='three';var cv=document.getElementById('scene');cv.style.visibility='visible';document.getElementById('loading-world').classList.add('off')}
document.getElementById('art-view-three').addEventListener('click',function(){three();document.getElementById('walk').click()});
document.getElementById('art-return').addEventListener('click',function(){document.getElementById('back').click();world.dataset.view='three';document.getElementById('project-card').classList.remove('visible');area.querySelectorAll('.art-pin').forEach(function(p){p.classList.remove('active')});});
['walk','tour'].forEach(function(id){document.getElementById(id).addEventListener('click',function(){world.dataset.view='three'})});
var ro=typeof ResizeObserver==='function'?new ResizeObserver(layout):null;if(ro)ro.observe(area);window.addEventListener('resize',layout,{passive:true});window.__v16OverviewFit={layout:layout,getImageBounds:function(){return layer.getBoundingClientRect()}};layout();
})();
