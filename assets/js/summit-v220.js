/* V220: summit terrain, scenic trails and local photo passport. */
(function(global){'use strict';
const names=['중앙섬','게임랜드','달빛섬','푸른산섬','등대섬','COIN LAND'];
const profiles=[
 ['연구마을 전망대','연구시설과 분수광장, 주민들의 일상이 어우러지는 마을입니다.','연구마을 전경','푸른 깃발 아래, 산책로가 바다 쪽으로 휘어지는 곳','#397ec9',[-39,-12],6.2,6.7],
 ['게임랜드 전망대','네 개의 게임관과 여덟 가지 아케이드 게임을 만나는 섬입니다.','네온 게임 스트리트','오렌지색 표지판을 지나 게임관이 내려다보이는 굽이','#e76b36',[0,-8.8],4.5,4.8],
 ['달빛 전망대','작은 산과 나무, 고요한 바다가 펼쳐지는 휴식의 섬입니다.','달빛 바다','보랏빛 깃발 아래 두 번째 등산로 굽이','#7367c6',[0,-3.8],5.7,6.3],
 ['푸른산 전망대','푸른 산세를 따라 걸으며 섬과 바다를 감상하는 공간입니다.','녹색 능선','초록 표지판과 정상 사이의 능선 굽이','#25865b',[0,-5],6.8,8.0],
 ['등대 전망대','등대와 항해하는 배, 넓은 수평선을 조망하는 섬입니다.','등대와 수평선','등대 방향을 향하는 산책로의 중간 굽이','#c47d24',[-6.8,-2],5.5,6.0],
 ['코인랜드 전망대','화폐 역사·제조보안·미래금융·AI 전시관과 놀이기구가 모인 섬입니다.','황금빛 코인랜드','황금색 표지판 아래 바다와 놀이공원이 함께 보이는 굽이','#af7921',[25,-9],5.2,6.1]
].map((p,i)=>({id:i,name:names[i],title:p[0],desc:p[1],spot:p[2],hint:p[3],color:p[4],preferred:p[5],radius:p[6],height:p[7]}));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function heightAt(m,x,z){const d=Math.hypot(x-m.x,z-m.z);if(d>=m.r)return 0;return m.h*clamp((m.r-d)/(m.r-m.top),0,1);}
function plan(it,props,profile,extraClear=()=>true){
 const [px,pz]=profile.preferred;
 const candidates=[[px,pz]];for(let j=1;j<=32;j++)for(let i=0;i<24;i++){let a=i*Math.PI/12;candidates.push([px+Math.cos(a)*j*.65,pz+Math.sin(a)*j*.65]);}
 for(let x=-it.rx*.75;x<=it.rx*.75;x+=2)for(let z=-it.rz*.75;z<=it.rz*.75;z+=2)candidates.push([x,z]);
 for(let r=profile.radius;r>=2.65;r-=.35){for(const [x,z] of candidates){
  if(Math.hypot(x/(it.rx*.94),z/(it.rz*.94))+ (r+.35)/Math.min(it.rx*.94,it.rz*.94)>1)continue;
  if(Math.hypot(x-it.dx,z-it.dz)<r+3.1)continue;
  if(props.some(p=>Math.hypot(x-p.x,z-p.z)<r+(p.r||Math.hypot(p.w||0,p.d||0))+.35))continue;
  if(!extraClear(x,z,r))continue;
  const m={id:profile.id,x:it.x+x,z:it.z+z,r,h:profile.height*r/profile.radius,top:Math.min(1.7,r*.42),profile};
  const angle=Math.atan2(-z,-x);m.points=[];for(let k=0;k<=24;k++){const t=k/24,a=angle+t*Math.PI*2*1.08,rr=(r+.08)*(1-t)+m.top*.62*t;m.points.push({x:m.x+Math.cos(a)*rr,z:m.z+Math.sin(a)*rr});}m.points.push({x:m.x,z:m.z});m.spot=m.points[12];return m;
 }}return null;
}
function create(T,scene,it,m,opts={}){
 const group=new T.Group();group.position.set(m.x,.60,m.z);group.name='V220_SUMMIT_'+m.id;scene.add(group);
 const mat=(color)=>new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness:.88});
 const add=(geo,ma,x,y,z)=>{const o=new T.Mesh(geo,ma);o.position.set(x,y,z);group.add(o);return o;};
 const box=(w,h,d,ma,x,y,z)=>add(new T.BoxGeometry(w,h,d),ma,x,y,z);
 const wood=mat('#956c43'),rail=mat('#e1c49a'),grass=mat('#669d3b'),path=mat('#d9b37b'),dark=mat('#334b48');
 add(new T.CylinderGeometry(m.top,m.r,m.h,64,1),grass,0,m.h/2,0);
 // continuous spiral ribbon: sample the same height function used by walking.
 const vertices=[],indices=[];const total=144,angle=Math.atan2(it.z-m.z,it.x-m.x),width=.84;
 for(let i=0;i<=total;i++){const t=i/total,a=angle+t*Math.PI*2*1.08,rr=(m.r+.08)*(1-t)+m.top*.62*t;for(const side of [-1,1]){const x=Math.cos(a)*(rr+side*width/2),z=Math.sin(a)*(rr+side*width/2);vertices.push(x,heightAt(m,m.x+x,m.z+z)+.035,z);}if(i<total){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();path.side=T.DoubleSide;add(geo,path,0,0,0);
 const deckR=m.top*.98;add(new T.CylinderGeometry(deckR,deckR,.08,32),wood,0,m.h+.01,0);
 const lights=[];const lampMat=new T.MeshStandardMaterial({color:0xffdca1,emissive:0xffbd63,emissiveIntensity:.08,roughness:.6});
 function lamp(x,z,y){add(new T.CylinderGeometry(.035,.05,.66,7),dark,x,y+.33,z);add(new T.SphereGeometry(.115,10,8),lampMat,x,y+.72,z);}
 function sign(text,detail,x,z,y,rotation){const c=document.createElement('canvas');c.width=512;c.height=208;const ctx=c.getContext('2d');ctx.fillStyle='#153a3b';ctx.fillRect(0,0,512,208);ctx.strokeStyle='#e9d2a3';ctx.lineWidth=10;ctx.strokeRect(8,8,496,192);ctx.textAlign='center';ctx.fillStyle='#fff8e7';ctx.font='bold 47px sans-serif';ctx.fillText(text,256,88,470);ctx.font='29px sans-serif';ctx.fillText(detail,256,145,470);const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;box(.07,1.02,.07,wood,x,y+.51,z);const o=add(new T.PlaneGeometry(1.45,.59),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false}),x,y+1.08,z);o.rotation.y=rotation;}
 for(const k of [0,5,10,15,20,24]){const p=m.points[k],dx=p.x-m.x,dz=p.z-m.z,L=Math.hypot(dx,dz)||1,x=dx+dx/L*.55,z=dz+dz/L*.55;lamp(x,z,heightAt(m,m.x+x,m.z+z));}
 [0,9,18].forEach((k,i)=>{const p=m.points[k],dx=p.x-m.x,dz=p.z-m.z,L=Math.hypot(dx,dz)||1,x=dx+dx/L*.57,z=dz+dz/L*.57;sign(['등산로 입구','정상 방향 ↑','전망대 ↑'][i],m.profile.title,x,z,heightAt(m,m.x+x,m.z+z),Math.atan2(dx,dz));});
 // rail segments leave the spiral entrance open; deck furniture stays at the edge.
 const last=m.points[24],entryAngle=Math.atan2(last.z-m.z,last.x-m.x);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;if(Math.abs(Math.atan2(Math.sin(a-entryAngle),Math.cos(a-entryAngle)))<.8)continue;const x=Math.cos(a)*deckR*.88,z=Math.sin(a)*deckR*.88;box(.07,.55,.07,rail,x,m.h+.30,z);const b=a+Math.PI/6;if(Math.abs(Math.atan2(Math.sin(b-entryAngle),Math.cos(b-entryAngle)))<.8)continue;const xx=Math.cos(b)*deckR*.88,zz=Math.sin(b)*deckR*.88;const bar=box(Math.hypot(xx-x,zz-z),.065,.065,rail,(x+xx)/2,m.h+.53,(z+zz)/2);bar.rotation.y=-Math.atan2(zz-z,xx-x);}
 const back=entryAngle+Math.PI, bx=Math.cos(back)*deckR*.64,bz=Math.sin(back)*deckR*.64;const bench=box(.9,.18,.35,wood,bx,m.h+.23,bz);bench.rotation.y=-back+Math.PI/2;
 const fx=Math.cos(back+.8)*deckR*.7,fz=Math.sin(back+.8)*deckR*.7;add(new T.CylinderGeometry(.055,.07,2.3,10),rail,fx,m.h+1.15,fz);
 const c=document.createElement('canvas');c.width=512;c.height=240;const ctx=c.getContext('2d');ctx.fillStyle=m.profile.color;ctx.fillRect(0,0,512,240);ctx.fillStyle='#ffffff';ctx.font='bold 57px sans-serif';ctx.textAlign='center';ctx.fillText(m.profile.name,256,112,460);ctx.font='30px sans-serif';ctx.fillText('SUMMIT  ·  '+String(m.id+1).padStart(2,'0'),256,175);const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;
 const flag=add(new T.PlaneGeometry(1.6,.75),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false}),fx+.78,m.h+1.85,fz);flag.name='landmark-flag';
 const marker=add(new T.TorusGeometry(.32,.065,8,24),new T.MeshBasicMaterial({color:0xffd77b,toneMapped:false}),m.spot.x-m.x,heightAt(m,m.spot.x,m.spot.z)+.65,m.spot.z-m.z);marker.visible=false;
 if(!opts.mobile&&T.PointLight){const l=new T.PointLight(0xffc878,.0,7,2);l.position.set(0,m.h+2,0);group.add(l);lights.push(l);}
 return {group,marker,update(night,near,t){lampMat.emissiveIntensity=night?.95:.08;lights.forEach(l=>l.intensity=night?.55:0);marker.visible=near;if(near&&!opts.reduced)marker.rotation.y=t*.001;}};
}
function mount(root,api){
 const key='pr.summit.photo-passport.v220';let saved={};try{const v=JSON.parse(localStorage.getItem(key)||'{}');if(v&&typeof v==='object'&&!Array.isArray(v))saved=v;}catch(_){}
 const count=()=>profiles.filter(p=>saved[p.id]).length;let current=null,expanded=false,photo=null,framed=true,focus=null,blobURL=null;
 const host=document.createElement('section');host.id='v220-guide';host.hidden=true;host.innerHTML='<button type="button" data-toggle aria-expanded="false">⛰ 전망대 · 포토 여권 <b data-count>0/6</b></button><div data-panel hidden><header><small>SUMMIT COLLECTION</small><button type="button" data-hide aria-label="안내 닫기">×</button></header><h3></h3><p data-desc></p><div data-state role="status"></div><div class="v220-actions"><button type="button" data-go>등산로 입구</button><button type="button" data-climb>정상까지 안내</button></div><div class="v220-mission"><b data-spot></b><p data-hint></p><div data-passport></div></div><button type="button" data-photo disabled>📷 기념촬영</button></div><button type="button" data-near hidden>📷 기념촬영</button>';root.append(host);
 const dlg=document.createElement('dialog');dlg.id='v220-photo';dlg.setAttribute('aria-label','전망대 기념사진');dlg.innerHTML='<header><div><small>SUMMIT PHOTO STUDIO</small><h2>나의 섬 여행</h2></div><button type="button" data-close>닫기</button></header><div class="v220-preview"><canvas aria-label="촬영한 섬 사진"></canvas></div><p role="status" data-result></p><div class="v220-photo-actions"><button type="button" data-frame aria-pressed="true">여행 엽서 프레임</button><button type="button" data-save>PNG 저장</button></div>';document.body.append(dlg);
 const q=s=>host.querySelector(s),d=s=>dlg.querySelector(s),panel=q('[data-panel]');
 function refreshPassport(){q('[data-count]').textContent=count()+'/6';q('[data-passport]').replaceChildren(...profiles.map(p=>{const s=document.createElement('span');s.className=saved[p.id]?'done':'';s.textContent=(saved[p.id]?'✓ ':'○ ')+p.name;return s;}));}
 function setExpanded(v){expanded=v;panel.hidden=!v;q('[data-toggle]').setAttribute('aria-expanded',String(v));}
 function update(s){current=s;if(!s||!s.active){host.hidden=true;return;}host.hidden=false;const p=profiles[s.id];if(host.dataset.island!==String(s.id)){host.dataset.island=s.id;q('h3').textContent=p.title;q('[data-desc]').textContent=p.desc;q('[data-spot]').textContent='숨은 포토스팟 · '+p.spot;q('[data-hint]').textContent=p.hint;refreshPassport();}const ready=s.peak||s.nearSpot;const msg=s.nearSpot?'포토스팟 발견! 지금 촬영하면 여권에 기록됩니다.':s.peak?'정상 도착 · 자유롭게 경치를 감상하세요.':s.onTrail?'등산로 탐방 중':'등산로 입구를 찾아보세요.';if(q('[data-state]').textContent!==msg)q('[data-state]').textContent=msg;q('[data-photo]').disabled=!ready;q('[data-near]').hidden=!ready||expanded;q('[data-climb]').disabled=!s.available;q('[data-go]').disabled=!s.available;}
 function compose(){if(!photo)return;const c=d('canvas'),ctx=c.getContext('2d'),src=photo.canvas;c.width=src.width;c.height=src.height;ctx.drawImage(src,0,0);if(framed){const w=c.width,h=c.height,scale=Math.max(1,w/1000),band=Math.min(h*.28,110*scale);const g=ctx.createLinearGradient(0,h-band,0,h);g.addColorStop(0,'#102537cc');g.addColorStop(1,'#081828');ctx.fillStyle=g;ctx.fillRect(0,h-band,w,band);ctx.fillStyle='#ffe0a0';ctx.font=`bold ${Math.min(31*scale,band*.35)}px sans-serif`;ctx.textBaseline='top';ctx.fillText(photo.profile.name+' · '+photo.label,18*scale,h-band+12*scale,w-36*scale);ctx.fillStyle='#fff';ctx.font=`${Math.min(17*scale,band*.22)}px sans-serif`;ctx.fillText('SUMMIT COLLECTION  /  '+photo.date,18*scale,h-band*.38,w-36*scale);}}
 function capture(){const s=current;if(!s?.active||!(s.peak||s.nearSpot)||dlg.open)return;let snap;try{snap=api.capture();if(!snap||!snap.width||!snap.height)throw Error('empty');}catch(e){q('[data-state]').textContent='촬영 실패 · 잠시 후 다시 시도하세요.';setExpanded(true);return;}const p=profiles[s.id];photo={canvas:snap,profile:p,label:s.nearSpot?p.spot:p.title,date:new Date().toLocaleDateString('ko-KR')};framed=true;d('[data-frame]').setAttribute('aria-pressed','true');compose();focus=document.activeElement;try{dlg.showModal();}catch(e){photo=null;return;}api.pause?.();let fresh=false;if(s.nearSpot&&!saved[s.id]){saved[s.id]=Date.now();fresh=true;try{localStorage.setItem(key,JSON.stringify(saved));}catch(_){}}refreshPassport();d('[data-result]').textContent=fresh?'포토스팟 발견! 여행 여권 '+count()+'/6 완성':s.nearSpot?'이미 발견한 포토스팟 · 다시 촬영했습니다.':'정상 기념사진 · 프레임을 선택하고 저장하세요.';}
 function close(){if(dlg.open)dlg.close();photo=null;d('canvas').width=1;d('canvas').height=1;api.resume?.();if(focus?.isConnected)focus.focus({preventScroll:true});focus=null;}
 q('[data-toggle]').onclick=()=>setExpanded(!expanded);q('[data-hide]').onclick=()=>setExpanded(false);q('[data-go]').onclick=()=>{api.navigate(false);setExpanded(false);};q('[data-climb]').onclick=()=>{api.navigate(true);setExpanded(false);};q('[data-photo]').onclick=q('[data-near]').onclick=capture;d('[data-close]').onclick=close;dlg.addEventListener('cancel',e=>{e.preventDefault();close();});dlg.addEventListener('close',()=>{if(!dlg.open&&photo)close();});d('[data-frame]').onclick=()=>{framed=!framed;d('[data-frame]').setAttribute('aria-pressed',String(framed));compose();};d('[data-save]').onclick=()=>{if(!photo)return;const p=photo;d('canvas').toBlob(blob=>{if(!blob){d('[data-result]').textContent='이미지 저장 실패 · 다시 시도하세요.';return;}if(blobURL)URL.revokeObjectURL(blobURL);const u=URL.createObjectURL(blob);blobURL=u;const a=document.createElement('a');a.href=u;a.download='summit-'+p.profile.id+'-'+Date.now()+'.png';a.click();setTimeout(()=>{URL.revokeObjectURL(u);if(blobURL===u)blobURL=null;},30000);},'image/png');};refreshPassport();return {update,dispose(){if(dlg.open)close();host.remove();dlg.remove();},count};
}
global.SummitV220={profiles,plan,heightAt,create,mount};
})(typeof window!=='undefined'?window:globalThis);
