(function(){'use strict';
const $=id=>document.getElementById(id),butterfly=$('v42-butterfly'),count=$('v42-count');let total=0;try{total=Number(localStorage.getItem('research-v42-butterflies'))||0}catch(e){}count.textContent=total;
function toast(t){let el=$('v42-toast');el.textContent=t;el.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>el.style.display='none',1800)}
let butterflyTimer=0,hideTimer=0;
function hideButterfly(){butterfly.classList.remove('appeared');clearTimeout(hideTimer)}
function scheduleButterfly(){clearTimeout(butterflyTimer);butterflyTimer=setTimeout(()=>{if(document.body.classList.contains('immersive')){butterfly.style.left=(16+Math.random()*66)+'%';butterfly.style.top=(23+Math.random()*53)+'%';butterfly.classList.add('appeared');hideTimer=setTimeout(()=>{hideButterfly();scheduleButterfly()},8500)}else scheduleButterfly()},9000+Math.random()*16000)}
$('v42-catch').onclick=()=>{if(butterfly.classList.contains('appeared'))toast('🦋 화면 속 나비를 터치해 보세요!');else toast('🦋 나비는 가끔씩 나타납니다. 기다려 보세요!')};
butterfly.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();hideButterfly();total++;count.textContent=total;try{localStorage.setItem('research-v42-butterflies',total)}catch(e){}toast('🦋 나비 '+total+'마리 수집!');scheduleButterfly()});
$('v42-custom').onclick=e=>{e.stopPropagation();$('v42-panel').classList.toggle('open')};$('v42-panel').addEventListener('pointerdown',e=>e.stopPropagation());
const outfit=$('v42-outfit'),hero=$('hero-avatar-image');const originalSrc=hero?.src||'';
try{outfit.value=localStorage.getItem('research-v42-outfit')||(['purple','purple','default','default','default','blue','blue','blue','autumn','autumn','autumn','purple'][new Date().getMonth()])}catch(e){}
const v45Looks={default:"./assets/images/e3faa7021a5737fa.webp",blue:"./assets/images/4925e88cd6a4501b.webp",autumn:"./assets/images/8b6fcf5b1fa980c5.webp",purple:"./assets/images/a04f622692aaa1b1.webp"};
function applyLook(){
  const src=v45Looks[outfit.value]||v45Looks.default;
  const preview=document.getElementById('v47-look-preview');if(preview)preview.src=src;
  if(hero){hero.src=src;hero.removeAttribute('srcset');}
  const walker=document.getElementById('v11-walker');if(walker){walker.src=src;walker.removeAttribute('srcset');}
  window.__v47SelectedHero=src;
  if(typeof window.__v44SetHero==='function')window.__v44SetHero(src);
  if(typeof window.__v47RefreshHero==='function' && window.__v47RefreshHero!==window.__v44SetHero)window.__v47RefreshHero(src);
  try{localStorage.setItem('research-v42-outfit',outfit.value)}catch(e){}
}
function v47Choose(){applyLook();toast('🛹 얼굴·의상·보드 캐릭터 변경 완료')}
outfit.addEventListener('change',v47Choose);outfit.addEventListener('input',applyLook);
const v47Ready=setInterval(()=>{if(typeof window.__v44SetHero==='function'){window.__v44SetHero(window.__v47SelectedHero||v45Looks.default);clearInterval(v47Ready)}},250);
setTimeout(()=>clearInterval(v47Ready),30000);applyLook();
let audio=null,playing=false,nextNote=0,loopTimer=null,step=0;const tune=[392,440,523.25,659.25,587.33,523.25,440,392,349.23,392,440,523.25,440,392,329.63,392];const bass=[196,220,174.61,196];
function tone(freq,time,duration,kind,volume){let osc=audio.createOscillator(),gain=audio.createGain();osc.type=kind;osc.frequency.setValueAtTime(freq,time);gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(volume,time+.015);gain.gain.exponentialRampToValueAtTime(.0001,time+duration);osc.connect(gain);gain.connect(audio.destination);osc.start(time);osc.stop(time+duration+.02)}
function scheduleMusic(){if(!playing||!audio)return;while(nextNote<audio.currentTime+.55){let i=step++;tone(tune[i%tune.length],nextNote,.19,'triangle',.045);if(i%2===0)tone(bass[Math.floor(i/4)%4],nextNote,.30,'sine',.022);if(i%4===2)tone(tune[(i+2)%tune.length]*2,nextNote,.10,'sine',.014);nextNote+=.245}}
function stopMusic(){playing=false;clearInterval(loopTimer);$('v42-music').textContent='🎵 음악 켜기'}
$('v42-music').onclick=async()=>{if(playing){stopMusic();return}try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();await audio.resume();playing=true;nextNote=audio.currentTime+.05;scheduleMusic();loopTimer=setInterval(scheduleMusic,120);$('v42-music').textContent='🔇 음악 끄기'}catch(e){toast('음악 재생을 지원하지 않는 브라우저입니다')}};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopMusic();hideButterfly()}});scheduleButterfly();})();