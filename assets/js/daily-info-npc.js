/* V108 Premium Daily Information Concierge */
(function(){
'use strict';
var panel=document.getElementById('v92-talk');
if(!panel||panel.dataset.dailyInfo==='119')return;
panel.dataset.dailyInfo='119';
panel.classList.add('v109-premium-panel','v113-compact');
panel.style.left='50%';panel.style.right='auto';panel.style.transform='translateX(-50%)';
panel.style.position='fixed';
panel.style.marginLeft='0';
panel.style.marginRight='0';


var root=panel.parentElement||document.body;
// Isolate the information panel from the WebGL gesture surface.
document.body.appendChild(panel);
panel.classList.add("v119-portal");
var title=panel.querySelector('strong');
var intro=panel.querySelector('p');
var actions=panel.querySelector('div');
if(!title||!intro||!actions)return;
actions.classList.add('v108-greetings');

title.textContent=title.textContent||'마을 주민 정보센터';

var ICONS={
 weather:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"></path></svg>',
 news:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6.5h10a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"></path><path d="M17 8.5h2a1 1 0 0 1 1 1V18a2 2 0 0 1-2 2h-3"></path><path d="M8 10h6M8 13h6M8 16h4"></path></svg>',
 property:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-7 9 7"></path><path d="M5 10.5V20h14v-9.5"></path><path d="M10 20v-5h4v5"></path></svg>',
 stocks:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19h16"></path><path d="m6 15 4-4 3 3 5-6"></path><path d="M18 8h2v2"></path></svg>',
 food:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v8"></path><path d="M10 3v8"></path><path d="M7 7h3"></path><path d="M8.5 11v10"></path><path d="M16 3c1.5 2 1.5 6 0 8"></path><path d="M16 11v10"></path></svg>',
 outing:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.5" cy="17.5" r="2"></circle><circle cx="17.5" cy="17.5" r="2"></circle><path d="M3 17.5V8.5h10l4 4H21v5"></path><path d="M13 8.5V4"></path></svg>',
 bible:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5h9a3 3 0 0 1 3 3V20H9a3 3 0 0 0-3 3"></path><path d="M6 4.5v18"></path><path d="M9 7.5h6"></path></svg>',
 ai:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"></rect><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"></path><path d="M10 10h4v4h-4z"></path></svg>',
 humor:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M8.5 10h.01M15.5 10h.01"></path><path d="M8 14c1.2 1.7 2.5 2.5 4 2.5s2.8-.8 4-2.5"></path></svg>',
 term:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 1 4.6 9.9c-1.1 1.3-1.6 2-1.8 3.1H9.2c-.2-1.1-.7-1.8-1.8-3.1A6 6 0 0 1 12 3Z"></path><path d="M9.5 19h5"></path><path d="M10 22h4"></path></svg>',
 english:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16v9H8l-4 3z"></path><path d="M8 10h8M8 13h5"></path></svg>',
 hello:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21c4 0 7-2.2 7-5V8a7 7 0 1 0-14 0v8c0 2.8 3 5 7 5Z"></path><path d="M9 11h.01M15 11h.01"></path><path d="M9 15c1 .8 2 1.2 3 1.2s2-.4 3-1.2"></path></svg>'
};

var TOPICS={
 hello:{key:'hello',label:'안내',accent:'#1ea35d',soft:'#eff8f2',deep:'#1e6b44',icon:'hello',guideName:'마을 주민 5',guideRole:'생활정보 컨시어지',specialty:'오늘의 생활 브리핑',bubble:'궁금한 주제를 고르면 알맞은 전문 캐릭터가 바로 안내해 드릴게요.'},
 brief:{key:'brief',label:'오늘 브리핑',accent:'#1ea35d',soft:'#eff8f2',deep:'#1e6b44',icon:'hello',guideName:'코인랜드 비서',guideRole:'AI 생활비서',specialty:'날씨 · 뉴스 · 오늘의 주요 정보',bubble:'안녕하세요! 오늘 꼭 알아두면 좋은 정보를 먼저 챙겨드릴게요.'},
 weather:{key:'weather',label:'오늘 날씨',accent:'#2b87cf',soft:'#edf6fe',deep:'#236499',icon:'weather',guideName:'하늘이',guideRole:'날씨 안내원',specialty:'세종 · 대전 · 오송 실시간 날씨',bubble:'오늘 외출 전에 기온과 강수확률부터 함께 확인해 볼까요?'},
 news:{key:'news',label:'오늘 뉴스',accent:'#5c72d8',soft:'#eef1fd',deep:'#4052a8',icon:'news',guideName:'소식이',guideRole:'뉴스 리포터',specialty:'오늘의 핵심 뉴스 브리핑',bubble:'국내 주요 뉴스를 빠르게 읽기 좋게 정리해 드릴게요.'},
 property:{key:'property',label:'지역 부동산',accent:'#2f9b80',soft:'#ecf8f3',deep:'#2b7564',icon:'property',guideName:'집박사',guideRole:'부동산 안내원',specialty:'오송 · 대전 · 세종 동향',bubble:'관심 지역의 부동산 흐름과 이슈를 차분하게 살펴보겠습니다.'},
 stocks:{key:'stocks',label:'오늘 증시',accent:'#d68c33',soft:'#fdf3e3',deep:'#9c6623',icon:'stocks',guideName:'마켓봇',guideRole:'증시 브리퍼',specialty:'코스피 · S&P 500 빠른 확인',bubble:'지수 흐름과 투자 참고 링크를 한 번에 정리해 드립니다.'},
 food:{key:'food',label:'맛집·카페',accent:'#d36a93',soft:'#fdf0f5',deep:'#9b4768',icon:'food',guideName:'미식이',guideRole:'맛집 큐레이터',specialty:'대전 · 세종 맛집과 카페',bubble:'오늘 분위기에 맞는 맛집과 카페를 찾아드릴게요.'},
 outing:{key:'outing',label:'주말 나들이',accent:'#6da13a',soft:'#f2f8e8',deep:'#577b33',icon:'outing',guideName:'나들이',guideRole:'여행 가이드',specialty:'주말 일정과 나들이 추천',bubble:'가볍게 떠날 수 있는 주말 코스를 함께 골라볼까요?'},
 bible:{key:'bible',label:'오늘의 말씀',accent:'#c29346',soft:'#fdf5e5',deep:'#89652f',icon:'bible',guideName:'은혜',guideRole:'말씀 안내자',specialty:'오늘의 성경 말씀과 묵상',bubble:'오늘 하루를 단단하게 붙들어 줄 말씀을 전해드릴게요.'},
 ai:{key:'ai',label:'AI 트렌드',accent:'#8a71d6',soft:'#f3effd',deep:'#6550a8',icon:'ai',guideName:'에이든',guideRole:'AI 트렌드 분석가',specialty:'생성형 AI · 기술 트렌드',bubble:'지금 주목할 AI 흐름을 한눈에 정리해 드리겠습니다.'},
 humor:{key:'humor',label:'오늘의 유머',accent:'#d97ea8',soft:'#fdf0f6',deep:'#a25e7d',icon:'humor',guideName:'웃음이',guideRole:'유머 메이커',specialty:'오늘의 가벼운 웃음 한 스푼',bubble:'잠깐 웃고 다시 힘내실 수 있도록 가벼운 유머를 준비했어요.'},
 term:{key:'term',label:'시사용어',accent:'#3a9aa0',soft:'#eef9f8',deep:'#2f7176',icon:'term',guideName:'지식이',guideRole:'시사 용어 해설가',specialty:'오늘의 시사용어 쉽게 이해하기',bubble:'복잡한 용어도 쉽게 풀어 설명해 드릴게요.'},
 english:{key:'english',label:'영어회화',accent:'#4d85d8',soft:'#edf4fd',deep:'#3c67a5',icon:'english',guideName:'스피키',guideRole:'영어 코치',specialty:'오늘의 실전 영어회화',bubble:'짧고 자주 쓰는 표현부터 자신 있게 연습해 봅시다.'}
};

var current='brief',cache={},loading=false,chatHistory=[];
var guide=document.createElement('section');guide.id='v108-guide';
var tabs=document.createElement('nav');tabs.id='v103-info-tabs';tabs.setAttribute('aria-label','생활정보 메뉴');
var content=document.createElement('section');content.id='v103-info-content';content.setAttribute('aria-live','polite');
var chatDock=document.createElement('section');chatDock.id='v111-chat-dock';
chatDock.innerHTML='<div class="v111-chat-head"><span class="v111-chat-status"></span><strong>캐릭터에게 직접 물어보기</strong><small>질문을 입력하면 관련 정보를 찾아 안내합니다</small></div><div class="v111-chat-log" id="v111-chat-log" aria-live="polite"><div class="v111-chat-msg assistant">안녕하세요! 오늘의 브리핑을 준비했어요. 궁금한 내용을 편하게 물어보세요.</div></div><form class="v111-chat-form" id="v111-chat-form"><input id="v111-chat-input" type="text" maxlength="500" autocomplete="off" placeholder="예: 세종 오늘 날씨 알려줘" aria-label="캐릭터에게 질문하기"><button type="submit" aria-label="질문 보내기">보내기</button></form><div class="v111-chat-hints"><button type="button" data-ask="오늘 세종 날씨 알려줘">오늘 날씨</button><button type="button" data-ask="오늘 주요 뉴스 알려줘">오늘 뉴스</button><button type="button" data-ask="이번 주말 대전 나들이 추천해줘">주말 추천</button></div>';
var tools=document.createElement('div');tools.id='v103-info-tools';
var quiet=document.createElement('button');quiet.type='button';quiet.className='v103-quiet';quiet.textContent='인사만 보기';
quiet.addEventListener('click',function(){current='hello';render();});

var carouselKeys=Object.keys(TOPICS).filter(function(k){return k!=='hello'&&k!=='brief';});
var carouselIndex=0;
function renderCarousel(){
 var key=carouselKeys[carouselIndex]||'weather',meta=TOPICS[key];
 tabs.innerHTML='<button type="button" class="v112-page-arrow" data-carousel="prev" aria-label="이전 메뉴"><svg class="v116-chevron" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
  +'<button type="button" class="v112-page-card active" data-carousel-topic="'+key+'"><span class="v108-chip-icon" aria-hidden="true">'+ICONS[meta.icon]+'</span><span class="v108-chip-copy"><strong>'+meta.label+'</strong><small>'+meta.guideRole+'</small></span><span class="v112-card-hint">보기</span></button>'
  +'<button type="button" class="v112-page-arrow" data-carousel="next" aria-label="다음 메뉴"><svg class="v116-chevron" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 5 L16 12 L9 19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
  +'<div class="v112-page-count"><span>'+String(carouselIndex+1).padStart(2,'0')+'</span> / '+String(carouselKeys.length).padStart(2,'0')+' · 좌우로 넘겨보세요</div>';
}
tabs.addEventListener('click',function(e){
 var page=e.target.closest('[data-carousel]');
 if(page){
  carouselIndex=(carouselIndex+(page.dataset.carousel==='next'?1:-1)+carouselKeys.length)%carouselKeys.length;
  activateTopic(carouselKeys[carouselIndex]);
  return;
 }
 var card=e.target.closest('[data-carousel-topic]');
 if(card){
  activateTopic(card.dataset.carouselTopic);
 }
});
function activateTopic(key){current=key;render();if(current==='weather')loadWeather();}
var swipeStart=null;tabs.style.touchAction='pan-y';tabs.addEventListener('touchstart',function(e){swipeStart=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});tabs.addEventListener('touchend',function(e){if(!swipeStart)return;var t=e.changedTouches[0],dx=t.clientX-swipeStart.x,dy=t.clientY-swipeStart.y;swipeStart=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){carouselIndex=(carouselIndex+(dx<0?1:-1)+carouselKeys.length)%carouselKeys.length;activateTopic(carouselKeys[carouselIndex]);}},{passive:true});tabs.addEventListener('touchcancel',function(){swipeStart=null;},{passive:true});
renderCarousel();

actions.innerHTML='';
[['hello','안녕하세요!'],['well','오늘 추천'],['bye','가볍게 보기']].forEach(function(x){
 var btn=document.createElement('button');btn.type='button';btn.dataset.msg=x[0];btn.textContent=x[1];actions.appendChild(btn);
});

panel.appendChild(guide);
var greetings=document.createElement('section');greetings.id='v162-conversation';greetings.innerHTML='<div class="v162-head"><strong>주민과 대화</strong><button type="button" data-msg="bye" aria-label="대화 닫기">닫기 ×</button></div><p role="status" class="v162-reply">안녕하세요! 만나서 반가워요.</p><div class="v162-quick"></div>';panel.appendChild(greetings);
var reply=greetings.querySelector('.v162-reply');
function localReply(q){if(/안녕|반가워/.test(q))return '안녕하세요! 만나서 반가워요. 즐거운 탐방 되세요!';if(/잘 지내|안부|기분|어떻게 지내/.test(q))return '잘 지내고 있어요. 오늘은 어떤 섬을 둘러보실 건가요?';if(/선착장|배 타|섬 이동/.test(q))return '상단 섬 지도에서 목적지를 선택하면 선착장으로 이동할 수 있어요.';if(/산 정상|등반|산에|기념촬영/.test(q))return '산이 있는 섬에서 정상으로 올라가면 기념촬영 기능을 이용할 수 있어요.';if(/전시관|코인랜드/.test(q))return '코인랜드에서 화폐 역사관, 제조·보안관, 미래 금융관, AI 연구관을 만나보세요.';if(/고마워|감사/.test(q))return '천만에요! 즐거운 탐방 되세요.';return null;}
['안녕하세요!','잘 지내세요?','선착장 안내','코인랜드 안내','산 정상 기념촬영','고마워요'].forEach(function(q){var b=document.createElement('button');b.type='button';b.textContent=q;b.onclick=function(){reply.textContent=localReply(q);addChatMessage('user',q);addChatMessage('assistant',localReply(q));};greetings.querySelector('.v162-quick').appendChild(b);});
panel.appendChild(tabs);
var body=document.createElement('div');body.id='v113-body';body.tabIndex=0;body.setAttribute('aria-label','생활정보 및 대화 내용');
body.appendChild(content);greetings.after(chatDock);panel.appendChild(body);
var chatToggle=document.createElement('button');chatToggle.type='button';chatToggle.className='v113-chat-toggle';chatToggle.textContent='대화하기';chatToggle.setAttribute('aria-expanded','true');chatDock.hidden=false;
chatToggle.addEventListener('click',function(){chatDock.hidden=!chatDock.hidden;chatToggle.setAttribute('aria-expanded',String(!chatDock.hidden));if(!chatDock.hidden){panel.scrollTop=Math.max(0,chatDock.getBoundingClientRect().top-panel.getBoundingClientRect().top+panel.scrollTop-12);}});
var briefButton=document.createElement('button');briefButton.type='button';briefButton.textContent='오늘 브리핑';briefButton.addEventListener('click',function(){current='brief';render();});
var dismiss=document.createElement('button');dismiss.type='button';dismiss.textContent='닫기';dismiss.dataset.msg='bye';
tools.appendChild(briefButton);tools.appendChild(chatToggle);tools.appendChild(dismiss);panel.appendChild(tools);
['pointerdown','pointerup','click','wheel'].forEach(function(type){panel.addEventListener(type,function(e){e.stopPropagation();},{passive:true});});
// Native vertical gestures: never cancel touchmove or reset page scroll.
['touchstart','touchmove','touchend','touchcancel','pointermove','pointercancel'].forEach(function(type){panel.addEventListener(type,function(e){e.stopPropagation();},{passive:true});});
// Only the panel scrolls; no horizontal scroll state is retained.
panel.addEventListener('scroll',function(){if(panel.scrollLeft!==0)panel.scrollLeft=0;},{passive:true});

function nowDay(){return new Date().toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'long',day:'numeric',weekday:'long'});}
function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function searchUrl(q){return 'https://www.google.com/search?q='+encodeURIComponent(q);}
function newsUrl(q){return 'https://news.google.com/search?q='+encodeURIComponent(q)+'&hl=ko&gl=KR&ceid=KR:ko';}
function link(label,url){return '<a class="v103-link-card" target="_blank" rel="noopener noreferrer" href="'+url+'"><span class="v103-link-icon" aria-hidden="true">'+ICONS[currentMeta().icon]+'</span><span class="v103-link-text"><span class="v103-link-title">'+label+'</span></span><span class="v103-link-arrow" aria-hidden="true">↗</span></a>';}
function linkGrid(items){return '<div class="v103-links">'+items.map(function(x){return link(x[0],x[1]);}).join('')+'</div>';}
function currentMeta(){return TOPICS[current]||TOPICS.hello;}
function set(html){content.innerHTML=html;panel.scrollTop=0;updatePanelBounds();}

function isVisible(el){
 if(!el||el.hidden)return false;
 var cs=getComputedStyle(el);
 if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity||'1')===0)return false;
 var r=el.getBoundingClientRect();
 return r.width>0&&r.height>0;
}
function updatePanelBounds(){
 if(panel.hidden)return;
 var r=root.getBoundingClientRect(),vv=window.visualViewport;
 var viewTop=vv?vv.offsetTop:0,viewBottom=viewTop+(vv?vv.height:window.innerHeight);
 var top=Math.max(8,viewTop-r.top+8),bottom=Math.min(root.clientHeight,viewBottom-r.top)-8;
 ['#back','#v48-explore','.world-ui.hud-top','#stage3-tour'].forEach(function(sel){document.querySelectorAll(sel).forEach(function(el){if(!isVisible(el))return;var b=el.getBoundingClientRect();if(b.top>=r.top-5&&b.top<r.top+Math.min(150,root.clientHeight*.35))top=Math.max(top,b.bottom-r.top+8);});});
 if(bottom-top<180)top=Math.max(8,viewTop-r.top+8);
 panel.style.setProperty('--v92-safe-top',Math.round(r.top+top)+'px');
 panel.style.setProperty('--v92-max-height',Math.max(0,Math.floor(bottom-top))+'px');
 panel.style.setProperty('--v119-width',Math.max(0,Math.min(720,r.width-16,(vv?vv.width:window.innerWidth)-16))+'px');
 panel.style.setProperty('--v119-left',Math.round(r.left+r.width/2)+'px');
}
function applyTheme(meta){
 panel.dataset.topic=meta.key;
 panel.style.setProperty('--v108-accent',meta.accent);
 panel.style.setProperty('--v108-soft',meta.soft);
 panel.style.setProperty('--v108-deep',meta.deep);
}
function setGuide(meta){
 var subtitle = meta.key==='hello' ? '전문 분야를 선택해 보세요' : meta.specialty;
 guide.innerHTML=''
 +'<div class="v108-guide-avatar" aria-hidden="true">'+ICONS[meta.icon]+'</div>'
 +'<div class="v108-guide-copy">'
 +'<div class="v108-guide-top"><span class="v108-guide-role">'+meta.guideRole+'</span><span class="v108-guide-specialty">'+subtitle+'</span></div>'
 +'<h3>'+meta.guideName+'</h3>'
 +'<p>'+meta.bubble+'</p>'
 +'</div>'
 +'<div class="v108-guide-bubble">'
 +'<span class="v108-badge">전문분야</span>'
 +'<strong>'+subtitle+'</strong>'
 +'<small>'+(meta.key==='hello' ? '날씨, 뉴스, 부동산, 증시, 맛집, AI 등 생활정보를 빠르게 확인하세요.' : meta.label+' 관련 안내를 지금 확인할 수 있어요.')+'</small>'
 +'</div>';
}
requestAnimationFrame(updatePanelBounds);
window.addEventListener('resize',updatePanelBounds,{passive:true});
window.addEventListener('scroll',updatePanelBounds,{passive:true});
window.addEventListener('orientationchange',function(){setTimeout(updatePanelBounds,50);},{passive:true});
if('ResizeObserver' in window){
 var ro=new ResizeObserver(function(){updatePanelBounds();});
 [root,document.getElementById('back'),document.getElementById('v48-explore'),document.querySelector('.world-ui.hud-top'),document.getElementById('stage3-tour')].forEach(function(el){if(el)ro.observe(el);});
}

async function loadFeed(key,query){
 if(cache[key])return cache[key];
 var feed='https://news.google.com/rss/search?q='+encodeURIComponent(query)+'&hl=ko&gl=KR&ceid=KR:ko';
 var api='https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(feed);
 var r=await fetch(api,{cache:'no-store'});
 if(!r.ok)throw Error('뉴스 피드 응답 오류');
 var d=await r.json();
 if(d.status!=='ok'||!Array.isArray(d.items))throw Error('뉴스 피드를 읽을 수 없습니다');
 cache[key]=d.items.slice(0,5);return cache[key];
}
function sectionHeader(meta,title,caption){
 return '<div class="v108-section-head"><span class="v108-section-icon" aria-hidden="true">'+ICONS[meta.icon]+'</span><div><h4>'+title+'</h4><p>'+caption+'</p></div></div>';
}
async function renderFeed(key,query,titleText){
 var meta=currentMeta();
 set('<div class="v103-loading">'+titleText+' 정보를 불러오는 중입니다…</div>');
 try{
  var items=await loadFeed(key,query);if(current!==key)return;
  set(sectionHeader(meta,titleText,nowDay())+'<div class="v103-feed">'+items.map(function(x){
   return '<a target="_blank" rel="noopener noreferrer" href="'+esc(x.link)+'"><div><b>'+esc(x.title)+'</b><small>'+esc(x.author||x.pubDate||'')+'</small></div><span class="v103-link-arrow" aria-hidden="true">↗</span></a>';
  }).join('')+'</div><p class="v103-source">기사 제목과 링크는 Google 뉴스 RSS 검색 결과를 활용합니다. 자세한 내용은 원문을 확인해 주세요.</p>');
 }catch(e){
  if(current!==key)return;
  set(sectionHeader(meta,titleText,'최신 피드 연결이 원활하지 않습니다.')+'<p>최신 피드를 불러오지 못했습니다. 아래 바로가기에서 직접 확인해 주세요.</p>'+linkGrid([[titleText+' 검색 바로가기',newsUrl(query)]]));
 }
}
function weatherText(code){var m={0:'맑음',1:'대체로 맑음',2:'구름 조금',3:'흐림',45:'안개',48:'짙은 안개',51:'약한 이슬비',53:'이슬비',55:'강한 이슬비',61:'약한 비',63:'비',65:'강한 비',71:'약한 눈',73:'눈',75:'많은 눈',80:'소나기',81:'강한 소나기',82:'매우 강한 소나기',95:'뇌우',96:'우박 동반 뇌우',99:'강한 우박 동반 뇌우'};return m[code]||'날씨 정보';}
var cities=[['세종',36.4801,127.2890],['대전',36.3504,127.3845],['오송',36.6317,127.3275]];
async function loadWeather(){
 if(cache.weather||loading)return;loading=true;
 set('<div class="v103-loading">세종 · 대전 · 오송의 최신 날씨를 확인하고 있어요…</div>');
 try{
  var results=await Promise.all(cities.map(async function(c){
   var u='https://api.open-meteo.com/v1/forecast?latitude='+c[1]+'&longitude='+c[2]+'&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FSeoul&forecast_days=1';
   var r=await fetch(u,{cache:'no-store'});if(!r.ok)throw Error('날씨 서버 응답 오류');
   var d=await r.json();return {name:c[0],c:d.current,day:d.daily};
  }));
  cache.weather=results;if(current==='weather')renderWeather();
 }catch(e){
  if(current!=='weather')return;
  set(sectionHeader(currentMeta(),'오늘 날씨','실시간 날씨 정보를 불러오는 중 문제가 발생했습니다.')+'<p>잠시 후 다시 시도해 주세요.</p>'+linkGrid([['기상청 상세 예보','https://www.weather.go.kr/w/weather/forecast/short-term.do']]));
 }finally{loading=false;}
}
function renderWeather(){
 var arr=cache.weather||[], meta=currentMeta();
 set(sectionHeader(meta,'오늘 날씨',nowDay()+' · 실시간 관측값 및 오늘 예보')+'<div class="v103-weather-grid">'+arr.map(function(x){
  return '<article><b>'+x.name+'</b><strong>'+Math.round(x.c.temperature_2m)+'°C</strong><span>'+weatherText(x.c.weather_code)+'</span><small>체감 '+Math.round(x.c.apparent_temperature)+'° · 습도 '+x.c.relative_humidity_2m+'%</small><small>최저 '+Math.round(x.day.temperature_2m_min[0])+'° / 최고 '+Math.round(x.day.temperature_2m_max[0])+'°</small><small>강수확률 '+(x.day.precipitation_probability_max[0]??'정보없음')+'%</small></article>';
 }).join('')+'</div><p class="v103-source">출처: Open-Meteo · 메뉴를 다시 열면 최신 값을 다시 확인할 수 있습니다.</p>'+linkGrid([['기상청 상세 예보','https://www.weather.go.kr/w/weather/forecast/short-term.do']]));
}
var bible=[['너는 마음을 다하여 여호와를 신뢰하고 네 명철을 의지하지 말라.','잠언 3:5'],['항상 기뻐하라 쉬지 말고 기도하라 범사에 감사하라.','데살로니가전서 5:16-18'],['내게 능력 주시는 자 안에서 내가 모든 것을 할 수 있느니라.','빌립보서 4:13'],['평안을 너희에게 끼치노니 곧 나의 평안을 너희에게 주노라.','요한복음 14:27'],['무엇보다도 네 마음을 지키라 생명의 근원이 이에서 남이니라.','잠언 4:23']];
var humor=['회의가 길어지는 이유? 모두가 결론을 알고 있지만 아무도 먼저 말하지 않아서!','월요일의 장점은? 다음 월요일까지 아직 6일이나 남았다는 것.','저축의 가장 큰 적은 월급날의 자신감이다.','오늘 할 일을 내일로 미루지 말자. 내일의 나도 바쁘다.'];
var terms=[['피지컬 AI','로봇·기계가 실제 공간을 인식하고 판단해 물리적 행동까지 수행하는 인공지능'],['스테그플레이션','경기 침체와 물가 상승이 동시에 나타나는 경제 상황'],['온디바이스 AI','클라우드 연결 없이 기기 자체에서 실행되는 인공지능'],['토큰 이코노미','디지털 서비스에서 토큰을 매개로 보상·교환·참여를 설계하는 경제 구조']];
var english=[['Could you give me a moment?','잠시 시간 좀 주시겠어요?','쿠드 유 기브 미 어 모먼트?'],['That sounds like a great idea.','정말 좋은 생각이네요.','댓 사운즈 라이크 어 그레잇 아이디어.'],["I'll get back to you shortly.",'곧 다시 연락드리겠습니다.','아일 겟 백 투 유 쇼틀리.'],['Would you mind explaining that again?','그 내용을 다시 설명해 주시겠어요?','우쥬 마인드 익스플레이닝 댓 어게인?']];
function dailyPick(arr){var d=new Date();var n=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);return arr[((n%arr.length)+arr.length)%arr.length];}
function addChatMessage(role,text){
 var log=document.getElementById('v111-chat-log');if(!log)return;
 var item=document.createElement('div');item.className='v111-chat-msg '+(role==='user'?'user':'assistant');item.textContent=text;
 log.appendChild(item);while(log.children.length>6)log.removeChild(log.firstChild);log.scrollTop=log.scrollHeight;
}
function classifyQuestion(q){
 var s=(q||'').toLowerCase();
 if(/날씨|기온|비|눈|미세먼지|우산/.test(s))return 'weather';
 if(/뉴스|기사|정치|사회|경제|국제/.test(s))return 'news';
 if(/부동산|아파트|전세|매매|분양|집값|실거래/.test(s))return 'property';
 if(/주식|증시|코스피|s&p|나스닥|종목|주가/.test(s))return 'stocks';
 if(/맛집|식당|카페|먹을|음식/.test(s))return 'food';
 if(/주말|나들이|여행|축제|전시|가볼|놀러/.test(s))return 'outing';
 if(/성경|말씀|기도|묵상/.test(s))return 'bible';
 if(/ai|인공지능|챗gpt|생성형|로봇|기술/.test(s))return 'ai';
 if(/유머|웃긴|재미|농담|퀴즈/.test(s))return 'humor';
 if(/시사용어|용어|뜻이 뭐|무슨 뜻/.test(s))return 'term';
 if(/영어|회화|발음|영작/.test(s))return 'english';
 return 'brief';
}
async function sendChatQuestion(q){
 q=(q||'').trim();if(!q)return;
 var input=document.getElementById('v111-chat-input');if(input)input.value='';
 addChatMessage('user',q);
 var local=localReply(q);if(local){addChatMessage('assistant',local);reply.textContent=local;return;}
 var endpoint=window.COINLAND_ASSISTANT_ENDPOINT||'/api/assistant';
 try{
  var response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:q,history:chatHistory.slice(-6),locale:'ko-KR',context:'COIN LAND 생활정보 비서. 최신 정보는 확인 가능한 출처와 시점을 명시하고 모르는 정보는 추측하지 않는다.'})});
  if(response.ok){
   var data=await response.json();var answer=data.reply||data.answer||data.message;
   if(answer){chatHistory.push({role:'user',content:q},{role:'assistant',content:String(answer)});addChatMessage('assistant',String(answer));return;}
  }
 }catch(e){/* no assistant endpoint configured; continue with transparent topic routing */}
 var topic=classifyQuestion(q);
 current=topic;render();
 if(topic==='weather'){loadWeather();addChatMessage('assistant','날씨 안내원 하늘이가 세종·대전·오송의 최신 날씨를 확인하고 있어요. 아래 정보창에서 지역별 기온과 강수확률을 확인해 주세요.');}
 else if(topic==='news'){renderFeed('news','대한민국 주요 뉴스','오늘의 주요 뉴스');addChatMessage('assistant','뉴스 리포터 소식이가 최신 뉴스 검색 결과를 불러왔어요. 아래 제목을 누르면 원문으로 이동합니다.');}
 else if(topic==='property'){renderFeed('property','(세종 OR 대전 OR 오송) 아파트 실거래가 부동산','지역 부동산 동향');addChatMessage('assistant','집박사가 세종·대전·오송 관련 최신 부동산 뉴스 검색 결과를 열었어요. 실거래 통계와는 구분해서 확인해 주세요.');}
 else if(topic==='ai'){renderFeed('ai','인공지능 생성형 AI 기술','AI 트렌드');addChatMessage('assistant','에이든이 최신 AI 관련 뉴스 피드를 준비했어요.');}
 else if(topic==='brief'){addChatMessage('assistant','아직 자유 대화형 AI 서버가 연결되지 않았어요. 날씨, 뉴스, 부동산, 증시, 맛집, 나들이, 성경, AI, 유머, 시사용어, 영어회화에 관한 질문은 해당 전문 메뉴로 연결해 드릴게요.');}
 else {addChatMessage('assistant','관련 전문 캐릭터 화면을 열었어요. 아래 정보와 공식 출처를 확인해 주세요.');}
}
async function loadDailyBriefing(){
 if(cache.dailyBrief)return renderDailyBriefing(cache.dailyBrief);
 set('<div class="v103-loading">오늘의 날씨와 주요 뉴스를 모으고 있어요…</div>');
 try{
  var weatherPromise=(async function(){
   var u='https://api.open-meteo.com/v1/forecast?latitude=36.4801&longitude=127.2890&current=temperature_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FSeoul&forecast_days=1';
   var r=await fetch(u,{cache:'no-store'});if(!r.ok)throw Error('weather');return await r.json();
  })();
  var newsPromise=loadFeed('brief-news','대한민국 주요 뉴스 오늘');
  var results=await Promise.allSettled([weatherPromise,newsPromise]);
  cache.dailyBrief={weather:results[0].status==='fulfilled'?results[0].value:null,news:results[1].status==='fulfilled'?results[1].value:[]};
  renderDailyBriefing(cache.dailyBrief);
 }catch(e){renderDailyBriefing({weather:null,news:[]});}
}
function renderDailyBriefing(data){
 if(current!=='brief')return;
 var meta=currentMeta(),w=data.weather,n=data.news||[];
 var weatherHtml=w&&w.current?'<div class="v111-brief-weather"><b>세종 오늘 날씨</b><strong>'+Math.round(w.current.temperature_2m)+'°C · '+weatherText(w.current.weather_code)+'</strong><span>최저 '+Math.round(w.daily.temperature_2m_min[0])+'° / 최고 '+Math.round(w.daily.temperature_2m_max[0])+'° · 강수확률 '+(w.daily.precipitation_probability_max[0]??'정보없음')+'%</span></div>':'<div class="v111-brief-weather"><b>오늘 날씨</b><span>현재 날씨 정보를 불러오지 못했습니다. 날씨 메뉴에서 다시 확인해 주세요.</span></div>';
 var newsHtml=n.length?'<div class="v111-brief-news"><b>오늘의 주요 뉴스</b>'+n.slice(0,3).map(function(x){return '<a href="'+esc(x.link)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+'</a>';}).join('')+'</div>':'<div class="v111-brief-news"><b>오늘의 주요 뉴스</b><span>뉴스 피드를 불러오지 못했습니다. 뉴스 메뉴에서 확인해 주세요.</span></div>';
 set(sectionHeader(meta,'오늘의 생활 브리핑',nowDay()+' · 캐릭터가 먼저 전하는 오늘의 정보')+'<div class="v111-brief-grid">'+weatherHtml+newsHtml+'</div><div class="v111-brief-links"><button type="button" data-brief-topic="stocks">증시 확인</button><button type="button" data-brief-topic="outing">주말 나들이</button><button type="button" data-brief-topic="ai">AI 트렌드</button></div><p class="v103-source">날씨 출처: Open-Meteo · 뉴스 출처: Google 뉴스 검색 피드. 증시 수치와 개별 종목 추천은 실시간 시세 연결 전까지 공식 확인 링크를 통해 확인해 주세요.</p>');
}
function render(){
 var meta=currentMeta();
 applyTheme(meta);
 setGuide(meta);
 if(carouselKeys.indexOf(current)>=0){carouselIndex=carouselKeys.indexOf(current);}
 renderCarousel();
 if(current==='brief'){
  intro.textContent='안녕하세요! 오늘의 날씨와 주요 소식을 먼저 챙겨드릴게요.';
  loadDailyBriefing();
  return;
 }
 if(current==='hello'){
  intro.textContent='오늘은 '+nowDay()+'입니다. 궁금한 정보를 선택해 보세요.';
  set(sectionHeader(meta,'생활정보 컨시어지','원하는 주제를 선택하면 전용 안내 캐릭터가 정보를 전해드립니다.')+'<div class="v108-hero-grid">'
   +'<div class="v108-mini-card"><span>'+ICONS.weather+'</span><strong>실시간 날씨</strong><small>세종 · 대전 · 오송</small></div>'
   +'<div class="v108-mini-card"><span>'+ICONS.news+'</span><strong>오늘 뉴스</strong><small>최신 피드 요약</small></div>'
   +'<div class="v108-mini-card"><span>'+ICONS.stocks+'</span><strong>증시 브리핑</strong><small>코스피 · S&P 500</small></div>'
   +'<div class="v108-mini-card"><span>'+ICONS.ai+'</span><strong>AI 트렌드</strong><small>기술 흐름 체크</small></div>'
   +'</div><p class="v103-source">상단 메뉴를 누르면 해당 주제의 전용 화면으로 전환됩니다.</p>');
  return;
 }
 intro.textContent='오늘은 '+nowDay()+'입니다. '+meta.guideRole+' '+meta.guideName+'가 안내합니다.';
 if(current==='weather'){
  if(cache.weather)renderWeather();
  else set(sectionHeader(meta,'오늘 날씨','세종 · 대전 · 오송의 오늘 날씨를 한 번에 확인할 수 있어요.')+'<button type="button" class="v103-primary" id="v103-weather-load">실시간 날씨 불러오기</button>');
 }else if(current==='news'){
  renderFeed('news','대한민국 주요 뉴스','오늘의 주요 뉴스');
 }else if(current==='property'){
  renderFeed('property','(세종 OR 대전 OR 오송) 아파트 실거래가 부동산','지역 부동산 동향');
 }else if(current==='stocks'){
  set(sectionHeader(meta,'오늘 증시','국내 · 미국 증시 빠른 확인')+linkGrid([
   ['코스피 지수 및 시장 동향','https://finance.naver.com/sise/'],
   ['S&P 500 지수','https://www.google.com/finance/quote/.INX:INDEXSP'],
   ['미국 주요 지수 · 시장 뉴스',newsUrl('S&P 500 US stock market today')],
   ['국내 종목 공시 · 재무정보','https://dart.fss.or.kr/']
  ])+'<p class="v103-caution">실시간 시세 또는 개인별 매수 권유를 가장하지 않습니다. 종목 추천은 최신 실적, 밸류에이션, 공시, 위험요인을 함께 검토한 뒤 판단해 주세요.</p>');
 }else if(current==='food'){
  set(sectionHeader(meta,'맛집 · 카페 추천','대전과 세종에서 가볍게 갈 수 있는 추천 검색 바로가기입니다.')+linkGrid([
   ['세종 맛집 추천','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('세종 맛집')],
   ['세종 분위기 좋은 카페','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('세종 카페')],
   ['대전 맛집 추천','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('대전 맛집')],
   ['대전 카페 추천','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('대전 카페')]
  ])+'<p class="v103-source">방문 전 영업시간, 휴무일, 최근 리뷰를 함께 확인하세요.</p>');
 }else if(current==='outing'){
  set(sectionHeader(meta,'주말 나들이','이번 주말 가볍게 다녀오기 좋은 정보입니다.')+linkGrid([
   ['세종 · 대전 행사와 전시',searchUrl('이번 주말 세종 대전 행사 축제 전시')],
   ['충청권 가족 나들이',searchUrl('이번 주말 충청권 가족 나들이 명소')],
   ['한국관광공사 여행정보','https://korean.visitkorea.or.kr/'],
   ['대전관광','https://www.daejeon.go.kr/tou/index.do']
  ])+'<p class="v103-source">행사 일정과 운영 여부는 방문 전 공식 안내에서 꼭 확인하세요.</p>');
 }else if(current==='bible'){
  var v=dailyPick(bible);
  set(sectionHeader(meta,'오늘의 말씀',nowDay())+'<blockquote class="v103-verse">“'+v[0]+'”<b>'+v[1]+'</b></blockquote><p>오늘 하루 이 말씀을 마음에 새기고, 작은 일에도 감사와 평안을 찾아보세요.</p><p class="v103-source">개역개정 문구 기준 · 날짜별 순환 묵상</p>'+linkGrid([['성경 본문 더 읽기',searchUrl(v[1]+' 성경 본문')]]));
 }else if(current==='ai'){
  renderFeed('ai','인공지능 생성형 AI 기술','AI 트렌드');
 }else if(current==='humor'){
  set(sectionHeader(meta,'오늘의 유머','짧게 웃고 기분 전환해 보세요.')+'<blockquote class="v103-verse">“'+dailyPick(humor)+'”</blockquote><p>잠깐 웃고 다시 힘내는 하루 보내세요!</p>');
 }else if(current==='term'){
  var w=dailyPick(terms);
  set(sectionHeader(meta,'오늘의 시사용어','쉽게 이해할 수 있도록 짧게 설명합니다.')+'<h3 class="v103-term">'+w[0]+'</h3><p>'+w[1]+'</p><p class="v103-source">용어는 날짜별로 순환 제공하며, 실제 사용 맥락은 관련 기사에서 확인할 수 있습니다.</p>'+linkGrid([['관련 뉴스 찾아보기',newsUrl(w[0])]]));
 }else if(current==='english'){
  var e=dailyPick(english);
  set(sectionHeader(meta,'오늘의 영어회화','짧고 실전적인 표현을 매일 한 문장씩 익혀 보세요.')+'<h3 class="v103-english">'+e[0]+'</h3><p><b>뜻</b> '+e[1]+'</p><p><b>발음</b> '+e[2]+'</p><button type="button" class="v103-primary" id="v103-speak">발음 듣기</button><p class="v103-source">소리 내어 세 번 말해 보면 훨씬 빨리 익숙해집니다.</p>');
 }
}
content.addEventListener('click',function(e){
 var briefBtn=e.target.closest('[data-brief-topic]');
 if(briefBtn){current=briefBtn.dataset.briefTopic;render();if(current==='weather')loadWeather();return;}
 if(e.target.id==='v103-weather-load')loadWeather();
 if(e.target.id==='v103-speak'&&'speechSynthesis' in window){
  var utter=new SpeechSynthesisUtterance(dailyPick(english)[0]);utter.lang='en-US';speechSynthesis.cancel();speechSynthesis.speak(utter);
 }
});
var chatForm=document.getElementById('v111-chat-form');
if(chatForm)chatForm.addEventListener('submit',function(e){e.preventDefault();var inp=document.getElementById('v111-chat-input');sendChatQuestion(inp?inp.value:'');});
chatDock.addEventListener('click',function(e){var b=e.target.closest('[data-ask]');if(b)sendChatQuestion(b.dataset.ask);});
actions.addEventListener('click',function(e){
 if(!e.target||!e.target.dataset)return;
 if(e.target.dataset.msg==='hello'){current='hello';render();}
 else if(e.target.dataset.msg==='well'){current='weather';render();loadWeather();}
 else if(e.target.dataset.msg==='bye'){current='humor';render();}
});
new MutationObserver(function(){if(!panel.hidden){reply.textContent='안녕하세요! 무엇을 도와드릴까요?';panel.scrollTop=0;}updatePanelBounds();}).observe(panel,{attributes:true,attributeFilter:['hidden']});
if(window.visualViewport){window.visualViewport.addEventListener('resize',updatePanelBounds);window.visualViewport.addEventListener('scroll',updatePanelBounds);}
render();
})();
