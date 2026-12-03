
(function(){
'use strict';
try{
var T=window.THREE, $=function(id){return document.getElementById(id)},root=$('world'),cv=$('scene');
var mobile=matchMedia('(max-width:670px)').matches,v114MobileSafe=mobile||(/Android|iPhone|iPad/i.test(navigator.userAgent||'')),lowMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
// V30: bound GPU texture allocations. Embedded source PNGs can otherwise exhaust
// Android WebGL texture memory and cause a whole-scene flash on context recovery.
var v30OriginalLoad=T.TextureLoader.prototype.load;
T.TextureLoader.prototype.load=function(url,onLoad,onProgress,onError){
  var result=v30OriginalLoad.call(this,url,function(texture){
    try{
      var image=texture.image, iw=image&&(image.naturalWidth||image.width),ih=image&&(image.naturalHeight||image.height);
      var limit=mobile?512:1024;
      if(iw&&ih&&Math.max(iw,ih)>limit){
        var ratio=limit/Math.max(iw,ih),c=document.createElement('canvas');
        c.width=Math.max(1,Math.round(iw*ratio));c.height=Math.max(1,Math.round(ih*ratio));
        var cx=c.getContext('2d',{alpha:true});cx.imageSmoothingEnabled=true;
        cx.imageSmoothingQuality='high';cx.drawImage(image,0,0,c.width,c.height);
        texture.image=c;texture.needsUpdate=true;
      }
      texture.generateMipmaps=false;
      texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;
    }catch(err){console.warn('Texture optimization skipped',err)}
    if(onLoad)onLoad(texture);
  },onProgress,function(err){if(result){var c=document.createElement("canvas");c.width=c.height=2;var ctx=c.getContext("2d");ctx.fillStyle="#fff5df";ctx.fillRect(0,0,2,2);result.image=c;result.generateMipmaps=false;result.minFilter=T.LinearFilter;result.needsUpdate=true;}if(onError)onError(err);console.warn("Texture load failed",url);});return result;
};

var stage4Low=mobile&&((navigator.deviceMemory||8)<=6||(navigator.hardwareConcurrency||8)<=6),stage4Cap=stage4Low?.70:mobile?.85:1.0,stage4Ratio=Math.min(devicePixelRatio||1,stage4Cap),stage4FPS=30,stage4Last=0,stage4Sample=0,stage4Count=0,stage4Slow=0,stage4InView=true;
var renderer=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:false,failIfMajorPerformanceCaveat:false});
renderer.setPixelRatio(stage4Ratio);renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=v114MobileSafe?T.LinearToneMapping:T.NoToneMapping;renderer.toneMappingExposure=1.02;
renderer.shadowMap.enabled=false;renderer.shadowMap.autoUpdate=false;
var scene=new T.Scene(), sky=new T.Color('#63c4de');scene.background=sky;renderer.setClearColor(sky,1);scene.fog=new T.FogExp2('#63c4de',.00055);
var cam=new T.PerspectiveCamera(43,1,.1,420),clock=new T.Clock();
var v30ContextLosses=0,v30FrameCount=0;window.villageDiagnostics=function(){return {contextLosses:v30ContextLosses,frames:v30FrameCount,renderer:renderer.info.render,canvas:[cv.width,cv.height]}};
var hemi=new T.HemisphereLight('#e4f6ff','#7faa56',.95);scene.add(hemi);
var sun=new T.DirectionalLight('#ffe2ab',1.28);sun.position.set(-16,33,24);sun.castShadow=!mobile;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-65;sun.shadow.camera.right=65;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;sun.shadow.normalBias=.035;sun.shadow.camera.near=1;sun.shadow.camera.far=95;sun.shadow.bias=-.001;scene.add(sun);
var ambience=new T.AmbientLight('#fff1dc',.16);scene.add(ambience);

// V16: physically based lighting rig – warm sunlight, cool facade fill and restrained rim.
var v16Fill=new T.DirectionalLight('#aad7f1',.34);v16Fill.position.set(19,17,-20);scene.add(v16Fill);
var v16Rim=new T.DirectionalLight('#ffc788',.24);v16Rim.position.set(-20,9,-6);scene.add(v16Rim);
// Turf color is set after the material palette is initialized.
var M=function(color,flat){return new T.MeshStandardMaterial({color:color,flatShading:flat!==false,roughness:.9,metalness:0})};
var mat={water:M('#37b7dd',false),edge:M('#e7f6fb'),grass:M('#82c74a'),land:M('#4d9b45'),path:M('#d8c39a'),pathBorder:M('#8c7455'),wood:M('#8c6a45'),roof:M('#2f88df'),wall:M('#d8e0de'),leaf:M('#33a14f'),white:M('#f6f2e8'),dark:M('#233a4a')};
function add(g,geo,ma,x,y,z){var o=new T.Mesh(geo,ma);o.position.set(x||0,y||0,z||0);o.castShadow=renderer.shadowMap.enabled;o.receiveShadow=renderer.shadowMap.enabled;g.add(o);return o}
function box(g,w,h,d,m,x,y,z){return add(g,new T.BoxGeometry(w,h,d),m,x,y,z)}
function cyl(g,rt,rb,h,n,m,x,y,z){return add(g,new T.CylinderGeometry(rt,rb,h,n||8),m,x,y,z)}
function sphere(g,r,m,x,y,z,detail){return add(g,detail===0?new T.IcosahedronGeometry(r,0):new T.SphereGeometry(r,12,9),m,x,y,z)}
function cone(g,r,h,m,x,y,z,n){return add(g,new T.ConeGeometry(r,h,n||6),m,x,y,z)}
// V10: tiny glTF 2.0 binary GLB parser for locally embedded, uncompressed models.
// It uses the already present Three.js scene graph, without an additional GLTFLoader request.
var V10_MODELS=JSON.parse(document.getElementById('embedded-glbs').textContent);
var V10_CACHE=Object.create(null), V10_STATS={embedded:Object.keys(V10_MODELS).length, placed:0, failed:[]};
window.__v10ModelStatus=V10_STATS;
function v10DecodeAccessor(gltf,bin,idx){
 var a=gltf.accessors[idx],view=gltf.bufferViews[a.bufferView],offset=bin.byteOffset+(view.byteOffset||0)+(a.byteOffset||0),
 comp=a.componentType,count=a.count,arity={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],
 bpe=comp===5126||comp===5125?4:comp===5123||comp===5122?2:1,
 stride=view.byteStride||arity*bpe,bytes=bin.buffer, dv=new DataView(bytes),out=new Float32Array(count*arity);
 function read(at){if(comp===5126)return dv.getFloat32(at,true);if(comp===5125)return dv.getUint32(at,true);if(comp===5123)return dv.getUint16(at,true);if(comp===5122)return dv.getInt16(at,true);if(comp===5121)return dv.getUint8(at);if(comp===5120)return dv.getInt8(at);return 0;}
 for(var i=0;i<count;i++)for(var j=0;j<arity;j++){
  var v=read(offset+i*stride+j*bpe);
  if(a.normalized){if(comp===5121)v/=255;else if(comp===5123)v/=65535;else if(comp===5120)v=Math.max(-1,v/127);else if(comp===5122)v=Math.max(-1,v/32767)}
  out[i*arity+j]=v;
 }
 return {data:out,arity:arity,count:count};
}
function v10ReadModel(key){
 if(V10_CACHE[key])return V10_CACHE[key];
 if(!V10_MODELS[key])throw Error('Missing embedded GLB '+key);
 var raw=atob(V10_MODELS[key]),bytes=new Uint8Array(raw.length);
 for(var i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 var b=bytes.buffer,dv=new DataView(b),magic=dv.getUint32(0,true);
 if(magic!==0x46546c67||dv.getUint32(4,true)!==2)throw Error('Invalid GLB '+key);
 var p=12,gltf=null,bin=null,decoder=new TextDecoder('utf-8');
 while(p+8<=bytes.length){var len=dv.getUint32(p,true),typ=dv.getUint32(p+4,true);p+=8;
  if(typ===0x4e4f534a)gltf=JSON.parse(decoder.decode(bytes.subarray(p,p+len)));
  if(typ===0x004e4942)bin=bytes.subarray(p,p+len);
  p+=len;
 }
 if(!gltf||!bin)throw Error('Missing GLB chunks '+key);
 var group=new T.Group();group.name='GLB_'+key;
 (gltf.meshes||[]).forEach(function(mesh){(mesh.primitives||[]).forEach(function(prim){
  if(prim.mode!==undefined&&prim.mode!==4)return;
  var pos=v10DecodeAccessor(gltf,bin,prim.attributes.POSITION),geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos.data,3));
  if(prim.indices!==undefined){var ix=v10DecodeAccessor(gltf,bin,prim.indices).data;
    var data=pos.count>65535?new Uint32Array(ix):new Uint16Array(ix);geo.setIndex(new T.BufferAttribute(data,1));}
  var opts={color:0xffffff,roughness:.37,metalness:.10,side:T.DoubleSide,flatShading:false};
  if(prim.attributes.COLOR_0!==undefined){
    var clr=v10DecodeAccessor(gltf,bin,prim.attributes.COLOR_0),rgb=new Float32Array(clr.count*3),minAlpha=1;
    for(var q=0;q<clr.count;q++){rgb[q*3]=clr.data[q*clr.arity];rgb[q*3+1]=clr.data[q*clr.arity+1];rgb[q*3+2]=clr.data[q*clr.arity+2];if(clr.arity===4)minAlpha=Math.min(minAlpha,clr.data[q*clr.arity+3]);}
    var vivid=new T.Color(), vh={h:0,s:0,l:0};
    for(var k=0;k<clr.count;k++){vivid.setRGB(rgb[k*3],rgb[k*3+1],rgb[k*3+2]).convertSRGBToLinear();vivid.getHSL(vh);if(vh.s>.08){vivid.setHSL(vh.h,Math.min(1,vh.s*1.22),vh.l>.25?Math.max(.19,vh.l*.83):vh.l);rgb[k*3]=vivid.r;rgb[k*3+1]=vivid.g;rgb[k*3+2]=vivid.b;}else{rgb[k*3]=vivid.r;rgb[k*3+1]=vivid.g;rgb[k*3+2]=vivid.b;}}
    geo.setAttribute('color',new T.BufferAttribute(rgb,3));opts.vertexColors=true;opts.color=0xffffff;opts.metalness=.02;opts.roughness=.65;
    // Stage 26: solid GLB scenery must not inherit the lowest vertex alpha.
    opts.transparent=false;opts.opacity=1;opts.depthWrite=true;
  }
  geo.computeVertexNormals();var meshObj=new T.Mesh(geo,new T.MeshStandardMaterial(opts));
  meshObj.castShadow=!mobile;meshObj.receiveShadow=!mobile;group.add(meshObj);
 });});
 if(group.children.length<1)throw Error('No geometry in '+key);
 V10_CACHE[key]=group;return group;
}
function v10Make(key,scale){
 try{var model=v10ReadModel(key).clone(true);model.name='v10_'+key;model.rotation.x=-Math.PI/2;
  model.scale.setScalar(scale||1);V10_STATS.placed++;return model;
 }catch(e){V10_STATS.failed.push(key+':'+e.message);return null;}
}

function rng(n){var x=Math.sin(n*127.1+45.2)*43758.5453123;return x-Math.floor(x)}
// V90: locally generated miniature-diorama PBR texture atlas; no external asset requests.
function v90Tex(kind){var c=document.createElement('canvas');c.width=c.height=256;var x=c.getContext('2d'),im=x.createImageData(256,256),d=im.data;
for(var y=0;y<256;y++)for(var u=0;u<256;u++){var i=(y*256+u)*4,n=rng(y*256+u+120),wave=Math.sin(u*.14+Math.sin(y*.11)*2)*Math.sin(y*.075),v=kind==='rock'?174+wave*27+n*48:kind==='wood'?170+Math.sin(u*.32+Math.sin(y*.025)*2)*24+n*38:kind==='leaf'?156+n*76+wave*15:kind==='sand'?207+n*42:kind==='wall'?218+n*31:kind==='roof'?195+n*41:204+n*38;d[i]=d[i+1]=d[i+2]=Math.max(0,Math.min(255,v));d[i+3]=255;}x.putImageData(im,0,0);
if(kind==='rock'){for(var k=0;k<26;k++){var yy=rng(k+217)*256;x.strokeStyle=k%2?'#70777c66':'#f5e8d477';x.lineWidth=.6+rng(k+80)*1.8;x.beginPath();x.moveTo(0,yy);for(var a=0;a<=256;a+=16)x.lineTo(a,yy+Math.sin(a*.026+k)*9+rng(k+a)*4);x.stroke();}}
if(kind==='roof'||kind==='wall'){var dy=kind==='roof'?32:64;for(var yy=0;yy<256;yy+=dy){x.fillStyle='#77777788';x.fillRect(0,yy,256,2);x.fillStyle='#ffffff88';x.fillRect(0,yy+2,256,2);for(var xx=(yy/dy%2)*32;xx<256;xx+=64){x.fillStyle='#88888888';x.fillRect(xx,yy,1,dy);}}}
var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}
var v90Maps={rock:v90Tex('rock'),wood:v90Tex('wood'),leaf:v90Tex('leaf'),sand:v90Tex('sand'),wall:v90Tex('wall'),roof:v90Tex('roof')};
function v90Material(m,key,bump){
 // V114: avoid the shared canvas map/bump shader path on mobile GPUs.
 if(v114MobileSafe){m.map=null;m.bumpMap=null;m.bumpScale=0;m.userData.v61Keep=true;}
 else{m.map=v90Maps[key];m.bumpMap=v90Maps[key];m.bumpScale=bump||.035;}
 m.needsUpdate=true;return m;
}
v90Material(mat.wood,'wood',.045);mat.edge.color.set('#e4cd94');v90Material(mat.edge,'sand',.025);mat.land.color.set('#827e73');v90Material(mat.land,'rock',.12);
var v90Canopies=[],v90Bark=new T.MeshStandardMaterial({color:'#795031',roughness:.92});v90Material(v90Bark,'wood',.06);

var ground=add(scene,new T.PlaneGeometry(700,700),mat.water,0,-.9,0);ground.rotation.x=-Math.PI/2;ground.receiveShadow=false;
// Genuine elevated terrain: irregular, beveled layers; not a pasted island image.
var islandPts=[];for(var j=0;j<72;j++){var a=j*Math.PI*2/72,rr=1+.022*Math.sin(a*5)+.017*Math.cos(a*9);islandPts.push([Math.cos(a)*53*rr,Math.sin(a)*34.6*rr])}
function islandShape(f){var q=new T.Shape();islandPts.forEach(function(v,k){var x=v[0]*f,z=v[1]*f;if(k===0)q.moveTo(x,z);else q.lineTo(x,z)});q.closePath();return q}
function islandLayer(f,height,y,ma){var g=new T.ExtrudeGeometry(islandShape(f),{depth:height,bevelEnabled:true,bevelThickness:f===.98?.025:.13,bevelSize:f===.98?.035:.17,bevelSegments:1,curveSegments:10});g.rotateX(Math.PI/2); // y extrusion points negative
return add(scene,g,ma,0,y,0)}
islandLayer(1.02,.9,.1,mat.land);islandLayer(1.0,.22,.25,mat.edge);islandLayer(.98,.2,.52,mat.grass);
// V15: textured grassy island surface instead of a flat, washed-out plane.
var turfCanvas=document.createElement('canvas');turfCanvas.width=512;turfCanvas.height=512;
var tc=turfCanvas.getContext('2d');tc.fillStyle='#438f32';tc.fillRect(0,0,512,512);
for(var j=0;j<4200;j++){
 var tx=rng(j+1204)*512,tz=rng(j+8704)*512,rad=.5+rng(j+3007)*4;
 tc.globalAlpha=.16+rng(j+6023)*.20;tc.fillStyle=j%4===0?'#246329':j%4===1?'#83ba45':'#4d992f';
 tc.beginPath();tc.ellipse(tx,tz,rad,rad*.45,j*.73,0,Math.PI*2);tc.fill();
}
tc.globalAlpha=1;
var turfTexture=new T.CanvasTexture(turfCanvas);turfTexture.wrapS=turfTexture.wrapT=T.RepeatWrapping;turfTexture.repeat.set(.16,.21);
turfTexture.encoding=T.sRGBEncoding;
var turfMesh=new T.Mesh(new T.ShapeGeometry(islandShape(.98)),(v114MobileSafe?new T.MeshLambertMaterial({color:'#82b94a',side:T.DoubleSide}):new T.MeshStandardMaterial({map:turfTexture,roughness:1,metalness:0,side:T.DoubleSide})));
turfMesh.rotation.x=Math.PI/2;turfMesh.position.y=.561;turfMesh.receiveShadow=!mobile;scene.add(turfMesh);

// Visible routes that wind through the island. Thick curved strips with outlines and moving guide dots.
var guideRoutes=[],guideDots=[];
var v90Pave=document.createElement('canvas');v90Pave.width=v90Pave.height=256;var v90pc=v90Pave.getContext('2d');v90pc.fillStyle='#cfb288';v90pc.fillRect(0,0,256,256);for(var y=0;y<12;y++)for(var x=-1;x<12;x++){var bw=22,bh=22,xx=x*bw+(y%2)*11,yy=y*bh,n=198+Math.floor(rng(x+13+y*29)*24),r=n,g=n-15,b=n-36;v90pc.fillStyle='rgb('+r+','+g+','+b+')';v90pc.fillRect(xx+1,yy+1,20,20);v90pc.strokeStyle='rgba(246,233,202,.75)';v90pc.strokeRect(xx+1.5,yy+1.5,19,19);v90pc.fillStyle='rgba(104,81,48,.10)';v90pc.fillRect(xx+2,yy+2,18,3);v90pc.fillRect(xx+2,yy+2,3,18);}for(var i=0;i<65;i++){var px=Math.floor(rng(i+401)*256),py=Math.floor(rng(i+551)*256),rad=.6+rng(i+601)*1.2;v90pc.fillStyle='rgba(145,118,84,.12)';v90pc.beginPath();v90pc.arc(px,py,rad,0,Math.PI*2);v90pc.fill();}var v90Paving=new T.CanvasTexture(v90Pave);v90Paving.wrapS=v90Paving.wrapT=T.RepeatWrapping;v90Paving.encoding=T.sRGBEncoding;mat.path.color.set(v114MobileSafe?'#ead5ae':'#ffffff');mat.path.map=v90Paving;mat.path.bumpMap=v114MobileSafe?null:v90Paving;mat.path.bumpScale=v114MobileSafe?0:.022;mat.path.roughness=.92;

function path(points,w){var pts=points.map(function(p){return new T.Vector3(p[0],.55,p[1])});var c=new T.CatmullRomCurve3(pts);c.roadWidth=w;guideRoutes.push(c);for(var border=0;border<2;border++){var ma=border?mat.path:mat.pathBorder,wide=w+(border?0:.28),geo=new T.BufferGeometry(),vs=[],ix=[],N=Math.max(40,pts.length*15);for(var k=0;k<=N;k++){var t=k/N,pos=c.getPoint(t),v=c.getTangent(t).normalize(),px=-v.z,pz=v.x;vs.push(pos.x+px*wide/2,.575+(border?.034:0),pos.z+pz*wide/2,pos.x-px*wide/2,.575+(border?.034:0),pos.z-pz*wide/2);if(k<N){var b=k*2;ix.push(b,b+2,b+1,b+1,b+2,b+3)}}geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));var v90uv=[];for(var k=0;k<vs.length;k+=3)v90uv.push(vs[k]/3.2,vs[k+2]/3.2);geo.setAttribute('uv',new T.Float32BufferAttribute(v90uv,2));geo.setIndex(ix);geo.computeVertexNormals();ma.side=T.DoubleSide;var mesh=new T.Mesh(geo,ma);mesh.receiveShadow=false;scene.add(mesh)}}
path([[-17,2],[-12,1],[-7,0],[-2,1],[4,0],[9,1],[16,2]],1.5);
path([[-13,-8],[-9,-5],[-4,-3],[1,-3],[7,-4],[13,-7]],1.15);
path([[-10,7],[-5,5],[-1,3],[5,5],[11,8]],1.15);
path([[1,-10],[0,-6],[0,-2],[2,2],[1,7],[2,10]],1.12);
path([[-17,-1],[-14,-4],[-13,-8]],1.05);path([[16,2],[14,5],[11,8]],1.05);
// modern plaza accents
for(var sgn=0;sgn<4;sgn++){var kiosk=new T.Group();kiosk.position.set([-6.5,6.5,-6.5,6.5][sgn],.58,[-5,-5,5,5][sgn]);scene.add(kiosk);box(kiosk,.7,.42,.7,M('#eef7ff'),0,.22,0);box(kiosk,.82,.08,.82,M('#5a8fe0'),0,.47,0);box(kiosk,.45,.28,.05,M('#6bc7ff'),0,.26,.38);}
// V99: the former pond at (-4, 8) was removed from the road/stream junction. It is rebuilt in a clear grass plot below.
var pond=null;
// Waterfront ripples and drifting boats
var rippleMat=new T.MeshBasicMaterial({color:'#f0fffc',transparent:true,opacity:.38,side:T.DoubleSide});
var ripples=[];for(var j=0;j<28;j++){var a=j*2.399,r=23+6*rng(j+91),mesh=add(scene,new T.RingGeometry(.28+.22*rng(j+15),.32+.24*rng(j+15),18,1,0,Math.PI*1.1),rippleMat,Math.cos(a)*r,-.864,Math.sin(a)*r*.74);mesh.rotation.x=-Math.PI/2;mesh.rotation.z=a;ripples.push(mesh)}
function dock(x,z){box(scene,2.4,.2,.7,mat.wood,x,.53,z);for(var q of [-1,1])cyl(scene,.075,.08,1,6,mat.wood,x+q*1,.2,z)}
var boats=[];for(var j=0;j<3;j++){var a=1+j*2.14;var b=new T.Group();scene.add(b);b.position.set(Math.cos(a)*68,-.65,Math.sin(a)*47);var hull=cyl(b,.65,.38,.26,9,M(j%2?'#fff7ce':'#d49b74'),0,0,0);hull.scale.z=1.6;box(b,.1,1.25,.1,mat.wood,0,.7,0);var sail=new T.Mesh(new T.ConeGeometry(.58,1.1,3),M(j%2?'#fef5e0':'#df8867'));sail.position.set(.15,.75,0);sail.rotation.y=Math.PI/2;b.add(sail);boats.push(b)}
// Botanical variety: natural clustering, no overlapping central paths or buildings.
var roofColors=['#5a8fe0','#30b1ba','#ff9c49','#7c8fe8','#4f7fca'];
var leaves=['#4c9861','#74b56c','#3da5ad','#f0a44a','#5fb6cc','#9dca59'];
var matsLeaf=leaves.map(function(c){return M(c)}),trunk=M('#805131');
// V93 tree style refresh: unify every island tree to the plush rounded look from the reference shots,
// with a bright grass base, stones, mini grass tufts and small flowers around the trunk.
var V15_leaves=['#99cb5d','#b8d46a','#65b5bd','#a9c2ac','#d0ba85','#f49b39','#f5c89d','#7ec78a'].map(function(c){
 return new T.MeshStandardMaterial({color:c,roughness:.9,metalness:0,flatShading:false});
});
var V15_wood=v90Bark;V15_leaves.forEach(function(m){v90Material(m,'leaf',.055)});
var V93_grassDisk=new T.MeshStandardMaterial({color:'#9fdd36',roughness:.96,metalness:0});
var V93_detailStone=M('#bcc2c8');
var V93_detailStem=M('#66a93b');
var V93_detailFlower=[M('#fff8f0'),M('#ffe273'),M('#f6a4c2'),M('#ffd678')];V93_detailFlower.forEach(function(m){m.userData.v61Keep=true;});
var solidProps=[{x:-6.5,z:-5,r:.43},{x:6.5,z:-5,r:.43},{x:-6.5,z:5,r:.43},{x:6.5,z:5,r:.43},{x:-19.2,z:2,r:.19},{x:-14.8,z:2,r:.19}];
// V96: reference-inspired sculpted vegetation; shared geometry and protected colors.
function v96Mat(c,vc){var m=new T.MeshStandardMaterial({color:c,vertexColors:!!vc,roughness:.72,metalness:0});m.userData.v61Keep=true;return m;}
var v96White=v96Mat(0xffffff,true),v96Bark=v96Mat('#a95a20'),v96Grass=v96Mat('#91cd19'),v96Stone=v96Mat('#d8d5cc'),v96Blade=v96Mat('#48a520');
var v96Unit=new T.SphereGeometry(1,12,10),v96RockGeo=new T.IcosahedronGeometry(1,1),v96Disk=new T.CylinderGeometry(.72,.75,.065,32),v96StemGeo=new T.CylinderGeometry(.012,.018,.13,6);
function v96Mesh(g,geo,m,x,y,z,sx,sy,sz){var o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=!mobile;o.receiveShadow=!mobile;g.add(o);return o;}
// Merge static pieces once into a reusable indexed-free geometry with per-vertex colors.
function v96Merge(parts){var pos=[],nor=[],colors=[],tmp=new T.Vector3(),nn=new T.Vector3(),nm=new T.Matrix3();parts.forEach(function(q){var geo=q.geo.index?q.geo.toNonIndexed():q.geo,pa=geo.attributes.position,na=geo.attributes.normal;nm.getNormalMatrix(q.matrix);for(var i=0;i<pa.count;i++){tmp.fromBufferAttribute(pa,i).applyMatrix4(q.matrix);nn.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();pos.push(tmp.x,tmp.y,tmp.z);nor.push(nn.x,nn.y,nn.z);var c=typeof q.color==='function'?q.color(tmp):q.color;colors.push(c.r,c.g,c.b);}if(geo!==q.geo)geo.dispose();});var out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('normal',new T.Float32BufferAttribute(nor,3));out.setAttribute('color',new T.Float32BufferAttribute(colors,3));out.computeBoundingSphere();return out;}
function v96Part(geo,x,y,z,sx,sy,sz,color,quat){return {geo:geo,matrix:new T.Matrix4().compose(new T.Vector3(x,y,z),quat||new T.Quaternion(),new T.Vector3(sx,sy,sz)),color:typeof color==='function'?color:new T.Color(color)};}
// Radial flower: five rounded petals with a contrasting center.
var v96FlowerGeo=(function(){var p=[];for(var i=0;i<5;i++){var a=i*Math.PI*2/5;p.push(v96Part(v96Unit,Math.cos(a)*.53,0,Math.sin(a)*.53,.55,.24,.55,0xffffff));}p.push(v96Part(v96Unit,0,.13,0,.34,.27,.34,'#ffce38'));return v96Merge(p);})();
var v96FlowerMaterials=new Map();function v96FlowerMat(mat){var c=mat.color.getHex();if(!v96FlowerMaterials.has(c))v96FlowerMaterials.set(c,v96Mat(c,true));return v96FlowerMaterials.get(c);}
var v96TuftGeo=(function(){var p=[];for(var i=0;i<5;i++){var a=i*2.39996,q=new T.Quaternion().setFromAxisAngle(new T.Vector3(Math.sin(a),0,-Math.cos(a)),.45);p.push(v96Part(v96Unit,Math.cos(a)*.055,.105,Math.sin(a)*.055,.055,.15,.045,i%2?'#78c72c':'#3d9a25',q));}return v96Merge(p);})();
function v93GrassTuft(parent,x,z,s,raise){v96Mesh(parent,v96TuftGeo,v96White,x,(raise||0)+.035,z,s,s,s);}
function v93Flower(parent,x,z,s,mat,raise){raise=raise||0;v96Mesh(parent,v96StemGeo,v96Blade,x,raise+.065*s,z,s,s,s);v96Mesh(parent,v96FlowerGeo,v96FlowerMat(mat),x,raise+.14*s,z,.10*s,.10*s,.10*s);}
function v93TreeBase(g,size,id){v96Mesh(g,v96Disk,v96Grass,0,.035,0,size,size,size);v96Mesh(g,v96RockGeo,v96Stone,-.39*size,.115*size,.27*size,.18*size,.12*size,.145*size);v96Mesh(g,v96RockGeo,v96Stone,-.57*size,.075*size,.16*size,.065*size,.045*size,.06*size);for(var i=0;i<3;i++){var a=i*2.1+.7;v93GrassTuft(g,Math.cos(a)*.48*size,Math.sin(a)*.48*size,size,.06*size);}for(var i=0;i<2;i++)v93Flower(g,(i?-.32:.42)*size,(i?-.40:.27)*size,.92*size,V93_detailFlower[0],.06*size);}
// Scalloped dome, with a soft rounded perimeter and layered petal-like foliage.
function v96Scallop(pine){var geo=new T.SphereGeometry(1,stage4Low?32:48,stage4Low?14:22),a=geo.attributes.position;for(var i=0;i<a.count;i++){var x=a.getX(i),y=a.getY(i),z=a.getZ(i),theta=Math.atan2(z,x),t=(y+1)/2,r=Math.hypot(x,z),l=.5+.5*Math.cos(theta*(pine?9:8));if(pine){var h=Math.pow(t,.75);var rad=(1-h)*1.04*Math.pow(Math.min(1,t*12),.3);rad*=1+.11*l*Math.pow(1-t,3);var yy=h-.10*l*Math.exp(-Math.pow((t-.12)*7,2));a.setXYZ(i,Math.cos(theta)*rad,yy,Math.sin(theta)*rad);}else{var k=1+.16*l*Math.pow(r,2)+.05*Math.cos(theta*8+y*8)*r;a.setXYZ(i,x*k,y*.72,z*k);}}geo.computeVertexNormals();geo.computeBoundingSphere();return geo;}
var v96Dome=v96Scallop(false),v96Pine=v96Scallop(true);
function v96Crown(autumn){var parts=[],lo=new T.Color(autumn?'#ed5108':'#278914'),hi=new T.Color(autumn?'#ffeb16':'#c4f51a');function shade(v){return lo.clone().lerp(hi,Math.max(0,Math.min(1,(v.y-1.03)/1.38)));}var centers=[[0,1.91,0,.63],[-.56,1.44,.10,.53],[.56,1.45,.12,.54],[0,1.47,-.51,.51],[0,1.36,.50,.43]];centers.forEach(function(c){parts.push(v96Part(v96Dome,c[0],c[1],c[2],c[3],c[3],c[3],shade));for(var j=0;j<7;j++){var a=j*2*Math.PI/7;parts.push(v96Part(v96Unit,c[0]+Math.cos(a)*c[3]*.62,c[1]+c[3]*.40,c[2]+Math.sin(a)*c[3]*.62,c[3]*.40,c[3]*.20,c[3]*.40,shade));}parts.push(v96Part(v96Unit,c[0],c[1]+c[3]*.58,c[2],c[3]*.38,c[3]*.18,c[3]*.38,shade));});return v96Merge(parts);}
var v96Crowns=[v96Crown(false),v96Crown(true)],v96PineCrown=(function(){var p=[],cols=['#13965a','#38c52e','#86e92b'];for(var i=0;i<3;i++){p.push(v96Part(v96Pine,0,.76+i*.49,0,.82-i*.17,1.00-i*.06,.82-i*.17,cols[i]));}return v96Merge(p);})();
function v96Branch(parts,from,to,r1,r2){var a=new T.Vector3(...from),b=new T.Vector3(...to),delta=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5),geo=new T.CylinderGeometry(r2,r1,delta.length(),12),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());parts.push(v96Part(geo,mid.x,mid.y,mid.z,1,1,1,'#ae5e24',q));}
var v96Trunks=[false,true].map(function(pine){var p=[];v96Branch(p,[0,.06,0],[0,.50,0],.29,.18);v96Branch(p,[0,.49,0],[0,pine?1.12:1.67,0],.18,.09);if(!pine)for(var i=0;i<4;i++){var a=i*Math.PI/2+.3;v96Branch(p,[0,.66,0],[Math.cos(a)*.37,1.13,Math.sin(a)*.37],.13,.085);v96Branch(p,[Math.cos(a)*.37,1.13,Math.sin(a)*.37],[Math.cos(a)*.61,1.56,Math.sin(a)*.61],.085,.035);}for(var i=0;i<5;i++){var a=i*2*Math.PI/5;v96Branch(p,[Math.cos(a)*.30,.08,Math.sin(a)*.30],[0,.34,0],.075,.10);}var geo=v96Merge(p);p.forEach(function(q){q.geo.dispose()});return geo;});
// V99: use the original embedded GLB tree assets that already exist in model-pack-1.js.
// These are the exact authored round_tree_green / pine_tree / round_tree_autumn models,
// not procedural approximations. The V93-style grass, stones and flowers remain at each base.
var v99TreeAssetCounts={round_tree_green:0,pine_tree:0,round_tree_autumn:0,fallback:0};
// V15 tree renderer: same three embedded GLB assets, with the reference's scale and fallback silhouette.
var V15_treeLeaves=['#399b51','#61b75d','#d98a2e','#e7aa46','#28896a','#7ebe4e'].map(function(c){
 return new T.MeshStandardMaterial({color:c,roughness:.82,metalness:0,flatShading:false});
});
var V15_treeWood=new T.MeshStandardMaterial({color:'#815438',roughness:.88});
function v96TreeModel(parent,x,z,size,id,type,y){
 var g=new T.Group();g.position.set(x,y,z);parent.add(g);
 // Keep the decorative grass disk, stones and flowers on the ground group itself.
 // If attached to the GLB child, the GLB's axis correction rotates the base upright.
 v93TreeBase(g,size,id);
 var kind=type===0?'pine_tree':(type===2?'round_tree_autumn':'round_tree_green');
 var model=v10Make(kind,size*(kind==='pine_tree'?1.38:1.22));
 if(model){
  // Randomize yaw on the parent group so the tree stays upright.
  g.rotation.y=id*.73;
  model.traverse(function(o){if(o&&o.isMesh){o.castShadow=!mobile;o.receiveShadow=!mobile;}});
  g.add(model);
  v99TreeAssetCounts[kind]++;
 }else{
  // Safe fallback is confined to this tree group; terrain and other scene objects are untouched.
  var isPine=type===0,autumn=type===2;
  var trunk=new T.Mesh(new T.CylinderGeometry(.135*size,.205*size,1.24*size,11),V15_treeWood);
  trunk.position.y=.62*size;trunk.castShadow=!mobile;g.add(trunk);
  if(isPine){
   for(var j=0;j<3;j++){
    var layer=new T.Mesh(new T.ConeGeometry((.77-j*.11)*size,(1.23-j*.10)*size,14),V15_treeLeaves[j%2?4:0]);
    layer.position.y=(1.31+j*.45)*size;layer.rotation.y=id*.18+j*.3;layer.castShadow=!mobile;g.add(layer);
   }
  }else{
   for(var j=0;j<7;j++){
    var angle=j*Math.PI*2/7,rad=j<5?.50:.22;
    var ball=new T.Mesh(new T.SphereGeometry((.48+(j%3)*.06)*size,14,11),V15_treeLeaves[autumn?2+(j%2):(id+j)%V15_treeLeaves.length]);
    ball.position.set(Math.cos(angle)*rad*size,(1.69+(j%3)*.21)*size,Math.sin(angle)*rad*size*.73);
    ball.scale.y=.88;ball.castShadow=!mobile;g.add(ball);
   }
  }
  v99TreeAssetCounts.fallback++;
 }
 var shade=new T.Mesh(new T.CircleGeometry(.62*size,20),new T.MeshBasicMaterial({color:'#235b35',transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide}));
 shade.rotation.x=-Math.PI/2;shade.position.y=.037;g.add(shade);
 return g;
}
function tree(x,z,size,id,type){
 solidProps.push({x:x,z:z,r:Math.max(.24,size*.29)});
 v90Canopies.push({x:x,z:z,size:size,id:id,pine:type===0});
 return v96TreeModel(scene,x,z,size,id,type,.555);
}
window.__v99TreeAssetCounts=v99TreeAssetCounts;
var coords=[[-15,5],[-11,7],[-7,8],[-3,10],[2,10],[7,9],[11,7],[15,5],[-17,-3],[-13,-6],[-9,-9],[-5,-10],[1,-10],[6,-10],[12,-7],[17,-2],[-16,0],[-12,2],[-8,3],[-3,4],[6,2],[11,4],[15,0],[-12,-1],[-7,-1],[-3,-7],[4,-7],[10,-1]];
// Each major building has a protective clearing.
var POS=Array.from({length:15},function(_,i){var a=-Math.PI+i*2*Math.PI/15;return [46*Math.cos(a),29*Math.sin(a)];});
S.forEach(function(p,i){p.x=POS[i][0];p.z=POS[i][1]});
// Stage 2: connected exhibition concourse and radial access lanes.
var plazaCenter=[1.35,-1.45];
var ring=POS.map(function(p){return [p[0]*.86,p[1]*.86]});
path(ring.concat([ring[0]]),2.25);
POS.forEach(function(p,i){path([ring[i],p],1.55);});
function v70FrontBlocked(x,z){return POS.some(function(p){var fa=Math.atan2(1.35-p[0],-1.45-p[1]),fx=Math.sin(fa),fz=Math.cos(fa),dx=x-p[0],dz=z-p[1],along=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);return along>-1.5&&along<13&&side<3.8;});}
[0,3,6,9,12].forEach(function(i){path([plazaCenter,[ring[i][0]*.45,ring[i][1]*.45],ring[i]],2.05);});
// V80: flowing stream (pond -> north sea), bridge deck lift and stone-pagoda yard clearing.
var v80StreamPts=[[-2.3,8.35],[0.6,9.05],[3.4,9.0],[6.2,8.9],[8.3,7.2],[9.4,4.4],[10.1,1.4],[10.0,-1.8],[10.4,-5.3],[11.2,-9.5],[11.0,-14],[11.4,-19],[11.9,-24],[12.6,-28.5],[13.1,-32.8]];
var v80Curve=new T.CatmullRomCurve3(v80StreamPts.map(function(p){return new T.Vector3(p[0],.6,p[1])}));v80Curve.arcLengthDivisions=600;
var v80Len=v80Curve.getLength(),v80Samples=[];for(var v80k=0;v80k<=300;v80k++)v80Samples.push(v80Curve.getPointAt(v80k/300));
var v80PagodaPos=[3.2,14.0],v80Bridges=[],v80WaterMat=null,v80FountainJets=null;
function v80StreamNear(x,z,r){for(var i=0;i<v80Samples.length;i++){var p=v80Samples[i];if(Math.abs(p.x-x)<r&&Math.abs(p.z-z)<r&&Math.hypot(p.x-x,p.z-z)<r)return true}return false}
function v80ZoneHit(x,z){return Math.hypot(x-v80PagodaPos[0],z-v80PagodaPos[1])<3.9}
function v80Mat(c,r,m){var x=new T.MeshStandardMaterial({color:c,roughness:r===undefined?.9:r,metalness:m||0,flatShading:true});x.userData={v61Keep:true};return x}
function v80Width(u){var w=1.2+.14*Math.sin(u*21+1.3);if(u<.06)w=.95+(w-.95)*(u/.06);if(u>.9)w+=Math.pow((u-.9)/.1,2)*1.3;return w}
// Bridge deck height profile: gentle arch over the water plus short ramps that meet the road surface.
function v80Top(u,L,R){var a=Math.abs(u),h=L/2;if(a<=h)return .745+.16*(1-Math.pow(u/h,2));return .625+.12*Math.max(0,1-(a-h)/R)}
function v80BridgeLift(x,z){for(var i=0;i<v80Bridges.length;i++){var b=v80Bridges[i],rx=x-b.x,rz=z-b.z;if(Math.abs(rx)>7||Math.abs(rz)>7)continue;var u=rx*b.dx+rz*b.dz,v=-rx*b.dz+rz*b.dx;if(Math.abs(u)<=b.L/2+b.R&&Math.abs(v)<=b.W/2)return Math.max(0,v80Top(u,b.L,b.R)-.609)}return 0}
function v80Animate(time,dt){if(v80WaterMat){v80WaterMat.uniforms.uTime.value=time;v80WaterMat.uniforms.uNight.value=night?1:0}if(v80FountainJets)v80FountainJets.update(time)}
function stage2RoadClear(x,z){if(v80StreamNear(x,z,2.1)||v80ZoneHit(x,z))return true;return guideRoutes.some(function(c){for(var k=0;k<=32;k++){var p=c.getPoint(k/32);if(Math.hypot(x-p.x,z-p.z)<1.65)return true;}return false;});}

for(var j=0;j<440;j++){var x=(rng(j+17)*2-1)*43,z=(rng(j+600)*2-1)*27;if((x*x/(49*49)+z*z/(31*31))>.94)continue;if(POS.some(function(p){return Math.hypot(p[0]-x,p[1]-z)<4.1}))continue;if(Math.hypot(x/39,z/24)<.92||stage2RoadClear(x,z)||v70FrontBlocked(x,z))continue;
if(Math.abs(z)<1.15||Math.abs(z+3)<.9&&Math.abs(x)<12||Math.abs(z-5)<.75&&Math.abs(x)<10||Math.abs(x-1)<1.2)continue;
if(rng(j+3)<.5){tree(x,z,.45+rng(j+100)*.55,j,rng(j+80)<.28?0:(rng(j+180)<.42?2:1))}else if(rng(j+16)<.15){var fc=M(['#f9f3d2','#e9a9b8','#f4be78','#a1bfdd'][j%4]);sphere(scene,.075,fc,x,.61,z,0)}}
// V124: two highly refined specimen trees only. All other village trees stay on the standard V120 models.
function v124Specimen(x,z,size,id,kind){
 var g=new T.Group();g.position.set(x,.555,z);g.rotation.y=(kind==='broad'?.10:.16);scene.add(g);
 solidProps.push({x:x,z:z,r:size*.37});v90Canopies.push({x:x,z:z,size:size,id:id,pine:false});
 v93TreeBase(g,size,id);
 function barkMat(){var m=v96Mat('#b66422');m.roughness=.90;return m;}
 function leafMat(hex){var m=v96Mat(hex);m.roughness=.84;return m;}
 function addCylinder(a,b,r1,r2,mat){var delta=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5),mesh=new T.Mesh(new T.CylinderGeometry(r2,r1,delta.length(),12),mat);mesh.position.copy(mid);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());mesh.castShadow=!mobile;mesh.receiveShadow=!mobile;g.add(mesh);return mesh;}
 function addBlob(x,y,z,sx,sy,sz,mat,geo){var mesh=new T.Mesh(geo||v96Dome,mat);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=!mobile;mesh.receiveShadow=!mobile;g.add(mesh);return mesh;}
 function addPetal(x,y,z,sx,sy,sz,mat,ry){var mesh=new T.Mesh(v96Unit,mat);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.rotation.y=ry||0;mesh.castShadow=!mobile;mesh.receiveShadow=!mobile;g.add(mesh);return mesh;}
 function flowerCap(cx,cy,cz,scale,topMat,underMat,petalN,spread){addBlob(cx,cy,cz,.92*scale,.70*scale,.92*scale,underMat,v96Dome);for(var j=0;j<petalN;j++){var a=j*Math.PI*2/petalN;addPetal(cx+Math.cos(a)*spread*scale,cy+.23*scale,cz+Math.sin(a)*spread*scale,.30*scale,.105*scale,.30*scale,topMat,a*.14);}addPetal(cx,cy+.29*scale,cz,.24*scale,.10*scale,.24*scale,topMat,0);}
 var bark=barkMat();
 if(kind==='broad'){
  addCylinder(new T.Vector3(0,.10,0),new T.Vector3(0,1.05,0),.23*size,.17*size,bark);
  addCylinder(new T.Vector3(0,1.00,0),new T.Vector3(-.30,1.55,.02),.12*size,.075*size,bark);
  addCylinder(new T.Vector3(0,1.00,0),new T.Vector3(.30,1.55,.05),.12*size,.075*size,bark);
  addCylinder(new T.Vector3(0,1.04,0),new T.Vector3(0,1.80,-.15),.10*size,.06*size,bark);
  addCylinder(new T.Vector3(-.24,1.43,.02),new T.Vector3(-.45,1.85,.10),.070*size,.040*size,bark);
  addCylinder(new T.Vector3(.24,1.43,.05),new T.Vector3(.46,1.85,.12),.070*size,.040*size,bark);
  var dark=leafMat('#4abb28'),mid=leafMat('#7ee226'),light=leafMat('#caf41a');
  addBlob(0,1.80,-.20,.84*size,.58*size,.68*size,dark,v96Dome);
  addBlob(-.73,1.53,.10,.80*size,.56*size,.70*size,dark,v96Dome);
  addBlob(.73,1.55,.12,.80*size,.56*size,.70*size,dark,v96Dome);
  addBlob(0,2.03,.06,.98*size,.68*size,.88*size,dark,v96Dome);
  flowerCap(0,2.04,.08,1.02*size,light,mid,5,.30);
  flowerCap(-.74,1.66,.12,.90*size,mid,dark,5,.29);
  flowerCap(.75,1.68,.15,.90*size,light,mid,5,.29);
  [[-1.01,1.33,.10,.25,.09,.20,mid],[-.90,1.78,.14,.20,.08,.16,light],[1.01,1.35,.10,.25,.09,.20,mid],[.92,1.78,.14,.20,.08,.16,light],[-.42,1.16,.30,.20,.08,.16,dark],[.40,1.15,.28,.20,.08,.16,dark],[0,2.48,.05,.22,.08,.22,light],[-.26,2.34,.18,.18,.07,.16,light],[.24,2.32,.18,.18,.07,.16,light]].forEach(function(c){addPetal(c[0]*size,c[1]*size,c[2]*size,c[3]*size,c[4]*size,c[5]*size,c[6],0);});
  v93Flower(g,.34*size,-.30*size,.92*size,V93_detailFlower[0],.06*size);
 } else {
  addCylinder(new T.Vector3(0,.10,0),new T.Vector3(0,1.00,0),.22*size,.15*size,bark);
  addCylinder(new T.Vector3(0,.98,0),new T.Vector3(-.28,1.50,.02),.11*size,.07*size,bark);
  addCylinder(new T.Vector3(0,.98,0),new T.Vector3(.28,1.50,.02),.11*size,.07*size,bark);
  addCylinder(new T.Vector3(0,1.02,0),new T.Vector3(0,1.70,-.12),.10*size,.06*size,bark);
  var orange=leafMat('#f06c10'),amber=leafMat('#f6a11a'),yellow=leafMat('#ffd51b');
  [[-.86,1.38,.10,.66,.50,.57],[0,1.47,.02,.79,.54,.66],[.86,1.38,.10,.66,.50,.57],[-.46,1.69,.10,.58,.43,.49],[.46,1.69,.10,.58,.43,.49],[0,1.78,-.18,.56,.40,.42]].forEach(function(c){addBlob(c[0]*size,c[1]*size,c[2]*size,c[3]*size,c[4]*size,c[5]*size,orange,v96Dome);});
  flowerCap(-.57,1.88,.10,.55*size,yellow,amber,5,.27);
  flowerCap(0,2.01,.03,.66*size,yellow,amber,5,.29);
  flowerCap(.57,1.88,.10,.55*size,yellow,amber,5,.27);
  flowerCap(-.10,2.17,.06,.42*size,yellow,amber,5,.24);
  flowerCap(.17,2.13,.06,.39*size,yellow,amber,5,.22);
  for(var j=0;j<7;j++){var a=j*Math.PI*2/7;addPetal(Math.cos(a)*.88*size,1.22*size,Math.sin(a)*.14*size,.24*size,.09*size,.18*size,amber,a*.18)}
 }
 return g;
}
v124Specimen(-6.4,-1.8,1.30,12401,'autumn');
var v124Candidates=[[-5,4],[-5,-6],[5,-7],[-8,5],[-9,-5],[6,5]],v124Spot=v124Candidates.find(function(p){return !stage2RoadClear(p[0],p[1])&&!solidProps.some(function(o){return Math.hypot(o.x-p[0],o.z-p[1])<2;})&&Math.hypot(p[0]-1.35,p[1]+1.45)>5;})||[-8,5];
v124Specimen(v124Spot[0],v124Spot[1],1.30,12402,'broad');
var V15_woodBench=new T.MeshStandardMaterial({color:'#c36b0c',roughness:.49,metalness:.02});
var V15_metal=new T.MeshStandardMaterial({color:'#07536a',metalness:.15,roughness:.46});
var V15_lampGlass=new T.MeshStandardMaterial({color:'#ebd49d',emissive:'#d6a755',emissiveIntensity:night?.7:.20,roughness:.18,metalness:0});
// V26: evenly distribute seating across the enlarged village.
for(var bi=0;bi<90;bi++){
 var bx=(rng(6000+bi)*2-1)*43,bz=(rng(7000+bi)*2-1)*27;
 if(bx*bx/(49*49)+bz*bz/(31*31)>.82)continue;
 if(POS.some(function(p){return Math.hypot(p[0]-bx,p[1]-bz)<5.5}))continue;
 if(Math.hypot(bx-1.35,bz+1.45)<6.4||stage2RoadClear(bx,bz))continue;
 if(bi%3===0)bench(bx,bz,bi*.73);
}
// Decorative ground clusters beside walking trails, aligned to the updated tree-base style.
var flowers=new T.Group();scene.add(flowers);
function v93GroundCluster(parent,x,z,seed,scale){
 var g=new T.Group();g.position.set(x,.58,z);parent.add(g);
 var n=3+seed%4;
 for(var i=0;i<n;i++){
  var a=i*2.399963,r=(.08+.06*(i%2))*scale,xx=Math.cos(a)*(.11+i*.04)*scale,zz=Math.sin(a)*(.11+i*.04)*scale;
  var stem=new T.Mesh(new T.CylinderGeometry(.010*scale,.013*scale,.13*scale,5),V93_detailStem);stem.position.set(xx,.065*scale,zz);g.add(stem);
  var bloom=new T.Mesh(new T.SphereGeometry(r,7,6),V93_detailFlower[(seed+i)%V93_detailFlower.length]);bloom.position.set(xx,.15*scale,zz);bloom.scale.y=.82;g.add(bloom);
 }
 if(seed%3===0){
  var tuft=new T.Group();g.add(tuft);v93GrassTuft(tuft,.12*scale,-.06*scale,scale*.95);v93GrassTuft(tuft,-.10*scale,.08*scale,scale*.8);
 }
 if(seed%4===0){
  var peb=new T.Mesh(new T.SphereGeometry(.055*scale,7,6),V93_detailStone);peb.position.set(-.18*scale,.04,.03*scale);peb.scale.y=.68;g.add(peb);
 }
 return g;
}
for(var j=0;j<(stage4Low?120:230);j++){var x=(rng(j+2000)*2-1)*45,z=(rng(j+1700)*2-1)*29;if(x*x/2500+z*z/1050>1||stage2RoadClear(x,z,.2))continue;if(POS.some(function(p){return Math.hypot(x-p[0],z-p[1])<3.8}))continue;v93GroundCluster(flowers,x,z,j,.9+.25*rng(j+3500));}
// Distinctive business buildings for each project (all bespoke low-poly primitives)
function logoSprite(s,label){var c=document.createElement('canvas');c.width=512;c.height=125;var x=c.getContext('2d');x.fillStyle='#fff9e8';x.beginPath();x.roundRect(5,5,502,114,22);x.fill();x.strokeStyle='#6f8262';x.lineWidth=7;x.stroke();x.fillStyle='#344936';var z=45;x.font='bold '+z+'px NanumSquare, Apple SD Gothic Neo, Malgun Gothic, sans-serif';while(x.measureText(label).width>460&&z>22){z-=2;x.font='bold '+z+'px NanumSquare, Apple SD Gothic Neo, Malgun Gothic, sans-serif'}x.textAlign='center';x.textBaseline='middle';x.fillText(label,256,65);var tx=new T.CanvasTexture(c),sp=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tx,transparent:true,alphaTest:.1,depthTest:true,depthWrite:true,side:T.FrontSide,toneMapped:false}));sp.scale.set(3.35,.84,1);s.add(sp);return sp}
function front(g,roof){var upper=cone(g,1.7,1.1,M(roof),0,2.55,0,4);upper.rotation.y=Math.PI/4;return upper}
var targets=[],lamps=[],special=[];
// High-detail contemporary research campus: distinct glass labs, studios and digital kiosks.
var glassMat=new T.MeshStandardMaterial({color:'#2282a5',metalness:.23,roughness:.27,transparent:false}),glassDark=M('#125d83',false),whiteFrame=M('#a5c5d3',false),roofTrim=M('#38638c',false),frontStep=M('#9eaaad',false),tealLight=new T.MeshStandardMaterial({color:'#62ddff',emissive:'#1976a8',emissiveIntensity:.25,roughness:.34});
function campusBuilding(group,idx){
 var width=2.65+(idx%3)*.21, depth=2.08+(idx%2)*.22;
 var height=idx===3?3.35:2.15+(idx%3)*.28;
 var main=M(idx%4===0?'#a9c8d5':idx%4===1?'#b5c0d2':idx%4===2?'#bdd4d5':'#a5c4b0',false),accent=M(roofColors[idx%roofColors.length],false);
 v90Material(main,"wall",.045);v90Material(accent,"roof",.06);
 // raised plaza paving, stepped glass modern building and clean flat roof
 box(group,width+.68,.19,depth+.64,M('#c3d2dd',false),0,.05,0);
 box(group,width,height,depth,main,0,height/2+.17,0);
 box(group,width+.28,.16,depth+.30,accent,0,height+.24,0);
 box(group,width+.36,.08,depth+.38,roofTrim,0,height+.37,0);
 // glazed entrance lobby
 box(group,1.12,1.12,.075,glassDark,0,.79,depth/2+.045);
 box(group,.96,.98,.087,glassMat,0,.82,depth/2+.09);
 box(group,.05,1.01,.10,whiteFrame,0,.81,depth/2+.16);
 box(group,1.24,.12,.60,accent,0,1.42,depth/2+.29);
 box(group,1.14,.08,.66,frontStep,0,.16,depth/2+.41);
 // two rows of reflective blue windows, with slim mullions
 for(var row=0;row<2;row++)for(var q=-2;q<=2;q++){
    if(row===0&&Math.abs(q)<=1)continue;
    var xx=q*.46,wy=1.06+row*.91;
    box(group,.34,.55,.052,glassDark,xx,wy,depth/2+.06);
    box(group,.27,.48,.058,glassMat,xx,wy,depth/2+.095);
    box(group,.035,.5,.064,whiteFrame,xx,wy,depth/2+.13);
 }
 // alternate side glazing for natural perspective during walking
 for(var side of [-1,1])for(var r=0;r<2;r++)for(var q=-1;q<=1;q++){
    box(group,.045,.48,.33,glassMat,side*(width/2+.045),.95+r*.86,q*.57);
 }
 // rooftop skylights / HVAC; no historical mills, lighthouses or pointed roofs
 if(idx%4===0){
   var dome=sphere(group,.68,glassMat,0,height+.6,0);dome.scale.y=.35;
   for(var b=0;b<4;b++)box(group,.06,.28,1.05,whiteFrame,(b-1.5)*.26,height+.64,0);
 }else if(idx%4===1){
   for(var q=-1;q<=1;q++)box(group,.7,.065,.78,glassDark,q*.78,height+.47,0).rotation.x=-.22;
 }else if(idx%4===2){
   cyl(group,.4,.4,.24,16,glassDark,-.68,height+.49,0);
   cyl(group,.30,.30,.18,16,accent,-.68,height+.7,0);
 }else{
   box(group,1.22,.48,.85,M('#dce8f0'),0,height+.64,0);
   box(group,1.32,.06,.96,accent,0,height+.9,0);
 }
 // accent beacon and subtly luminous doorstep for a tech campus
 var beacon=sphere(group,.12,tealLight,width/2-.28,height+.52,depth/2-.3);
 return height;
}
var V10_PROJECT_MODELS=["project_01","project_02","project_03","project_04","project_05","project_06","project_07","project_08","project_09","project_10","project_11","project_12","project_13","project_14","project_15"];
S.forEach(function(s,i){s.x=POS[i][0];s.z=POS[i][1];var group=new T.Group();group.position.set(s.x,.56,s.z);group.userData.i=i;scene.add(group);
 group.rotation.y=Math.atan2(1.35-s.x,-1.45-s.z);
 var height=3.7;
 var el=document.getElementById('v12-b'+i);
 var fallback=new T.Group();group.add(fallback);campusBuilding(fallback,i);
 if(el){var v59LoadFace=function(){var tex=new T.TextureLoader().load(el.src,function(t){
   var im=t.image, canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;
   var ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);var px=ctx.getImageData(0,0,im.width,im.height).data;
   var l=im.width,r=0,top=im.height,bot=0;for(var yy=0;yy<im.height;yy++)for(var xx=0;xx<im.width;xx++){if(px[(yy*im.width+xx)*4+3]>96){l=Math.min(l,xx);r=Math.max(r,xx);top=Math.min(top,yy);bot=Math.max(bot,yy);}}
   if(r<=l||bot<=top){l=0;top=0;r=im.width-1;bot=im.height-1;}
   var crop=document.createElement('canvas');crop.width=r-l+1;crop.height=bot-top+1;crop.getContext('2d').drawImage(canvas,l,top,crop.width,crop.height,0,0,crop.width,crop.height);
   var faceTex=new T.CanvasTexture(crop);faceTex.encoding=T.sRGBEncoding;faceTex.generateMipmaps=false;faceTex.minFilter=T.LinearFilter;faceTex.magFilter=T.LinearFilter;faceTex.needsUpdate=true;v59FacadeTextures.push(faceTex);
   var w=height*crop.width/crop.height, depth=2.35;
   // Keep the 2D facade in front of the 3D roof; depth testing still lets foreground characters occlude it.
   var material=new T.MeshBasicMaterial({map:faceTex,transparent:true,alphaTest:.12,depthTest:true,depthWrite:false,side:T.FrontSide,toneMapped:false});
   var facade=new T.Mesh(new T.PlaneGeometry(w,height),material);facade.position.set(0,height/2,depth/2+.62);facade.renderOrder=2;facade.userData.project=i;group.add(facade);fallback.visible=false;
   var shell=new T.Group();group.add(shell);
   // Fit the structural core to the opaque facade body, excluding roof ornaments.
   var left=w*.12,right=w*.88,bh=height*.62;
   var bw=right-left;
   var wall=v90Material(M('#eee5d1',false),'wall',.045),roof=v90Material(M(roofColors[i%roofColors.length],false),'roof',.065),trim=M('#fff3d5',false),dark=M('#263f57',false);
   box(shell,bw,bh,depth,wall,0,bh/2,0);
   box(shell,bw+.22,.17,depth+.22,trim,0,bh+.035,0);
   box(shell,bw+.12,.13,depth+.13,roof,0,bh+.17,0);
   // Raised roof ridges, rear cornice, deep inset glazing, masonry pilasters and foundation steps.
   var cap=new T.Mesh(new T.CylinderGeometry(.45,1,1,4,1),roof);cap.rotation.y=Math.PI/4;cap.scale.set((bw+.18)/Math.SQRT2,.64,(depth+.18)/Math.SQRT2);cap.position.set(0,bh+.53,-.09);shell.add(cap);
   box(shell,bw+.35,.13,depth+.35,wall,0,.07,0);
   for(var side of [-1,1]){for(var k=0;k<3;k++){var z=-.78+k*.73;box(shell,.055,.83,.52,dark,side*(bw/2+.035),bh*.57,z);box(shell,.072,.70,.41,glassMat,side*(bw/2+.065),bh*.57,z);box(shell,.085,.70,.035,trim,side*(bw/2+.08),bh*.57,z);box(shell,.13,.09,.60,trim,side*(bw/2+.075),bh*.57-.45,z);}for(var zz of [-1,1])box(shell,.13,bh,.16,trim,side*(bw/2+.03),bh/2,zz*(depth/2-.08));}
   for(var k=-1;k<=1;k++){box(shell,bw*.22,.83,.07,dark,k*bw*.28,bh*.57,-depth/2-.035);box(shell,bw*.18,.70,.09,glassMat,k*bw*.28,bh*.57,-depth/2-.065);box(shell,.045,.70,.10,trim,k*bw*.28,bh*.57,-depth/2-.08);}

   // V91 architectural relief: stone entrance, roof tiles, and side awnings.
   for(var k=0;k<3;k++)box(shell,bw*.48+.22*k,.09, .24,trim,0,.24-.075*k,depth/2+.12+k*.19);
   for(var side of [-1,1]){for(var k=0;k<3;k++){var z=-.78+k*.73;var aw=box(shell,.23,.065,.62,roof,side*(bw/2+.12),bh*.57+.48,z);aw.rotation.z=side*.20;box(shell,.15,.08,.68,trim,side*(bw/2+.16),bh*.57-.48,z);}}
   for(var k=0;k<7;k++){var zz=-depth*.42+k*depth*.14;box(shell,bw+.15,.045,.04,roof,0,bh+.23,zz);}
   shell.traverse(function(o){o.userData.project=i;if(o.isMesh){o.castShadow=!mobile;o.receiveShadow=!mobile;}});
 t.dispose();});tex.encoding=T.sRGBEncoding;};setTimeout(function(){if(window.requestIdleCallback)requestIdleCallback(v59LoadFace,{timeout:1500});else v59LoadFace();},80+i*45);}
 var englishBuildingNames=["HUMAN AI", "CBDC LAB", "FIFA LAB", "CBDC WAR ROOM", "K WALLET", "WALLET ADMIN", "SAFE PASS", "CONTRACT AI", "QUALITY LAB", "DOC AI", "KOIN OTP", "JOPAMS RUN", "JOPAMS NAVI", "JOPAMS GO", "JOPAMS GARDEN"];// V52: roof floating project title removed; English signs remain painted on facades.
 // V39: English signage is painted into each of the 15 original facade textures.
 group.traverse(function(o){o.userData.project=i});targets.push(group);
 // individual curb/planter/streetlight at a different spot per lab
 var l=new T.Group();l.position.set(s.x+1.89,.55,s.z+.56);scene.add(l);solidProps.push({x:s.x+1.89,z:s.z+.56,r:.22});
 var lampMetal=new T.MeshStandardMaterial({color:'#597783',roughness:.34,metalness:.55});var lampGlow=new T.MeshStandardMaterial({color:'#fff7cb',emissive:'#efd071',emissiveIntensity:.22});cyl(l,.048,.075,1.62,14,lampMetal,0,.81,0);cyl(l,.14,.14,.09,14,lampMetal,0,1.67,0);sphere(l,.17,lampGlow,0,1.81,0);
});
// central AI plaza copied into actual walkable world, not a pasted image
var campusPlaza=new T.Group();campusPlaza.position.set(1.35,.61,-1.45);scene.add(campusPlaza);
cyl(campusPlaza,5.2,5.2,.075,64,M('#d4e0e7',false),0,0,0);
// Central plaza concentric paving and three district wayfinding signs.
for(var rr of [3.1,4.65]){var band=new T.Mesh(new T.RingGeometry(rr-.09,rr+.09,64),new T.MeshBasicMaterial({color:'#ffffff',side:T.DoubleSide}));band.rotation.x=-Math.PI/2;band.position.y=.065;campusPlaza.add(band);}
// V80: real flowing stream. Animated water ribbon with stone banks; a bridge is built wherever a road crosses it.
(function(){
 var N=300,wv=[],bv=[],uvs=[],ix=[];
 for(var k=0;k<=N;k++){
  var u=k/N,p=v80Curve.getPointAt(u),tg=v80Curve.getTangentAt(u),nx=-tg.z,nz=tg.x,nl=Math.hypot(nx,nz)||1;nx/=nl;nz/=nl;
  var hw=v80Width(u)/2,bh=hw+.26,d=u*v80Len;
  wv.push(p.x+nx*hw,.628,p.z+nz*hw,p.x-nx*hw,.628,p.z-nz*hw);uvs.push(0,d,1,d);
  bv.push(p.x+nx*bh,.615,p.z+nz*bh,p.x-nx*bh,.615,p.z-nz*bh);
  if(k<N){var b=k*2;ix.push(b,b+2,b+1,b+1,b+2,b+3)}
 }
 var bankGeo=new T.BufferGeometry();bankGeo.setAttribute('position',new T.Float32BufferAttribute(bv,3));bankGeo.setIndex(ix);bankGeo.computeVertexNormals();
 var bankMat=v80Mat('#cfc8b2',.95);bankMat.side=T.DoubleSide;bankMat.flatShading=false;
 scene.add(new T.Mesh(bankGeo,bankMat));
 var wGeo=new T.BufferGeometry();wGeo.setAttribute('position',new T.Float32BufferAttribute(wv,3));wGeo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));wGeo.setIndex(ix);
 v80WaterMat=new T.ShaderMaterial({uniforms:{uTime:{value:0},uNight:{value:0}},side:T.DoubleSide,
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vUv;uniform float uTime,uNight;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float e=abs(vUv.x-.5)*2.;float fl=vUv.y-uTime*1.15;float a=n(vec2(vUv.x*5.,fl*1.7));float b=n(vec2(vUv.x*9.+3.,fl*3.1+7.));
float streak=smoothstep(.62,.9,a*.6+b*.5);float wave=sin(fl*7.+a*5.+vUv.x*3.)*.5+.5;
vec3 c=mix(vec3(.05,.45,.75),vec3(.25,.78,.9),clamp(.25+e*.55+a*.25,0.,1.));c=mix(c,vec3(.9,.99,1.),streak*.55+wave*.08);
float foam=smoothstep(.8,.98,e);c=mix(c,vec3(.95,1.,1.),foam*(.5+.3*sin(fl*5.+b*6.)));
gl_FragColor=vec4(mix(c,c*vec3(.22,.29,.46),uNight),1.);}`});
 var water=new T.Mesh(wGeo,v80WaterMat);water.frustumCulled=false;water.renderOrder=1;scene.add(water);

 // ---- find every place where a road crosses the stream ----
 var hits=[];
 guideRoutes.forEach(function(r){
  var R=[];for(var k=0;k<=240;k++)R.push(r.getPoint(k/240));
  for(var i=0;i<v80Samples.length-1;i++){var a=v80Samples[i],b=v80Samples[i+1];
   for(var j=0;j<R.length-1;j++){var c=R[j],d=R[j+1];
    if(Math.abs(a.x-c.x)>4||Math.abs(a.z-c.z)>4)continue;
    var r1x=b.x-a.x,r1z=b.z-a.z,r2x=d.x-c.x,r2z=d.z-c.z,den=r1x*r2z-r1z*r2x;if(Math.abs(den)<1e-9)continue;
    var tt=((c.x-a.x)*r2z-(c.z-a.z)*r2x)/den,uu=((c.x-a.x)*r1z-(c.z-a.z)*r1x)/den;
    if(tt>=0&&tt<1&&uu>=0&&uu<1)hits.push({x:a.x+r1x*tt,z:a.z+r1z*tt,u:i/300,sx:r1x,sz:r1z,rx:r2x,rz:r2z,w:r.roadWidth||1.2});
   }}
 });
 hits.sort(function(a,b){return a.u-b.u});
 var clusters=[];
 hits.forEach(function(h){var c=clusters[clusters.length-1];if(c&&(h.u-c.u1)*v80Len<1.7){c.list.push(h);c.u1=h.u}else clusters.push({list:[h],u1:h.u})});

 var wood=v80Mat('#a06f3d',.85),rail=v80Mat('#6f4b2c',.85),stone=v80Mat('#b9b6aa',.95);
 function makeBridge(cx,cz,dx,dz,L,W){
  var R=.72,g=new T.Group();g.position.set(cx,0,cz);g.rotation.y=Math.atan2(-dz,dx);scene.add(g);
  var us=[-L/2-R,-L/2],M6=6;for(var i=1;i<M6;i++)us.push(-L/2+L*i/M6);us.push(L/2,L/2+R);
  for(var i=0;i<us.length-1;i++){var u0=us[i],u1=us[i+1],y0=v80Top(u0,L,R),y1=v80Top(u1,L,R),du=u1-u0,len=Math.hypot(du,y1-y0)+.03;
   var seg=box(g,len,.12,W,wood,(u0+u1)/2,(y0+y1)/2-.06,0);seg.rotation.z=Math.atan2(y1-y0,du);}
  [-1,1].forEach(function(s){var zz=s*(W/2-.05);
   for(var i=1;i<us.length-1;i++)box(g,.08,.52,.08,rail,us[i],v80Top(us[i],L,R)+.26,zz);
   for(var i=1;i<us.length-2;i++){var u0=us[i],u1=us[i+1],y0=v80Top(u0,L,R),y1=v80Top(u1,L,R),du=u1-u0,len=Math.hypot(du,y1-y0)+.03,ang=Math.atan2(y1-y0,du);
    box(g,len,.07,.1,rail,(u0+u1)/2,(y0+y1)/2+.54,zz).rotation.z=ang;
    box(g,len,.04,.05,rail,(u0+u1)/2,(y0+y1)/2+.30,zz).rotation.z=ang;}
  });
  [-1,1].forEach(function(e){box(g,.5,.2,W+.14,stone,e*(L/2+.1),.55,0)});
  v80Bridges.push({x:cx,z:cz,dx:dx,dz:dz,L:L,W:W,R:R});for(var side of [-1,1])solidProps.push({x:cx-dz*(W/2-.05)*side,z:cz+dx*(W/2-.05)*side,w:L/2,d:.065,a:Math.atan2(-dz,dx)});
 }
 clusters.forEach(function(c){
  var prim=c.list.reduce(function(a,b){return b.w>a.w?b:a}),cx=0,cz=0,wmax=0;
  c.list.forEach(function(h){cx+=h.x;cz+=h.z;wmax=Math.max(wmax,h.w)});cx/=c.list.length;cz/=c.list.length;
  var sl=Math.hypot(prim.sx,prim.sz),rl=Math.hypot(prim.rx,prim.rz),dx=prim.rx/rl,dz=prim.rz/rl,sinA=Math.abs((prim.sx*prim.rz-prim.sz*prim.rx)/(sl*rl));
  if(sinA<.6){dx=-prim.sz/sl;dz=prim.sx/sl;sinA=1}
  var L=Math.max(2.7,(v80Width(c.u1)+.52)/sinA+.5),W=wmax+.5+(c.list.length>1?.5:0);
  makeBridge(cx,cz,dx,dz,L,W);
 });

 // ---- boulders along the banks (not under bridges) ----
 var rockN=mobile?46:90,rocks=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),v80Mat('#ffffff',.95),rockN),dm=new T.Object3D(),placed=0,tones=['#8c8f88','#a6a396','#757a78','#b8b2a2'];
 for(var i=0;i<rockN*4&&placed<rockN;i++){
  var u=.02+rng(i+7100)*.96,p=v80Curve.getPointAt(u),tg=v80Curve.getTangentAt(u),nx=-tg.z,nz=tg.x,nl=Math.hypot(nx,nz)||1;nx/=nl;nz/=nl;
  var side=rng(i+7200)<.5?-1:1,off=v80Width(u)/2+.2+rng(i+7300)*.28,x=p.x+nx*off*side,z=p.z+nz*off*side,blocked=false;
  for(var q=0;q<v80Bridges.length;q++){var bb=v80Bridges[q],rx=x-bb.x,rz=z-bb.z,uu2=rx*bb.dx+rz*bb.dz,vv=-rx*bb.dz+rz*bb.dx;if(Math.abs(uu2)<bb.L/2+bb.R+.5&&Math.abs(vv)<bb.W/2+.6){blocked=true;break}}
  if(blocked)continue;
  var s=.1+rng(i+7400)*.13;dm.position.set(x,.63,z);dm.rotation.set(rng(i+7500)*3,rng(i+7600)*6,rng(i+7700)*3);dm.scale.set(s,s*.7,s);dm.updateMatrix();
  rocks.setMatrixAt(placed,dm.matrix);rocks.setColorAt(placed,new T.Color(tones[placed%4]));placed++;
 }
 rocks.count=placed;rocks.instanceMatrix.needsUpdate=true;if(rocks.instanceColor)rocks.instanceColor.needsUpdate=true;scene.add(rocks);
})();
// modern solar canopy, seating and planted avenue near the research plaza
for(var a=0;a<6;a++){
 var angle=(a+.4)*Math.PI/3;
 var gx=1.35+Math.cos(angle)*4.05,gz=-1.45+Math.sin(angle)*4.05;
 /* V91: plaza seating is walk-through. */var seat=new T.Group();seat.position.set(gx,.61,gz);seat.rotation.y=-angle;scene.add(seat);
 for(var k=0;k<4;k++)box(seat,1.16,.052,.065,M('#c88744',false),0,.40,-.08+k*.085);
 for(var side of [-1,1]){box(seat,.08,.40,.39,M('#5c6e76',false),side*.53,.20,0);box(seat,.08,.31,.07,M('#5c6e76',false),side*.53,.54,-.22);}
 for(var k=0;k<3;k++)box(seat,1.16,.075,.06,M('#c88744',false),0,.62+k*.09,-.24);
}
// Additional native GLB details, placed on safe landscape zones.
// V80: working fountain - water jets, falling droplets and expanding ripples in the basin.
v80FountainJets=(function(){
 var fx=1.35,fz=-1.45,by=.965,G=6.3,jets=[{ox:0,oy:2.55,oz:0,vy:5.1,vh:0,dx:0,dz:0,n:mobile?90:150,sp:.06}];
 Array.from({length:8},function(_,i){return [Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]}).forEach(function(d){jets.push({ox:d[0]*.72,oy:1.85,oz:d[1]*.72,vy:2.65,vh:1.35,dx:d[0],dz:d[1],n:mobile?26:42,sp:.07})});
 var total=0;jets.forEach(function(j){j.life=(j.vy+Math.sqrt(j.vy*j.vy+2*G*(j.oy-by)))/G;total+=j.n});
 var pos=new Float32Array(total*3),meta=[],ci=0;
 jets.forEach(function(j,ji){for(var k=0;k<j.n;k++){meta.push({j:ji,ph:k/j.n,jx:(rng(ci+9200)*2-1)*j.sp,jz:(rng(ci+9300)*2-1)*j.sp,sv:.94+rng(ci+9400)*.12});ci++}});
 var geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));
 var dot=document.createElement('canvas');dot.width=dot.height=32;var dc=dot.getContext('2d'),gr=dc.createRadialGradient(16,16,1,16,16,15);
 gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(222,245,255,.75)');gr.addColorStop(1,'rgba(200,235,255,0)');dc.fillStyle=gr;dc.fillRect(0,0,32,32);
 var pm=new T.PointsMaterial({color:'#e6f7ff',size:.12,map:new T.CanvasTexture(dot),transparent:true,opacity:.92,depthWrite:false,sizeAttenuation:true});pm.userData={v61Keep:true};
 var pts=new T.Points(geo,pm);pts.frustumCulled=false;pts.renderOrder=3;scene.add(pts);
 var rings=[];for(var i=0;i<3;i++){var rm=new T.Mesh(new T.RingGeometry(.12,.16,36),new T.MeshBasicMaterial({color:'#f2fdff',transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide}));rm.material.userData={v61Keep:true};rm.rotation.x=-Math.PI/2;rm.position.set(fx,by+.01,fz);scene.add(rm);rings.push(rm)}
 // Continuous glass-clear water arcs make the jets readable between the moving droplets.
 var streamMeshes=[],streamMat=new T.MeshBasicMaterial({color:'#e9fbff',transparent:true,opacity:.62,depthWrite:false,side:T.DoubleSide,toneMapped:false});
 function addWaterArc(points,radius){
  var curve=new T.CatmullRomCurve3(points.map(function(p){return new T.Vector3(p[0],p[1],p[2])}));
  var mesh=new T.Mesh(new T.TubeGeometry(curve,32,radius,7,false),streamMat.clone());
  mesh.material.userData={v61Keep:true};mesh.renderOrder=4;mesh.frustumCulled=false;scene.add(mesh);streamMeshes.push(mesh);
 }
 addWaterArc([[fx,1.92,fz],[fx,2.35,fz],[fx,2.72,fz],[fx,2.80,fz]],.035);
 for(var ai=0;ai<8;ai++){
  var aa=ai*Math.PI/4,dx=Math.cos(aa),dz=Math.sin(aa);
  addWaterArc([[fx+dx*.16,1.86,fz+dz*.16],[fx+dx*.48,2.38,fz+dz*.48],[fx+dx*.91,2.57,fz+dz*.91],[fx+dx*1.38,1.08,fz+dz*1.38]],.027);
 }
 var center=new T.Vector3(fx,2.0,fz);
 return {update:function(time){
  for(var i=0;i<meta.length;i++){var m=meta[i],j=jets[m.j],t=((time/j.life*m.sv+m.ph)%1)*j.life,h=j.vh*t;
   pos[i*3]=fx+j.ox+j.dx*h+m.jx*t;pos[i*3+1]=j.oy+j.vy*t-.5*G*t*t;pos[i*3+2]=fz+j.oz+j.dz*h+m.jz*t}
  geo.attributes.position.needsUpdate=true;
  pm.size=Math.max(.13,Math.min(.62,cam.position.distanceTo(center)*.0115));
  for(var r=0;r<rings.length;r++){var q=(time*.55+r/3)%1;rings[r].scale.setScalar(1+q*6.2);rings[r].material.opacity=.55*(1-q)}
  for(var a=0;a<streamMeshes.length;a++)streamMeshes[a].material.opacity=.52+.12*Math.sin(time*2.4+a*.7);
 }};
})();

// V80: new three-story stone pagoda at the end of the south road, just across the stream from the plaza.
(function(){
 var px=v80PagodaPos[0],pz=v80PagodaPos[1],yardL=v80Mat('#dcd7c7',.95),stoneL=v80Mat('#d2cfc4',.93),stoneM=v80Mat('#b7b6ac',.93),stoneD=v80Mat('#9a9d96',.93),bronze=v80Mat('#c8a24a',.38,.55);
 // paved yard (plain meshes so the soft-shadow pass only darkens the tower itself)
 cyl(scene,2.55,2.62,.08,56,yardL,px,.585,pz);cyl(scene,2.0,2.0,.02,48,stoneM,px,.63,pz);cyl(scene,1.7,1.7,.02,48,yardL,px,.64,pz);
 // short stone path from the end of the road to the yard
 var ax=2.25,az=11.0,vx=px-ax,vz=pz-az,vl=Math.hypot(vx,vz),pl=Math.max(.6,vl-2.35),path=box(scene,1.1,.05,pl,yardL,ax+vx/vl*pl/2,.61,az+vz/vl*pl/2);path.rotation.y=Math.atan2(vx,vz);
 var tower=new T.Group();tower.position.set(px,.64,pz);tower.scale.setScalar(.78);scene.add(tower);
 function blk(w,h,d,m,x,y,z){return box(tower,w,h,d,m,x,y,z)}
 var corners=[[-1,-1],[1,-1],[-1,1],[1,1]],y=0;
 // lower platform and cap, upper platform and cap
 blk(2.0,.26,2.0,stoneM,0,.13,0);corners.forEach(function(c){blk(.2,.26,.2,stoneL,c[0]*.91,.13,c[1]*.91)});y=.26;
 blk(2.2,.07,2.2,stoneL,0,y+.035,0);y+=.07;
 blk(1.5,.30,1.5,stoneM,0,y+.15,0);corners.forEach(function(c){blk(.16,.30,.16,stoneL,c[0]*.68,y+.15,c[1]*.68)});y+=.30;
 blk(1.72,.07,1.72,stoneL,0,y+.035,0);y+=.07;
 // three stories: body (with corner pillars) + stepped eaves + tapered roof stone
 [[.98,.62,1.95],[.74,.50,1.58],[.56,.38,1.22]].forEach(function(t){
  var bw=t[0],bh=t[1],rw=t[2];
  blk(bw,bh,bw,stoneM,0,y+bh/2,0);corners.forEach(function(c){var o=bw/2-bw*.065+.008;blk(bw*.13,bh,bw*.13,stoneL,c[0]*o,y+bh/2,c[1]*o)});y+=bh;
  [.52,.68,.84].forEach(function(f){blk(rw*f,.045,rw*f,stoneD,0,y+.0225,0);y+=.045});
  blk(rw,.075,rw,stoneL,0,y+.0375,0);y+=.075;
  corners.forEach(function(c){var tip=blk(rw*.1,.05,rw*.1,stoneL,c[0]*(rw/2-rw*.03),y+.03,c[1]*(rw/2-rw*.03));tip.rotation.z=.3*c[0];tip.rotation.x=-.3*c[1]});
  var crown=cyl(tower,rw*.17,rw*.68,rw*.13,4,stoneL,0,y+rw*.065,0);crown.rotation.y=Math.PI/4;y+=rw*.13;
 });
 // finial
 blk(.34,.07,.34,stoneD,0,y+.035,0);y+=.07;
 var bowl=sphere(tower,.2,stoneL,0,y+.12,0);bowl.scale.y=.8;y+=.26;
 cyl(tower,.07,.2,.1,12,stoneM,0,y+.05,0);y+=.1;
 for(var i=0;i<3;i++){cyl(tower,.15-i*.02,.15-i*.02,.04,14,bronze,0,y+.02,0);y+=.07}
 cone(tower,.17,.26,bronze,0,y+.13,0,12);y+=.26;
 cyl(tower,.025,.03,.3,8,bronze,0,y+.15,0);y+=.3;
 sphere(tower,.065,bronze,0,y+.04,0);
})();
var glbSign=v10Make('signboard',1.15);if(glbSign){glbSign.position.set(-16,.61,1.35);glbSign.visible=false;scene.add(glbSign);}
// V15 PREMIUM 3D SCENE: actual camera orbit and GLB world coordinates with
// high-resolution concept-art LOD facades (camera-facing only, not reconstructed geometry).
// GLB primitives remain embedded, individually inspectable and available if the image has not loaded.
var v12ThreeFacades=[],v12ThreeProps=[],v12ThreeTextures=new T.TextureLoader(),v59FacadeTextures=[];
var v12GLBGroups=targets.slice();
// Stage 2 uses native mesh exhibition halls; no camera-facing building overlays.
var v12ThreePropData=[
 ['p7',-14,0.7,3.1],['p7',-6.3,5,2.9],['p7',8.9,6.8,3.1],['p7',-1,-8.9,2.9],
 ['p8',-16,6.4,2.8],['p8',15,4.1,2.7],['p9',11,-9.4,2.9],['p9',-7,8.6,2.7],
 ['p10',-11,1.3,2.15],['p10',-5,1,2.15],['p10',9,.5,2.15],['p10',12,5.5,2.15],
 ['p11',-12,0,1.3],['p11',-6,-1.8,1.3],['p11',3,-3.6,1.3],['p11',8,-4.6,1.3],
 ['p12',5.2,.9,1.8],['p13',1.35,-1.45,3.35],['p14',-4,8,2.1],['p16',5.2,4.7,1.05]];
[].forEach(function(v,j){
 if(v[0]==='p13'||v[0]==='p14'||v[0]==='p11'||v[0]==='p12')return; if(stage2RoadClear(v[1],v[2])||Math.hypot(v[1]-1.35,v[2]+1.45)<5.5)return; // duplicated central monument and sign
 var el=document.getElementById('v12-'+v[0]);if(!el)return;
 var tex=v12ThreeTextures.load(el.src);tex.encoding=T.sRGBEncoding;
 var material=new T.SpriteMaterial({map:tex,transparent:true,alphaTest:.05,depthTest:true,depthWrite:false,color:'#ffffff',toneMapped:false,fog:false});
 tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 var obj=new T.Sprite(material),r=(el.naturalWidth&&el.naturalHeight)?el.naturalWidth/el.naturalHeight:1;
 obj.scale.set(v[3]*r,v[3],1);obj.position.set(v[1],.62+v[3]*.5,v[2]);
 obj.renderOrder=1;scene.add(obj);v12ThreeProps.push(obj);
});
// Small hand-crafted details distinguish the village from a row of boxes.
var decoWood=M('#7a7166'),decoStone=M('#d6dde4'),decoCream=M('#f5f7f8');
// V15 rebuilt street furniture as native, rotatable 3D geometry with solid materials.
function bench(x,z,rotation){
 /* V91: benches are decorative, not colliders. */
 var g=new T.Group();g.position.set(x,.58,z);g.rotation.y=rotation||0;scene.add(g);
 for(var i=0;i<4;i++)box(g,1.25,.056,.075,V15_woodBench,0,.48,-.10+i*.09);
 for(var i=0;i<3;i++)box(g,1.25,.071,.075,V15_woodBench,0,.67+i*.12,-.28);
 for(var sgn of [-1,1]){
   box(g,.085,.52,.08,V15_metal,sgn*.56,.30,.04);
   box(g,.085,.50,.08,V15_metal,sgn*.56,.34,-.29);
   box(g,.095,.075,.41,V15_metal,sgn*.56,.65,-.12);
   box(g,.12,.075,.42,V15_metal,sgn*.56,.035,-.13);
 }
 return g;
}
 var v94ShrubMats=['#51a51e','#8dcc27','#3a9f36','#a9d92a','#6ab52c','#4caa49'].map(function(c){return M(c,false)}),v94BloomMats=['#fff9f1','#ffe36b','#f5a7c4','#ffd49a'].map(function(c){return M(c,false)}),v94Pebble=M('#bcc2c8',false),v94GrassPad=M('#a6dc39',false),v94Pot=M('#f5f0e4',false),v94PotRim=M('#e3a0ad',false);
 function v94Idx(v,n){return ((Math.floor(v)%n)+n)%n;}
 function v94PlantPad(g,r,seed,raise){raise=raise||0;cyl(g,r*1.04,r*1.08,.05,18,v94GrassPad,0,raise+.025,0);for(var i=0;i<3;i++){var a=seed*.7+i*2.2,px=Math.cos(a)*r*.55,pz=Math.sin(a)*r*.48;var peb=sphere(g,.055+rng(seed+i)*.02,v94Pebble,px,raise+.05,pz,0);peb.scale.y=.7;}for(var i=0;i<2;i++)v93GrassTuft(g,Math.cos(seed+i*2.4)*r*.38,Math.sin(seed*1.7+i)*r*.34,.9,raise);for(var i=0;i<3;i++)v93Flower(g,Math.cos(seed*1.31+i*2.09)*r*.46,Math.sin(seed*.83+i*1.7)*r*.44,.9,v94BloomMats[v94Idx(seed+i,v94BloomMats.length)],raise);}
 function v94ShrubCluster(parent,x,y,z,s,seed,colorOffset){var cols=[v94ShrubMats[v94Idx(seed+colorOffset,v94ShrubMats.length)],v94ShrubMats[v94Idx(seed+1+colorOffset,v94ShrubMats.length)],v94ShrubMats[v94Idx(seed+2+colorOffset,v94ShrubMats.length)]];var puffs=[[-.22,.12,.33],[.22,.10,.31],[0,.23,.37],[-.12,.29,.25],[.12,.31,.23]];for(var i=0;i<puffs.length;i++){var q=puffs[i],m=new T.Mesh(v96Dome,cols[i%cols.length]);m.position.set(x+q[0]*s,y+q[1]*s,z+(i%2?-.08:.08)*s);m.scale.set(q[2]*s,q[2]*s,q[2]*s);m.castShadow=!mobile;parent.add(m);}}
function planter(x,z,seed){solidProps.push({x:x,z:z,r:.40});var group=new T.Group();group.position.set(x,.57,z);scene.add(group);cyl(group,.38,.42,.28,14,v94Pot,0,.14,0);cyl(group,.44,.46,.07,14,v94PotRim,0,.30,0);cyl(group,.31,.35,.08,14,v94GrassPad,0,.34,0);v94ShrubCluster(group,0,.34,0,.72,seed,0);for(var i=0;i<4;i++)v93Flower(group,Math.cos(i*Math.PI/2+.3)*.20,Math.sin(i*Math.PI/2+.3)*.20,.84,v94BloomMats[v94Idx(seed+i,v94BloomMats.length)]);for(var i=0;i<2;i++)v93GrassTuft(group,(i?-.12:.14),i?-.06:.10,.78);return group}
function lamp(x,z){
 solidProps.push({x:x,z:z,r:.22});
 var g=new T.Group();g.position.set(x,.58,z);scene.add(g);
 cyl(g,.043,.071,1.72,16,V15_metal,0,.86,0);
 cyl(g,.15,.17,.12,16,V15_metal,0,.065,0);
 cyl(g,.19,.19,.07,16,V15_metal,0,1.77,0);
 sphere(g,.19,V15_lampGlass,0,1.91,0);
 cyl(g,.16,.18,.11,14,V15_metal,0,2.10,0);
 return g;
}
var resting=[[0,5],[-7,5],[7,1],[-3,-8],[13,-3],[-14,1]];for(var b=0;b<resting.length;b++){var pt=resting[b];bench(pt[0],pt[1],b*.58);planter(pt[0]+.9,pt[1]+.5,b);lamp(pt[0]-1.4,pt[1]+.8)}
for(var b=0;b<34;b++){var ang=b*2.399963,x=Math.sin(ang)*(11+6*rng(b+500)),z=Math.cos(ang)*(4+5*rng(b+410));if(POS.some(function(p){return Math.hypot(p[0]-x,p[1]-z)<2.4}))continue;var pebble=sphere(scene,.13+rng(b+17)*.13,decoStone,x,.65,z,0);pebble.scale.y=.42}
// Soft localized shade under important structures is visible on mobile without shadow maps.
var shadeGeo=new T.CircleGeometry(1,20),shadeMat=new T.MeshBasicMaterial({color:'#274e38',transparent:true,opacity:.12,depthWrite:false});
POS.forEach(function(p){var sh=new T.Mesh(shadeGeo,shadeMat);sh.rotation.x=-Math.PI/2;sh.position.set(p[0],.595,p[1]);sh.scale.set(2.1,1.7,1);scene.add(sh)});
// Festival bunting at the entrance
function entrance(){var en=new T.Group();en.position.set(-17,.55,2);scene.add(en);for(var q of [-1,1]){cyl(en,.14,.17,2.8,7,mat.wood,q*2.2,1.4,0)}box(en,4.8,.35,.3,M('#9c7b58'),0,2.8,0);}entrance();
// Animated mascots with limbs
function character(primary,secondary,hero,kind){
var g=new T.Group(),skin=M(kind===2?'#f1dccd':kind===1?'#f0e6d4':'#edf1d4'),hat=M(primary),cloth=M(primary),cloth2=M(secondary||'#6bb06a'),dark=M('#243126'),black=M('#1b1d1b'),white=M('#f7f4e7'),pack=M('#31463b'),hair=M(kind===2?'#5a3f2e':kind===1?'#6b5038':'#27462e');
// soft rounded body silhouette
if(kind===1){cyl(g,.28,.31,.78,14,cloth,0,1.02,.02);sphere(g,.34,cloth,0,1.24,.02);cone(g,.46,.65,cloth2,0,.63,.03,14)}
else if(kind===2){cyl(g,.29,.34,.82,14,cloth,0,1.05,.02);sphere(g,.35,cloth2,0,1.2,.03);box(g,.12,.52,.02,white,0,1.06,.29);box(g,.05,.38,.02,M('#5170aa'),0,1.03,.3)}
else if(kind===3){cyl(g,.32,.36,.75,14,cloth2,0,1.04,.02);sphere(g,.38,cloth,0,1.22,.02);sphere(g,.18,cloth,-.16,.94,.22);sphere(g,.18,cloth,.16,.94,.22)}
else {cyl(g,.31,.35,.78,14,cloth,0,1.05,.02);sphere(g,.38,cloth2,0,1.22,.03);cone(g,.5,.66,cloth,0,.6,.02,14);box(g,.11,.86,.05,white,-.03,1.05,.26).rotation.z=.7}
if(hero){box(g,.42,.52,.28,pack,0,1.05,-.31);var pin=box(g,.16,.12,.02,M('#273f34'),.22,1.2,.28);box(g,.07,.07,.03,white,.19,1.2,.3);box(g,.07,.07,.03,white,.25,1.2,.3)}
sphere(g,.41,skin,0,1.78,0);
for(var sgn of [-1,1]){sphere(g,.11,skin,sgn*.4,1.74,0)}
if(kind===0||hero){cyl(g,.46,.48,.18,16,hat,0,2.17,0);cyl(g,.54,.54,.05,16,hat,0,2.07,0);sphere(g,.18,hat,-.24,2.42,-.02,0);sphere(g,.18,hat,.24,2.42,-.02,0)}
else if(kind===1){sphere(g,.45,hair,0,1.98,-.06);box(g,.62,.17,.5,hair,0,1.93,-.03);sphere(g,.12,hair,-.29,1.85,-.06);sphere(g,.12,hair,.29,1.85,-.06)}
else if(kind===2){sphere(g,.43,hair,0,1.97,-.05);box(g,.64,.16,.54,hair,0,1.9,-.02);sphere(g,.16,hair,.38,2.05,-.02)}
else {cyl(g,.44,.45,.18,16,M('#cba35c'),0,2.15,0);cyl(g,.54,.54,.05,16,M('#a77c3e'),0,2.06,0)}
for(var sgn of [-1,1]){var brow=box(g,.16,.03,.03,dark,sgn*.14,1.94,.36);brow.rotation.z=sgn*-.14;sphere(g,.068,M(kind===2?'#5c3d2d':'#2f6d34'),sgn*.16,1.81,.39,0);sphere(g,.03,M('#f7fbef'),sgn*.145,1.8,.43,0)}
sphere(g,.042,skin,0,1.66,.45,0);
if(kind===2){var lip=box(g,.1,.018,.04,M('#9d5f67'),0,1.54,.47)} else {var mst1=box(g,.12,.024,.05,dark,-.065,1.61,.48);mst1.rotation.z=.2;var mst2=box(g,.12,.024,.05,dark,.065,1.61,.48);mst2.rotation.z=-.2;if(kind!==1||hero){var chin=cone(g,.07,.18,dark,0,1.45,.46,8);chin.rotation.x=Math.PI}}
var arms=[],legs=[];for(var q of [-1,1]){var a=new T.Group();a.position.set(q*.53,1.18,.02);g.add(a);cyl(a,.09,.1,.47,12,cloth2,0,-.14,0);sphere(a,.11,skin,0,-.42,.02);arms.push(a);var l=new T.Group();l.position.set(q*.18,.56,.02);g.add(l);cyl(l,.1,.12,.38,12,cloth2,0,-.13,0);sphere(l,.13,black,0,-.39,.06);legs.push(l)}
return {g:g,arms:arms,legs:legs}}

// Inset slightly from the actual shoreline. The ellipse is convex, so both
// manual steering and interpolated tour steps remain on the grassy island.
function keepOnLand(x,z){var r=Math.hypot(x/43,z/26);if(!Number.isFinite(r))return {x:0,z:0};var q=r>1?1/r:1;return {x:x*q,z:z*q}}
function landPosition(g){var p=keepOnLand(g.position.x,g.position.z);g.position.x=p.x;g.position.z=p.z}
var actor=character('#2f8d46','#4e9f59',true,0);actor.g.position.set(-.6,.58,-2.8);scene.add(actor.g);actor.g.visible=false;
var heroImage=document.getElementById('hero-avatar-image');
// Stage 10: clean volumetric mascot; no photographic decals.
function buildHero10(T){
const root=new T.Group(),rig=new T.Group();root.add(rig);rig.position.y=.22;
const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.42,fog:false,toneMapped:false});
const skin=mat(0xf5ad78),hair=mat(0x43251b),coat=mat(0xe64a00),trim=mat(0xffe5aa),pants=mat(0x263b56),shoe=mat(0x8c3d22),white=mat(0xfffaf0),dark=mat(0x281b19),iris=mat(0x75401f),pink=mat(0xe58b79),mouth=mat(0x843c35),gold=mat(0xf4b82d);
const sphere=new T.SphereGeometry(1,32,24),box=new T.BoxGeometry(1,1,1);
function p(g,m,x,y,z,sx,sy,sz,geo=sphere){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o;}
const head=new T.Group();head.position.y=1.05;rig.add(head);
p(head,hair,0,.045,-.055,.415,.375,.36);p(head,skin,0,-.035,.045,.39,.34,.33);
for(const k of [-1,1]){p(head,skin,k*.38,-.045,.025,.082,.105,.075);p(head,pink,k*.388,-.045,.079,.038,.055,.014);}

for(let i=0;i<5;i++){const o=p(head,hair,-.25+i*.105,.19,.294,.085,.095,.07);o.rotation.z=-.40;}
p(head,coat,0,.25,-.02,.44,.235,.38);p(head,trim,0,.155,.005,.445,.044,.382);for(const k of [-1,1])p(head,coat,k*.25,.44,-.04,.135,.135,.13);
const ornament=new T.Group();ornament.position.set(.30,.23,.29);head.add(ornament);for(let i=0;i<5;i++){let a=i*Math.PI*2/5;const o=p(ornament,gold,Math.cos(a)*.055,Math.sin(a)*.055,0,.039,.075,.019);o.rotation.z=a-Math.PI/2;}p(ornament,trim,0,0,.018,.035,.035,.02);

const maskGeo=new T.PlaneGeometry(1.02,1.02,96,96),mp=maskGeo.attributes.position;
for(let i=0;i<mp.count;i++){const x=mp.getX(i),y=mp.getY(i)+.075;let z=.405-.30*(x/.51)**2-.13*((y-.075)/.51)**2;
for(const o of head.children){if(!o.isMesh || o.geometry!==sphere)continue;const dx=(x-o.position.x)/o.scale.x,dy=(y-o.position.y)/o.scale.y;const q=1-dx*dx-dy*dy;if(q>0)z=Math.max(z,o.position.z+o.scale.z*Math.sqrt(q)+.004);}
mp.setXYZ(i,x,y,z);}maskGeo.computeVertexNormals();
const headMaps=["./assets/images/302b30c7aafbd80f.webp", "./assets/images/14ba6a58405721f5.webp", "./assets/images/503726e9669d42e2.webp", "./assets/images/2cd55cc71ef3b179.webp"].map(u=>{const t=new T.TextureLoader().load(u);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t;});const maskTex=headMaps[0];
const imageMask=new T.Mesh(maskGeo,new T.MeshBasicMaterial({map:maskTex,transparent:true,alphaTest:.45,depthWrite:true,side:T.FrontSide,toneMapped:false}));head.add(imageMask);
p(rig,coat,0,.53,0,.30,.33,.225);p(rig,trim,0,.76,.08,.20,.075,.17);const sash=p(rig,white,0,.60,.224,.035,.20,.018);sash.rotation.z=-.65;p(rig,hair,0,.40,.205,.28,.055,.055);p(rig,gold,0,.40,.263,.055,.048,.018,box);p(rig,trim,0,.29,0,.29,.048,.22);p(rig,shoe,0,.54,-.235,.225,.255,.12);p(rig,trim,0,.55,-.344,.13,.12,.025);
const arms=[],legs=[];for(const k of [-1,1]){let a=new T.Group();a.position.set(k*.265,.70,0);rig.add(a);p(a,coat,0,-.12,0,.105,.19,.105);p(a,trim,0,-.245,0,.105,.043,.10);p(a,skin,0,-.30,.015,.083,.088,.083);arms.push(a);let l=new T.Group();l.position.set(k*.135,.29,0);rig.add(l);p(l,pants,0,-.095,0,.115,.16,.11);p(l,shoe,0,-.225,.065,.13,.065,.18);p(l,white,0,-.267,.065,.133,.023,.182);legs.push(l);}
const board=new T.Group();root.add(board);p(board,mat(0xe94b00),0,.155,0,.34,.043,.65);p(board,mat(0xffb600),0,.185,0,.31,.018,.59);const wheels=[];for(const z of [-.40,.40])for(const x of [-.27,.27]){let axle=new T.Group();axle.position.set(x,.085,z);board.add(axle);let w=p(axle,gold,0,0,0,1,1,1,new T.CylinderGeometry(.085,.085,.09,24));w.rotation.z=Math.PI/2;p(axle,dark,x>0?.049:-.049,0,0,.009,.035,.035);wheels.push(axle);}
function season(key){imageMask.material.map=headMaps[({default:0,blue:1,autumn:2,purple:3})[key]??0];imageMask.material.needsUpdate=true;imageMask.visible=true;ornament.visible=false;const c={default:[0x398400,0xffe9b5,0x395b46,0xc77c39,0xf5a4b7],blue:[0x0065bd,0xffdf86,0x254a73,0x27669a,0xffc33b],autumn:[0xe64a00,0xffe5aa,0x263b56,0x8c3d22,0xeab02b],purple:[0x123a96,0xeaf5ff,0x253858,0x344a82,0xc4e9ff]}[key]||[0xe64a00,0xffe5aa,0x263b56,0x8c3d22,0xeab02b];[coat,trim,pants,shoe,gold].forEach((m,i)=>m.color.setHex(c[i]));}
return {root,rig,head,arms,legs,wheels,season};}
var hero10=buildHero10(T);actor.g.children.forEach(c=>c.visible=false);actor.g.add(hero10.root);
var rig=hero10.rig,head9=hero10.head,arms9=hero10.arms,legs9=hero10.legs,wheels9=hero10.wheels;
window.__v44SetHero=function(src){hero10.season(document.getElementById('v42-outfit')?.value||'default');};window.__v47RefreshHero=window.__v44SetHero;window.__v44SetHero();window.__v48HeroBillboard=null;window.__v44Board=null;
// V16: Three independent, genuinely volumetric GLB characters, replacing flat
// boards when Three.js/WebGL is available. The original images remain for 2D fallback.
var v16Hero3D=null; // original green mascot image restored
if(v16Hero3D){
 actor.g.children.forEach(function(o){o.visible=false});actor.g.add(v16Hero3D);
 if(typeof heroBillboard!=='undefined'&&heroBillboard)heroBillboard.visible=false;
}
var npc=[],npcStarts=[.02,.08,.14,.2,.28,.36,.44,.52,.6,.68,.76,.84,.9,.96,.33],looks=[[['#438d4f','#70a96d'],0],[['#537fb3','#8cb4df'],1],[['#bf7f62','#d7b08f'],2],[['#8d9244','#cabd65'],3],[['#4d9950','#84b26f'],1],[['#8b5f9d','#c2a2d3'],2]];
for(var j=0;j<11;j++){var style=looks[j%looks.length],palette=style[0],kind=style[1];var o=character(palette[0],palette[1],false,kind);o.g.scale.setScalar(1);var route=guideRoutes[j%guideRoutes.length],t0=npcStarts[j%npcStarts.length];var p0=route.getPoint(t0),tg=route.getTangent(t0);o.g.position.set(p0.x,.58,p0.z);o.g.rotation.y=Math.atan2(tg.x,tg.z);o.route=route;o.offset=t0;o.speed=.026+.007*rng(j+140);scene.add(o.g);npc.push(o)}

// Stage 23: original resident art on curved, depth-tested 3D heads.
const residentHeads=[["./assets/images/905ad5fdb3d4114b.webp",0.967948717948718],["./assets/images/d5d8836b4d1558cb.webp",0.9292604501607717],["./assets/images/f3605c5ce56d8b31.webp",0.8425925925925926],["./assets/images/612bf102b7fb90fe.webp",0.7751322751322751],["./assets/images/e9fafe853468fc9f.webp",0.9532710280373832],["./assets/images/0c0750be21e98fa1.webp",0.8921568627450981],["./assets/images/4803d13f1c151854.webp",0.8709677419354839],["./assets/images/7be8c961bbb73349.webp",0.8327526132404182],["./assets/images/a102fd2390e85a91.webp",0.8651685393258427],["./assets/images/a482cfed1ecc0c8f.webp",0.8345588235294118],["./assets/images/515e657d027100e7.webp",0.8439490445859873]];
const residentColors=['#9b1933','#b52237','#68418b','#a21d25','#253b83','#ba8b43','#cb681f','#33498c','#263d78','#b8a17a','#303039'];
const residentFemale=[true,true,true,false,false,false,true,false,false,false,false];
function buildResident23(i,o){
 const g=o.g; while(g.children.length)g.remove(g.children[0]);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.62});
 const skin=mat(i===10?'#eee8df':'#f3b987'),hair=mat(i===10?'#25252a':'#38241e'),coat=mat(residentColors[i]),trim=mat(i===10?'#77777c':'#e8c47d'),shoe=mat('#352b2a');
 const ball=new T.SphereGeometry(1,16,12);
 function ell(parent,m,x,y,z,sx,sy,sz){const q=new T.Mesh(ball,m);q.position.set(x,y,z);q.scale.set(sx,sy,sz);parent.add(q);return q;}
 ell(g,coat,0,.65,0,.24,.29,.17);
 const skirt=new T.Mesh(new T.CylinderGeometry(.18,residentFemale[i]?.34:.25,.42,18),coat);skirt.position.y=.39;g.add(skirt);
 ell(g,trim,0,.61,.015,.25,.035,.18);
 o.arms=[];o.legs=[];
 for(const sign of [-1,1]){const arm=new T.Group();arm.position.set(sign*.24,.79,0);g.add(arm);ell(arm,coat,0,-.13,0,.095,.18,.10);ell(arm,skin,0,-.29,.02,.075,.075,.075);o.arms.push(arm);const leg=new T.Group();leg.position.set(sign*.115,.31,0);g.add(leg);ell(leg,coat,0,-.12,0,.085,.15,.085);ell(leg,shoe,0,-.26,.04,.10,.055,.13);o.legs.push(leg);}
 const head=new T.Group();head.position.y=1.10;g.add(head);
 ell(head,hair,0,.045,-.035,.31,.31,.25);ell(head,skin,0,-.07,.025,.285,.245,.24);
 for(const sign of [-1,1])ell(head,skin,sign*.275,-.07,0,.065,.085,.06);
 if(i===10||(!residentFemale[i]&&i!==6)){ell(head,hair,0,.22,-.02,.32,.16,.25);ell(head,hair,0,.36,-.025,.13,.13,.13);}else{ell(head,hair,0,.23,-.08,.26,.18,.20);}
 const data=residentHeads[i],w=1.02,h=w/data[1],geo=new T.PlaneGeometry(w,h,24,24),pos=geo.attributes.position;
 for(let k=0;k<pos.count;k++){let x=pos.getX(k),y=pos.getY(k)+h/2-.29;let z=.29-.18*(x/(w/2))**2-.10*(pos.getY(k)/(h/2))**2;for(const q of head.children){let dx=(x-q.position.x)/q.scale.x,dy=(y-q.position.y)/q.scale.y,v=1-dx*dx-dy*dy;if(v>0)z=Math.max(z,q.position.z+q.scale.z*Math.sqrt(v)+.005);}pos.setXYZ(k,x,y,z);}geo.computeVertexNormals();
 const tex=new T.TextureLoader().load(data[0]);tex.encoding=T.sRGBEncoding;const mask=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.25,depthTest:true,depthWrite:true,toneMapped:false}));head.add(mask);
}
npc.forEach((o,i)=>buildResident23(i,o));npc[6].route=guideRoutes[0];npc[6].offset=.075;npc[10].route=guideRoutes[2];npc[10].offset=.43;
// Keep a single persistent WebGL canvas; never clear to transparent between touch frames.
cv.style.transition='none';cv.style.animation='none';cv.style.filter='none';
// Every pedestrian has a unique outfit and an animated walking cycle.
npc.forEach(function(o,i){o.g.rotation.z=0;o.pose=i*.39});
var boothGuides=S.map(function(q,i){var guide=character(i<7?'#397fc5':i<11?'#168e83':'#dc8a37','#39495b',false,1+i%3);var a=Math.atan2(1.35-q.x,-1.45-q.z);guide.g.scale.setScalar(.68);guide.g.position.set(q.x+Math.sin(a)*2.35+Math.cos(a)*.85,.58,q.z+Math.cos(a)*2.35-Math.sin(a)*.85);guide.g.rotation.y=a;scene.add(guide.g);return guide;});
npc.forEach(function(o){o.g.visible=true;});boothGuides.forEach(function(o){o.g.visible=false;scene.remove(o.g)});
var touchMarker=new T.Mesh(new T.RingGeometry(.24,.36,24),new T.MeshBasicMaterial({color:'#fff0ad',transparent:true,opacity:.9,side:T.DoubleSide}));touchMarker.rotation.x=-Math.PI/2;touchMarker.position.set(0,.7,0);touchMarker.visible=false;scene.add(touchMarker);
// View and scene state
var mode='overview',selected=-1,visited=new Set(window.stage3Load()),orbit=0,weather=0,night=false,ac=null,sound=false,tourTimer=0,visible=true;
var v70Pause=0,v70Frame=0,v70Idx=-1,v70Auto=0;var orbitAngle=.8,zoom=mobile?110:94,camTarget=new T.Vector3(),targetPos=new T.Vector3(28,31,36),playerAngle=0,moveX=0,moveZ=0,camYaw=0,holdKeys={},velocity=new T.Vector3(),moveTarget=null;
var pickRay=new T.Raycaster(),mouse=new T.Vector2(),pointer=null,drag=0,dragRot=0,walkPlane=new T.Plane(new T.Vector3(0,1,0),-.58),tapPoint=new T.Vector3();
var title=$('pc-name'),pc=$('project-card');
// V35: stable proximity UI; event handlers do not depend on card overlays.
var nearPanel=document.createElement('section');nearPanel.id='v35-near-panel';
nearPanel.style.cssText='position:absolute;left:50%;bottom:18px;transform:translateX(-50%);width:min(94%,460px);max-height:55%;overflow:auto;padding:16px;border-radius:18px;background:#142e2a;color:white;z-index:9999;box-shadow:0 8px 30px #0006;display:none;box-sizing:border-box;font-family:Arial,"Malgun Gothic",sans-serif;pointer-events:auto;touch-action:pan-y';
nearPanel.innerHTML='<div id="v35-title" style="font-size:17px;font-weight:800"></div><p id="v35-desc" style="font-size:13px;line-height:1.6;margin:8px 0"></p><div id="v35-extra" style="display:none;padding:10px 0;border-top:1px solid #ffffff44"></div><div style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" id="v35-detail" style="border:0;border-radius:10px;background:#d8edbd;color:#183c2c;padding:11px;font-weight:800">상세정보 보기</button><a id="v35-link" target="_blank" rel="noopener" style="display:none;background:#fff;color:#173b2d;padding:11px;border-radius:10px;text-decoration:none;font-weight:700">서비스 열기 ↗</a><button type="button" id="v35-dismiss" style="border:1px solid #ffffff88;border-radius:10px;background:transparent;color:white;padding:11px">닫기</button></div>';
root.appendChild(nearPanel);
var v35NearIndex=-1,v35Dismissed=-1,v35Expanded=false, cinematic=-1, cinematicBlend=0, gait=0, lastActorX=actor.g.position.x,lastActorZ=actor.g.position.z;
function v35Open(i){cinematic=i;moveTarget=null;touchMarker.visible=false;stage3Visit(i);v35NearIndex=i;v35Expanded=false;nearPanel.querySelector('#v35-title').textContent=String(i+1).padStart(2,'0')+' · '+S[i].n;nearPanel.querySelector('#v35-desc').textContent=S[i].d;nearPanel.querySelector('#v35-extra').style.display='none';var direct=nearPanel.querySelector('#v35-link');direct.href=S[i].u;direct.style.display=S[i].u&&S[i].u!=='#'?'inline-block':'none';nearPanel.querySelector('#v35-detail').textContent='상세정보 보기';nearPanel.style.display='block'}
nearPanel.addEventListener('pointerdown',function(e){e.stopPropagation()});nearPanel.addEventListener('pointerup',function(e){e.stopPropagation()});nearPanel.addEventListener('click',function(e){e.stopPropagation()});
nearPanel.querySelector('#v35-detail').addEventListener('click',function(){var i=v35NearIndex;if(i<0)return;v35Expanded=!v35Expanded;var extra=nearPanel.querySelector('#v35-extra');extra.style.display=v35Expanded?'block':'none';extra.textContent=S[i].n+' — '+S[i].d;var link=nearPanel.querySelector('#v35-link');if(v35Expanded&&S[i].u&&S[i].u!=='#'){link.href=S[i].u;link.style.display='inline-block'}else link.style.display='none';this.textContent=v35Expanded?'상세정보 접기':'상세정보 보기';});
nearPanel.querySelector('#v35-dismiss').addEventListener('click',function(){
 // Close only this visit; automatically re-arm after walking away.
 cinematic=-1;v35Dismissed=v35NearIndex;v35NearIndex=-1;v35Expanded=false;
 nearPanel.style.display='none';
});

/* V80.1: Plaza mini-games ported from 3D-main.
   Walk close to the fountain/pagoda to reveal an interaction prompt; start with the button or E.
   Daily limits and best records are stored locally so this works without the other project's backend. */
var v80MiniGameLimit=5,v80MiniGameActive=false,v80MiniGameSpot=null,v80MiniGamePrompt=null;
var v80MiniGameFrame=null,v80MiniGameMessage=null,v80MemoryOverlay=null,v80MemoryTimer=null;
var v80MiniGameStats={date:'',plays:{fountain:0,monument:0},best:{fountain:0,monument:0},points:0};
function v80MiniDay(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function v80MiniLoadStats(){
 try{var raw=JSON.parse(localStorage.getItem('pr-main-minigames-v1')||'{}');if(raw&&typeof raw==='object')v80MiniGameStats=Object.assign(v80MiniGameStats,raw)}catch(e){}
 if(v80MiniGameStats.date!==v80MiniDay()){v80MiniGameStats.date=v80MiniDay();v80MiniGameStats.plays={fountain:0,monument:0};}
 if(!v80MiniGameStats.plays)v80MiniGameStats.plays={fountain:0,monument:0};
 if(!v80MiniGameStats.best)v80MiniGameStats.best={fountain:0,monument:0};
 if(!Number.isFinite(v80MiniGameStats.points))v80MiniGameStats.points=0;
 ['fountain','monument'].forEach(function(k){if(!Number.isFinite(v80MiniGameStats.plays[k]))v80MiniGameStats.plays[k]=0;if(!Number.isFinite(v80MiniGameStats.best[k]))v80MiniGameStats.best[k]=0});
}
function v80MiniSaveStats(){try{v80MiniGameStats.date=v80MiniDay();localStorage.setItem('pr-main-minigames-v1',JSON.stringify(v80MiniGameStats))}catch(e){console.warn('Mini-game stats could not be saved',e)}}
function v80MiniRemaining(k){v80MiniLoadStats();return Math.max(0,v80MiniGameLimit-v80MiniGameStats.plays[k])}
function v80MiniPromptText(k){
 var left=v80MiniRemaining(k),best=v80MiniGameStats.best[k],bestText=k==='fountain'?(best?best.toLocaleString()+'점':'기록 없음'):(best?best+'회':'기록 없음');
 return '오늘 남은 횟수 '+left+'/'+v80MiniGameLimit+' · 최고 기록 '+bestText+' · 누적 포인트 '+v80MiniGameStats.points.toLocaleString()+'P';
}
function v80MiniEnsurePrompt(){
 if(v80MiniGamePrompt)return;
 v80MiniGamePrompt=document.createElement('section');v80MiniGamePrompt.id='v80-minigame-prompt';
 v80MiniGamePrompt.style.cssText='position:absolute;left:50%;bottom:18px;transform:translateX(-50%);width:min(94%,520px);box-sizing:border-box;padding:15px 17px;border:1px solid #b9e4ed;border-radius:18px;background:rgba(7,35,52,.96);color:#fff;z-index:10020;box-shadow:0 12px 34px #001b2c80;display:none;font-family:Arial,"Malgun Gothic",sans-serif;pointer-events:auto;touch-action:pan-y';
 v80MiniGamePrompt.innerHTML='<div style="display:flex;align-items:center;gap:12px"><div id="v80-mini-icon" style="font-size:30px;flex:0 0 auto">⛲</div><div style="min-width:0;flex:1"><div id="v80-mini-title" style="font-size:17px;font-weight:900;margin-bottom:4px">동전 던지기</div><div id="v80-mini-desc" style="font-size:12px;line-height:1.45;color:#d7edf6">분수대 광장에 도착했습니다.</div><div id="v80-mini-stats" style="font-size:11px;color:#9fc9d8;margin-top:6px"></div></div></div><div style="display:flex;gap:8px;margin-top:12px"><button id="v80-mini-start" type="button" style="flex:1;border:0;border-radius:11px;padding:11px 14px;background:#ffd66b;color:#173044;font-weight:900;font-size:14px">게임 시작 · E</button><button id="v80-mini-close" type="button" style="border:1px solid #8aaab7;border-radius:11px;padding:11px 14px;background:#173f56;color:#fff;font-weight:800;font-size:13px">닫기</button></div>';
 root.appendChild(v80MiniGamePrompt);
 ['pointerdown','pointerup','click'].forEach(function(t){v80MiniGamePrompt.addEventListener(t,function(e){e.stopPropagation()})});
 v80MiniGamePrompt.querySelector('#v80-mini-start').addEventListener('click',function(){v80MiniStart(v80MiniGameSpot)});
 v80MiniGamePrompt.querySelector('#v80-mini-close').addEventListener('click',function(){v80MiniDismissed=v80MiniGameSpot;v80MiniHide()});
}
var v80MiniDismissed=null;
function v80MiniShow(k){
 v80MiniEnsurePrompt();v80MiniGameSpot=k;nearPanel.style.display='none';v35NearIndex=-1;cinematic=-1;
 var isF=k==='fountain';
 v80MiniGamePrompt.querySelector('#v80-mini-icon').textContent=isF?'⛲':'🗿';
 v80MiniGamePrompt.querySelector('#v80-mini-title').textContent=isF?'분수대 · 동전 던지기':'석탑 · 기억력 카드';
 v80MiniGamePrompt.querySelector('#v80-mini-desc').textContent=isF?'동전을 던져 분수대 안에 안착시키고 점수를 획득하세요.':'같은 그림의 카드 6쌍을 찾아 최소 횟수로 완성하세요.';
 v80MiniGamePrompt.querySelector('#v80-mini-stats').textContent=v80MiniPromptText(k);
 var b=v80MiniGamePrompt.querySelector('#v80-mini-start');b.disabled=v80MiniRemaining(k)<=0;b.textContent=b.disabled?'오늘 이용 횟수 완료':'게임 시작 · E';b.style.opacity=b.disabled?'.55':'1';b.style.cursor=b.disabled?'not-allowed':'pointer';
 v80MiniGamePrompt.style.display='block';
}
function v80MiniHide(){if(v80MiniGamePrompt)v80MiniGamePrompt.style.display='none';v80MiniGameSpot=null}
function v80MiniRefreshPrompt(){if(v80MiniGameSpot&&v80MiniGamePrompt){v80MiniGamePrompt.querySelector('#v80-mini-stats').textContent=v80MiniPromptText(v80MiniGameSpot);var b=v80MiniGamePrompt.querySelector('#v80-mini-start');b.disabled=v80MiniRemaining(v80MiniGameSpot)<=0;b.textContent=b.disabled?'오늘 이용 횟수 완료':'다시 시작 · E';b.style.opacity=b.disabled?'.55':'1'}}
function v80MiniStart(k){
 if(!k||v80MiniGameActive)return;
 if(v80MiniRemaining(k)<=0){v80MiniRefreshPrompt();return}
 v80MiniGameActive=true;v80MiniHide();stage4Last=0;stage4Sample=0;
 if(k==='fountain')v80MiniOpenCoin();else v80MiniOpenMemory();
}
function v80MiniCloseCoin(){
 if(v80MiniGameMessage){removeEventListener('message',v80MiniGameMessage);v80MiniGameMessage=null}
 if(v80MiniGameFrame){v80MiniGameFrame.remove();v80MiniGameFrame=null}
 v80MiniGameActive=false;stage4Last=0;stage4Sample=0;v80MiniRefreshPrompt();
}
function v80MiniOpenCoin(){
 var frame=document.createElement('iframe');frame.src='./minigames/fountain-coin-toss-3d/index.html';frame.title='분수대 동전 던지기';
 frame.allow='autoplay';frame.setAttribute('allowfullscreen','');frame.style.cssText='position:fixed;inset:0;width:100vw;height:100dvh;border:0;z-index:12000;background:#071522';
 document.body.appendChild(frame);v80MiniGameFrame=frame;
 v80MiniGameMessage=function(e){
  if(!v80MiniGameFrame||e.source!==v80MiniGameFrame.contentWindow||!e.data||e.data.source!=='fountainCoinToss3D')return;
  if(e.data.type==='finished'){
   if(v80MiniGameStats.plays.fountain>=v80MiniGameLimit)return;
   v80MiniGameStats.plays.fountain++;
   var score=Math.max(0,Number(e.data.score)||0),reward=Math.min(600,Math.max(20,Math.round(score*.4)));
   v80MiniGameStats.best.fountain=Math.max(v80MiniGameStats.best.fountain,score);
   v80MiniGameStats.points+=reward;v80MiniSaveStats();
   if(v80MiniGameStats.plays.fountain>=v80MiniGameLimit){
    setTimeout(function(){if(v80MiniGameFrame){v80MiniCloseCoin();v80MiniGameSpot='fountain';v80MiniRefreshPrompt()}},1800);
   }
  }else if(e.data.type==='exit'){v80MiniCloseCoin()}
 };
 addEventListener('message',v80MiniGameMessage);
}
function v80MiniEnsureMemoryOverlay(){
 if(v80MemoryOverlay)return;
 v80MemoryOverlay=document.createElement('div');v80MemoryOverlay.id='v80-memory-overlay';
 v80MemoryOverlay.style.cssText='position:fixed;inset:0;z-index:12001;display:none;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;background:rgba(3,15,29,.88);backdrop-filter:blur(8px);font-family:Arial,"Malgun Gothic",sans-serif;color:#fff';
 v80MemoryOverlay.innerHTML='<style>#v80-memory-panel{width:min(100%,560px);max-height:calc(100dvh - 28px);overflow:auto;box-sizing:border-box;padding:20px;border:1px solid #a8c8df;border-radius:22px;background:linear-gradient(155deg,#123b59,#071b31);box-shadow:0 24px 70px #0009}#v80-memory-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:17px 0}#v80-memory-grid button{aspect-ratio:1/1;border:1px solid #78b7d4;border-radius:13px;background:linear-gradient(145deg,#1e6288,#123d60);color:#fff;font-size:clamp(24px,7vw,38px);font-weight:900;box-shadow:0 4px 0 #08253b;cursor:pointer;touch-action:manipulation}#v80-memory-grid button.flipped{background:#f7e6b8;color:#17344b;border-color:#fff0c4}#v80-memory-grid button.matched{background:#8ed6b3;color:#123b30;border-color:#c9ffe3;opacity:.82}#v80-memory-grid button:disabled{cursor:default}@media(max-width:420px){#v80-memory-panel{padding:14px}#v80-memory-grid{gap:7px}}</style><div id="v80-memory-panel"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><div style="font-size:12px;color:#a8d8f1;font-weight:800">STONE PAGODA · MEMORY MATCH</div><h2 style="font-size:23px;margin:5px 0 0">🗿 기억력 카드 짝맞추기</h2></div><button id="v80-memory-close" type="button" style="border:1px solid #8fb4cb;border-radius:99px;background:#1c4d6d;color:#fff;padding:9px 13px;font-weight:800">닫기</button></div><p id="v80-memory-desc" style="font-size:13px;color:#d7eaf5;line-height:1.5;margin:10px 0">같은 그림의 카드 6쌍을 찾아보세요.</p><div id="v80-memory-grid"></div><div style="display:flex;justify-content:space-between;gap:8px;font-size:13px;color:#c7e2f1"><b id="v80-memory-moves">시도: 0회</b><span id="v80-memory-left"></span></div><div id="v80-memory-result" style="display:none;text-align:center;margin-top:16px;padding:14px;border-radius:14px;background:#ffffff12"></div><div style="display:flex;gap:8px;margin-top:14px"><button id="v80-memory-again" type="button" style="display:none;flex:1;border:0;border-radius:12px;background:#ffd66b;color:#173044;padding:12px;font-weight:900">다시 도전</button><button id="v80-memory-return" type="button" style="flex:1;border:1px solid #8fb4cb;border-radius:12px;background:#1c4d6d;color:#fff;padding:12px;font-weight:900">마을로 돌아가기</button></div></div>';
 document.body.appendChild(v80MemoryOverlay);
 v80MemoryOverlay.querySelector('#v80-memory-close').addEventListener('click',v80MiniCloseMemory);
 v80MemoryOverlay.querySelector('#v80-memory-return').addEventListener('click',v80MiniCloseMemory);
 v80MemoryOverlay.querySelector('#v80-memory-again').addEventListener('click',function(){v80MiniStartMemoryRound()});
}
function v80MiniCloseMemory(){
 if(v80MemoryTimer){clearTimeout(v80MemoryTimer);v80MemoryTimer=null}
 if(v80MemoryOverlay)v80MemoryOverlay.style.display='none';
 v80MiniGameActive=false;stage4Last=0;stage4Sample=0;v80MiniRefreshPrompt();
}
function v80MiniOpenMemory(){v80MiniEnsureMemoryOverlay();v80MemoryOverlay.style.display='flex';v80MiniStartMemoryRound()}
function v80MiniStartMemoryRound(){
 if(v80MemoryTimer){clearTimeout(v80MemoryTimer);v80MemoryTimer=null}
 if(v80MiniRemaining('monument')<=0){
  var desc=v80MemoryOverlay.querySelector('#v80-memory-desc');desc.textContent='오늘 이용 횟수를 모두 사용했습니다.';
  v80MemoryOverlay.querySelector('#v80-memory-grid').replaceChildren();
  v80MemoryOverlay.querySelector('#v80-memory-result').style.display='block';
  v80MemoryOverlay.querySelector('#v80-memory-result').textContent='오늘 남은 횟수 0/5 · 누적 포인트 '+v80MiniGameStats.points.toLocaleString()+'P';
  v80MemoryOverlay.querySelector('#v80-memory-again').style.display='none';return;
 }
 var symbols=['🪙','💵','📜','🏛️','🖋️','🎖️'],cards=symbols.concat(symbols);for(var sh=cards.length-1;sh>0;sh--){var sj=Math.floor(Math.random()*(sh+1)),sv=cards[sh];cards[sh]=cards[sj];cards[sj]=sv;}
 var grid=v80MemoryOverlay.querySelector('#v80-memory-grid'),movesText=v80MemoryOverlay.querySelector('#v80-memory-moves'),leftText=v80MemoryOverlay.querySelector('#v80-memory-left'),result=v80MemoryOverlay.querySelector('#v80-memory-result'),again=v80MemoryOverlay.querySelector('#v80-memory-again');
 var flipped=[],matched=new Set(),moves=0,locked=false;
 grid.innerHTML='';movesText.textContent='시도: 0회';leftText.textContent='오늘 남은 횟수 '+v80MiniRemaining('monument')+'/'+v80MiniGameLimit;result.style.display='none';again.style.display='none';
 cards.forEach(function(symbol,index){var b=document.createElement('button');b.type='button';b.textContent='❔';b.setAttribute('aria-label','카드 '+(index+1));grid.appendChild(b);
  b.addEventListener('click',function(){
   if(locked||matched.has(index)||flipped.some(function(f){return f.index===index}))return;
   b.textContent=symbol;b.classList.add('flipped');flipped.push({index:index,button:b});
   if(flipped.length<2)return;
   moves++;movesText.textContent='시도: '+moves+'회';locked=true;
   var a=flipped[0],c=flipped[1];
   if(cards[a.index]===cards[c.index]){
    matched.add(a.index);matched.add(c.index);a.button.classList.add('matched');c.button.classList.add('matched');flipped=[];locked=false;
    if(matched.size===cards.length)v80MemoryTimer=setTimeout(function(){v80MiniFinishMemory(moves)},450);
   }else{
    v80MemoryTimer=setTimeout(function(){a.button.classList.remove('flipped');a.button.textContent='❔';c.button.classList.remove('flipped');c.button.textContent='❔';flipped=[];locked=false;},720);
   }
  });
 });
}
function v80MiniFinishMemory(moves){
 v80MemoryTimer=null;v80MiniGameStats.plays.monument++;
 var tier=moves<=8?{label:'🌟 완벽해요!',points:220}:moves<=12?{label:'👏 훌륭해요!',points:140}:moves<=18?{label:'🙂 좋아요',points:70}:{label:'수고하셨어요',points:30};
 var best=v80MiniGameStats.best.monument;if(!best||moves<best)v80MiniGameStats.best.monument=moves;
 v80MiniGameStats.points+=tier.points;v80MiniSaveStats();
 var remaining=v80MiniRemaining('monument'),result=v80MemoryOverlay.querySelector('#v80-memory-result'),again=v80MemoryOverlay.querySelector('#v80-memory-again');
 result.style.display='block';result.innerHTML='<div style="font-size:20px;font-weight:900">'+tier.label+'</div><div style="margin:8px 0">'+moves+'회 만에 완료</div><div style="font-size:22px;color:#ffe18b;font-weight:900">+'+tier.points+'P</div><div style="font-size:12px;color:#c9e2ef;margin-top:6px">오늘 남은 횟수 '+remaining+'/'+v80MiniGameLimit+' · 최고 기록 '+v80MiniGameStats.best.monument+'회</div>';
 again.style.display=remaining>0?'block':'none';
}
window.addEventListener('keydown',function(e){if(e.key&&e.key.toLowerCase()==='e'&&mode==='walk'&&v80MiniGameSpot&&!v80MiniGameActive){e.preventDefault();v80MiniStart(v80MiniGameSpot)}},true);
window.addEventListener('keydown',function(e){if(e.key==='Escape'&&v80MemoryOverlay&&v80MemoryOverlay.style.display==='flex'){e.preventDefault();e.stopImmediatePropagation();v80MiniCloseMemory()}},true);

function v34Proximity(px,pz){
 if(mode!=='walk'||v80MiniGameActive){
  nearPanel.style.display='none';v35NearIndex=-1;if(mode!=='walk')v80MiniHide();return;
 }
 var fountainDistance=Math.hypot(px-1.35,pz+1.45),pagodaDistance=Math.hypot(px-v80PagodaPos[0],pz-v80PagodaPos[1]);
 var miniSpot=fountainDistance<5.1?'fountain':pagodaDistance<4.8?'monument':null;
 if((v80MiniDismissed==='fountain'&&fountainDistance>6.5)||(v80MiniDismissed==='monument'&&pagodaDistance>6.5))v80MiniDismissed=null;
 if(miniSpot&&v80MiniDismissed!==miniSpot){if(v80MiniDismissed&&v80MiniDismissed!==miniSpot)v80MiniDismissed=null;
  nearPanel.style.display='none';v35NearIndex=-1;cinematic=-1;
  if(v80MiniGameSpot!==miniSpot||!v80MiniGamePrompt||v80MiniGamePrompt.style.display==='none')v80MiniShow(miniSpot);
  return;
 }
 if(!miniSpot&&v80MiniGameSpot)v80MiniHide();
 var ni=-1,nd=3.8;
 S.forEach(function(p,i){var d=Math.hypot(px-p.x,pz-p.z);if(d<nd){nd=d;ni=i;}});
 // The prompt is armed again as soon as the character leaves the interaction radius.
 if(v35Dismissed>=0){
  var dismissedDistance=Math.hypot(px-S[v35Dismissed].x,pz-S[v35Dismissed].z);
  if(dismissedDistance>=7.5 || (ni>=0&&ni!==v35Dismissed))v35Dismissed=-1;
 }
 if(ni<0){cinematic=-1;v35NearIndex=-1;nearPanel.style.display='none';return;}
 if(ni===v35Dismissed){v35NearIndex=-1;nearPanel.style.display='none';return;}
 if(ni!==v35NearIndex || nearPanel.style.display==='none')v35Open(ni);
}

function tone(){if(!sound)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();var o=ac.createOscillator(),gn=ac.createGain(),t=ac.currentTime;o.type='sine';o.frequency.setValueAtTime(510,t);o.frequency.exponentialRampToValueAtTime(780,t+.14);gn.gain.setValueAtTime(.035,t);gn.gain.exponentialRampToValueAtTime(.001,t+.26);o.connect(gn).connect(ac.destination);o.start(t);o.stop(t+.27)}catch(e){}}
window.addEventListener('island:select',function(e){if(mode!=='overview')switchMode('overview');choose(Number(e.detail.index)||0)});
function stage3Visit(i){visited.add(i);window.stage3Save(visited);$('visited').textContent=visited.size;}
$('visited').textContent=visited.size;
var stage3Speed=0,stage3Arrived=-1;
function stage3Go(i){switchMode('walk');var q=S[i],r=Math.hypot(q.x,q.z)||1,p=keepOnLand(q.x-q.x/r*3,q.z-q.z/r*3);moveTarget=new T.Vector3(p.x,.58,p.z);touchMarker.position.set(p.x,.72,p.z);touchMarker.visible=true;}
function choose(i,modeChoice){i=(i+S.length)%S.length;selected=i;if(mode!=='tour')stage3Visit(i);var s=S[i];$('pc-index').textContent=('0'+(i+1)).slice(-2);$('pc-tag').textContent=GN[s.G]+' · '+(i+1)+' / '+S.length;$('pc-name').textContent=s.n;$('pc-desc').textContent=s.d;$('pc-link').href=s.u;pc.classList.add('visible');if(modeChoice==='focus'){switchMode('focus')}tone()}
var v48PreviousMode='overview';function switchMode(m){if(window.__vIslands&&window.__vIslands.sailing)return;v48PreviousMode=mode;mode=m;window.__v92TourKey=null;if(v48PreviousMode!==m){targetZoom28=1;zoom28=1;}if(m!=='walk'){cinematic=-1;nearPanel.style.display='none';v35NearIndex=-1;v35Dismissed=-1;v80MiniHide();v80MiniDismissed=null;}root.className=m;document.body.classList.toggle('immersive',m==='walk'||m==='tour'||m==='focus');actor.g.visible=m==='walk'||m==='tour';touchMarker.visible=false;moveTarget=null;if(m==='overview'){selected=-1;pc.classList.remove('visible')}if(m==='walk'){if(v48PreviousMode==='overview'){var island=window.__vIslands?window.__vIslands.islands[window.__vIslands.active]:{x:0,z:0};var safe=window.__v91Navigation?window.__v91Navigation.recover(island.x-5.5,island.z-1.8):{x:island.x-2.8,z:island.z-3.5};actor.g.position.set(safe.x,.58,safe.z);camYaw=0;}else if(v48PreviousMode!=='walk'){camYaw=Math.atan2(camPos.x-look.x,camPos.z-look.z);}selected=-1;pc.classList.remove('visible');nearPanel.style.display='none';v35NearIndex=-1;v35Dismissed=-1;}if(m==='tour'){if(window.__vIslands)window.__vIslands.active=0;tourTimer=0;stage3Arrived=-1;window.stage3Paused=false;choose(0);if(v48PreviousMode==='overview')actor.g.position.set(-16,.58,2)}if(window.v48UpdateMode)window.v48UpdateMode(m);resize()}
function next(n){choose((selected<0?0:selected+n+S.length)%S.length)}
$('tour').onclick=function(){switchMode('tour')};$('walk').onclick=function(){switchMode('walk')};$('back').onclick=function(){switchMode('overview')};$('pc-close').onclick=function(){pc.classList.remove('visible');if(mode==='focus')switchMode('overview')};$('pc-prev').onclick=function(){next(-1);if(mode==='tour')tourTimer=0};$('pc-next').onclick=function(){next(1);if(mode==='tour')tourTimer=0};
$('audio').onclick=function(){sound=!sound;this.textContent=sound?'🔊':'🔇';this.setAttribute('aria-label',sound?'효과음 끄기':'효과음 켜기');if(sound)tone()};
$('weather').onclick=function(){weather=(weather+1)%4;this.textContent=['☀️','☁️','🌧️','❄️'][weather];updateEnv()};$('day').onclick=function(){night=!night;this.textContent=night?'☀️':'🌙';updateEnv()};
function updateEnv(){var col=new T.Color(night?'#142b50':weather===2?'#779c9e':weather===1?'#a0b9cb':'#83c9ed');scene.background=col;scene.fog.color.copy(col);sun.intensity=night?.45:weather===2?.72:weather===1?.82:1.02;hemi.intensity=.38;ambience.intensity=night?.10:.045;v16Fill.intensity=night?.12:.13;v16Rim.intensity=night?.08:.10;renderer.toneMappingExposure=v114MobileSafe?(night?.72:.78):(night?.80:.87);cv.style.filter='none';lamps.forEach(function(l){l.intensity=night?1.3:.04});if(typeof v12ThreeFacades!=='undefined'){v12ThreeFacades.forEach(function(o){o.material.color.set(night?'#a5b8cb':'#ffffff')});v12ThreeProps.forEach(function(o){o.material.color.set(night?'#a5b8cb':'#ffffff')})}}updateEnv();
// Interactive mini map and 2D map pins
var map=$('map-panel');function setMap(v){map.classList.toggle('open',v)}$('map-toggle').onclick=function(){setMap(!map.classList.contains('open'))};$('map-start').onclick=function(){setMap(true)};$('map-close').onclick=function(){setMap(false)};
function mapScaleX(){return Math.min(166/Math.max(1,...S.map(q=>Math.abs(q.x))),92/Math.max(1,...S.map(q=>Math.abs(q.z))))}function mapScaleZ(){return mapScaleX()}var pins=$('map-pins'),items=$('map-locations');pins.replaceChildren();items.replaceChildren();S.forEach(function(s,i){var x=220+s.x*mapScaleX(),y=135+s.z*mapScaleZ(),c=s.G==='R'?'#3f8062':s.G==='T'?'#cb8f4a':'#c47664';var ns='http://www.w3.org/2000/svg',g=document.createElementNS(ns,'g'),circle=document.createElementNS(ns,'circle'),label=document.createElementNS(ns,'text');circle.setAttribute('cx',x);circle.setAttribute('cy',y);circle.setAttribute('r',8.6);circle.setAttribute('fill',c);circle.setAttribute('stroke','white');circle.setAttribute('stroke-width','2.2');label.setAttribute('x',x);label.setAttribute('y',y+3.4);label.setAttribute('text-anchor','middle');label.setAttribute('font-size','9');label.setAttribute('font-weight','bold');label.setAttribute('fill','white');label.textContent=(i+1);g.append(circle,label);g.style.cursor='pointer';g.addEventListener('click',function(){setMap(false);stage3Go(i)});pins.append(g);
var b=document.createElement('button');b.innerHTML='<b>'+String(i+1).padStart(2,'0')+'</b>'+s.n;b.addEventListener('click',function(){setMap(false);stage3Go(i)});items.append(b)});
// Pointer/touch controls, select buildings by 3D raycasting
cv.style.setProperty('touch-action','none','important');cv.style.userSelect='none';
window.villageV32={fix:'touch-compositor-isolation',pixelRatio:Math.min(window.devicePixelRatio||1,3),nativeTouchBlocked:true};
// V32: pointer handlers alone cannot suppress Android touch panning if CSS touch-action is pan-y.
// Suppress only touches originating on the interactive 3D canvas; leave page scrolling elsewhere intact.
['touchstart','touchmove','touchend'].forEach(function(type){cv.addEventListener(type,function(e){if(mode==='walk'||mode==='tour'||mode==='focus'){if(e.cancelable)e.preventDefault()}},{passive:false,capture:true})});
cv.addEventListener('contextmenu',function(e){e.preventDefault()});cv.addEventListener('pointerdown',function(e){e.preventDefault();if(pointer)return;pointer={x:e.clientX,y:e.clientY,time:performance.now(),id:e.pointerId,touch:e.pointerType==='touch'};drag=0;/* no pointer capture: avoid compositor layer reallocation on Android */});
cv.addEventListener('pointermove',function(e){if(!pointer||e.pointerId!==pointer.id)return;e.preventDefault();var dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;drag+=Math.abs(dx)+Math.abs(dy);if(mode==='overview'){orbitAngle-=dx*.0052;setZoom28(targetZoom28*Math.exp(dy*.003))}else if(mode==='walk'){camYaw-=dx*.008;v70Pause=performance.now()+3500}else{orbitAngle-=dx*.0032}pointer.x=e.clientX;pointer.y=e.clientY});
function tapPick(e){var box=cv.getBoundingClientRect();mouse.x=((e.clientX-box.left)/box.width)*2-1;mouse.y=-((e.clientY-box.top)/box.height)*2+1;pickRay.setFromCamera(mouse,cam);var intersects=pickRay.intersectObjects(targets,true);if(intersects.length){var obj=intersects[0].object;while(obj&&!Number.isInteger(obj.userData.project))obj=obj.parent;if(obj){choose(obj.userData.project,mode==='overview'?'focus':undefined);return true}}return false}
cv.addEventListener('pointerup',function(e){if(!pointer||e.pointerId!==pointer.id){return}e.preventDefault();var isTap=drag<=13;if(isTap){if(mode!=='walk'&&tapPick(e)){pointer=null;return}if(mode==='walk'){if(cinematic>=0){v35Dismissed=cinematic;cinematic=-1;nearPanel.style.display='none';}var rect=cv.getBoundingClientRect();mouse.x=((e.clientX-rect.left)/rect.width)*2-1;mouse.y=1-((e.clientY-rect.top)/rect.height)*2;pickRay.setFromCamera(mouse,cam);if(pickRay.ray.intersectPlane(walkPlane,tapPoint)){var tx=tapPoint.x,tz=tapPoint.z;var island=window.__vIslands?window.__vIslands.islands[window.__vIslands.active]:{x:0,z:0};if(window.__vIslandTap?window.__vIslandTap(tx,tz):((tx-island.x)**2)/(50.4*50.4)+((tz-island.z)**2)/(32.8*32.8)<.98){var safeTap=window.__vIslandsKeep?window.__vIslandsKeep(tx,tz):keepOnLand(tx,tz);moveTarget=new T.Vector3(safeTap.x,.58,safeTap.z);touchMarker.position.set(safeTap.x,.72,safeTap.z);touchMarker.visible=true;}}}}pointer=null});

cv.addEventListener('pointercancel',function(){pointer=null});
window.addEventListener('pointerup',function(e){if(pointer&&pointer.id===e.pointerId)pointer=null},false);
cv.addEventListener('click',function(e){if(mode==='walk'){e.preventDefault();e.stopImmediatePropagation()}},true);
cv.addEventListener('wheel',function(e){if(mode==='overview'&&e.ctrlKey){setZoom28(targetZoom28*Math.exp(e.deltaY*.001));e.preventDefault()}},{passive:false});
$('zoom-in').onclick=function(){setZoom28(targetZoom28*.8)};$('zoom-out').onclick=function(){setZoom28(targetZoom28*1.25)};
window.addEventListener('keydown',function(e){var k=e.key.toLowerCase();holdKeys[k]=true;if(mode==='walk'&&['arrowup','arrowdown','arrowright','arrowleft',' '].includes(k))e.preventDefault();if(k==='escape'&&mode!=='overview')switchMode('overview')});window.addEventListener('keyup',function(e){holdKeys[e.key.toLowerCase()]=false});window.addEventListener('blur',function(){holdKeys={};moveX=moveZ=0});
var joy=$('joystick'),knob=$('joystick-knob');function stick(e){var b=joy.getBoundingClientRect(),dx=(e.clientX-b.left-b.width/2)/38,dz=(e.clientY-b.top-b.height/2)/38,len=Math.hypot(dx,dz);if(len>1){dx/=len;dz/=len}moveX=dx;moveZ=dz;knob.style.transform='translate('+dx*38+'px,'+dz*38+'px)'}joy.addEventListener('pointerdown',function(e){joy.setPointerCapture(e.pointerId);stick(e)});joy.addEventListener('pointermove',function(e){if(joy.hasPointerCapture(e.pointerId))stick(e)});function stickOff(){moveX=moveZ=0;knob.style.transform=''}joy.addEventListener('pointerup',stickOff);joy.addEventListener('pointercancel',stickOff);joy.addEventListener('lostpointercapture',stickOff);
var viewW=0,viewH=0;function resize(){var w=root.clientWidth,h=root.clientHeight;if(Math.abs(w-viewW)<2&&Math.abs(h-viewH)<2)return;viewW=w;viewH=h;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<680?49:43;cam.updateProjectionMatrix()}addEventListener('resize',resize);resize();
// Optional atmospheric particles with one draw call
var pp=400,pos=new Float32Array(pp*3);for(var j=0;j<pp;j++){pos[j*3]=(rng(j+301)*2-1)*62;pos[j*3+1]=1+rng(j+104)*24;pos[j*3+2]=(rng(j+1044)*2-1)*43}var pgeom=new T.BufferGeometry();pgeom.setAttribute('position',new T.BufferAttribute(pos,3));var pmat=new T.PointsMaterial({color:'#ffffff',size:.095,transparent:true,opacity:.7,depthWrite:false});var rain=new T.Points(pgeom,pmat);scene.add(rain);
var v67Offset=new T.Vector3(),v67DesiredOffset=new T.Vector3(),v67LastMode=null;var camPos=new T.Vector3(30,32,40),look=new T.Vector3(0,0,0),desiredPos=new T.Vector3(),desiredLook=new T.Vector3(),time=0,frameId=0,scrollBusyUntil=0;window.addEventListener('scroll',function(){scrollBusyUntil=performance.now()+80},{passive:true});
// V19: complete autumn-tree-style color normalization for 3D geometry and sprites.
// Neutralize pale ground and flat foliage; keep authentic character textures intact.
var v19Materials=new WeakSet(),v19LastAudit=0;
var v19Colors={
  grass:'#5e9d3f',land:'#4b8638',path:'#ba9b67',pathBorder:'#756146',
  wall:'#c6ad87',roof:'#286f85',white:'#c6b59c',wood:'#94582f',
  leaf:'#34833c',dark:'#243d42',edge:'#579a9c'
};
Object.keys(v19Colors).forEach(function(k){if(mat[k]&&mat[k].color)mat[k].color.set(v19Colors[k])});
function v19PaletteMaterial(m){
 if(!m||v19Materials.has(m)||!m.color||m.isShaderMaterial||m.userData?.v61Keep)return;
 v19Materials.add(m);
 // Sprite images of characters, project boards and signs must remain recognizable.
 if(m.vertexColors){m.color.set(0xffffff);m.toneMapped=false;m.fog=false;m.needsUpdate=true;return;}
 if(m.map||m.alphaMap){
   if(m.isSpriteMaterial && m.map && !m.userData?.v19Character){
     m.color.set('#ffffff'); // slight warm contrast tint, not transparent/white
     m.opacity=1;
   }
   return;
 }
 var hsl={h:0,s:0,l:0};m.color.getHSL(hsl);
 if(hsl.s<.20){
   if(hsl.l>.72)m.color.setHSL(.092,.48,.52);
   else if(hsl.l>.49)m.color.setHSL(.09,.43,.40);
 }else{
   var sat=Math.min(.92,Math.max(.55,hsl.s*1.14));
   var light=Math.max(.19,Math.min(.49,hsl.l));
   if(hsl.h>.19&&hsl.h<.47){sat=Math.max(.77,sat);light=Math.min(.43,light)}
   if(hsl.h>.48&&hsl.h<.68){sat=Math.max(.62,sat);light=Math.min(.49,light)}
   m.color.setHSL(hsl.h,sat,light);
 }
 if('roughness' in m)m.roughness=Math.max(.43,Math.min(.87,m.roughness));
 if(m.emissive && m.emissiveIntensity>1)m.emissiveIntensity=.7;
 m.needsUpdate=true;
}
function v19ApplyFullPalette(){
 scene.traverse(function(obj){
  if(!obj.material)return;
  var ms=Array.isArray(obj.material)?obj.material:[obj.material];
  ms.forEach(v19PaletteMaterial);
 });
 // Every facade and decoration is a textured sprite. White tint was washing them out.
 if(typeof v12ThreeFacades!=='undefined')v12ThreeFacades.forEach(function(o){
   o.material.color.set('#ffffff');o.material.toneMapped=false;o.material.opacity=1;o.material.needsUpdate=true;
 });
 if(typeof v12ThreeProps!=='undefined')v12ThreeProps.forEach(function(o){
   o.material.color.set('#ffffff');o.material.toneMapped=false;o.material.fog=false;o.material.alphaTest=.25;o.material.opacity=1;o.material.needsUpdate=true;
 });
 renderer.toneMappingExposure=v114MobileSafe?(night?.72:.78):(night?.80:.87);
}
try{v19ApplyFullPalette()}catch(e){console.warn("palette fallback",e)}
// Stage 27: explicit scenery colors in linear-light workflow, with local contact shadows.
mat.grass.color.set('#5ca52a');mat.land.color.set('#356f20');if(v114MobileSafe){
 // Mobile-safe mode keeps a stronger village green and visible paving pattern.
 mat.path.color.set('#caa574').convertSRGBToLinear();
 turfMesh.material.color.set('#6cab38').convertSRGBToLinear();
 mat.grass.color.set('#5ca52a').convertSRGBToLinear();
 mat.land.color.set('#356f20').convertSRGBToLinear();
}
V15_woodBench.color.set('#cf7010');V15_metal.color.set('#07516a');V15_lampGlass.color.set('#ffc746');
scene.fog.density=0;
var stage27ShadowCanvas=document.createElement('canvas');stage27ShadowCanvas.width=64;stage27ShadowCanvas.height=64;
var stage27Ctx=stage27ShadowCanvas.getContext('2d');var stage27Grad=stage27Ctx.createRadialGradient(32,32,3,32,32,31);stage27Grad.addColorStop(0,'rgba(30,55,10,.43)');stage27Grad.addColorStop(.55,'rgba(30,55,10,.22)');stage27Grad.addColorStop(1,'rgba(30,55,10,0)');stage27Ctx.fillStyle=stage27Grad;stage27Ctx.fillRect(0,0,64,64);
var stage27Tex=new T.CanvasTexture(stage27ShadowCanvas),stage27ShadowMat=new T.MeshBasicMaterial({map:stage27Tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false});
var stage27Geo=new T.PlaneGeometry(1,1),stage27Bounds=new T.Box3(),stage27Size=new T.Vector3(),stage27Center=new T.Vector3();
scene.updateMatrixWorld(true);var stage27Targets=scene.children.filter(function(o){return o.isGroup&&o.visible&&o!==actor.g&&!(typeof npc!=='undefined'&&npc.some(function(n){return n.g===o}))&&o.position.y>=.5;});
stage27Targets.forEach(function(o){stage27Bounds.setFromObject(o);stage27Bounds.getSize(stage27Size);stage27Bounds.getCenter(stage27Center);if(stage27Size.x<.15||stage27Size.z<.15||stage27Size.x>12||stage27Size.z>12)return;var sh=new T.Mesh(stage27Geo,stage27ShadowMat);sh.rotation.x=-Math.PI/2;sh.position.set(stage27Center.x+.15,.605,stage27Center.z+.12);sh.scale.set(stage27Size.x*1.3,stage27Size.z*1.3,1);scene.add(sh);});


// Stage 28: ocean, moving clouds, coastal wildlife and gesture camera.
mat.water.color.set('#087eb9');mat.water.roughness=.65;
mat.grass.color.set('#4f9829');
if(v114MobileSafe&&turfMesh&&turfMesh.material&&turfMesh.material.color)turfMesh.material.color.set('#67a938').convertSRGBToLinear();
var oceanMat=new T.ShaderMaterial({uniforms:{uTime:{value:0},uNight:{value:0}},vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 wp;uniform float uTime,uNight;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float shore(vec2 p,vec2 c,vec2 sz){vec2 q=(p-c)/sz;float a=atan(q.y,q.x);return (length(q)-1.-.022*sin(a*5.)-.017*cos(a*9.))*min(sz.x,sz.y);}
void main(){vec2 p=wp.xz;float t=uTime;float d=shore(p,vec2(0.),vec2(53.,34.6));d=min(d,shore(p,vec2(-92.,-73.),vec2(24.,17.)));d=min(d,shore(p,vec2(-34.,-104.),vec2(19.,14.)));d=min(d,shore(p,vec2(35.,-108.),vec2(27.,18.)));d=min(d,shore(p,vec2(101.,-72.),vec2(23.,16.)));float n=noise(p*.35+vec2(t*.12,0.));float f=noise(p*1.4+vec2(-t*.22,t*.14));float w=sin(dot(p,vec2(.41,.78))+t*1.5+n*3.)*.5+sin(dot(p,vec2(1.6,-.73))-t*1.9+f*2.)*.27+sin(dot(p,vec2(.8,1.8))+t*2.1)*.12;float shallow=exp(-max(d,0.)*.23);vec3 c=mix(vec3(.012,.24,.59),vec3(.015,.49,.85),clamp(.5+w*.55+n*.28,0.,1.));c=mix(c,vec3(.025,.74,.79),shallow*.85);float foam=pow(max(0.,sin(d*2.1-t*2.6+n*4.+f*1.6)),7.)*exp(-abs(d-1.25)*.28);float lace=smoothstep(.53,.79,w+f*.27)*(.28+.35*shallow);float glitter=smoothstep(.78,.98,noise(p*4.+t*.15)+w*.25)*.36;float micro=noise(p*2.8+vec2(t*.22,-t*.14));float lace2=smoothstep(.79,.94,noise(p*.85+vec2(t*.09,-t*.07))*.7+micro*.3)*exp(-abs(d-2.)*.20);foam=max(foam,lace2*.8);c=mix(c,vec3(.95,1.,1.),clamp(foam*.9+lace+glitter,0.,1.));gl_FragColor=vec4(mix(c,c*vec3(.20,.27,.43),uNight),1.);}`});ground.material=oceanMat;
// Instanced irregular coastal rocks.
var rockGeo29=new T.IcosahedronGeometry(1,2),rp=rockGeo29.attributes.position;for(var k=0;k<rp.count;k++){var x=rp.getX(k),y=rp.getY(k),z=rp.getZ(k),f=1+.15*Math.sin(x*12+y*8+z*6)+.09*Math.cos(z*18-y*4);rp.setXYZ(k,x*f,y*f,z*f);}rockGeo29.computeVertexNormals();var rockMat29=v90Material(new T.MeshStandardMaterial({color:0xffffff,roughness:.95,flatShading:true}),'rock',.13),v90RockN=stage4Low?260:480,rocks29=new T.InstancedMesh(rockGeo29,rockMat29,v90RockN),dummy29=new T.Object3D();var v90rc=0;
for(var i=0;i<v90RockN*2&&v90rc<v90RockN;i++){var a=i*2.399963,rr=1+.022*Math.sin(a*5)+.017*Math.cos(a*9),band=i%4,rx=Math.cos(a)*53*rr,rz=Math.sin(a)*34.6*rr;var ddx=rx-32,ddz=rz-20,du=ddx*Math.cos(.65)-ddz*Math.sin(.65),dv=ddx*Math.sin(.65)+ddz*Math.cos(.65);if(Math.abs(du)<3.7&&dv>-5&&dv<17)continue;var cluster=.6+.4*Math.sin(a*11+2);var off=band===0?-.65:band===1?.25:band===2?1.25:2.0;dummy29.position.set(rx+Math.cos(a)*off,band===0?-.05:band===1?-.34:-.72,rz+Math.sin(a)*off);dummy29.rotation.set(.3+rng(i+1)*.6,a,rng(i+8)*.6);var sz=(.65+rng(i+3)*1.15)*(band<2?1.2:.72);dummy29.scale.set(sz,sz*(.65+cluster*.65),sz*(.7+rng(i+4)*.6));dummy29.updateMatrix();rocks29.setMatrixAt(v90rc,dummy29.matrix);rocks29.setColorAt(v90rc,new T.Color(['#777c85','#a39a89','#626b78','#c2b7a4','#8c8f87'][i%5]));v90rc++;}rocks29.count=v90rc;scene.add(rocks29);
// Soft shaded cloud sprites, generated locally.
var cc29=document.createElement('canvas');cc29.width=512;cc29.height=256;var cx29=cc29.getContext('2d');for(var i=0;i<28;i++){var x=75+rng(i+200)*360,y=100+rng(i+300)*70-Math.sin(i)*25,rad=35+rng(i+400)*47;var gr=cx29.createRadialGradient(x,y-12,rad*.15,x,y,rad);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.55,'rgba(247,251,255,.95)');gr.addColorStop(.8,'rgba(198,220,240,.65)');gr.addColorStop(1,'rgba(210,230,250,0)');cx29.fillStyle=gr;cx29.fillRect(x-rad,y-rad,rad*2,rad*2);}var cloudTex29=new T.CanvasTexture(cc29),clouds28=[];for(var i=0;i<22;i++){var cm=new T.SpriteMaterial({map:cloudTex29,transparent:true,opacity:.78+.18*rng(i+900),depthWrite:false,fog:false,toneMapped:false});var c=new T.Sprite(cm);var sx=18+(i%5)*3+rng(i+20)*4,sy=8+(i%4)*1.8+rng(i+30)*2.5;c.scale.set(sx,sy,1);c.position.set(-110+i*11,13+i%5*3.8,-95+i%6*31);c.userData={baseY:c.position.y,baseZ:c.position.z,baseSX:sx,baseSY:sy,speed:.48+rng(i+61)*.42,drift:(rng(i+71)-.5)*10,pulse:.96+rng(i+81)*.18};scene.add(c);clouds28.push(c);}
var gulls28=[],gullWhite=new T.MeshStandardMaterial({color:0xffffff,roughness:.7}),gullTip=new T.MeshStandardMaterial({color:0x263747}),beak29=new T.MeshStandardMaterial({color:0xffb52b});
for(var i=0;i<18;i++){var bird=new T.Group(),body=sphere(bird,.24,gullWhite,0,0,0);body.scale.set(.75,.7,2);sphere(bird,.16,gullWhite,0,.08,.43);var beak=new T.Mesh(new T.ConeGeometry(.085,.28,8),beak29);beak.rotation.x=Math.PI/2;beak.position.set(0,.06,.63);bird.add(beak);var wings=[];for(var side of [-1,1]){var wing=new T.Group();bird.add(wing);var feather=sphere(wing,.23,gullWhite,side*.59,0,0);feather.scale.set(3.2,.20,1.3);var tip=sphere(wing,.15,gullTip,side*1.16,0,-.12);tip.scale.set(1.8,.19,.85);wings.push(wing);}bird.scale.setScalar(1.25);scene.add(bird);gulls28.push({g:bird,w:wings});}
boats.forEach(function(b){scene.remove(b)});boats=[];var white29=M('#fff9e9'),navy29=M('#16476b'),red29=M('#db492c'),glass29=M('#227da6');
for(var i=0;i<9;i++){var b=new T.Group();scene.add(b);var hull=sphere(b,1,i%2?navy29:red29,0,.25,0);hull.scale.set(.85,.42,2.05);var deck=sphere(b,1,white29,0,.54,0);deck.scale.set(.79,.14,1.85);box(b,1.15,.78,1.25,white29,0,.95,-.15);box(b,1.3,.14,1.45,red29,0,1.42,-.15);box(b,.92,.38,.04,glass29,0,1.02,.49);for(var side of [-1,1])box(b,.04,.38,.85,glass29,side*.58,1.02,-.15);box(b,.07,.95,.07,navy29,0,1.8,-.2);box(b,.48,.25,.04,red29,.24,2.15,-.2);var wake=new T.Mesh(new T.PlaneGeometry(2.5,5),new T.MeshBasicMaterial({map:stage27Tex,color:0xdafaff,transparent:true,opacity:.45,depthWrite:false}));wake.rotation.x=-Math.PI/2;wake.position.set(0,-.19,-3.7);b.add(wake);boats.push(b);}
// Central mailbox and D1 guestbook.
var mailbox29=new T.Group();mailbox29.position.set(5,.6,-4);scene.add(mailbox29);
var mailRed29=M('#d71932'),mailDark29=M('#841329'),mailGold29=M('#f6c45b');
cyl(mailbox29,.34,.43,.13,24,mailDark29,0,.065,0);cyl(mailbox29,.13,.19,1.12,24,mailRed29,0,.65,0);
box(mailbox29,1.12,.78,.85,mailRed29,0,1.48,0);
var arch29=new T.Shape();arch29.moveTo(-.59,0);arch29.absarc(0,0,.59,Math.PI,0,true);arch29.lineTo(-.59,0);
var archMesh29=new T.Mesh(new T.ExtrudeGeometry(arch29,{depth:.94,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:3,curveSegments:24}),mailRed29);archMesh29.position.set(0,1.84,-.47);mailbox29.add(archMesh29);
box(mailbox29,.83,.13,.06,mailDark29,0,1.78,.46);box(mailbox29,.68,.055,.065,M('#281016'),0,1.78,.50);
box(mailbox29,.84,.43,.045,mailDark29,0,1.39,.44);box(mailbox29,.78,.37,.05,mailRed29,0,1.39,.47);
var mailCanvas29=document.createElement('canvas');mailCanvas29.width=512;mailCanvas29.height=256;var mc29=mailCanvas29.getContext('2d');mc29.fillStyle='#fff4d9';mc29.fillRect(70,35,372,186);mc29.strokeStyle='#b72b38';mc29.lineWidth=9;mc29.beginPath();mc29.moveTo(70,35);mc29.lineTo(256,155);mc29.lineTo(442,35);mc29.stroke();var mt29=new T.CanvasTexture(mailCanvas29);if(T.SRGBColorSpace)mt29.colorSpace=T.SRGBColorSpace;var emblem29=new T.Mesh(new T.PlaneGeometry(.58,.29),new T.MeshBasicMaterial({map:mt29,transparent:true,depthWrite:false}));emblem29.position.set(0,1.42,.505);mailbox29.add(emblem29);sphere(mailbox29,.035,mailGold29,.32,1.24,.51);
var mailUI29=document.createElement('div');mailUI29.innerHTML=`<style>
#mailDialog29{box-sizing:border-box;border:0;border-radius:24px;padding:26px;width:min(92vw,480px);max-height:88dvh;overflow:auto;color:#171c19;background:#fff;box-shadow:0 20px 70px #0005;font-family:inherit}#mailDialog29::backdrop{background:#10292399}#mailDialog29 *{box-sizing:border-box}#mailDialog29 h2{text-align:center;font-size:28px;margin:12px 0 18px}#mailDialog29 label{display:block;font-weight:650;margin:18px 0 8px;color:#555}#mailDialog29 input,#mailDialog29 textarea{display:block;width:100%;border:1px solid #dedede;border-radius:15px;padding:14px;font:inherit;font-size:16px;background:white;color:#222}#mailDialog29 input{border-radius:40px}#mailDialog29 textarea{resize:vertical;min-height:105px}#mailDialog29 button{font:inherit;cursor:pointer}#mailDialog29 [type=submit]{width:100%;background:#155849;color:white;border:0;border-radius:16px;padding:17px;font-weight:700;margin-top:16px}#mailDialog29 [type=submit]:disabled{opacity:.55}#mailClose29{position:absolute;right:14px;top:14px;border:0;background:#f1f3f2;border-radius:50%;width:36px;height:36px;font-size:23px}#mailDialog29 .mailEntry{background:#f3f4f3;border-radius:14px;padding:14px;margin:10px 0;white-space:pre-wrap;overflow-wrap:anywhere}#mailDialog29 small{color:#666}#mailStatus29{color:#155849;font-size:14px}
</style><button id="mailNear29" style="display:none;position:fixed;left:50%;bottom:23%;transform:translateX(-50%);z-index:10020;background:#a91e35;color:white;border:0;border-radius:16px;padding:14px 20px;font-weight:bold">✉ 방명록 작성</button><dialog id="mailDialog29"><button type="button" id="mailClose29" aria-label="닫기">×</button><div style="text-align:center"><svg width="112" height="94" viewBox="0 0 120 100" aria-hidden="true"><ellipse cx="60" cy="94" rx="35" ry="5" fill="#ddd"/><rect x="54" y="60" width="12" height="33" rx="4" fill="#982338"/><rect x="22" y="26" width="76" height="45" rx="6" fill="#e33d50"/><path d="M17 29Q17 7 60 7Q103 7 103 29Z" fill="#c51e37"/><rect x="35" y="34" width="50" height="7" rx="3" fill="#6b2030"/><rect x="43" y="48" width="34" height="19" rx="2" fill="#fff4df"/><path d="M43 48L60 59L77 48" fill="none" stroke="#b52a39" stroke-width="1.5"/></svg><h2>마을 우체통</h2><p style="color:#666">마을에 방문한 소감을 남겨주세요.</p></div><form id="mailForm29"><label for="mailNick29">닉네임</label><input id="mailNick29" name="nick" required maxlength="24" placeholder="닉네임을 입력하세요 (24자 이내)"><label for="mailMsg29">메시지</label><textarea id="mailMsg29" name="msg" required maxlength="300" rows="4" placeholder="마을에 따뜻한 메시지를 남겨주세요."></textarea><button type="submit">✈ 방명록 남기기</button><p id="mailStatus29" role="status"></p></form><hr style="border:0;border-top:1px solid #ddd;margin:22px 0"><h3>방문 기록</h3><p style="color:#666">등록된 방명록은 모든 방문자에게 공유됩니다.</p><div id="mailList29"></div><small>방명록은 공개됩니다. 개인정보는 입력하지 마세요.</small></dialog>`;document.body.appendChild(mailUI29);var mailNear29=document.getElementById('mailNear29'),mailDialog29=document.getElementById('mailDialog29'),mailForm29=document.getElementById('mailForm29'),mailList29=document.getElementById('mailList29'),mailStatus29=document.getElementById('mailStatus29');
var GUESTBOOK_API='/guestbook';
var pendingMail29=null;
async function mailRequest29(options){var r=await fetch(GUESTBOOK_API,{cache:'no-store',...options});var d=await r.json();if(!r.ok)throw Error(d.error||'연결 오류');return d;}
async function showMail29(){mailList29.textContent='방문 기록 불러오는 중…';try{var d=await mailRequest29();mailList29.replaceChildren();var count=document.createElement('p');count.textContent='전체 '+d.total+'건 · 최근 100건 표시';mailList29.appendChild(count);if(!d.entries.length){var empty=document.createElement('p');empty.textContent='첫 번째 방명록을 남겨주세요!';mailList29.appendChild(empty);}d.entries.forEach(function(a){var p=document.createElement('p');p.className='mailEntry';var n=document.createElement('strong');n.textContent=a.nick;var t=document.createElement('small');t.textContent=' · '+new Date(a.date).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});var m=document.createElement('div');m.style.marginTop='10px';m.textContent=a.msg;p.append(n,t,m);mailList29.appendChild(p);});}catch(e){mailList29.textContent=e.message;}}
mailNear29.onclick=function(){moveTarget=null;touchMarker.visible=false;mailStatus29.textContent='';mailDialog29.showModal();showMail29();};document.getElementById('mailClose29').onclick=function(){mailDialog29.close()};mailForm29.onsubmit=async function(e){e.preventDefault();var nick=mailForm29.elements.nick.value.trim(),msg=mailForm29.elements.msg.value.trim();if(!nick||!msg)return;var btn=mailForm29.querySelector('[type=submit]');if(btn.disabled)return;btn.disabled=true;mailStatus29.textContent='저장 중…';try{if(!pendingMail29||pendingMail29.nick!==nick||pendingMail29.msg!==msg)pendingMail29={nick,msg,id:crypto.randomUUID()};await mailRequest29({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pendingMail29)});pendingMail29=null;mailForm29.reset();mailStatus29.textContent='방명록을 저장했습니다.';await showMail29();}catch(e){mailStatus29.textContent='등록 실패: '+e.message;}finally{btn.disabled=false;}};

var zoom28=1,targetZoom28=1,pinch28=new Map(),pinchBase28=0,pinchZoom28=1,blockGesture28=false;
function pinchDistance28(){var a=Array.from(pinch28.values());return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);}
function v62Anchor(){if(mode==='walk'){moveTarget=null;touchMarker.visible=false;}}
function setZoom28(v){var next=Math.max(mode==='walk'?.65:.38,Math.min(mode==='walk'?5:2.6,v));if(Math.abs(next-targetZoom28)>1e-6){v62Anchor();targetZoom28=next;}}
cv.addEventListener('pointerdown',function(e){if(e.pointerType!=='touch')return;pinch28.set(e.pointerId,{x:e.clientX,y:e.clientY});try{cv.setPointerCapture(e.pointerId)}catch(_){}if(pinch28.size===2&&!blockGesture28){blockGesture28=true;pointer=null;moveTarget=null;touchMarker.visible=false;pinchBase28=Math.max(12,pinchDistance28());pinchZoom28=targetZoom28;v62Anchor();e.stopImmediatePropagation();e.preventDefault();}},true);
cv.addEventListener('pointermove',function(e){if(!pinch28.has(e.pointerId))return;pinch28.set(e.pointerId,{x:e.clientX,y:e.clientY});if(blockGesture28){if(pinch28.size>=2)setZoom28(pinchZoom28*Math.pow(pinchBase28/Math.max(12,pinchDistance28()),1.12));e.stopImmediatePropagation();e.preventDefault();}},true);
function endPinch28(e){if(!pinch28.has(e.pointerId))return;pinch28.delete(e.pointerId);if(blockGesture28){pointer=null;e.stopImmediatePropagation();if(!pinch28.size)blockGesture28=false;}}
window.addEventListener('pointerup',endPinch28,true);window.addEventListener('pointercancel',endPinch28,true);cv.addEventListener('lostpointercapture',endPinch28);window.addEventListener('blur',function(){pinch28.clear();blockGesture28=false;pointer=null;});
cv.addEventListener('wheel',function(e){if(mode!=='overview'){setZoom28(targetZoom28*Math.exp(e.deltaY*.001));e.preventDefault();}},{passive:false});
// Explicitly color all NPC clothing, preserving original head textures.
npc.forEach(function(n){n.g.traverse(function(o){var m=o.material;if(!m||!m.color||m.map||m.vertexColors)return;var h=m.color.getHSL({});if(h.s>.22){m.color.setHSL(h.h,Math.min(.95,Math.max(.65,h.s*1.25)),Math.min(.38,h.l*.78));m.needsUpdate=true;}});});

// V92 resident navigation and two-way greetings. Residents always use main-island collision data.
var v92Talk=document.createElement('div');v92Talk.id='v92-talk';v92Talk.hidden=true;v92Talk.innerHTML='<strong></strong><p></p><div><button type="button" data-msg="hello">안녕하세요!</button><button type="button" data-msg="well">잘 지내세요?</button><button type="button" data-msg="bye">다음에 봐요</button></div>';root.appendChild(v92Talk);
// V109: resolve asset URLs from this script's own location (works on nested routes and Edge).
if(!window.__v109DailyInfoLoaded){
 window.__v109DailyInfoLoaded=true;
 var v109ScriptUrl=document.currentScript&&document.currentScript.src;
 var v109AppBase=v109ScriptUrl?new URL('../../',v109ScriptUrl):new URL('./',document.baseURI);
 var v109InfoCss=document.createElement('link');
 v109InfoCss.rel='stylesheet';
 v109InfoCss.href=new URL('assets/css/daily-info-npc.css?v=120',v109AppBase).href;
 v109InfoCss.onerror=function(){console.error('[COIN LAND] Daily info CSS failed:',v109InfoCss.href);};
 document.head.appendChild(v109InfoCss);
 var v109InfoScript=document.createElement('script');
 v109InfoScript.src=new URL('assets/js/daily-info-npc.js?v=120',v109AppBase).href;
 v109InfoScript.async=false;
 v109InfoScript.onerror=function(){
  console.error('[COIN LAND] Daily info JS failed:',v109InfoScript.src);
  var p=document.getElementById('v92-talk');
  if(p){var msg=document.createElement('p');msg.className='v109-load-error';msg.textContent='생활정보 화면을 불러오지 못했습니다. 페이지를 새로고침해 주세요.';p.appendChild(msg);}
 };
 document.head.appendChild(v109InfoScript);
}

var v92Names=Array.from({length:npc.length},function(_,i){return '마을 주민 '+(i+1)}),v92Current=-1,v92QuietUntil=0;
v92Talk.addEventListener('click',function(e){var key=e.target.dataset.msg;if(!key||v92Current<0)return;var o=npc[v92Current];if(key==='bye'){v92QuietUntil=time+7;v92Current=-1;v92Talk.hidden=true;return;}o.greetUntil=time+4;v92Talk.querySelector('p').textContent=key==='hello'?'안녕하세요! 만나서 반가워요. 즐거운 마을 탐방 되세요!':'네, 잘 지내고 있어요. 오늘은 어떤 곳을 둘러보실 건가요?';});
function v92NpcTick(time,dt){var nav=window.__v91Navigation;if(!nav)return;var active=(!window.__vIslands||window.__vIslands.active===0)&&!(window.__vIslands&&window.__vIslands.sailing)&&mode==='walk'&&!v80MiniGameActive;var nearest=-1,best=2.1;
 npc.forEach(function(o,i){var p=o.g.position;if(!o.v92Init){var q=nav.recover(p.x,p.z,0);p.x=q.x;p.z=q.z;o.v92Init=true;o.v92Goal=null;o.v92Turn=i*2.39996;}
  var dist=Math.hypot(p.x-actor.g.position.x,p.z-actor.g.position.z);if(active&&dist<best){best=dist;nearest=i;}
  var stopped=(active&&dist<1.85)||(o.greetUntil||0)>time;
  if(stopped){if(active&&dist<1.85)o.g.rotation.y=Math.atan2(actor.g.position.x-p.x,actor.g.position.z-p.z);}
  else{if(!o.v92Goal||Math.hypot(o.v92Goal.x-p.x,o.v92Goal.z-p.z)<.18){o.v92Goal=null;for(var k=0;k<18;k++){var a=o.v92Turn+k*2.39996,r=3.5+(k%3)*1.2,q={x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r};if(nav.segment(p.x,p.z,q.x,q.z,0)){o.v92Goal=q;o.v92Turn=a+.8;break;}}}
   if(o.v92Goal){var dx=o.v92Goal.x-p.x,dz=o.v92Goal.z-p.z,d=Math.hypot(dx,dz),s=Math.min(d,dt*1.65);if(d>.001){var x=p.x+dx/d*s,z=p.z+dz/d*s;if(nav.segment(p.x,p.z,x,z,0)){p.x=x;p.z=z;o.g.rotation.y=Math.atan2(dx,dz);}else o.v92Goal=null;}}}
  p.y=.61+v80BridgeLift(p.x,p.z);for(var a=0;a<2;a++){o.arms[a].rotation.x=stopped?((o.greetUntil||0)>time&&a===0?-1.0+Math.sin(time*10)*.22:0):Math.sin(time*6+i+a*Math.PI)*.18;o.legs[a].rotation.x=stopped?0:Math.sin(time*6+i+a*Math.PI)*.15;}
 });
 if(!active||nearest<0||time<v92QuietUntil){v92Talk.hidden=true;v92Current=-1;}else if(nearest!==v92Current){v92Current=nearest;v92Talk.querySelector('strong').textContent=v92Names[nearest];v92Talk.querySelector('p').textContent='안녕하세요! 오늘도 좋은 하루 보내세요.';v92Talk.hidden=false;}
 // Occasional resident-to-resident greeting, with a short pause and overhead bubble.
 if(!v92NpcTick.next||time>v92NpcTick.next){v92NpcTick.next=time+2;for(var i=0;i<npc.length;i++){var a=npc[i];if((a.greetUntil||0)>time)continue;for(var j=i+1;j<npc.length;j++){var b=npc[j],d=a.g.position.distanceTo(b.g.position);if(d>.65&&d<1.6&&(b.greetUntil||0)<time&&nav.segment(a.g.position.x,a.g.position.z,b.g.position.x,b.g.position.z,0)){a.greetUntil=b.greetUntil=time+2.1;a.g.rotation.y=Math.atan2(b.g.position.x-a.g.position.x,b.g.position.z-a.g.position.z);b.g.rotation.y=Math.atan2(a.g.position.x-b.g.position.x,a.g.position.z-b.g.position.z);v92Bubble(a,'안녕하세요!');v92Bubble(b,'반가워요!');return;}}}}
}
var v92BubbleCache={};function v92Bubble(o,msg){if(!v92BubbleCache[msg]){var c=document.createElement('canvas');c.width=256;c.height=80;var x=c.getContext('2d');x.fillStyle='#fffdf2';x.fillRect(8,8,240,60);x.fillStyle='#245b43';x.font='bold 26px sans-serif';x.textAlign='center';x.fillText(msg,128,47);var t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;v92BubbleCache[msg]=new T.SpriteMaterial({map:t,transparent:true,depthWrite:false});}if(o.v92Bubble)o.g.remove(o.v92Bubble);var sp=new T.Sprite(v92BubbleCache[msg]);sp.position.set(0,2.45,0);sp.scale.set(1.65,.52,1);o.g.add(sp);o.v92Bubble=sp;setTimeout(function(){o.g.remove(sp);if(o.v92Bubble===sp)o.v92Bubble=null;},2100);}

function render(now){frameId=requestAnimationFrame(render);try{now=now||performance.now();if(document.hidden||!visible||!stage4InView||v80MiniGameActive||(root.dataset.view==='illustration'&&mode==='overview')){stage4Last=0;stage4Sample=0;stage4Count=0;return;}if(stage4Last&&now-stage4Last<1000/stage4FPS-2)return;var dt=stage4Last?Math.min((now-stage4Last)/1000,.06):.016;stage4Last=now;time+=dt;if(!stage4Sample)stage4Sample=now;stage4Count++;if(now-stage4Sample>=3000){var fps=stage4Count*1000/(now-stage4Sample);stage4Slow=fps<stage4FPS*.72?stage4Slow+1:0;if(stage4Slow>=2&&stage4Ratio>.75){stage4Ratio=Math.max(.75,stage4Ratio-.25);renderer.setPixelRatio(stage4Ratio);stage4Slow=0;}stage4Sample=now;stage4Count=0;}
if(mode==='overview'){/* V67: fixed overview heading; rotation only by user drag. */var ang=orbitAngle;var fit60=Math.max(.84,Math.min(1.65,.83/Math.max(.35,cam.aspect)));desiredPos.set(Math.sin(ang)*zoom*fit60,zoom*.79*fit60,Math.cos(ang)*zoom*fit60);desiredLook.set(0,.2,-23);if(window.__vIslands){var ov=window.__vIslands.islands[window.__vIslands.active];desiredPos.x+=ov.x;desiredPos.z+=ov.z;desiredLook.x=ov.x;desiredLook.z=ov.z-(window.__vIslands.active===0?28:0);if(window.__vIslands.active===0){desiredPos.x*=1.30;desiredPos.y*=1.30;desiredPos.z*=1.30;}}}
else if(mode==='tour'||mode==='focus'){var s=S[Math.max(0,selected)];var a=Math.atan2(1.35-s.x,-1.45-s.z)+.10;desiredPos.set(s.x+Math.sin(a)*(mobile?13.5:10.2),mobile?8.6:6.2,s.z+Math.cos(a)*(mobile?13.5:10.2));desiredLook.set(s.x,1.55,s.z);if(mode==='tour'){var r=Math.hypot(s.x,s.z)||1,goal=keepOnLand(s.x-s.x/r*3,s.z-s.z/r*3),ax=actor.g.position.x,az=actor.g.position.z,dx=goal.x-ax,dz=goal.z-az,d=Math.hypot(dx,dz);if(!window.stage3Paused){if(d>.25){tourTimer=0;var targetKey=selected+":"+goal.x+":"+goal.z;if(window.__v91Route&&window.__v92TourKey!==targetKey){window.__v92TourKey=targetKey;window.__v92TourRoute=window.__v91Route(ax,az,goal.x,goal.z);}var wp=window.__v92TourRoute&&window.__v92TourRoute[0];while(wp&&Math.hypot(wp.x-ax,wp.z-az)<.22){window.__v92TourRoute.shift();wp=window.__v92TourRoute[0];}if(wp){dx=wp.x-ax;dz=wp.z-az;}var len=Math.hypot(dx,dz)||1,step=Math.min(len,dt*7),q=window.__vIslandStep?window.__vIslandStep(ax+dx/len*step,az+dz/len*step):keepOnLand(ax+dx/len*step,az+dz/len*step);actor.g.position.x=q.x;actor.g.position.z=q.z;actor.g.rotation.y+=Math.atan2(Math.sin(Math.atan2(dx,dz)-actor.g.rotation.y),Math.cos(Math.atan2(dx,dz)-actor.g.rotation.y))*Math.min(1,dt*8);/* Keep camera facing selected building front throughout approach. */window.stage3Status('이동 중 · '+(selected+1)+' / 15');}else{if(stage3Arrived!==selected){stage3Arrived=selected;stage3Visit(selected);tourTimer=0;}tourTimer+=dt;window.stage3Status('시설 체험 · '+(selected+1)+' / 15');if(tourTimer>7){tourTimer=0;if(selected===S.length-1){switchMode('walk');window.stage3Status('전체 자동탐색 완료');}else next(1);}}}}}
else{var vx=(window.__vIslands&&window.__vIslands.sailing)?0:moveX+(holdKeys['d']||holdKeys['arrowright']?1:0)-(holdKeys['a']||holdKeys['arrowleft']?1:0),vz=(window.__vIslands&&window.__vIslands.sailing)?0:moveZ+(holdKeys['s']||holdKeys['arrowdown']?1:0)-(holdKeys['w']||holdKeys['arrowup']?1:0),l=Math.hypot(vx,vz),walking=false,xx=0,zz=0;if(window.__vIslands&&window.__vIslands.sailing)moveTarget=null;if(l<=.06||blockGesture28)v70Auto=0;if(l>.06&&!blockGesture28){if(cinematic>=0){v35Dismissed=cinematic;cinematic=-1;nearPanel.style.display="none";}moveTarget=null;touchMarker.visible=false;vx/=Math.max(1,l);vz/=Math.max(1,l);var inY70=camYaw-v70Auto;xx=vx*Math.cos(inY70)+vz*Math.sin(inY70);zz=-vx*Math.sin(inY70)+vz*Math.cos(inY70);walking=true}else if(moveTarget){if(window.__v91Route&&window.__v91Target!==moveTarget){window.__v91Target=moveTarget;window.__v91Waypoints=window.__v91Route(actor.g.position.x,actor.g.position.z,moveTarget.x,moveTarget.z);}var wp=window.__v91Waypoints&&window.__v91Waypoints[0];while(wp&&Math.hypot(wp.x-actor.g.position.x,wp.z-actor.g.position.z)<.18){window.__v91Waypoints.shift();wp=window.__v91Waypoints[0];}var goal=wp||moveTarget;var dx=goal.x-actor.g.position.x,dz=goal.z-actor.g.position.z,dl=Math.hypot(dx,dz);if(dl>.14){xx=dx/dl;zz=dz/dl;walking=true;/* retain camera heading while moving to avoid camera flip */}else{moveTarget=null;touchMarker.visible=false}}stage3Speed+=( (walking?4.8:0)-stage3Speed)*Math.min(1,dt*7);if(walking){var nextLand=(window.__vIslandStep?window.__vIslandStep(actor.g.position.x+xx*dt*stage3Speed,actor.g.position.z+zz*dt*stage3Speed):keepOnLand(actor.g.position.x+xx*dt*stage3Speed,actor.g.position.z+zz*dt*stage3Speed));if(moveTarget&&Math.hypot(nextLand.x-actor.g.position.x,nextLand.z-actor.g.position.z)<.001){moveTarget=null;touchMarker.visible=false;}actor.g.position.x=nextLand.x;actor.g.position.z=nextLand.z;playerAngle=Math.atan2(xx,zz);actor.g.rotation.y+=Math.atan2(Math.sin(playerAngle-actor.g.rotation.y),Math.cos(playerAngle-actor.g.rotation.y))*Math.min(1,dt*10);actor.g.position.y=.58;for(var z=0;z<2;z++){actor.arms[z].rotation.x=Math.sin(time*11+z*Math.PI)*.45;actor.legs[z].rotation.x=Math.sin(time*11+z*Math.PI)*.32}}else actor.g.position.y=.58;
if(window.__vIslandsTick)window.__vIslandsTick(now,dt);if(touchMarker.visible){touchMarker.material.opacity=.65;touchMarker.scale.setScalar(1)}
if(window.__v48HeroBillboard){var bb=window.__v48HeroBillboard;bb.material.opacity=1;}if(window.__v44Board){var movingBoard=Math.hypot(actor.g.position.x-(window.__v44LastX??actor.g.position.x),actor.g.position.z-(window.__v44LastZ??actor.g.position.z));window.__v44LastX=actor.g.position.x;window.__v44LastZ=actor.g.position.z;window.__v44Board.wheels.forEach(function(w){w.rotation.x+=movingBoard*7});window.__v44Board.board.rotation.z=Math.sin(time*2)*.025;}var px=actor.g.position.x,pz=actor.g.position.z;if(!window.__vIslands||window.__vIslands.active===0)v34Proximity(px,pz);else if(window.__coinLandUpdate)window.__coinLandUpdate(px,pz);var rim=Math.hypot(px/43,pz/26),inward=Math.atan2(-px,-pz),yaw=camYaw;var v70Best=-1,v70D=1e9;S.forEach(function(q,qi){var dd=Math.hypot(px-q.x,pz-q.z);if(dd<v70D){v70D=dd;v70Best=qi}});var v70Target=0;if(v70Best>=0&&v70D<15){var q70=S[v70Best],fa70=Math.atan2(1.35-q70.x,-1.45-q70.z),side70=(px-q70.x)*Math.sin(fa70)+(pz-q70.z)*Math.cos(fa70);if(side70>-1){v70Idx=v70Best;var t70=Math.max(0,Math.min(1,(15-v70D)/9));v70Target=t70*t70*(3-2*t70);var toward70=walking&&(xx*(q70.x-px)+zz*(q70.z-pz))>0;if(toward70&&!pointer&&!blockGesture28&&performance.now()>v70Pause){var dY70=Math.atan2(Math.sin(fa70-camYaw),Math.cos(fa70-camYaw))*Math.min(1,dt*2.2*v70Target);camYaw+=dY70;if(l>.06)v70Auto+=dY70;}}}v70Frame+=(v70Target-v70Frame)*Math.min(1,dt*3);var dist70=18-3.5*v70Frame,hgt70=12-3*v70Frame,lx70=px,lz70=pz,ly70=.85;if(v70Idx>=0&&v70Frame>.001){var w70=S[v70Idx];lx70=px+(w70.x-px)*.4*v70Frame;lz70=pz+(w70.z-pz)*.4*v70Frame;ly70=.85+.95*v70Frame;}desiredPos.set(px+Math.sin(yaw)*dist70,hgt70,pz+Math.cos(yaw)*dist70);desiredLook.set(lx70,ly70,lz70);var nearest=-1,dist=2.6;S.forEach(function(s,i){var d=Math.hypot(px-s.x,pz-s.z);if(d<dist){dist=d;nearest=i}});if(nearest!==selected){selected=nearest;if(nearest>=0){/* keep walking uninterrupted; open cards by explicit tap only */}else pc.classList.remove('visible')}}
// Stage 5: smooth approach shot and animated seasonal sprite.
var traveled=Math.hypot(actor.g.position.x-lastActorX,actor.g.position.z-lastActorZ);lastActorX=actor.g.position.x;lastActorZ=actor.g.position.z;
var motion=Math.min(1,traveled/Math.max(.001,dt*4));gait+=dt*(2+motion*10);
if(window.__v48HeroBillboard){var hero=window.__v48HeroBillboard;hero.center.set(.5,0);hero.position.y=.13+Math.abs(Math.sin(gait))*.025*motion;hero.material.rotation=Math.sin(gait*.5)*.035*motion;hero.material.depthTest=true;}
// Keep wheels on the ground; animate only the articulated rider.
if(!(window.__vIslands&&window.__vIslands.sailing))actor.g.position.y=.60+v80BridgeLift(actor.g.position.x,actor.g.position.z);rig.position.y=.22;rig.rotation.x=-.035*motion;rig.rotation.z=Math.sin(gait*.5)*.025*motion;head9.rotation.y=Math.sin(gait*.22)*.08*(1-motion);head9.rotation.z=Math.sin(gait*.4)*.035;
for(var j9=0;j9<2;j9++){arms9[j9].rotation.x=Math.sin(gait+j9*Math.PI)*.22*motion;arms9[j9].rotation.z=(j9?1:-1)*(.18+.12*motion);legs9[j9].rotation.x=0;}wheels9.forEach(function(w){w.rotateX(traveled/.085);});
if(false&&mode==='walk'&&cinematic>=0){var booth=S[cinematic],dx=1.35-booth.x,dz=-1.45-booth.z,len=Math.hypot(dx,dz)||1;dx/=len;dz/=len;desiredPos.set(booth.x+dx*10.8+dz*1.35,6.2,booth.z+dz*10.8-dx*1.35);desiredLook.set((booth.x+actor.g.position.x)*.5,1.82,(booth.z+actor.g.position.z)*.5);}
cinematicBlend+=( (false?1:0)-cinematicBlend)*(1-Math.exp(-dt*2.2));var baseFov=viewW<680?57:50,newFov=baseFov-4.2*cinematicBlend;if(Math.abs(cam.fov-newFov)>.05){cam.fov=newFov;cam.updateProjectionMatrix();}

zoom28+=(targetZoom28-zoom28)*(1-Math.exp(-dt*8));
if(mode==='walk'){if(zoom28>1.01){var blend28=Math.min(1,(zoom28-1)/3.5);var zi=window.__vIslands?window.__vIslands.islands[window.__vIslands.active]:{x:0,z:0};desiredLook.lerp(new T.Vector3(zi.x,0,zi.z),blend28);desiredPos.sub(desiredLook).multiplyScalar(zoom28).add(desiredLook);desiredPos.y+=blend28*25;}else{desiredPos.sub(desiredLook).multiplyScalar(zoom28).add(desiredLook);}}else if(mode==='tour'||mode==='focus'){desiredPos.sub(desiredLook).multiplyScalar(Math.max(.65,Math.min(1.8,zoom28))).add(desiredLook);}else if(mode!=='overview'&&zoom28>1.01){var blend28=Math.min(1,(zoom28-1)/3.5);desiredLook.lerp(new T.Vector3(0,0,0),blend28);desiredPos.sub(desiredLook).multiplyScalar(zoom28).add(desiredLook);desiredPos.y+=blend28*25;}else if(mode!=='overview'){desiredPos.sub(desiredLook).multiplyScalar(zoom28).add(desiredLook);}else{desiredPos.multiplyScalar(zoom28);}
// V67: separate smooth tracking pivot and radial offset; no forced yaw or hard snap.
if(mode==='walk'){var kw=1-Math.exp(-dt*4.5);if(zoom28<1.1&&!(window.__vIslands&&(window.__vIslands.active!==0||window.__vIslands.sailing))){var cr=Math.hypot(desiredPos.x/41,desiredPos.z/24);if(cr>1){desiredPos.x/=cr;desiredPos.z/=cr;}}camPos.lerp(desiredPos,kw);look.lerp(desiredLook,kw);v67LastMode=mode;v67Offset.copy(camPos).sub(look);}else{
var k=1-Math.exp(-dt*4.8);
v67DesiredOffset.copy(desiredPos).sub(desiredLook);
if(v67LastMode!==mode){v67Offset.copy(camPos).sub(look);v67LastMode=mode;}
look.lerp(desiredLook,k);
if(mode==='walk'){
  // Reconstruct position from the same pivot; zoom never changes camera heading.
  var radius=v67Offset.length(),targetRadius=v67DesiredOffset.length();
  radius+=(targetRadius-radius)*(1-Math.exp(-dt*9));
  v67Offset.copy(v67DesiredOffset).normalize().multiplyScalar(Math.max(.8,radius));
  camPos.copy(look).add(v67Offset);
}else{v67Offset.lerp(v67DesiredOffset,k);camPos.copy(look).add(v67Offset);}
}
cam.position.copy(camPos);cam.lookAt(look);
v92NpcTick(time,dt);

v80Animate(time,dt);
for(var j=0;j<boats.length;j++){var o=boats[j];var a28=time*.035+j*Math.PI*2/boats.length;o.position.set(Math.cos(a28)*(61+j%3*5),-.65+Math.sin(time*1.4+j)*.07,Math.sin(a28)*(41+j%3*4));o.rotation.y=Math.atan2(-66*Math.sin(a28),44*Math.cos(a28))}
oceanMat.uniforms.uTime.value=time;oceanMat.uniforms.uNight.value=night?1:0;
for(var ri=0;ri<ripples.length;ri++){var rp=ripples[ri], swell29=1+.18*Math.sin(time*1.2+ri), bob29=Math.sin(time*1.8+ri)*.015;rp.scale.set(swell29,swell29,1);rp.position.y=-.864+bob29;rp.rotation.z+=dt*.04;}
clouds28.forEach(function(c,i){var sp=c.userData.speed||.6;var pulse29=(c.userData.pulse||1)*(1+.04*Math.sin(time*.7+i));c.position.x=((time*sp*1.05+i*11)%240)-120;c.position.y=(c.userData.baseY||15)+Math.sin(time*.55+i)*.55;c.position.z=(c.userData.baseZ||0)+Math.sin(time*.18+i*.7)*(c.userData.drift||4);c.scale.set((c.userData.baseSX||20)*pulse29,(c.userData.baseSY||10)*pulse29,1);c.material.opacity=weather<2?(.66+.12*Math.sin(time*.35+i)):.0;c.visible=weather<2;});
gulls28.forEach(function(b,i){var a=time*.14+i*Math.PI*2/gulls28.length;b.g.position.set(Math.cos(a)* (59+i%2*5),5+i%3*1.6+Math.sin(time+i)*.5,Math.sin(a)*40);b.g.rotation.y=Math.atan2(-59*Math.sin(a),40*Math.cos(a));b.w[0].rotation.z=Math.sin(time*5+i)*.48;b.w[1].rotation.z=-b.w[0].rotation.z;});
if(weather>=2){rain.visible=true;pmat.color.set(weather===2?'#dbf8ff':'#ffffff');pmat.size=weather===2?.075:.15;for(var j=0;j<pp;j++){pos[j*3+1]-=dt*(weather===2?9:2);if(pos[j*3+1]<.3)pos[j*3+1]=22}pgeom.attributes.position.needsUpdate=true}else rain.visible=false;
mailNear29.style.display=mode==='walk'&&Math.hypot(actor.g.position.x-5,actor.g.position.z+4)<3.5?'block':'none';renderer.setClearColor(scene.background,1);renderer.render(scene,cam);v30FrameCount++;v30LastGoodFrame=now;v30RenderErrors=0;v92Recovery.hidden=true;}catch(renderError){v30RenderErrors++;if(v30RenderErrors>=3)v92Recovery.hidden=false;stage4Last=0;if(v30RenderErrors===1)console.warn('3D render frame recovered',renderError);try{if(renderer.getContext().isContextLost())visible=false;else if(v30RenderErrors>=6){renderer.resetState();v30RestoreTextures();renderer.setSize(viewW||root.clientWidth,viewH||root.clientHeight,false);v30RenderErrors=0;}}catch(recoveryError){console.warn('3D renderer recovery deferred',recoveryError)}}}
// V80.1 stability: restore retained image/canvas textures after a WebGL context reset.
function v30RestoreTextures(){
 try{
  renderer.resetState();
  var seenMaterials=new Set(),seenTextures=new Set();
  function refreshTexture(t){if(t&&t.isTexture&&t.image&&!seenTextures.has(t)){seenTextures.add(t);t.needsUpdate=true;}}
  scene.traverse(function(obj){
   if(!obj.material)return;
   var mats=Array.isArray(obj.material)?obj.material:[obj.material];
   mats.forEach(function(m){
    if(!m||seenMaterials.has(m))return;seenMaterials.add(m);
    ['map','alphaMap','aoMap','emissiveMap','normalMap','roughnessMap','metalnessMap','bumpMap','displacementMap','lightMap','envMap'].forEach(function(k){
     refreshTexture(m[k]);
    });
    m.needsUpdate=true;
   });
  });
  if(Array.isArray(v59FacadeTextures))v59FacadeTextures.forEach(refreshTexture);
 }catch(e){console.warn('Texture restoration skipped',e)}
}
var v30LastGoodFrame=performance.now(),v30RenderErrors=0,v30StallTicks=0,v30RecoveryCount=0;
var v92Recovery=document.createElement("div");v92Recovery.id="v92-recovery";v92Recovery.hidden=true;v92Recovery.innerHTML="<strong>3D 마을 화면 복구 중</strong><span>그래픽 연결을 다시 확인하고 있습니다.</span><button type=button>다시 시도</button>";root.appendChild(v92Recovery);v92Recovery.querySelector("button").onclick=function(){
 try{
  var gl=renderer.getContext(),ext=gl&&gl.getExtension("WEBGL_lose_context");
  if(gl&&gl.isContextLost()&&ext&&ext.restoreContext){ext.restoreContext();}
 }catch(e){console.warn("WebGL restore request failed",e)}
 setTimeout(function(){
  try{if(renderer.getContext().isContextLost()){location.reload();return;}v30RecoverScene("manual-retry");}
  catch(e){location.reload();}
 },900);
};
function v30RecoverScene(reason){
 if(document.hidden||!stage4InView)return;
 if((reason==="tab-visible"||reason==="pageshow")&&!renderer.getContext().isContextLost()&&performance.now()-v30LastGoodFrame<5000)return;
 try{
  if(renderer.getContext().isContextLost()){
   if(typeof renderer.forceContextRestore==='function')renderer.forceContextRestore();
  }else{
   renderer.resetState();if(reason!=="tab-visible"&&reason!=="pageshow")v30RestoreTextures();
   var w=root.clientWidth||viewW,h=root.clientHeight||viewH;
   if(w&&h){renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
  }
  stage4Last=0;stage4Sample=0;visible=true;v30RecoveryCount++;
  console.info('3D scene recovery requested:',reason,'count:',v30RecoveryCount);
 }catch(e){console.warn('3D scene recovery failed',e)}
}
visible=true;if('IntersectionObserver' in window){new IntersectionObserver(function(entries){stage4InView=entries[0].isIntersecting;stage4Last=0;stage4Sample=0;},{threshold:0}).observe(cv);}
document.addEventListener('visibilitychange',function(){stage4Last=0;stage4Sample=0;stage4Count=0;if(!document.hidden){setTimeout(function(){v30RecoverScene('tab-visible')},250)}});
window.addEventListener('pageshow',function(){stage4Last=0;setTimeout(function(){v30RecoverScene('pageshow')},250)});
window.stage4Diagnostics=function(){return {pixelRatio:stage4Ratio,targetFPS:stage4FPS,lowPower:stage4Low,mobileSafeMaterials:v114MobileSafe,shadows:renderer.shadowMap.enabled,inView:stage4InView,frames:v30FrameCount,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,recoveries:v30RecoveryCount,renderErrors:v30RenderErrors};};
cv.addEventListener('webglcontextcreationerror',function(e){console.warn('WebGL context creation error',e.statusMessage||'unknown')});
cv.addEventListener('webglcontextlost',function(e){
 e.preventDefault();visible=false;v92Recovery.hidden=false;v30ContextLosses++;stage4Last=0;
 var msg=v92Recovery.querySelector('span');if(msg)msg.textContent='그래픽 연결이 일시 중단되었습니다. 복구되지 않으면 다시 시도 버튼을 눌러 화면을 재시작하세요.';
 console.warn('WebGL context lost, count:',v30ContextLosses);
});
cv.addEventListener('webglcontextrestored',function(){
 try{v30RestoreTextures();visible=true;viewW=0;viewH=0;resize();stage4Last=0;stage4Sample=0;renderer.render(scene,cam);v30FrameCount++;v30LastGoodFrame=performance.now();console.info('WebGL restored; scene textures re-uploaded')}
 catch(e){visible=false;console.warn('WebGL restore pass failed',e)}
});
window.villageV31Diagnostics=function(){var r=cv.getBoundingClientRect();return {contextLosses:v30ContextLosses,frames:v30FrameCount,mode:mode,visible:visible,canvasSize:[cv.width,cv.height],cssSize:[Math.round(r.width),Math.round(r.height)],devicePixelRatio:devicePixelRatio,background:scene.background.getHexString(),webgl:!!renderer.getContext(),contextLost:renderer.getContext().isContextLost(),lastFrame:window.__v31LastFrame||0,recoveries:v30RecoveryCount,renderErrors:v30RenderErrors};};
// V62: three explorable islands connected by physical docks and a boat voyage.
var v62OriginalChildren=new Set(scene.children);try{(function(){
 'use strict';
 var state={active:0,sailing:null,nearDock:null,clones:[],islands:[
 {name:'중앙섬',x:0,z:0,rx:53,rz:34.6,dx:31,dz:18,angle:.65},
 {name:'바람섬',x:-92,z:-73,rx:24,rz:17,dx:0,dz:12,angle:0},
 {name:'달빛섬',x:-34,z:-104,rx:19,rz:14,dx:0,dz:9,angle:0},
 {name:'푸른산섬',x:35,z:-108,rx:27,rz:18,dx:0,dz:13,angle:0},
 {name:'등대섬',x:101,z:-72,rx:23,rz:16,dx:0,dz:11,angle:0},
 {name:'COIN LAND',x:170,z:15,rx:36,rz:26,dx:0,dz:17,angle:0}
 ]};window.__vIslands=state;
 // Each pier uses local +Z toward the sea; land and deck form one walkable union.
 state.islands[0].dx=32;state.islands[0].dz=20;
 solidProps.push({x:v80PagodaPos[0],z:v80PagodaPos[1],r:1.02},{x:1.35,z:-1.45,r:3.35});
 POS.forEach(function(p){solidProps.push({x:p[0],z:p[1],w:1.65,d:1.45,a:Math.atan2(1.35-p[0],-1.45-p[1])});});
 function local(it,x,z){var a=it.angle,dx=x-it.x-it.dx,dz=z-it.z-it.dz;return {x:dx*Math.cos(a)-dz*Math.sin(a),z:dx*Math.sin(a)+dz*Math.cos(a)}}
 function world(it,x,z){var a=it.angle;return {x:it.x+it.dx+x*Math.cos(a)+z*Math.sin(a),z:it.z+it.dz-x*Math.sin(a)+z*Math.cos(a)}}
 function valid(x,z,idx){var it=state.islands[idx],p=local(it,x,z);return Math.hypot((x-it.x)/(it.rx*.94),(z-it.z)/(it.rz*.94))<=1||(Math.abs(p.x)<=1.30&&p.z>=-3&&p.z<=it.end);}
 // V91: footprint-only collisions, safe recovery, and grid-based click routing.
 function blocked(x,z,idx){if(idx===0&&x>-4&&x<16&&z>-34&&z<11&&v80StreamNear(x,z,.56)&&v80BridgeLift(x,z)<.015)return true;var it=state.islands[idx],props=idx?it.props:solidProps;return (props||[]).some(function(o){var dx=x-it.x-o.x,dz=z-it.z-o.z;if(o.r)return Math.hypot(dx,dz)<o.r+.17;var a=o.a||0,u=dx*Math.cos(a)-dz*Math.sin(a),v=dx*Math.sin(a)+dz*Math.cos(a);return Math.abs(u)<o.w+.17&&Math.abs(v)<o.d+.17;});}
 function allowed(x,z,idx){idx=idx===undefined?state.active:idx;return valid(x,z,idx)&&!blocked(x,z,idx);}
 function recover(x,z,idx){idx=idx===undefined?state.active:idx;if(allowed(x,z,idx))return {x:x,z:z};for(var r=.25;r<=12;r+=.25){for(var i=0;i<32;i++){var a=i*Math.PI/16,xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;if(allowed(xx,zz,idx))return {x:xx,z:zz};}}var it=state.islands[idx];return {x:it.x-3,z:it.z-3};}
 window.__vIslandsKeep=function(x,z){return recover(x,z)};
 window.__vIslandTap=function(x,z){return valid(x,z,state.active)};
 function segment(x,z,xx,zz,idx){var n=Math.max(1,Math.ceil(Math.hypot(xx-x,zz-z)/.18));for(var i=1;i<=n;i++)if(!allowed(x+(xx-x)*i/n,z+(zz-z)*i/n,idx))return false;return true;}
 window.__vIslandStep=function(x,z){var px=actor.g.position.x,pz=actor.g.position.z,p=recover(px,pz),ox=p.x,oz=p.z,n=Math.max(1,Math.ceil(Math.hypot(x-px,z-pz)/.10)),dx=(x-px)/n,dz=(z-pz)/n;for(var i=0;i<n;i++){if(allowed(ox+dx,oz+dz)){ox+=dx;oz+=dz;}else{if(allowed(ox+dx,oz))ox+=dx;if(allowed(ox,oz+dz))oz+=dz;}}return {x:ox,z:oz};};
 window.__v91Route=function(x,z,tx,tz){var a=recover(x,z),b=recover(tx,tz);if(segment(a.x,a.z,b.x,b.z))return [b];var step=.65,it=state.islands[state.active],key=(i,j)=>i+','+j,ix=Math.round((a.x-it.x)/step),iz=Math.round((a.z-it.z)/step),gx=Math.round((b.x-it.x)/step),gz=Math.round((b.z-it.z)/step),open=[],best=new Map(),root={i:ix,j:iz,g:0,f:0,p:null};open.push(root);best.set(key(ix,iz),0);var dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];function pos(n){return {x:it.x+n.i*step,z:it.z+n.j*step}};for(var k=0;open.length&&k<24000;k++){var at=0;for(var i=1;i<open.length;i++)if(open[i].f<open[at].f)at=i;var n=open.splice(at,1)[0],p=pos(n);if(n.g!==best.get(key(n.i,n.j)))continue;if((Math.abs(n.i-gx)<=2&&Math.abs(n.j-gz)<=2)&&segment(p.x,p.z,b.x,b.z)){var route=[b];while(n.p){route.unshift(pos(n));n=n.p;}var out=[],cur=a;while(route.length){var far=0;for(var j=route.length-1;j>=0;j--)if(segment(cur.x,cur.z,route[j].x,route[j].z)){far=j;break;}cur=route[far];out.push(cur);route.splice(0,far+1);}return out;}for(var d of dirs){var ni=n.i+d[0],nj=n.j+d[1],q={x:it.x+ni*step,z:it.z+nj*step},np=n.p?p:a;if(!segment(np.x,np.z,q.x,q.z))continue;var g=n.g+Math.hypot(d[0],d[1]),id=key(ni,nj);if(g>=(best.get(id)??Infinity))continue;best.set(id,g);open.push({i:ni,j:nj,g:g,f:g+Math.hypot(ni-gx,nj-gz),p:n});}}return [];};
 window.__v91Navigation={allowed:allowed,recover:recover,segment:segment};
 function makeIsland(it,idx){var g=new T.Group();g.position.set(it.x,0,it.z);scene.add(g);it.props=[];
 function terrain(f,h,y,color){var sh=new T.Shape();for(var j=0;j<40;j++){var a=j*Math.PI/20,r=1+.035*Math.sin(a*5+idx);var x=Math.cos(a)*it.rx*f*r,z=Math.sin(a)*it.rz*f*r;j?sh.lineTo(x,z):sh.moveTo(x,z);}sh.closePath();var geo=new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false});geo.rotateX(Math.PI/2);var mesh=new T.Mesh(geo,M(color));mesh.position.y=y;g.add(mesh);}
 terrain(1.04,1.25,.05,'#687d79');terrain(1,.28,.32,'#efd8a0');terrain(.96,.24,.58,'#70b94b');
 if(idx===5){
  // COIN LAND: remove the oversized mountain cones and replace them with a landscaped tree belt.
  // Trees are placed around the outer perimeter, leaving the midway, ride entrances and pier approach open.
  var coinTreeSpots=[
   [30.2,0],[27.3,7.2],[26.4,11.0],[23.8,14.4],[18.6,16.0],[15.4,19.3],
   [10.6,21.0],[-9.9,19.7],[-15.6,19.5],[-19.5,16.8],[-22.3,13.5],
   [-27.2,11.3],[-28.2,7.4],[-28.9,3.7],[-31.5,0],[-29.3,-3.7],
   [-27.8,-7.3],[-27.3,-11.4],[-22.6,-13.7],[-19.2,-16.5],[-15.7,-19.7],
   [-5.2,-21.4],[0,-22.7],[10.4,-20.6],[15.6,-19.5],[18.7,-16.1],
   [23.5,-14.2],[26.9,-11.2],[27.2,-7.2],[30.4,-3.9]
  ];
  coinTreeSpots.forEach(function(p,j){
   var x=p[0],z=p[1],scale=.92+(j%4)*.10;
   v96TreeModel(g,x,z,scale,j+idx*40,j%5===0?0:(j%5===1?2:1),.58);
   it.props.push({x:x,z:z,r:.55});
  });
 }else{
  for(var j=0;j<3;j++){var x=(j-1)*it.rx*.38,z=-it.rz*.32,h=(idx===3?13:8)+j*2;var m=cone(g,5+j*1.1,h,M(j%2?'#648b69':'#4d805a'),x,.58+h/2,z,7);m.rotation.y=j;cone(g,2.4,h*.35,M('#a8b6a8'),x,.58+h*.82,z,7);it.props.push({x:x,z:z,r:5+j*1.1});}
  for(var j=0;j<6;j++){var a=j*2.4,x=Math.cos(a)*it.rx*.68,z=Math.sin(a)*it.rz*.65;if(z>5&&Math.abs(x)<4)continue;v96TreeModel(g,x,z,1.05,j+idx*6,j%4===0?0:(j%4===1?2:1),.58);it.props.push({x:x,z:z,r:.43});}
 }
 if(idx===4){var x=8,z=0;for(var j=0;j<6;j++)cyl(g,1.1-j*.07,1.17-j*.07,1.15,20,M(j%2?'#cf443b':'#fff5df'),x,1.15+j*1.15,z);cyl(g,1.05,1.05,.9,16,M('#f6cc6c'),x,7.9,z);cone(g,1.4,1.15,M('#bb332d'),x,8.9,z,20);it.props.push({x:x,z:z,r:1.4});}
 }
 function makeDock(it,idx){var g=new T.Group();g.position.set(it.x+it.dx,0,it.z+it.dz);g.rotation.y=it.angle;scene.add(g);it.end=idx?12:15;
 var wood=v90Material(M('#b78348'),'wood',.055),dark=v90Material(M('#68462d'),'wood',.04);for(var i=-3;i<=it.end;i+=.7)box(g,3.2,.20,.72,wood,0,.49,i);
 for(var side of [-1,1])for(var j=0;j<=it.end;j+=2.1){cyl(g,.13,.17,1.65,8,dark,side*1.5,-.15,j);cyl(g,.10,.12,.78,8,dark,side*1.5,.91,j);}
 var boat=new T.Group();g.add(boat);boat.position.set(0,-.32,it.end+3);var hull=sphere(boat,1,M('#b23c30'),0,.1,0);hull.scale.set(1.25,.48,2.65);var deck=sphere(boat,1,M('#f6e0b5'),0,.49,0);deck.scale.set(1.08,.14,2.35);box(boat,1.5,.9,1.5,M('#fff4df'),0,1.02,-.75);box(boat,1.7,.12,1.7,M('#287caa'),0,1.55,-.75);box(boat,1.25,.35,.04,M('#387c9b'),0,1.18,.02);return {group:g,boat:boat,deck:deck};}
 
state.islands.forEach(function(it,i){if(i)makeIsland(it,i)});state.docks=state.islands.map(makeDock);
// COIN LAND: a dedicated sixth island with twelve walk-up arcade attractions.
(function(){
 var it=state.islands[5],rides=[],park=new T.Group();park.position.set(it.x,0,it.z);scene.add(park);
 var gold=M('#f6c945'),gold2=M('#d98b1e'),red=M('#e85b4d'),blue=M('#4e9ed8'),pink=M('#e77fb4'),white=M('#fff2d2'),purple=M('#8060c5'),green=M('#61b86b'),dark=M('#554334');
 function addRide(i,x,z){
  var g=new T.Group();g.position.set(x,.62,z);park.add(g);
  function B(w,h,d,m,xx,yy,zz){return box(g,w,h,d,m,xx,yy,zz)}
  function C(rt,rb,h,m,xx,yy,zz,n){return cyl(g,rt,rb,h,n||16,m,xx,yy,zz)}
  function S(r,m,xx,yy,zz){return sphere(g,r,m,xx,yy,zz,1)}
  function tor(r,t,m,xx,yy,zz){var o=new T.Mesh(new T.TorusGeometry(r,t,8,32),m);o.position.set(xx,yy,zz);g.add(o);return o}
  // Common coin-shaped entrance plinth and attraction sign.
  C(2.25,2.45,.36,gold,0,.18,0,24);C(1.92,1.92,.12,gold2,0,.42,0,24);
  switch(i){
   case 0: // jump tower
    C(.72,.9,7,blue,0,4,0);C(1.25,1.25,.35,gold,0,7.7,0);for(var a=0;a<8;a++){var q=a*Math.PI/4;S(.27,red,Math.cos(q)*1.1,1.2,Math.sin(q)*1.1)}break;
   case 1: // savings cups
    C(1.35,1.35,.35,gold2,0,1.0,0);for(var a=0;a<5;a++){var q=a*Math.PI*2/5;var cup=S(.62,pink,Math.cos(q)*1.2,1.75,Math.sin(q)*1.2);cup.scale.set(1,.72,1)}break;
   case 2: // carousel
    C(.18,.3,4,gold2,0,2,0);C(1.9,1.9,.2,red,0,4,0);for(var a=0;a<8;a++){var q=a*Math.PI/4;C(.13,.13,1.8,blue,Math.cos(q)*1.45,3.1,Math.sin(q)*1.45)}C(1.95,1.95,.16,gold,0,4.05,0);break;
   case 3: // ferris wheel
    B(.28,6,.28,dark,0,3,0);var wh=tor(2.8,.17,gold,0,5.2,0);for(var a=0;a<8;a++){var q=a*Math.PI/4;B(.12,5.5,.12,blue,Math.cos(q)*1.4,5.2+Math.sin(q)*1.4,0);B(.65,.5,.55,red,Math.cos(q)*2.8,5.2+Math.sin(q)*2.8,0)}break;
   case 4: // detective house
    B(3.1,2.6,2.8,purple,0,1.7,0);var roof=new T.Mesh(new T.ConeGeometry(2.5,1.8,4),red);roof.position.set(0,3.9,0);roof.rotation.y=Math.PI/4;g.add(roof);B(.65,1.2,.12,gold,0,1.3,1.45);break;
   case 5: // roller coaster
    for(var a=0;a<3;a++){var rail=tor(1.1+a*.65,.12,red,0,1.5+a*.35,0);rail.rotation.x=Math.PI/2}B(2.8,.25,.25,blue,0,2.2,0);B(.7,.6,.8,gold,0,2.7,0);break;
   case 6: // stack drop
    C(.24,.32,6.5,gold2,0,3.6,0);for(var a=0;a<5;a++)B(1.2,.32,1.2,a%2?red:blue,0,1+a*1.05,0);break;
   case 7: // swing
    C(.2,.25,4,gold2,0,2.3,0);C(1.8,1.8,.18,purple,0,4.35,0);for(var a=0;a<8;a++){var q=a*Math.PI/4;B(.12,2.3,.12,gold,Math.cos(q)*1.35,3.2,Math.sin(q)*1.35);S(.3,pink,Math.cos(q)*1.8,2.1,Math.sin(q)*1.8)}break;
   case 8: // water raft
    C(2,2,.28,blue,0,.65,0,24);tor(1.35,.2,white,0,1.05,0);S(.48,gold,0,1.25,0);break;
   case 9: // pirate ship
    B(2.9,.35,1.3,dark,0,1.2,0);B(.22,3.8,.22,gold2,0,3,0);var sail=new T.Mesh(new T.ConeGeometry(1.35,2.6,3),white);sail.position.set(0,4.5,0);g.add(sail);break;
   case 10: // UFO
    S(1.25,purple,0,2.1,0);var disc=new T.Mesh(new T.CylinderGeometry(2,2,.28,24),gold);disc.position.y=1.8;g.add(disc);S(.62,blue,0,2.85,0);for(var a=0;a<6;a++){var q=a*Math.PI/3;S(.16,green,Math.cos(q)*1.65,1.95,Math.sin(q)*1.65)}break;
   case 11: // bumper cars
    tor(1.65,.18,gold,0,1.0,0);for(var a=0;a<4;a++){var q=a*Math.PI/2;var car=B(.72,.42,.95,a%2?blue:red,Math.cos(q)*1.05,1.15,Math.sin(q)*1.05);car.rotation.y=-q}break;
  }
  // Decorative signpost and floating coin marker.
  B(1.45,.58,.12,white,0,2.05,-2.35);var coin=C(.48,.12,.16,gold,0,2.55,-2.4,24);coin.rotation.x=Math.PI/2;
  rides.push({id:i,x:x,z:z,group:g,name:['코인 토스 타워','코인 저금통 컵','코인 캐러셀','코인 휠','코인 탐정 라이드','코인 러시 코스터','코인 스택 드롭','코인 플립 스윙','코인 폴스 래프트','더블룬 해적선','코인 UFO','코인 범퍼'][i]});
  it.props.push({x:x,z:z,r:2.15});
 }
 // Broad central plaza and radial midway; attraction locations remain within the island footprint.
 var plaza=new T.Mesh(new T.CircleGeometry(7,40),M('#e9d19b'));plaza.rotation.x=-Math.PI/2;plaza.position.set(0,.62,0);park.add(plaza);
 torusPath();
 function torusPath(){var p=new T.Mesh(new T.RingGeometry(13.7,15.2,64),M('#e6c995'));p.rotation.x=-Math.PI/2;p.position.y=.61;park.add(p);}
 var coords=[[-17,-10],[-8,-16],[2,-18],[13,-13],[19,-2],[17,10],[8,17],[-3,18],[-14,12],[-19,2],[-10,3],[3,5]];
 coords.forEach(function(p,i){addRide(i,p[0],p[1]);});
 // Welcome arch at the pier end.
 var arch=new T.Group();arch.position.set(0,.65,18);park.add(arch);Barch();
 function Barch(){var m=new T.MeshStandardMaterial({color:'#f6c945'});[-2.5,2.5].forEach(function(x){var q=new T.Mesh(new T.BoxGeometry(.45,4,.45),m);q.position.set(x,2,0);arch.add(q)});var h=new T.Mesh(new T.BoxGeometry(5.5,.55,.55),m);h.position.y=4;arch.add(h);}
 state.coinLandRides=rides;
})();
 // COIN LAND interaction panel and embedded arcade launcher.
 var clUi=document.createElement('div');clUi.id='coinland-ui';
 clUi.innerHTML='<div id="coinland-near" aria-live="polite"><button id="coinland-near-close" type="button" aria-label="닫기">✕</button><span class="cl-kicker">COIN LAND · ARCADE</span><b id="coinland-ride-name">놀이기구</b><span>가까이 다가가 E 키 또는 버튼을 눌러 게임을 시작하세요.</span><div class="cl-near-actions"><button id="coinland-start" type="button">🎮 게임 시작하기</button><button id="coinland-dismiss" type="button">닫기</button></div></div><div id="coinland-game"><div class="cl-game-head"><b>COIN LAND ARCADE</b><button id="coinland-exit" type="button">✕ 나가기</button></div><iframe id="coinland-frame" title="COIN LAND 아케이드 게임" allow="autoplay"></iframe></div>';
 root.appendChild(clUi);
 var clStyle=document.createElement('style');clStyle.textContent='#coinland-ui{position:absolute;inset:0;z-index:95;pointer-events:none;font-family:inherit}#coinland-near{display:none;position:absolute;left:50%;bottom:calc(104px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(340px,calc(100% - 24px));padding:15px 17px 16px;border:2px solid #f7ce55;border-radius:19px;background:linear-gradient(145deg,#24165feF,#4b2678f2);color:#fff;box-shadow:0 12px 35px #0007;text-align:center;pointer-events:auto}#coinland-near.show{display:grid;gap:5px}#coinland-near .cl-kicker{font-size:10px;letter-spacing:.15em;color:#ffe18b}#coinland-near b{font-size:21px;color:#ffd43b}#coinland-near span:not(.cl-kicker){font-size:12px;color:#f8e9c5}#coinland-near .cl-near-actions{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:6px}#coinland-start,#coinland-exit{border:0;border-radius:24px;padding:11px 18px;background:#ffd43b;color:#352052;font-weight:900;font-size:15px}#coinland-dismiss{border:1px solid #a594cf;border-radius:24px;padding:11px 16px;background:#ffffff14;color:#fff;font-weight:800;font-size:14px}#coinland-near-close{position:absolute;right:10px;top:10px;width:32px;height:32px;border:1px solid #a594cf;border-radius:999px;background:#ffffff16;color:#fff;font-weight:900;font-size:15px;display:grid;place-items:center;padding:0}#coinland-game{display:none;position:absolute;inset:0;background:#120c2b;pointer-events:auto}#coinland-game.show{display:flex;flex-direction:column}.cl-game-head{height:48px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:5px 12px;background:#24165f;color:#ffd43b}.cl-game-head button{margin:0;padding:7px 14px}#coinland-frame{border:0;display:block;width:100%;height:calc(100% - 48px);background:#21154e}';
 document.head.appendChild(clStyle);
 var clNear=clUi.querySelector('#coinland-near'),clName=clUi.querySelector('#coinland-ride-name'),clStart=clUi.querySelector('#coinland-start'),clNearClose=clUi.querySelector('#coinland-near-close'),clDismissBtn=clUi.querySelector('#coinland-dismiss'),clGame=clUi.querySelector('#coinland-game'),clFrame=clUi.querySelector('#coinland-frame'),clExit=clUi.querySelector('#coinland-exit'),clCurrent=-1,clDismiss=-1;
 function clHidePrompt(){if(clCurrent>=0)clDismiss=clCurrent;clNear.classList.remove('show');}
 function clOpen(){if(clCurrent<0)return;clFrame.src='./assets/coinland-arcade.html?game='+clCurrent;clNear.classList.remove('show');clGame.classList.add('show');}
 function clClose(){clGame.classList.remove('show');clFrame.src='about:blank';clDismiss=clCurrent;clCurrent=-1;}
 clStart.addEventListener('click',clOpen);clExit.addEventListener('click',clClose);clNearClose.addEventListener('click',clHidePrompt);clDismissBtn.addEventListener('click',clHidePrompt);
 window.addEventListener('keydown',function(e){if((e.key==='e'||e.key==='E'||e.key==='Enter')&&clCurrent>=0&&!clGame.classList.contains('show')&&mode==='walk'&&state.active===5){e.preventDefault();clOpen();}},true);
 window.__coinLandUpdate=function(px,pz){
  if(mode!=='walk'||state.active!==5||state.sailing||clGame.classList.contains('show')){clNear.classList.remove('show');return;}
  var rideList=Array.isArray(state.coinLandRides)?state.coinLandRides:[];
  var rideIsland=state.islands&&state.islands[5];
  if(!rideIsland||!rideList.length){clNear.classList.remove('show');clCurrent=-1;return;}
  var best=null,dist=1e9;rideList.forEach(function(r){var d=Math.hypot(px-(rideIsland.x+r.x),pz-(rideIsland.z+r.z));if(d<dist){dist=d;best=r;}});
  if(best&&dist<5.2){clCurrent=best.id;clName.textContent=best.name;if(clDismiss!==best.id)clNear.classList.add('show');else clNear.classList.remove('show');}
  else{clNear.classList.remove('show');if(dist>7||!best)clDismiss=-1;}
 };

 // Dock approach and boarding UI.
 var ui=document.createElement('div');ui.id='v62-boat-ui';ui.innerHTML='<div class="v62-boat-card"><small>ISLAND FERRY</small><b id="v62-boat-title">선착장</b><span id="v62-boat-copy">이동할 섬을 선택하세요.</span><div id="v62-destinations"></div><button id="v62-close" type="button" style="margin-top:8px">닫기</button></div><div id="v62-sailing-caption">바다를 건너는 중…</div>';
 root.appendChild(ui);
 var style=document.createElement('style');style.textContent='#v62-boat-ui{position:absolute;inset:0;z-index:80;pointer-events:none;font-family:inherit}.v62-boat-card{display:none;position:absolute;left:50%;bottom:calc(92px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(360px,calc(100% - 28px));padding:16px 18px;border:1px solid #ffffff70;border-radius:18px;background:#102f2beF;color:#fff;box-shadow:0 12px 35px #0005;pointer-events:auto}.v62-boat-card.show{display:block}.v62-boat-card small{display:block;color:#9edbc4;font-size:10px;font-weight:900;letter-spacing:.12em}.v62-boat-card b{display:block;font-size:19px;margin:3px 0}.v62-boat-card span{display:block;font-size:12px;color:#d6e9df;margin-bottom:12px}.v62-boat-card div{display:flex;gap:8px;flex-wrap:wrap}.v62-boat-card button{border:0;border-radius:24px;padding:10px 15px;font-weight:900;background:#f3d48a;color:#213a2c}.v62-boat-card button+button{background:#ffffff20;color:#fff;border:1px solid #ffffff55}#v62-sailing-caption{display:none;position:absolute;left:50%;top:22%;transform:translateX(-50%);padding:11px 18px;border-radius:30px;background:#102f2bd9;color:white;font-weight:900;white-space:nowrap}#v62-sailing-caption.show{display:block}';document.head.appendChild(style);
 var card=ui.querySelector('.v62-boat-card'),destinations=ui.querySelector('#v62-destinations'),close=ui.querySelector('#v62-close'),caption=ui.querySelector('#v62-sailing-caption'),dismissedDock=null;
 function nearestDock(x,z){var it=state.islands[state.active],p=local(it,x,z);return Math.abs(p.x)<1.4&&p.z>it.end-2?state.active:null;}
 function beginVoyage(to){if(state.sailing||state.nearDock===null||to===state.active||!state.islands[to])return;var from=state.active,fd=state.docks[from],td=state.docks[to],fp=new T.Vector3(),tp=new T.Vector3();fd.boat.getWorldPosition(fp);td.boat.getWorldPosition(tp);scene.attach(fd.boat);td.boat.visible=false;state.sailing={from:from,to:to,start:performance.now(),duration:7500,fromPos:fp,toPos:tp,boat:fd.boat};card.classList.remove('show');caption.classList.add('show');moveX=moveZ=0;moveTarget=null;}
 close.addEventListener('click',function(){dismissedDock=state.nearDock;card.classList.remove('show')});
 window.addEventListener('keydown',function(e){if((e.key==='e'||e.key==='E')&&state.nearDock!==null&&!state.sailing&&card.classList.contains('show')){var first=destinations.querySelector('button');if(first)first.click();}});
 window.__vIslandsTick=function(now,dt){
  if(mode!=='walk'||state.sailing){card.classList.remove('show');if(state.sailing){var s=state.sailing,t=Math.max(0,Math.min(1,(now-s.start)/s.duration)),ease=t*t*(3-2*t);var p=new T.Vector3().lerpVectors(s.fromPos,s.toPos,ease); // route around the east coast instead of crossing the main island
  var routeZ=40,routeX=75;var points=[s.fromPos];if(s.from===0){points.push(new T.Vector3(routeX,-.32,routeZ),new T.Vector3(routeX,-.32,-43));}else if(s.to===0){points.push(new T.Vector3(routeX,-.32,-43),new T.Vector3(routeX,-.32,routeZ));}points.push(s.toPos);var lengths=[],total=0;for(var i=1;i<points.length;i++){total+=points[i].distanceTo(points[i-1]);lengths.push(total);}var dist=ease*total,k=lengths.findIndex(function(v){return v>=dist});if(k<0)k=lengths.length-1;var prev=k?lengths[k-1]:0;p.lerpVectors(points[k],points[k+1],(dist-prev)/Math.max(.001,lengths[k]-prev));p.y=-.32+Math.sin(now*.004)*.06;s.boat.position.copy(p);s.boat.rotation.y=Math.atan2(points[k+1].x-points[k].x,points[k+1].z-points[k].z);actor.g.position.set(p.x,p.y+.6,p.z);actor.g.visible=true;
  if(t>=1){state.active=s.to;var dest=state.islands[s.to],dock=state.docks[s.to],old=state.docks[s.from];old.group.add(s.boat);s.boat.position.set(0,-.32,state.islands[s.from].end+3);s.boat.rotation.set(0,0,0);dock.boat.visible=true;var q=world(dest,0,dest.end-1);actor.g.position.set(q.x,.60,q.z);actor.g.rotation.y=dest.angle+Math.PI;camYaw=actor.g.rotation.y;state.sailing=null;state.nearDock=null;dismissedDock=s.to;caption.classList.remove('show');}
  }return;}
  var px=actor.g.position.x,pz=actor.g.position.z;if(window.__coinLandUpdate)window.__coinLandUpdate(px,pz);var idx=nearestDock(px,pz);state.nearDock=idx;if(idx===null)dismissedDock=null;
  if(idx!==null&&idx!==dismissedDock){if(card.classList.contains('show')&&card.dataset.dock===String(idx))return;card.dataset.dock=String(idx);ui.querySelector('#v62-boat-title').textContent=state.islands[idx].name+' 선착장';ui.querySelector('#v62-boat-copy').textContent='이동할 섬을 선택하면 배가 해당 선착장까지 이동합니다.';destinations.replaceChildren();state.islands.forEach(function(dest,destIdx){if(destIdx===state.active)return;var b=document.createElement('button');b.type='button';b.textContent='🚤 '+dest.name+'으로 이동';b.addEventListener('click',function(){beginVoyage(destIdx)});destinations.appendChild(b)});card.classList.add('show');}
  else card.classList.remove('show');
 };
 window.v62IslandDiagnostics=function(){return {activeIsland:state.active,islandCount:state.islands.length,dockCount:state.docks.length,collisionObjects:solidProps.length,sailing:!!state.sailing,nearDock:state.nearDock};};
})();}catch(e){console.error('Island extension failed; central island remains available',e);scene.children.slice().forEach(function(o){if(!v62OriginalChildren.has(o))scene.remove(o)});delete window.__vIslands;delete window.__vIslandsKeep;delete window.__vIslandsTick;var failedUI=document.getElementById('v62-boat-ui');if(failedUI)failedUI.remove();}

// V92 – actual geometry, shared materials and bounded landscape footprints.
(function(){
 var stone=v90Material(M('#f6e7cc',false),'wall',.025),rim=M('#fff4dc',false),water=new T.MeshStandardMaterial({color:'#29b9e5',roughness:.24,metalness:.08,emissive:'#08779e',emissiveIntensity:.12}),wood=mat.wood,cream=M('#fff5d7',false),red=M('#ef6557',false),yellow=M('#ffd353',false),blue=M('#378ed0',false),green=M('#4a9a3b',false);
 var flowerM=['#ff7098','#ffdd39','#fff9e6','#c468dc','#ef5060'].map(function(c){return M(c,false)}),leaf=M('#4c9d38',false);var flowerStemBatch=new T.InstancedMesh(new T.CylinderGeometry(.025,.035,1,5),leaf,520),flowerPetalBatch=new T.InstancedMesh(v96FlowerGeo.clone().scale(.115,.115,.115),v96White,520),flowerDummy=new T.Object3D(),flowerCount=0;
 function group(x,z){var g=new T.Group();g.position.set(x,.615,z);scene.add(g);return g;}
 function ring(g,a,b,y,m){var q=add(g,new T.RingGeometry(a,b,64),m,0,y,0);q.rotation.x=-Math.PI/2;return q;}
 function flowerbed(x,z,r){var g=group(x,z);cyl(g,r,r,.10,24,stone,0,.05,0);cyl(g,r*.90,r*.94,.07,24,v94GrassPad,0,.12,0);solidProps.push({x:x,z:z,r:r});v94ShrubCluster(g,0,.18,0,r*.95,Math.round((x+z)*10),1);v94PlantPad(g,r*.72,Math.round(x*31+z*17),.13);var n=stage4Low?12:18;for(var i=0;i<n;i++){var a=i*2.39996,d=r*.66*Math.sqrt((i+.5)/n),xx=Math.cos(a)*d,zz=Math.sin(a)*d,h=.17+rng(i+Math.round(x*71))*.12;if(flowerCount<520){flowerDummy.position.set(x+xx,.615+.12+h/2,z+zz);flowerDummy.scale.set(.9,h,.9);flowerDummy.updateMatrix();flowerStemBatch.setMatrixAt(flowerCount,flowerDummy.matrix);flowerDummy.position.y=.615+.13+h;flowerDummy.scale.setScalar(.88);flowerDummy.updateMatrix();flowerPetalBatch.setMatrixAt(flowerCount,flowerDummy.matrix);flowerPetalBatch.setColorAt(flowerCount++,v94BloomMats[v94Idx(i,v94BloomMats.length)].color);}}}
 function parasol(x,z,i){var g=group(x,z),r=1.12;var colors=[red,cream,blue,cream];cyl(g,.25,.32,.12,12,stone,0,.06,0);cyl(g,.055,.075,1.9,10,wood,0,.95,0);for(var k=0;k<12;k++){var a=k*Math.PI/6,b=a+Math.PI/6,geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([0,2.25,0,r*Math.cos(a),1.7,r*Math.sin(a),r*Math.cos(b),1.7,r*Math.sin(b)],3));geo.computeVertexNormals();var m=colors[(k%2)?1:(i%2?2:0)];m.side=T.DoubleSide;add(g,geo,m,0,0,0);}cyl(g,.52,.52,.085,24,wood,0,.75,0);for(var k=0;k<3;k++){var a=k*2*Math.PI/3;box(g,.33,.10,.33,wood,Math.cos(a)*.78,.35,Math.sin(a)*.78);cyl(g,.045,.06,.35,8,wood,Math.cos(a)*.78,.18,Math.sin(a)*.78);}solidProps.push({x:x,z:z,r:.58});}
 function gazebo(x,z){var g=group(x,z);cyl(g,1.85,1.85,.15,8,stone,0,.075,0);v94PlantPad(g,1.58,7,.14);for(var i=0;i<6;i++){var a=i*Math.PI/3,xx=Math.cos(a)*1.42,zz=Math.sin(a)*1.42;cyl(g,.085,.12,2.25,10,wood,xx,1.15,zz);solidProps.push({x:x+xx,z:z+zz,r:.16});}cyl(g,1.77,1.85,.15,6,wood,0,2.27,0);cyl(g,.20,2.05,.90,6,v90Material(M('#377d72',false),'roof',.05),0,2.72,0);sphere(g,.14,yellow,0,3.22,0);for(var i=0;i<10;i++){var a=i*2.39996;v94ShrubCluster(g,Math.cos(a)*1.78,2.22+Math.sin(i)*.06,Math.sin(a)*1.78,.28,i,2);}for(var i=0;i<14;i++){var a=i*2.39996;v93Flower(g,Math.cos(a)*1.98,Math.sin(a)*1.98,.95,v94BloomMats[i%v94BloomMats.length]);}}
 function playground(x,z){var g=group(x,z);box(g,4.3,.08,3.8,M('#d8c393'),0,.04,0);for(var xx of [-1,1])for(var zz of [-.75,.75])box(g,.14,2.35,.14,wood,xx,1.18,zz);box(g,2.18,.15,1.65,wood,0,1.42,0);for(var xx of [-1,1])box(g,.11,.62,1.5,yellow,xx,1.79,0);var roof=cyl(g,.05,1.65,.76,4,red,0,2.71,0);roof.rotation.y=Math.PI/4;var slide=box(g,.77,.12,2.28,yellow,0,.78,1.75);slide.rotation.x=.63;for(var xx of [-.40,.40]){var b=box(g,.09,.20,2.28,red,xx,.88,1.75);b.rotation.x=.63;}for(var i=0;i<6;i++)box(g,.78,.085,.13,wood,0,.20+i*.23,-.93-i*.13);solidProps.push({x:x,z:z,w:1.25,d:1.02},{x:x,z:z+1.8,w:.52,d:1.25},{x:x,z:z-1.3,w:.50,d:.70});}
 function kiosk(x,z){var g=group(x,z);box(g,1.64,1.26,1.05,cream,0,.63,0);box(g,1.76,.12,1.18,red,0,1.29,0);box(g,1.36,.58,.045,blue,0,.87,.55);box(g,1.43,.09,.34,wood,0,.59,.65);for(var xx of [-.72,.72])box(g,.08,1,.08,wood,xx,1.76,.46);for(var i=0;i<8;i++){var aw=box(g,.23,.08,1.08,i%2?cream:red,-.805+i*.23,2.07,.20);aw.rotation.x=.20;}for(var xx of [-.52,.52]){cyl(g,.19,.19,.13,12,wood,xx,.14,.03);cyl(g,.08,.08,.23,8,wood,xx,.02,.03);}var cone=new T.Mesh(new T.ConeGeometry(.17,.43,12),M('#d6a261'));cone.rotation.z=Math.PI;cone.position.set(0,2.40,0);g.add(cone);sphere(g,.21,flowerM[0],0,2.68,0);solidProps.push({x:x,z:z,w:.9,d:.65});}
 function fence(x,z,a,L){var g=group(x,z);g.rotation.y=a;var n=Math.ceil(L/1.05);for(var i=0;i<=n;i++){var xx=-L/2+i*L/n;box(g,.11,.72,.11,wood,xx,.36,0);}for(var y of [.22,.46,.64])box(g,L,.085,.085,wood,0,y,0);solidProps.push({x:x,z:z,w:L/2,d:.14,a:a});}
 // Keep path crossings open; choose clear plots from actual scene geometry.
 function place(name,x,z,r,build){var selected=null;for(var j=0;j<240;j++){var a=j*2.399963,rr=j===0?0:Math.sqrt(j)*1.10,xx=x+Math.cos(a)*rr,zz=z+Math.sin(a)*rr;if(Math.hypot(xx/43,zz/26)>.93||Math.hypot(xx-1.35,zz+1.45)<5.8+r||v80StreamNear(xx,zz,r+1.1)||stage2RoadClear(xx,zz)||v70FrontBlocked(xx,zz)||v80ZoneHit(xx,zz)||solidProps.some(function(o){return Math.hypot(o.x-xx,o.z-zz)<(o.r||Math.hypot(o.w||0,o.d||0))+r+.3}))continue;selected=[xx,zz];break;}if(selected){build(selected[0],selected[1]);locations.push({name:name,x:selected[0],z:selected[1]});}else console.warn('No clear landscape plot:',name);}
 var locations=[];
 // Main fountain is centered at the former AI monument, not an illustration.
 var g=group(1.35,-1.45);cyl(g,3.25,3.35,.17,64,stone,0,.085,0);cyl(g,3.03,3.13,.19,64,rim,0,.24,0);cyl(g,2.79,2.79,.035,64,water,0,.35,0);ring(g,2.79,3.02,.40,rim);cyl(g,.58,.82,.74,32,stone,0,.69,0);cyl(g,1.08,.62,.20,48,rim,0,1.06,0);cyl(g,.93,.93,.035,40,water,0,1.18,0);ring(g,.93,1.08,1.21,rim);cyl(g,.21,.38,.73,24,stone,0,1.49,0);cyl(g,.35,.20,.12,24,rim,0,1.90,0);
 for(var i=0;i<32;i++){var a=i*Math.PI/16;box(g,.045,.16,.045,stone,Math.cos(a)*3.07,.28,Math.sin(a)*3.07);}
 for(var i=0;i<6;i++){var a=(i+.5)*Math.PI/3;flowerbed(1.35+Math.cos(a)*4.65,-1.45+Math.sin(a)*4.65,.53);}
 // V99: relocate the mini pond onto a clear grass-side plot. Roads and stream geometry are untouched.
 place('미니 연못',-13,11,2.75,function(px,pz){
  var pg=group(px,pz),pondStone=v90Material(M('#d8d2c2',false),'rock',.035),pondWater=new T.MeshStandardMaterial({color:'#38bce5',roughness:.20,metalness:.08,emissive:'#087da7',emissiveIntensity:.10});
  var basin=cyl(pg,2.46,2.62,.18,48,pondStone,0,.09,0);basin.scale.z=.76;
  var waterBody=cyl(pg,2.30,2.30,.035,48,pondWater,0,.19,0);waterBody.scale.z=.74;
  var pondRim=ring(pg,2.30,2.48,.205,rim);pondRim.scale.y=.74;
  for(var i=0;i<22;i++){var a=i*Math.PI*2/22,rr=2.40+rng(i+712)*.10,st=sphere(pg,.13+rng(i+713)*.07,pondStone,Math.cos(a)*rr,.16,Math.sin(a)*rr*.73,0);st.scale.set(1,.62,.82);}
  var lilyMat=M('#74bd45',false),lilyHi=M('#a6d85b',false);
  [[-.75,-.30],[.55,.42],[.92,-.45],[-.25,.72]].forEach(function(q,i){
   var lily=cyl(pg,.24,.28,.035,16,i%2?lilyHi:lilyMat,q[0],.235,q[1]);lily.scale.z=.82;
   var notch=box(pg,.13,.012,.025,pondWater,q[0]+.10,.258,q[1]-.02);notch.rotation.y=.55;
   if(i===1||i===3)v93Flower(pg,q[0]-.04,q[1]+.02,.82,v94BloomMats[i%v94BloomMats.length],.25);
  });
  for(var i=0;i<5;i++){var a=i*2.4,xx=Math.cos(a)*2.05,zz=Math.sin(a)*1.48;v93GrassTuft(pg,xx,zz,1.0,.10);if(i%2===0)v93Flower(pg,xx+.12,zz,.85,v94BloomMats[i%v94BloomMats.length],.10);}
  solidProps.push({x:px,z:pz,r:2.72});
  pond={x:px,z:pz};
 });
 place('놀이터',-14,-10,2.6,playground);place('정자',18,8,2.1,gazebo);place('아이스크림 판매대',-16,10,1.35,kiosk);place('파라솔',19,-8,1.4,function(x,z){parasol(x,z,0)});place('파라솔',-21,3,1.4,function(x,z){parasol(x,z,1)});
 for(var i=0;i<6;i++){var a=i*Math.PI/3+.3;place('꽃밭',Math.cos(a)*19,Math.sin(a)*13,.9,function(x,z){flowerbed(x,z,.85)});}
 // V95: terrain-following outer fence; shared instanced posts and rails.
 var fencePoints=islandPts.map(function(p){return [p[0]*.935,p[1]*.935];}),segments=[],postPoints=[];
 function v95DockGap(x,z){var dx=x-32,dz=z-20,a=.65,u=dx*Math.cos(a)-dz*Math.sin(a),v=dx*Math.sin(a)+dz*Math.cos(a);return Math.abs(u)<2.9&&v>-3&&v<16;}
 function v95FenceGap(x,z){return v95DockGap(x,z)||v80StreamNear(x,z,1.65);}
 for(var i=0;i<fencePoints.length;i++){
  var a=fencePoints[i],b=fencePoints[(i+1)%fencePoints.length],N=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.65);
  for(var j=0;j<N;j++){var x=a[0]+(b[0]-a[0])*j/N,z=a[1]+(b[1]-a[1])*j/N,xx=a[0]+(b[0]-a[0])*(j+1)/N,zz=a[1]+(b[1]-a[1])*(j+1)/N;
   if(v95FenceGap(x,z)||v95FenceGap(xx,zz)||v95FenceGap((x+xx)/2,(z+zz)/2))continue;
   segments.push([x,z,xx,zz]);
  }
 }
 var postKeys=new Set();segments.forEach(function(e){for(var i=0;i<4;i+=2){var k=e[i].toFixed(4)+','+e[i+1].toFixed(4);if(!postKeys.has(k)){postKeys.add(k);postPoints.push([e[i],e[i+1]]);}}});
 var fenceWood=v90Material(new T.MeshStandardMaterial({color:'#b78348',roughness:.86}),'wood',.025),postWood=v90Material(new T.MeshStandardMaterial({color:'#936038',roughness:.88}),'wood',.025),unit=new T.BoxGeometry(1,1,1),fd=new T.Object3D(),posts=new T.InstancedMesh(unit,postWood,postPoints.length),rails=new T.InstancedMesh(unit,fenceWood,segments.length*2),caps=new T.InstancedMesh(unit,fenceWood,postPoints.length);
 function put(mesh,i,x,y,z,sx,sy,sz,a){fd.position.set(x,y,z);fd.rotation.set(0,a||0,0);fd.scale.set(sx,sy,sz);fd.updateMatrix();mesh.setMatrixAt(i,fd.matrix);}
 postPoints.forEach(function(p,i){put(posts,i,p[0],.58+.43,p[1],.16,.86,.16,0);put(caps,i,p[0],1.45,p[1],.22,.09,.22,0);});
 segments.forEach(function(e,i){var dx=e[2]-e[0],dz=e[3]-e[1],L=Math.hypot(dx,dz),x=(e[0]+e[2])/2,z=(e[1]+e[3])/2,a=Math.atan2(-dz,dx);put(rails,i*2,x,.88,z,L+.035,.12,.10,a);put(rails,i*2+1,x,1.19,z,L+.035,.12,.10,a);solidProps.push({x:x,z:z,w:L/2+.045,d:.10,a:a});});
 [posts,rails,caps].forEach(function(m){m.instanceMatrix.needsUpdate=true;m.castShadow=!stage4Low;m.receiveShadow=!stage4Low;scene.add(m);});window.__v95FenceSegments=segments.length;
 flowerStemBatch.count=flowerPetalBatch.count=flowerCount;scene.add(flowerStemBatch,flowerPetalBatch);window.v92Landscape=locations;window.v92Diagnostics=function(){return {landscape:locations.map(function(o){return o.name}),flowerInstances:flowerCount,residents:npc.length,collisionObjects:solidProps.length};};
})();

// V90: layered foliage detail and flower beds; all new solid trunks have collision bounds.
(function(){
 var before=v90Canopies.length;for(var j=0;j<300;j++){var x=(rng(92000+j)*2-1)*46,z=(rng(93000+j)*2-1)*29;if(x*x/2200+z*z/900>.88||Math.hypot(x-1.35,z+1.45)<7.2||stage2RoadClear(x,z,.55)||v70FrontBlocked(x,z)||v80StreamNear(x,z,2)||v80ZoneHit(x,z))continue;if(POS.some(function(p){return Math.hypot(p[0]-x,p[1]-z)<4.8})||solidProps.some(function(o){return Math.hypot(o.x-x,o.z-z)<(o.r||Math.max(o.w||0,o.d||0))+1.5}))continue;var dx=x-32,dz=z-20;if(Math.abs(dx*Math.cos(.65)-dz*Math.sin(.65))<3&&dx*Math.sin(.65)+dz*Math.cos(.65)>-7)continue;tree(x,z,.65+rng(j+94000)*.67,j+1000,j%6===0?0:(j%3===0?2:1));if(v90Canopies.length-before>=(stage4Low?18:40))break;}
 var leafMat=v96Mat(0xffffff),d=new T.Object3D(),leaves90={count:0};
 // Low flower clusters are decorative and deliberately placed outside paths and solid objects.
 var flowerCapacity=stage4Low?1900:3600,petals=new T.InstancedMesh(v96FlowerGeo,v96White,flowerCapacity),stems=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:0xffffff,roughness:.95}),flowerCapacity),n=0;
 function themedPalette(x,z){if(z>8)return ['#f4a0c1','#fff0f5','#ffcfdf','#ffe27a'];if(x>10)return ['#ffcc45','#fff1a8','#f5a36b','#fff7df'];if(z< -8)return ['#e3a2df','#b9c8f7','#fff7e8','#d4e8ff'];return ['#ff83aa','#ffdc55','#fff7e8','#d9a7eb'];}
 var flowerClusters=stage4Low?150:285,flowersPerCluster=stage4Low?10:13;
 for(var i=0;i<flowerClusters&&n<flowerCapacity-flowersPerCluster;i++){
  var a=i*2.399963,rad=6.2+rng(i+840)*25,x=Math.cos(a)*rad,z=Math.sin(a)*rad*.75;
  if(stage2RoadClear(x,z)||v80StreamNear(x,z,1.4)||v80ZoneHit(x,z)||POS.some(function(p){return Math.hypot(p[0]-x,p[1]-z)<4.8})||solidProps.some(function(o){return Math.hypot(o.x-x,o.z-z)<(o.r||1)+.9}))continue;
  var palette=themedPalette(x,z);
  for(var j=0;j<flowersPerCluster&&n<flowerCapacity;j++){
   var u=j*2.399963,rr=.16+Math.sqrt(j/flowersPerCluster)*.82,xx=x+Math.cos(u)*rr,zz=z+Math.sin(u)*rr*.78,h=.18+rng(i*19+j)*.15;
   d.position.set(xx,.58+h*.45,zz);d.rotation.set(0,u,0);d.scale.set(.13,h,.11);d.updateMatrix();stems.setMatrixAt(n,d.matrix);stems.setColorAt(n,new T.Color(j%2?'#397e32':'#61a540'));
   d.position.y=.59+h;d.scale.set(.12,.085,.12);d.updateMatrix();petals.setMatrixAt(n,d.matrix);petals.setColorAt(n,new T.Color(palette[j%palette.length]));n++;
  }
 }
 petals.count=stems.count=n;scene.add(petals,stems);v90Material(V15_woodBench,'wood',.04);
 // V91: low-cost contact shadows and coastal vegetation, shared instance buffers.
 var shc=document.createElement('canvas');shc.width=shc.height=128;var sc=shc.getContext('2d'),sg=sc.createRadialGradient(64,64,3,64,64,62);sg.addColorStop(0,'rgba(21,37,20,.48)');sg.addColorStop(.55,'rgba(21,37,20,.22)');sg.addColorStop(1,'rgba(21,37,20,0)');sc.fillStyle=sg;sc.fillRect(0,0,128,128);var st=new T.CanvasTexture(shc),sm=new T.MeshBasicMaterial({map:st,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),shade=new T.InstancedMesh(new T.PlaneGeometry(1,1),sm,v90Canopies.length+POS.length);var si=0;
 v90Canopies.forEach(function(o){d.position.set(o.x,.575,o.z);d.rotation.set(-Math.PI/2,0,0);d.scale.set(o.size*2.3,o.size*1.7,1);d.updateMatrix();shade.setMatrixAt(si++,d.matrix);});POS.forEach(function(p){d.position.set(p[0],.576,p[1]);d.rotation.set(-Math.PI/2,0,0);d.scale.set(5,4,1);d.updateMatrix();shade.setMatrixAt(si++,d.matrix);});shade.count=si;scene.add(shade);
 var shrubs=new T.InstancedMesh(v96Dome,leafMat,stage4Low?220:440),sn=0;for(var j=0;j<1500&&sn<shrubs.instanceMatrix.count;j++){var a=j*2.399963,rr=.88+rng(j+192)*.055,x=Math.cos(a)*53*rr,z=Math.sin(a)*34.6*rr;if(stage2RoadClear(x,z)||v70FrontBlocked(x,z)||Math.hypot(x-32,z-20)<12||POS.some(function(p){return Math.hypot(p[0]-x,p[1]-z)<3.8}))continue;var sz=.30+rng(j+134)*.43;d.position.set(x,.58+sz*.5,z);d.rotation.set(.1,a,.2);d.scale.set(sz*1.32,sz*.94,sz*1.14);d.updateMatrix();shrubs.setMatrixAt(sn,d.matrix);var pal=['#51a51e','#8dcc27','#3a9f36','#a9d92a','#6ab52c','#4caa49'];shrubs.setColorAt(sn++,new T.Color(pal[j%pal.length]));}shrubs.count=sn;scene.add(shrubs);window.__v95ShrubCount=sn;
 window.v90VisualDiagnostics=function(){return {coastalRocks:rocks29.count,trees:v90Canopies.length,foliageClusters:leaves90.count,flowers:petals.count,collisionObjects:solidProps.length,backgroundIslands:window.__vIslands?window.__vIslands.islands.length-1:0};};
})();

// V95: avenue trees, denser roadside flower drifts, and themed planting by village district.
(function(){
 var avenueTreeCount=0,routeTreeCandidates=0,routeLimit=guideRoutes.length;
 for(var ri=0;ri<routeLimit;ri++){
  var curve=guideRoutes[ri],len=curve.getLength(),steps=Math.max(1,Math.floor(len/6.8));
  for(var si=1;si<=steps;si++){
   var u=si/(steps+1),pt=curve.getPointAt(u),tan=curve.getTangentAt(u).normalize(),nx=-tan.z,nz=tan.x,side=(si%2?1:-1);
   // Alternate sides to frame the avenue without creating a wall of trees.
   for(var pass=0;pass<2;pass++){
    var sign=pass===0?side:-side,off=(curve.roadWidth||1.2)*.5+3.25,x=pt.x+nx*off*sign,z=pt.z+nz*off*sign;routeTreeCandidates++;
    if(Math.hypot(x/48,z/31)>.90||stage2RoadClear(x,z)||v80StreamNear(x,z,2.1)||v80ZoneHit(x,z)||v70FrontBlocked(x,z)||POS.some(function(p){return Math.hypot(p[0]-x,p[1]-z)<6.1}))continue;
    if(v90Canopies.some(function(o){return Math.hypot(o.x-x,o.z-z)<4.8}))continue;
    if(solidProps.some(function(o){return Math.hypot(o.x-x,o.z-z)<(o.r||Math.max(o.w||0,o.d||0))+1.25}))continue;
    tree(x,z,.68+rng(ri*91+si*7+pass)*.20,15000+ri*100+si*2+pass,(ri+si+pass)%6===0?0:(((ri+si+pass)%4===0)?2:1));avenueTreeCount++;
    if(avenueTreeCount>=(stage4Low?18:32))break;
   }
   if(avenueTreeCount>=(stage4Low?18:32))break;
  }
  if(avenueTreeCount>=(stage4Low?18:32))break;
 }
 var roadFlowerCap=stage4Low?850:1800,roadPetals=new T.InstancedMesh(v96FlowerGeo,v96White,roadFlowerCap),roadStems=new T.InstancedMesh(new T.CylinderGeometry(.018,.022,.18,5),V93_detailStem,roadFlowerCap),dummy=new T.Object3D(),flowerN=0,roadClusters=0,roadPlots=[];
 function paletteAt(x,z){if(z>7)return ['#f2a2c0','#fff3f7','#ffd5e3','#ffe477'];if(x>8)return ['#ffd04c','#fff0a6','#f5a56b','#fff8e4'];if(z< -7)return ['#d7a6e5','#b7c9f5','#fff8e8','#d9edf8'];return ['#ff8db1','#ffe16a','#fff8ed','#c5a7e8'];}
 var routesForFlowers=guideRoutes.length;
 for(var r=0;r<routesForFlowers&&flowerN<roadFlowerCap-8;r++){
  var c=guideRoutes[r],L=c.getLength(),samples=Math.max(1,Math.floor(L/(stage4Low?5.2:3.6)));
  for(var k=1;k<=samples&&flowerN<roadFlowerCap-8;k++){
   var u=k/(samples+1),p=c.getPointAt(u),v=c.getTangentAt(u).normalize(),px=-v.z,pz=v.x,offset=(c.roadWidth||1.2)*.5+2.05;
   for(var side of [-1,1]){
    var cx=p.x+px*offset*side,cz=p.z+pz*offset*side;
    if(Math.hypot(cx/49,cz/32)>.96||stage2RoadClear(cx,cz)||v80StreamNear(cx,cz,1.5)||v80ZoneHit(cx,cz)||v70FrontBlocked(cx,cz)||POS.some(function(q){return Math.hypot(q[0]-cx,q[1]-cz)<5.1}))continue;
    if(solidProps.some(function(o){return Math.hypot(o.x-cx,o.z-cz)<(o.r||Math.max(o.w||0,o.d||0))+1.0}))continue;
    if(roadPlots.some(function(q){return Math.hypot(q[0]-cx,q[1]-cz)<1.35}))continue;roadPlots.push([cx,cz]);var colors=paletteAt(cx,cz),count=stage4Low?5:7;
    for(var f=0;f<count&&flowerN<roadFlowerCap;f++){
     var a=f*2.399963,rr=.10+Math.sqrt((f+.5)/count)*.31,fx=cx+Math.cos(a)*rr,fz=cz+Math.sin(a)*rr*.78,h=.15+rng(r*991+k*17+f)*.09;
     dummy.position.set(fx,.615+h*.5,fz);dummy.rotation.set(0,a,0);dummy.scale.set(.9,h/.18,.9);dummy.updateMatrix();roadStems.setMatrixAt(flowerN,dummy.matrix);
     dummy.position.y=.615+h+.045;dummy.scale.set(.075,.058,.075);dummy.updateMatrix();roadPetals.setMatrixAt(flowerN,dummy.matrix);roadPetals.setColorAt(flowerN,new T.Color(colors[f%colors.length]));flowerN++;
    }
    roadClusters++;
   }
  }
 }
 roadPetals.count=roadStems.count=flowerN;scene.add(roadStems,roadPetals);
 window.v95Diagnostics=function(){return {perimeterFenceSegments:window.__v95FenceSegments||0,avenueTrees:avenueTreeCount,avenueTreeCandidates:routeTreeCandidates,roadsideFlowerClusters:roadClusters,roadsideFlowerInstances:flowerN,coastalShrubs:window.__v95ShrubCount||0};};
})();

var __v31Frames=0;setInterval(function(){
 window.__v31LastFrame=v30FrameCount-__v31Frames;__v31Frames=v30FrameCount;
 var shouldRun=!document.hidden&&stage4InView&&!(root.dataset.view==='illustration'&&mode==='overview')&&!v80MiniGameActive;
 if(!shouldRun){v30StallTicks=0;return}
 if(window.__v31LastFrame>0){v30StallTicks=0;v30LastGoodFrame=performance.now();return}
 v30StallTicks++;
 if(v30StallTicks===3){v30RecoverScene('frame-watchdog');}
 if(v30StallTicks>=6){v30StallTicks=0;stage4Last=0;try{if(!renderer.getContext().isContextLost()){v30RestoreTextures();renderer.render(scene,cam);v30FrameCount++}}catch(e){console.warn('Watchdog render retry failed',e)}}
},2000);
cv.style.touchAction='none';cv.style.transition='none';cv.style.filter='none';$('loading-world').classList.add('off');render();
}catch(e){console.error('Village initialization failed',e);var l=document.getElementById('loading-world');if(l){l.textContent='3D 마을을 불러오지 못했습니다. 화면을 눌러 다시 시도하세요.';l.classList.remove('off');l.style.pointerEvents='auto';l.onclick=function(){location.reload()};}}
})();
