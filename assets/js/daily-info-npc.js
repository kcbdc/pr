/* V105 Daily Information Concierge UI/UX refinement */
(function(){
'use strict';
var panel=document.getElementById('v92-talk');
if(!panel||panel.dataset.dailyInfo==='105')return;
panel.dataset.dailyInfo='105';
var root=panel.parentElement||document.body;
var title=panel.querySelector('strong');
var intro=panel.querySelector('p');
var actions=panel.querySelector('div');
if(!title||!intro||!actions)return;
actions.classList.add('v103-greetings');

var topics=[
 ['weather','🌤️','오늘 날씨'],['news','📰','오늘 뉴스'],['property','🏠','지역 부동산'],['stocks','📈','오늘 증시'],
 ['food','🍜','맛집·카페'],['outing','🚗','주말 나들이'],['bible','📖','오늘의 말씀'],['ai','🤖','AI 트렌드'],
 ['humor','😄','오늘의 유머'],['term','💡','시사용어'],['english','🗣️','영어회화']
];
var current='weather',cache={},loading=false;
var content=document.createElement('section');content.id='v103-info-content';content.setAttribute('aria-live','polite');
var tabs=document.createElement('nav');tabs.id='v103-info-tabs';tabs.setAttribute('aria-label','생활정보 메뉴');
var tools=document.createElement('div');tools.id='v103-info-tools';
var close=document.createElement('button');close.type='button';close.className='v103-quiet';close.textContent='인사만 보기';
close.addEventListener('click',function(){current='hello';render();});

topics.forEach(function(t){
 var b=document.createElement('button');
 b.type='button';
 b.dataset.topic=t[0];
 b.innerHTML='<span class="v103-chip-emoji" aria-hidden="true">'+t[1]+'</span><span class="v103-chip-label">'+t[2]+'</span>';
 b.addEventListener('click',function(){current=t[0];render();if(current==='weather')loadWeather();});
 tabs.appendChild(b);
});
tools.appendChild(close);
panel.appendChild(tabs);
panel.appendChild(content);
panel.appendChild(tools);

function nowDay(){return new Date().toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'long',day:'numeric',weekday:'long'});}
function link(label,url){return '<a class="v103-link-card" target="_blank" rel="noopener noreferrer" href="'+url+'"><span class="v103-link-title">'+label+'</span><span class="v103-link-arrow" aria-hidden="true">↗</span></a>';}
function linkGrid(items){return '<div class="v103-links">'+items.map(function(x){return link(x[0],x[1]);}).join('')+'</div>';}
function searchUrl(q){return 'https://www.google.com/search?q='+encodeURIComponent(q);}
function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function set(html){content.innerHTML=html;updatePanelBounds();}
function newsUrl(q){return 'https://news.google.com/search?q='+encodeURIComponent(q)+'&hl=ko&gl=KR&ceid=KR:ko';}

function isVisible(el){
 if(!el||el.hidden)return false;
 var cs=getComputedStyle(el);
 if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity||'1')===0)return false;
 var r=el.getBoundingClientRect();
 return r.width>0&&r.height>0;
}
function updatePanelBounds(){
 var rootRect=root.getBoundingClientRect();
 var safeTop=18;
 ['#back','#v48-explore','#stage3-tour','.world-ui.hud-top','#v42-tools'].forEach(function(sel){
  document.querySelectorAll(sel).forEach(function(el){
   if(!isVisible(el))return;
   var r=el.getBoundingClientRect();
   if(r.bottom<=rootRect.top||r.top>=rootRect.bottom)return;
   safeTop=Math.max(safeTop,Math.round(r.bottom-rootRect.top)+14);
  });
 });
 var maxHeight=Math.max(280,Math.round((root.clientHeight||window.innerHeight)-safeTop-18));
 panel.style.setProperty('--v92-safe-top',safeTop+'px');
 panel.style.setProperty('--v92-max-height',maxHeight+'px');
}
requestAnimationFrame(updatePanelBounds);
window.addEventListener('resize',updatePanelBounds,{passive:true});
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
async function renderFeed(key,query,titleText){
 set('<div class="v103-loading">'+titleText+' 정보를 불러오는 중입니다…</div>');
 try{
  var items=await loadFeed(key,query);
  set('<div class="v103-date">'+nowDay()+' · '+titleText+'</div><div class="v103-feed">'+items.map(function(x){
   return '<a target="_blank" rel="noopener noreferrer" href="'+esc(x.link)+'"><b>'+esc(x.title)+'</b><small>'+esc(x.author||x.pubDate||'')+'</small></a>';
  }).join('')+'</div><p class="v103-source">기사 제목과 링크는 Google 뉴스 RSS 검색 결과를 활용합니다. 자세한 내용은 원문을 확인해 주세요.</p>');
 }catch(e){
  set('<p>최신 피드를 불러오지 못했습니다.</p>'+linkGrid([[titleText+' 검색 바로가기',newsUrl(query)]]));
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
  cache.weather=results;renderWeather();
 }catch(e){
  set('<p>실시간 날씨를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>'+linkGrid([['기상청 상세 예보','https://www.weather.go.kr/w/weather/forecast/short-term.do']]));
 }finally{loading=false;}
}
function renderWeather(){
 var arr=cache.weather||[];
 set('<div class="v103-date">'+nowDay()+' · 실시간 관측값 및 오늘 예보</div><div class="v103-weather-grid">'+arr.map(function(x){
  return '<article><b>'+x.name+'</b><strong>'+Math.round(x.c.temperature_2m)+'°C</strong><span>'+weatherText(x.c.weather_code)+'</span><small>체감 '+Math.round(x.c.apparent_temperature)+'° · 습도 '+x.c.relative_humidity_2m+'%</small><small>최저 '+Math.round(x.day.temperature_2m_min[0])+'° / 최고 '+Math.round(x.day.temperature_2m_max[0])+'°</small><small>강수확률 '+(x.day.precipitation_probability_max[0]??'정보없음')+'%</small></article>';
 }).join('')+'</div><p class="v103-source">출처: Open-Meteo · 메뉴를 다시 열면 최신 값을 다시 확인할 수 있습니다.</p>'+linkGrid([['기상청 상세 예보','https://www.weather.go.kr/w/weather/forecast/short-term.do']]));
}
var bible=[['너는 마음을 다하여 여호와를 신뢰하고 네 명철을 의지하지 말라.','잠언 3:5'],['항상 기뻐하라 쉬지 말고 기도하라 범사에 감사하라.','데살로니가전서 5:16-18'],['내게 능력 주시는 자 안에서 내가 모든 것을 할 수 있느니라.','빌립보서 4:13'],['평안을 너희에게 끼치노니 곧 나의 평안을 너희에게 주노라.','요한복음 14:27'],['무엇보다도 네 마음을 지키라 생명의 근원이 이에서 남이니라.','잠언 4:23']];
var humor=['회의가 길어지는 이유? 모두가 결론을 알고 있지만 아무도 먼저 말하지 않아서!','월요일의 장점은? 다음 월요일까지 아직 6일이나 남았다는 것.','저축의 가장 큰 적은 월급날의 자신감이다.','오늘 할 일을 내일로 미루지 말자. 내일의 나도 바쁘다.'];
var terms=[['피지컬 AI','로봇·기계가 실제 공간을 인식하고 판단해 물리적 행동까지 수행하는 인공지능'],['스테그플레이션','경기 침체와 물가 상승이 동시에 나타나는 경제 상황'],['온디바이스 AI','클라우드 연결 없이 기기 자체에서 실행되는 인공지능'],['토큰 이코노미','디지털 서비스에서 토큰을 매개로 보상·교환·참여를 설계하는 경제 구조']];
var english=[['Could you give me a moment?','잠시 시간 좀 주시겠어요?','쿠드 유 기브 미 어 모먼트?'],['That sounds like a great idea.','정말 좋은 생각이네요.','댓 사운즈 라이크 어 그레잇 아이디어.'],["I'll get back to you shortly.",'곧 다시 연락드리겠습니다.','아일 겟 백 투 유 쇼틀리.'],['Would you mind explaining that again?','그 내용을 다시 설명해 주시겠어요?','우쥬 마인드 익스플레이닝 댓 어게인?']];
function dailyPick(arr){var d=new Date();var n=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);return arr[((n%arr.length)+arr.length)%arr.length];}
function render(){
 tabs.querySelectorAll('button').forEach(function(b){b.classList.toggle('active',b.dataset.topic===current);});
 if(current==='hello'){
  intro.textContent='안녕하세요! 오늘도 즐거운 하루 보내세요. 아래 메뉴에서 생활정보를 골라보세요.';
  set('<p>날씨, 뉴스, 부동산, 증시, 맛집, 나들이, AI 트렌드, 영어회화까지 매일 새로운 정보를 전해드릴게요.</p>');
  return;
 }
 intro.textContent='오늘은 '+nowDay()+'입니다. 궁금한 정보를 선택해 보세요.';
 if(current==='weather'){
  if(cache.weather)renderWeather();
  else set('<p>세종 · 대전 · 오송의 오늘 날씨를 한 번에 확인할 수 있어요.</p><button type="button" class="v103-primary" id="v103-weather-load">실시간 날씨 불러오기</button>');
 }else if(current==='news'){
  renderFeed('news','대한민국 주요 뉴스','오늘의 주요 뉴스');
 }else if(current==='property'){
  renderFeed('property','(세종 OR 대전 OR 오송) 아파트 실거래가 부동산','지역 부동산 동향');
 }else if(current==='stocks'){
  set('<div class="v103-date">국내 · 미국 증시 빠른 확인</div>'+linkGrid([
   ['코스피 지수 및 시장 동향','https://finance.naver.com/sise/'],
   ['S&P 500 지수','https://www.google.com/finance/quote/.INX:INDEXSP'],
   ['미국 주요 지수 · 시장 뉴스',newsUrl('S&P 500 US stock market today')],
   ['국내 종목 공시 · 재무정보','https://dart.fss.or.kr/']
  ])+'<p class="v103-caution">실시간 시세 또는 개인별 매수 권유를 가장하지 않습니다. 종목 추천은 최신 실적, 밸류에이션, 공시, 위험요인을 확인한 뒤 별도 판단이 필요합니다.</p>');
 }else if(current==='food'){
  set('<div class="v103-date">대전 · 세종 맛집과 카페</div>'+linkGrid([
   ['세종 맛집 추천','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('세종 맛집')],
   ['세종 분위기 좋은 카페','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('세종 카페')],
   ['대전 맛집 추천','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('대전 맛집')],
   ['대전 카페 추천','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('대전 카페')]
  ])+'<p class="v103-source">방문 전 영업시간, 휴무일, 최근 리뷰를 함께 확인하세요.</p>');
 }else if(current==='outing'){
  set('<div class="v103-date">이번 주말 나들이 아이디어</div>'+linkGrid([
   ['세종 · 대전 행사와 전시',searchUrl('이번 주말 세종 대전 행사 축제 전시')],
   ['충청권 가족 나들이',searchUrl('이번 주말 충청권 가족 나들이 명소')],
   ['한국관광공사 여행정보','https://korean.visitkorea.or.kr/'],
   ['대전관광','https://www.daejeon.go.kr/tou/index.do']
  ])+'<p class="v103-source">행사 일정과 운영 여부는 방문 전 공식 안내에서 꼭 확인하세요.</p>');
 }else if(current==='bible'){
  var v=dailyPick(bible);
  set('<div class="v103-date">오늘의 말씀 · '+nowDay()+'</div><blockquote class="v103-verse">“'+v[0]+'”<b>'+v[1]+'</b></blockquote><p>오늘 하루 이 말씀을 마음에 새기고, 작은 일에도 감사와 평안을 찾아보세요.</p><p class="v103-source">개역개정 문구 기준 · 날짜별 순환 묵상</p>'+linkGrid([['성경 본문 더 읽기',searchUrl(v[1]+' 성경 본문')]]));
 }else if(current==='ai'){
  renderFeed('ai','인공지능 생성형 AI 기술','AI 트렌드');
 }else if(current==='humor'){
  set('<div class="v103-date">오늘의 가벼운 웃음</div><blockquote class="v103-verse">“'+dailyPick(humor)+'”</blockquote><p>잠깐 웃고 다시 힘내는 하루 보내세요! 😄</p>');
 }else if(current==='term'){
  var w=dailyPick(terms);
  set('<div class="v103-date">오늘의 시사용어</div><h3 class="v103-term">'+w[0]+'</h3><p>'+w[1]+'</p><p class="v103-source">용어는 날짜별로 순환 제공하며, 실제 사용 맥락은 관련 기사에서 확인할 수 있습니다.</p>'+linkGrid([['관련 뉴스 찾아보기',newsUrl(w[0])]]));
 }else if(current==='english'){
  var e=dailyPick(english);
  set('<div class="v103-date">오늘의 실전 영어회화</div><h3 class="v103-english">'+e[0]+'</h3><p><b>뜻</b> '+e[1]+'</p><p><b>발음</b> '+e[2]+'</p><button type="button" class="v103-primary" id="v103-speak">🔊 발음 듣기</button><p class="v103-source">소리 내어 세 번 말해 보세요.</p>');
 }
}
content.addEventListener('click',function(e){
 if(e.target.id==='v103-weather-load')loadWeather();
 if(e.target.id==='v103-speak'&&'speechSynthesis' in window){
  var utter=new SpeechSynthesisUtterance(dailyPick(english)[0]);utter.lang='en-US';speechSynthesis.cancel();speechSynthesis.speak(utter);
 }
});
actions.addEventListener('click',function(e){
 if(!e.target||!e.target.dataset)return;
 if(e.target.dataset.msg==='hello'){current='weather';render();}
 else if(e.target.dataset.msg==='well'){current='news';render();}
 else if(e.target.dataset.msg==='bye'){current='outing';render();}
});
var mo=new MutationObserver(function(){updatePanelBounds();});
mo.observe(panel,{attributes:true,attributeFilter:['hidden','style','class']});
render();
})();
