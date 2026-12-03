
(function(){'use strict';
 var area=document.getElementById('island-art'),layer=document.getElementById('art-layer');
 var hero=document.getElementById('v11-walker'),dest=document.getElementById('v11-destination');
 var photo=document.getElementById('v11-picture-walk'),real3d=document.getElementById('v11-real3d'),models=document.getElementById('v11-model-gallery');
 var world=document.getElementById('world');if(!area||!layer||!hero)return;
 var position={x:.30,y:.69},target={x:.30,y:.69},active=false,last=0,down=null;
 function put(){hero.style.left=(position.x*100).toFixed(3)+'%';hero.style.top=(position.y*100).toFixed(3)+'%'}
 function clampWalk(x,y){
  x=Math.max(.09,Math.min(.91,x));y=Math.max(.19,Math.min(.84,y));
  var dx=(x-.5)/.44,dy=(y-.51)/.34;
  var rr=Math.hypot(dx,dy);
  if(rr>.96){x=.5+(x-.5)*(.96/rr);y=.51+(y-.51)*(.96/rr)}
  return {x:x,y:y};
 }
 function setMode(on){
  active=on;area.classList.toggle('v11-picture-active',on);
  photo.setAttribute('aria-pressed',String(on));photo.textContent=on?'3D 지도':'3D 지도';
  if(!on){dest.classList.remove('active');}
  else{put();hero.setAttribute('aria-label','그림 산책 중인 초록 한복 캐릭터. 지도 위를 탭하면 해당 위치로 걸어갑니다.');}
 }
 function turn(e){
  if(!active||!e||!layer)return;
  var r=layer.getBoundingClientRect();if(r.width<1||r.height<1)return;
  var x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  if(x<0||x>1||y<0||y>1)return;
  target=clampWalk(x,y);
  dest.style.left=(target.x*100).toFixed(3)+'%';dest.style.top=(target.y*100).toFixed(3)+'%';dest.classList.add('active');
 }
 photo.addEventListener('click',function(){setMode(!active)});
 real3d.addEventListener('click',function(){setMode(false);document.getElementById('art-view-three').click()});
 models.addEventListener('click',function(){
  document.getElementById('glb-preview-btn').click();
  var activePin=area.querySelector('.art-pin.active');
  if(activePin){
    var keys=['project_01','project_02','project_03','project_04','project_05','project_06','project_07','project_08','project_09','project_10','project_11','project_12','project_13','project_14','project_15'];
    var select=document.getElementById('glb-model-select');var idx=+activePin.dataset.project;
    if(select&&keys[idx]){select.value=keys[idx];select.dispatchEvent(new Event('change',{bubbles:true}));}
  }
});
 area.addEventListener('pointerdown',function(e){if(e.target.closest('button')){down=null;return}down={x:e.clientX,y:e.clientY,when:Date.now()}});
 area.addEventListener('pointerup',function(e){if(!down)return;var delta=Math.hypot(e.clientX-down.x,e.clientY-down.y);if(delta<10&&active&&!e.target.closest('button'))turn(e);down=null});
 area.addEventListener('pointercancel',function(){down=null});
 document.getElementById('art-return').addEventListener('click',function(){setMode(false)});
document.getElementById('back').addEventListener('click',function(){setMode(false);world.dataset.view='three';document.getElementById('project-card').classList.remove('visible');});
 function animate(t){requestAnimationFrame(animate);if(!active||document.hidden)return;
  var dt=last?Math.min(.06,(t-last)/1000):0;last=t;
  var dx=target.x-position.x,dy=target.y-position.y,d=Math.hypot(dx,dy);
  if(d>.001){var step=Math.min(d,dt*.23);position.x+=dx/d*step;position.y+=dy/d*step;
   hero.style.transform='translate(-50%,-94%) scale('+(1+Math.sin(t*.011)*.018)+')';put();}
  else dest.classList.remove('active');
 }
 put();requestAnimationFrame(animate);
 window.__v11Info={version:"V16",newGLB:18,uniqueBuildings:15,modes:['고화질 원본 조감도','그림 산책','GLB 3D 탐방','개별 GLB 모델'],projects:15,characters:12,glb:21};
})();
