
(function(){
'use strict';
var root=document.documentElement,layer=document.getElementById('journey-layer'),frame=document.getElementById('journey-frame'),info=document.getElementById('journey-now'),skip=document.getElementById('journey-skip'),replay=document.getElementById('journey-replay'),timer=null,active=false,loadedVillage=false,session=0;
var html=null;
function finish(){if(!active)return;active=false;clearTimeout(timer);layer.classList.add('gone');layer.hidden=true;root.classList.remove('journey-active');document.body.classList.add('journey-finished');info.classList.add('off');window.scrollTo(0,0);v12ReplayVisibility();if(!loadedVillage){loadedVillage=true;window.startVillage3D&&window.startVillage3D()}
 var id=session;setTimeout(function(){if(!active&&id===session){frame.removeAttribute('srcdoc');frame.src='about:blank'}},800)
}
function start(){session++;active=true;clearTimeout(timer);layer.hidden=false;layer.classList.remove('gone');info.classList.remove('off');root.classList.add('journey-active');document.body.classList.remove('journey-finished');v12ReplayVisibility();window.scrollTo(0,0);try{frame.src="./assets/intro.html";timer=setTimeout(finish,15500)}catch(e){console.error('Intro loading issue',e);finish()}}
window.addEventListener('message',function(event){if(!active||event.source!==frame.contentWindow)return;var msg=event.data;if(!msg||msg.type!=='sejong-merge')return;if(msg.event==='complete'){clearTimeout(timer);timer=setTimeout(finish,200)}if(msg.event==='stage'){info.classList.add('off')}});
frame.addEventListener('load',function(){info.classList.add('off')});skip.addEventListener('click',finish);replay.addEventListener('click',start);
function v12ReplayVisibility(){replay.classList.toggle('v12-visible',!active&&window.scrollY<230&&!document.getElementById('glb-asset-modal')?.classList.contains('open'));}
window.addEventListener('scroll',v12ReplayVisibility,{passive:true});window.addEventListener('resize',v12ReplayVisibility,{passive:true});
start();
})();
