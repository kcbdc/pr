(function(){
  var btn=document.getElementById('toTopChar');
  if(!btn)return;
  var SHOW_AT=400,ticking=false;
  function pos(){return window.pageYOffset||document.documentElement.scrollTop||document.body.scrollTop||0}
  function update(){ticking=false;btn.classList.toggle('show',pos()>SHOW_AT)}
  function onScroll(){if(!ticking){ticking=true;requestAnimationFrame(update)}}
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll);
  window.addEventListener('pageshow',update);
  btn.addEventListener('click',function(){
    var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try{window.scrollTo({top:0,left:0,behavior:reduce?'auto':'smooth'})}catch(e){window.scrollTo(0,0)}
    btn.blur();
  });
  update();
})();