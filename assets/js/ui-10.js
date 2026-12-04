(function(){'use strict';
var dlg=document.getElementById('glb-asset-modal');if(!dlg)return;
var openBtn=document.getElementById('glb-preview-btn'),closeBtn=document.getElementById('glb-close'),
 select=document.getElementById('glb-model-select'),canvas=document.getElementById('glb-live-canvas'),
 lightSlider=document.getElementById('glb-light'),spinBtn=document.getElementById('glb-spin');
var assets;let initPromise=null;const originalLabel=openBtn.textContent;
function initialize(loaded){assets=loaded;
var labels={research_center:'AI 연구센터',data_center:'데이터 연구동',cbdc_center:'CBDC 연구센터',
 k_wallet_building:'K Wallet',quality_village_hall:'품질 마을',safepass_tower:'보안 인증탑',
 dome_atrium:'돔형 연구 아트리움',public_service_center:'공공서비스관',library_hall:'문서·도서관',
 science_hall:'과학기술관',history_hall:'역사인물관',project_01:'01 · AI 위임연구 3D 건물',project_02:'02 · CBDC 저널 3D 건물',project_03:'03 · FIFA 네트워크 3D 건물',project_04:'04 · CBDC 워룸 3D 건물',project_05:'05 · K Wallet 3D 건물',project_06:'06 · 관리자콘솔 3D 건물',project_07:'07 · SafePass 3D 건물',project_08:'08 · 계약 AI 3D 건물',project_09:'09 · 품질 마을 3D 건물',project_10:'10 · 문서 AI 3D 건물',project_11:'11 · KOIN OTP 3D 건물',project_12:'12 · 조팸스런 3D 건물',project_13:'13 · 조팸스 내비 3D 건물',project_14:'14 · 조팸스 GO 3D 건물',project_15:'15 · 조팸스 가든 3D 건물',mascot_green:'초록 한복 GLB',mascot_orange:'주황 헤드폰 GLB',mascot_black:'검정 한복 GLB',ai_monument:'AI 중앙 상징물',fountain:'중앙 분수',
 round_tree_green:'둥근 활엽수',round_tree_autumn:'가을 단풍나무',pine_tree:'침엽수',
 streetlamp:'스마트 가로등',bench:'공원 벤치',footbridge:'보행교',signboard:'마을 안내판',planter:'꽃 화단'};
select.replaceChildren();Object.keys(assets).forEach(function(key){var opt=document.createElement('option');opt.value=key;opt.textContent=labels[key]||key;select.appendChild(opt)});
select.value='project_01';
var gl=canvas.getContext('webgl',{antialias:true,alpha:false,depth:true,preserveDrawingBuffer:false}) || canvas.getContext('experimental-webgl');
if(!gl){v10SoftwareViewer();return;}
var VS='attribute vec3 a_pos;attribute vec3 a_col;attribute vec3 a_nor;uniform vec3 u_eye,u_forward,u_right,u_up,u_light;uniform vec2 u_wh;uniform float u_brightness;varying vec3 v_color;void main(){vec3 v=a_pos-u_eye;float d=max(0.1,dot(v,u_forward));float focal=u_wh.y*0.92;gl_Position=vec4(dot(v,u_right)*2.0*focal/u_wh.x,dot(v,u_up)*2.0*focal/u_wh.y,d-0.12,d);float lum=0.62+0.64*max(0.0,dot(normalize(a_nor),normalize(u_light)));v_color=clamp(a_col*lum*u_brightness,0.0,1.0);}',
 FS='precision mediump float;varying vec3 v_color;void main(){gl_FragColor=vec4(v_color,1.0);}';
function shader(type,code){var sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
var program=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,VS),fs=shader(gl.FRAGMENT_SHADER,FS);gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.detachShader(program,vs);gl.detachShader(program,fs);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
var locs={};for(var nm of ['a_pos','a_col','a_nor'])locs[nm]=gl.getAttribLocation(program,nm);
for(var nm of ['u_eye','u_forward','u_right','u_up','u_light','u_wh','u_brightness'])locs[nm]=gl.getUniformLocation(program,nm);
var buf=null,vertCount=0,center=[0,0,1],baseDistance=8,zoom=1,yaw=3.14,pitch=.16,spinning=true,pointer=null,raf=0,last=0;
function readAsset(name){
 var raw=atob(assets[name]),bytes=new Uint8Array(raw.length);for(var i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 var dv=new DataView(bytes.buffer),p=12,obj=null,bin=null;
 while(p+8<=bytes.length){var n=dv.getUint32(p,true),type=dv.getUint32(p+4,true);p+=8;
  if(type===0x4e4f534a)obj=JSON.parse(new TextDecoder().decode(bytes.subarray(p,p+n)));
  else if(type===0x004e4942)bin=bytes.subarray(p,p+n);
  p+=n;
 }
 if(!obj||!bin)throw Error('유효하지 않은 GLB');
 function accessor(index){var a=obj.accessors[index],v=obj.bufferViews[a.bufferView],size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],sz=a.componentType===5125||a.componentType===5126?4:a.componentType===5123?2:1,stride=v.byteStride||size*sz,offset=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),d=new DataView(bin.buffer),result=[];
 for(var i=0;i<a.count;i++)for(var j=0;j<size;j++){var at=offset+i*stride+j*sz,val=a.componentType===5126?d.getFloat32(at,true):a.componentType===5125?d.getUint32(at,true):a.componentType===5123?d.getUint16(at,true):d.getUint8(at);if(a.normalized){if(a.componentType===5121)val/=255;else if(a.componentType===5123)val/=65535;}result.push(val)}return {values:result,stride:size,count:a.count}}
 var floats=[],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],parts=0;
 (obj.meshes||[]).forEach(function(mesh){mesh.primitives.forEach(function(pr){var pos=accessor(pr.attributes.POSITION),color=pr.attributes.COLOR_0!==undefined?accessor(pr.attributes.COLOR_0):null,idx=pr.indices!==undefined?accessor(pr.indices):null;
 var count=idx?idx.values.length:pos.count;
 for(var k=0;k+2<count;k+=3){var vs=[],cs=[];for(var j=0;j<3;j++){var ii=idx?idx.values[k+j]:k+j,pi=ii*pos.stride,ci=ii*(color?color.stride:0),v=[pos.values[pi],pos.values[pi+1],pos.values[pi+2]],c=color?[color.values[ci],color.values[ci+1],color.values[ci+2]]:[.75,.85,.95];vs.push(v);cs.push(c);for(var a=0;a<3;a++){lo[a]=Math.min(lo[a],v[a]);hi[a]=Math.max(hi[a],v[a]);}}
  var a0=[vs[1][0]-vs[0][0],vs[1][1]-vs[0][1],vs[1][2]-vs[0][2]],b0=[vs[2][0]-vs[0][0],vs[2][1]-vs[0][1],vs[2][2]-vs[0][2]],nx=a0[1]*b0[2]-a0[2]*b0[1],ny=a0[2]*b0[0]-a0[0]*b0[2],nz=a0[0]*b0[1]-a0[1]*b0[0],len=Math.hypot(nx,ny,nz)||1;
  for(var m=0;m<3;m++){floats.push(vs[m][0],vs[m][1],vs[m][2],cs[m][0],cs[m][1],cs[m][2],nx/len,ny/len,nz/len)}
 }
 parts++;
 })});
 center=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2];baseDistance=Math.max(4,Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])*2.65);
 return {vertices:new Float32Array(floats),parts:parts};
}
function change(){if(!dlg.classList.contains('open')||gl.isContextLost())return;try{if(!buf)buf=gl.createBuffer();var v=readAsset(select.value);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,v.vertices,gl.STATIC_DRAW);vertCount=v.vertices.length/9;document.getElementById('glb-viewer-status').textContent=(labels[select.value]||select.value)+' · '+v.parts+'개 메시 · '+Math.floor(vertCount/3).toLocaleString()+'개 삼각형 · 실제 회전 가능';yaw=3.14;pitch=.16;zoom=1;}catch(err){document.getElementById('glb-viewer-status').textContent='모델 열기 오류: '+err.message;vertCount=0}}
function sub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function normal(a){var l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
function paint(ts){if(!dlg.classList.contains('open')||gl.isContextLost())return;
 if(document.hidden){last=ts;raf=requestAnimationFrame(paint);return;}
 if(spinning&&!pointer)yaw+=(Math.min(.05,(ts-last)/1000))*0.26;last=ts;
 var bounds=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.7),w=Math.round(Math.max(1,bounds.width)*dpr),h=Math.round(Math.max(1,bounds.height)*dpr);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 gl.viewport(0,0,w,h);gl.clearColor(.07,.17,.20,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 var dist=baseDistance*zoom,eye=[center[0]+dist*Math.sin(yaw)*Math.cos(pitch),center[1]+dist*Math.cos(yaw)*Math.cos(pitch),center[2]+dist*Math.sin(pitch)],f=normal(sub(center,eye)),r=normal(cross([0,0,1],f)),u=normal(cross(f,r));
 gl.useProgram(program);gl.uniform3fv(locs.u_eye,eye);gl.uniform3fv(locs.u_forward,f);gl.uniform3fv(locs.u_right,r);gl.uniform3fv(locs.u_up,u);gl.uniform3fv(locs.u_light,normal([-.35,.45,.8]));gl.uniform2f(locs.u_wh,w,h);gl.uniform1f(locs.u_brightness,Number(lightSlider.value));
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 for(var i=0;i<3;i++){var key=['a_pos','a_col','a_nor'][i],attr=locs[key];gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,3,gl.FLOAT,false,36,i*12)}
 if(vertCount)gl.drawArrays(gl.TRIANGLES,0,vertCount);
 raf=requestAnimationFrame(paint);
}
function open(){if(dlg.classList.contains('open'))return;if(gl.isContextLost()){document.getElementById('glb-viewer-status').textContent='그래픽 연결이 끊겼습니다. 페이지를 새로고침하세요.';return;}dlg.classList.add('open');dlg.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';change();last=performance.now();raf=requestAnimationFrame(paint)}
function close(){pointer=null;dlg.classList.remove('open');dlg.setAttribute('aria-hidden','true');document.body.style.overflow='';cancelAnimationFrame(raf);if(buf&&!gl.isContextLost())gl.deleteBuffer(buf);buf=null;vertCount=0;}
canvas.addEventListener('webglcontextlost',function(){close();openBtn.textContent='그래픽 연결 끊김 · 새로고침 필요';});openBtn.addEventListener('click',open);closeBtn.addEventListener('click',close);select.addEventListener('change',change);
function v12SyncPreview(){var names=['research_center','cbdc_center','data_center','data_center','k_wallet_building','k_wallet_building','safepass_tower','research_center','quality_village_hall','library_hall','safepass_tower','data_center','public_service_center','k_wallet_building','dome_atrium'];var i=names.indexOf(select.value),im=document.getElementById('v12-glb-preview'),src=select.value==='mascot_green'?document.getElementById('hero-avatar-image'):select.value==='mascot_orange'?document.getElementById('orange-avatar-image'):select.value==='mascot_black'?document.getElementById('black-avatar-image'):document.getElementById('v12-b'+Math.max(0,i));if(im&&src)im.src=src.src;}select.addEventListener('change',v12SyncPreview);openBtn.addEventListener('click',v12SyncPreview);v12SyncPreview();
spinBtn.addEventListener('click',function(){spinning=!spinning;spinBtn.setAttribute('aria-pressed',String(spinning));spinBtn.textContent=spinning?'자동 회전 켜짐':'자동 회전 꺼짐'});
canvas.addEventListener('pointerdown',function(e){pointer={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',function(e){if(!pointer||pointer.id!==e.pointerId)return;yaw-=(e.clientX-pointer.x)*.012;pitch=Math.max(.06,Math.min(1.45,pitch+(e.clientY-pointer.y)*.009));pointer.x=e.clientX;pointer.y=e.clientY});
function releasePointer(e){if(pointer&&pointer.id===e.pointerId)pointer=null;}canvas.addEventListener('pointerup',releasePointer);canvas.addEventListener('pointercancel',releasePointer);canvas.addEventListener('lostpointercapture',releasePointer);window.addEventListener('blur',()=>{pointer=null});document.addEventListener('visibilitychange',()=>{pointer=null;last=performance.now()});
canvas.addEventListener('wheel',function(e){e.preventDefault();zoom=Math.max(.5,Math.min(2.6,zoom*(e.deltaY>0?1.08:.92)))},{passive:false});
dlg.addEventListener('click',function(e){if(e.target===dlg)close()});window.addEventListener('keydown',function(e){if(e.key==='Escape'&&dlg.classList.contains('open'))close()});
function v10SoftwareViewer(){
 var ctx=canvas.getContext('2d',{alpha:false});if(!ctx){document.getElementById('glb-viewer-status').textContent='Canvas 렌더러를 사용할 수 없습니다';return;}
 var triangles=null,eyeDist=8,viewCenter=[0,0,1],swYaw=3.14,swPitch=.16,swZoom=1,rotating=true,lastFrame=0,frame=0,ptr=null;
 function norm(x){var l=Math.hypot(x[0],x[1],x[2])||1;return [x[0]/l,x[1]/l,x[2]/l]}
 function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
 function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
 function load(){if(!dlg.classList.contains('open'))return;try{var mod=readAsset(select.value);triangles=mod.vertices;eyeDist=baseDistance;viewCenter=center.slice();swYaw=3.14;swPitch=.16;swZoom=1;
 document.getElementById('glb-viewer-status').textContent=(labels[select.value]||select.value)+' · '+mod.parts+'개 실제 GLB 메시 · '+Math.floor(triangles.length/27).toLocaleString()+'개 삼각형 · 소프트웨어 입체 렌더링';
 }catch(err){triangles=null;document.getElementById('glb-viewer-status').textContent='모델을 불러올 수 없습니다: '+err.message}}
 function paint(time){if(!dlg.classList.contains('open'))return;frame=requestAnimationFrame(paint);if(document.hidden){lastFrame=time;return;}if(time-lastFrame<32)return;var dt=Math.min(.05,(time-lastFrame)/1000||0);lastFrame=time;if(rotating&&!ptr)swYaw+=dt*.28;
 var bounds=canvas.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.25),w=Math.max(1,Math.floor(bounds.width*ratio)),h=Math.max(1,Math.floor(bounds.height*ratio));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 var bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#244d57');bg.addColorStop(1,'#102e38');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#ffffff16';ctx.beginPath();ctx.ellipse(w/2,h*.83,w*.27,h*.055,0,0,6.283);ctx.fill();if(!triangles)return;
 var dist=eyeDist*swZoom,cp=Math.cos(swPitch),eye=[viewCenter[0]+dist*Math.sin(swYaw)*cp,viewCenter[1]+dist*Math.cos(swYaw)*cp,viewCenter[2]+dist*Math.sin(swPitch)],f=norm([viewCenter[0]-eye[0],viewCenter[1]-eye[1],viewCenter[2]-eye[2]]),r=norm(cross([0,0,1],f)),u=norm(cross(f,r)),focal=h*.95;
 var polys=[],level=Number(lightSlider.value),light=norm([-.35,.45,.8]);
 for(var i=0;i<triangles.length;i+=27){var points=[],dep=0,valid=true;for(var j=0;j<3;j++){
  var k=i+j*9,v=[triangles[k]-eye[0],triangles[k+1]-eye[1],triangles[k+2]-eye[2]],d=dot(v,f);if(d<.06){valid=false;break}dep+=d;
  points.push([w*.5+dot(v,r)*focal/d,h*.5-dot(v,u)*focal/d]);
 }if(!valid)continue;
 var lum=(.64+.62*Math.max(0,triangles[i+6]*light[0]+triangles[i+7]*light[1]+triangles[i+8]*light[2]))*level,
 color=[Math.floor(Math.min(255,Math.max(0,triangles[i+3]*255*lum))),Math.floor(Math.min(255,Math.max(0,triangles[i+4]*255*lum))),Math.floor(Math.min(255,Math.max(0,triangles[i+5]*255*lum)))];
 polys.push({p:points,d:dep,c:'rgb('+color.join(',')+')'});
 }
 polys.sort(function(a,b){return b.d-a.d});
 for(var j=0;j<polys.length;j++){var tri=polys[j],p=tri.p;ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);ctx.lineTo(p[1][0],p[1][1]);ctx.lineTo(p[2][0],p[2][1]);ctx.closePath();ctx.fillStyle=tri.c;ctx.fill();ctx.strokeStyle=tri.c;ctx.lineWidth=.35;ctx.stroke();}
 }
 function open(){if(dlg.classList.contains('open'))return;dlg.classList.add('open');dlg.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';load();lastFrame=0;frame=requestAnimationFrame(paint)}
 function close(){dlg.classList.remove('open');dlg.setAttribute('aria-hidden','true');document.body.style.overflow='';cancelAnimationFrame(frame);ptr=null;triangles=null;}
 openBtn.addEventListener('click',open);closeBtn.addEventListener('click',close);select.addEventListener('change',load);
 spinBtn.addEventListener('click',function(){rotating=!rotating;spinBtn.textContent=rotating?'자동 회전 켜짐':'자동 회전 꺼짐';spinBtn.setAttribute('aria-pressed',String(rotating))});
 canvas.addEventListener('pointerdown',function(e){ptr={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',function(e){if(!ptr||ptr.id!==e.pointerId)return;swYaw-=(e.clientX-ptr.x)*.012;swPitch=Math.max(.1,Math.min(1.4,swPitch+(e.clientY-ptr.y)*.009));ptr={x:e.clientX,y:e.clientY,id:e.pointerId}});
 function release(e){if(ptr&&ptr.id===e.pointerId)ptr=null;}canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);window.addEventListener('blur',()=>{ptr=null});document.addEventListener('visibilitychange',()=>{ptr=null;lastFrame=0});
 canvas.addEventListener('wheel',function(e){e.preventDefault();swZoom=Math.max(.55,Math.min(2.6,swZoom*(e.deltaY>0?1.1:.92)))},{passive:false});
 dlg.addEventListener('click',function(e){if(e.target===dlg)close()});window.addEventListener('keydown',function(e){if(e.key==='Escape'&&dlg.classList.contains('open'))close()});
}

}
window.openVillageModel147=function(key){if(!initPromise){openBtn.disabled=true;openBtn.textContent='모델 불러오는 중…';initPromise=window.loadVillageModels().then(initialize).catch(err=>{initPromise=null;document.getElementById('glb-viewer-status').textContent='모델 로딩 실패: '+err.message;throw err;}).finally(()=>{openBtn.disabled=false;openBtn.textContent=originalLabel;});}return initPromise.then(()=>{if(key){select.value=key;select.dispatchEvent(new Event('change',{bubbles:true}));}if(!dlg.classList.contains('open'))openBtn.click();}).catch(err=>{console.warn(err);openBtn.textContent='모델 로딩 실패 · 다시 시도';});};
function firstOpen(e){if(initPromise)return;e.stopImmediatePropagation();window.openVillageModel147();}
openBtn.addEventListener('click',firstOpen,true);
})();
