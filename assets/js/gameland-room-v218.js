/* V218: lightweight, walkable 3D spatial projection on Canvas2D. No second WebGL context. */
(function(){'use strict';
const palette=[['#ff8069','#41285d','#142238'],['#44c9ff','#173d5a','#173047'],['#b38aff','#32215e','#20173f'],['#ffc064','#443025','#252a3a']];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function mount(host,zone,index,onGame){
 const colors=palette[index],accent=colors[0], canvas=document.createElement('canvas');canvas.className='v218-room-canvas';canvas.tabIndex=0;canvas.setAttribute('aria-label',zone.name+' 내부. 방향키로 이동, 드래그로 회전, 게임기 선택');
 const ctx=canvas.getContext('2d');if(!ctx)return ()=>{};
 const heading=document.createElement('div');heading.className='v218-room-heading';heading.textContent='실내 탐방 · '+zone.name;
 const controls=document.createElement('div');controls.className='v218-room-controls';controls.innerHTML='<button type="button" data-move="left" aria-label="왼쪽 회전">↶</button><button type="button" data-move="forward" aria-label="앞으로 이동">↑</button><button type="button" data-move="back" aria-label="뒤로 이동">↓</button><button type="button" data-move="right" aria-label="오른쪽 회전">↷</button><button type="button" data-reset>입구</button>';
 const status=document.createElement('p');status.className='v218-room-status';status.textContent='방향키 또는 버튼으로 이동하고, 게임기를 터치해 입장하세요.';host.append(heading,canvas,controls,status);
 let x=0,z=5.7,yaw=0,raf=0,prev=0,dead=false,drag=null,held=new Set(),hits=[],W=720,H=390;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const cabinets=zone.games.map((g,i)=>({x:(i-(zone.games.length-1)/2)*3.1,z:-3.8,key:g[0],name:g[1],col:[accent,'#63d4e5','#f4d276'][i]}));
 function reset(){x=0;z=5.7;yaw=0;draw(0);}
 function move(dir,dt){if(dir==='left')yaw-=dt*1.55;else if(dir==='right')yaw+=dt*1.55;else{const s=dir==='forward'?1:-1,nx=clamp(x+Math.sin(yaw)*dt*3.5*s,-5.1,5.1),nz=clamp(z-Math.cos(yaw)*dt*3.5*s,-5.3,6.1);if(!cabinets.some(b=>Math.abs(nx-b.x)<1.15&&Math.abs(nz-b.z)<.95)){x=nx;z=nz;}}}
 function view(p){const dx=p[0]-x,dz=p[2]-z,co=Math.cos(yaw),si=Math.sin(yaw);return [dx*co+dz*si,p[1]-1.65,dx*si-dz*co];}
 function project(v){const f=Math.min(W*.86,H*1.18);return [W/2+v[0]*f/v[2],H*.46-v[1]*f/v[2]];}
 function clip(v){const out=[],near=.22;for(let i=0;i<v.length;i++){let a=v[i],b=v[(i+1)%v.length],ia=a[2]>=near,ib=b[2]>=near;if(ia)out.push(a);if(ia!==ib){let t=(near-a[2])/(b[2]-a[2]);out.push(a.map((n,k)=>n+(b[k]-n)*t));}}return out;}
 let faces=[];
 function face(v,c,edge=null){let q=clip(v.map(view));if(q.length<3)return;faces.push({p:q.map(project),d:q.reduce((a,b)=>a+b[2],0)/q.length,c,edge});}
 function cube(a,b,c,w,h,d,cols){let X=a-w/2,Z=c-d/2;const p=[[X,b,Z],[X+w,b,Z],[X+w,b+h,Z],[X,b+h,Z],[X,b,Z+d],[X+w,b,Z+d],[X+w,b+h,Z+d],[X,b+h,Z+d]];[[0,1,2,3],[4,5,6,7],[0,4,7,3],[1,5,6,2],[3,2,6,7]].forEach((ix,i)=>face(ix.map(k=>p[k]),cols[i%cols.length]));}
 function poly(p,c,edge){ctx.beginPath();p.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();ctx.fillStyle=c;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=1;ctx.stroke();}}
 function draw(t){if(dead)return;faces=[];hits=[];ctx.fillStyle='#111a2a';ctx.fillRect(0,0,W,H);
 // Six-sided room and floor tiles, with actual perspective-correct clipping.
 face([[-6,0,-6],[6,0,-6],[6,0,7],[-6,0,7]],'#29384c');face([[-6,4,-6],[6,4,-6],[6,4,7],[-6,4,7]],'#17233a');
 face([[-6,0,-6],[6,0,-6],[6,4,-6],[-6,4,-6]],colors[1]);face([[-6,0,-6],[-6,0,7],[-6,4,7],[-6,4,-6]],colors[2]);face([[6,0,-6],[6,0,7],[6,4,7],[6,4,-6]],colors[2]);face([[-6,0,7],[6,0,7],[6,4,7],[-6,4,7]],'#152638');
 const roomEnd=faces.length;for(let i=-6;i<6;i++)for(let j=-6;j<7;j++)face([[i,0.014,j],[i+1,0.014,j],[i+1,0.014,j+1],[i,0.014,j+1]],(i+j)%2===0?'#34465a':'#293a4e','#435368');
 const tileEnd=faces.length;for(let j=-5;j<6;j+=2.2){cube(0,3.85,j,10,.09,.16,['#52677f','#90a5b6',accent]);}
 for(const side of [-1,1]){cube(side*5.82,.12,.2,.16,.14,11.7,[accent,accent,accent]);for(let j=-4;j<6;j+=2.5)cube(side*5.78,.65,j,.12,2.7,.12,[accent,accent,'#b3d0e2']);}
 // Distinct stage decor; cabinet positions are the interactive game endpoints.
 if(index===0){for(let k=0;k<7;k++)cube(-4.8+k*1.6,2.95,-5.75,.8,.3,.15,['#ffb46d','#f3d47c',accent]);}
 if(index===1){cube(0,.025,-.8,4.8,.025,4.8,['#2b8aa3','#2b8aa3','#2b8aa3']);cube(0,2.75,-5.6,2.4,.8,.12,['#c1eaff','#dbeeff',accent]);}
 if(index===2){for(let k=0;k<9;k++)cube((k-4)*.65,.2,-5.68,.45,.5+(k%3)*.8+(reduced?0:.25*Math.sin(t*.002+k)),.22,['#6842a3',accent,'#e2b6ff']);}
 if(index===3){for(let k=0;k<5;k++)cube((k-2)*1.9,3.05,-5.73,1.1,.45,.16,['#8f643a','#ffc064','#f4d9a2']);}
 for(const b of cabinets){cube(b.x,.015,b.z,2.05,.12,1.9,['#1d2537','#37485b','#4b5b70']);cube(b.x,.13,b.z,1.6,2.5,1.1,['#223148',b.col,'#192639','#31425a','#587088']);cube(b.x,1.16,b.z+.59,1.3,1.06,.15,['#111e2e','#111a2d','#12293c']);cube(b.x,.85,b.z+.68,1.66,.18,.55,['#24354b','#385976',b.col]);cube(b.x,2.4,b.z+.6,1.45,.3,.14,[b.col,b.col,b.col]);}
 // Painter ordering: room surfaces first, then local meshes.
 // Large floor/wall faces are drawn before geometry, tiled floor before cabinets.
 faces.slice(0,roomEnd).sort((a,b)=>b.d-a.d).forEach(f=>poly(f.p,f.c,f.edge));faces.slice(roomEnd,tileEnd).sort((a,b)=>b.d-a.d).forEach(f=>poly(f.p,f.c,f.edge));faces.slice(tileEnd).sort((a,b)=>b.d-a.d).forEach(f=>poly(f.p,f.c,f.edge));
 // Screen labels follow perspective, remain legible, and provide accurate touch bounds.
 for(const b of [...cabinets].sort((a,b)=>view([b.x,1,b.z])[2]-view([a.x,1,a.z])[2])){
 const v=view([b.x,1.8,b.z+.69]);if(v[2]<.3||z<b.z+.5)continue;const p=project(v),f=Math.min(W*.86,H*1.18),sw=clamp(f*1.4/v[2],28,W*.8),sh=sw*.73;if(p[0]+sw<0||p[0]-sw>W)continue;ctx.fillStyle='#09182b';ctx.fillRect(p[0]-sw/2,p[1]-sh/2,sw,sh);ctx.strokeStyle=b.col;ctx.lineWidth=2;ctx.strokeRect(p[0]-sw/2,p[1]-sh/2,sw,sh);ctx.textAlign='center';ctx.fillStyle=b.col;ctx.font=`bold ${clamp(sw*.115,10,21)}px system-ui`;ctx.fillText(b.name,p[0],p[1]-2,sw*.9);ctx.fillStyle='#f7faff';ctx.font=`${clamp(sw*.10,9,17)}px system-ui`;ctx.fillText('▶ PLAY',p[0],p[1]+sh*.26);hits.push({b,x:p[0]-sw/2,y:p[1]-sh/2,w:sw,h:sh});}
 ctx.fillStyle='#07101bd9';ctx.fillRect(10,10,Math.min(230,W-20),31);ctx.fillStyle='#fff';ctx.font='bold 13px system-ui';ctx.textAlign='left';ctx.fillText(zone.name+'  ·  '+cabinets.length+' GAME'+(cabinets.length>1?'S':''),20,30);}
 function resize(){const b=canvas.getBoundingClientRect(),r=Math.min(1.5,devicePixelRatio||1);W=Math.max(280,Math.round(b.width*r));H=Math.max(210,Math.round(b.height*r));canvas.width=W;canvas.height=H;draw(0);}
 const ro=new ResizeObserver(resize);ro.observe(canvas);
 const keyMap={ArrowUp:'forward',w:'forward',ArrowDown:'back',s:'back',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
 const keydown=e=>{if(!keyMap[e.key])return;e.preventDefault();e.stopPropagation();held.add(keyMap[e.key]);};const keyup=e=>{held.delete(keyMap[e.key]);};canvas.addEventListener('keydown',keydown);canvas.addEventListener('keyup',keyup);canvas.addEventListener('blur',()=>held.clear());
 controls.querySelectorAll('[data-move]').forEach(b=>{b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);held.add(b.dataset.move);move(b.dataset.move,.08);});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>held.delete(b.dataset.move)));b.addEventListener('click',e=>{if(e.detail===0)move(b.dataset.move,.22);});});controls.querySelector('[data-reset]').onclick=reset;
 canvas.addEventListener('pointerdown',e=>{canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,last:e.clientX,moved:false};});canvas.addEventListener('pointermove',e=>{if(!drag)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;if(drag.moved)yaw+=(e.clientX-drag.last)*.008;drag.last=e.clientX;});canvas.addEventListener('pointercancel',()=>drag=null);canvas.addEventListener('pointerup',e=>{if(!drag)return;const moved=drag.moved;drag=null;if(moved)return;let r=canvas.getBoundingClientRect(),px=(e.clientX-r.left)*W/r.width,py=(e.clientY-r.top)*H/r.height;const hit=[...hits].reverse().find(h=>px>=h.x&&px<=h.x+h.w&&py>=h.y&&py<=h.y+h.h);if(hit)onGame(hit.b.key,hit.b.name);});
 function loop(t){if(dead)return;raf=requestAnimationFrame(loop);if(document.hidden){prev=0;return;}if(prev&&t-prev<32)return;const dt=prev?Math.min(.065,(t-prev)/1000):0;prev=t;held.forEach(k=>move(k,dt));draw(t);}
 resize();raf=requestAnimationFrame(loop);return ()=>{dead=true;cancelAnimationFrame(raf);ro.disconnect();held.clear();};
}
window.GameLandRoomV218={mount};})();
