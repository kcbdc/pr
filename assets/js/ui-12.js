
(function(){
 var back=document.getElementById('back'),world=document.getElementById('world'),dlg=document.getElementById('glb-asset-modal');
 if(back&&world){back.addEventListener('click',function(){world.dataset.view='three';document.body.classList.remove('immersive');var card=document.getElementById('project-card');if(card)card.classList.remove('visible');});}
 function update(){var btn=document.getElementById('journey-replay');if(btn)btn.classList.toggle('v12-visible',window.scrollY<230&&!dlg.classList.contains('open')&&document.body.classList.contains('journey-finished'));}
 window.addEventListener('scroll',update,{passive:true});document.getElementById('glb-close').addEventListener('click',update);
 var sel=document.getElementById('glb-model-select'),thumb=document.getElementById('v12-glb-preview');
 if(sel&&thumb){var map={research_center:0,cbdc_center:1,data_center:2,k_wallet_building:4,quality_village_hall:8,safepass_tower:6,dome_atrium:14,public_service_center:12,library_hall:9,science_hall:3,history_hall:7};function pic(){var im=sel.value==='mascot_green'?document.getElementById('hero-avatar-image'):sel.value==='mascot_orange'?document.getElementById('orange-avatar-image'):sel.value==='mascot_black'?document.getElementById('black-avatar-image'):document.getElementById('v12-b'+(map[sel.value]??0));if(im)thumb.src=im.src};sel.addEventListener('change',pic);document.getElementById('glb-preview-btn').addEventListener('click',pic);pic();}
 update();
})();
