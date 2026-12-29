/* V224 — stylized village renderer layer (Three.js r128).
   village-3d.js keeps every gameplay rule (navigation, collisions, islands, UI); this file only decides how the
   finished scene is drawn: soft-toon lighting, real-time shadows, painted terrain, wind-blown grass, 3D trees,
   sky / haze / ocean, and static batching. If install() throws, the original renderer is left in charge. */
(function(global){
'use strict';
var HIDDEN=5; // layer for source meshes replaced by a batch: not drawn, still hit by raycasts

function rng(n){var x=Math.sin(n*127.1+45.2)*43758.5453123;return x-Math.floor(x);}
function clamp(v,a,b){return v<a?a:v>b?b:v;}

function tier(mobile,low){
 var q=/[?&]gfx=(low|mid|high)\b/.exec(global.location?global.location.search:'');
 var name=q?q[1]:low?'low':mobile?'mid':'high';
 return Object.assign({name:name,locked:!!q},{
  low :{ratio:1.0, minRatio:.75,shadow:1024,shadowEvery:2,grass:7000, blades:6,thin:true,patch:26,occ:512, cards:110, soft:false,aa:true, fps:30},
  mid :{ratio:1.5, minRatio:1.0,shadow:2048,shadowEvery:1,grass:17000,blades:6,thin:true,patch:32,occ:1024,cards:170,soft:false,aa:true, fps:30},
  high:{ratio:2.0, minRatio:1.0,shadow:2048,shadowEvery:1,grass:52000,blades:7,patch:46,occ:1024,cards:230,soft:true, aa:true, fps:60}
 }[name]);
}

/* ---------- shared GLSL ---------- */
var NOISE=`
float v4h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float v4n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(v4h(i),v4h(i+vec2(1,0)),f.x),mix(v4h(i+vec2(0,1)),v4h(i+vec2(1,1)),f.x),f.y);}
float v4f(vec2 p){return v4n(p)*.5+v4n(p*2.03+17.)*.3+v4n(p*4.1+5.)*.2;}
`;
function lin(T,hex){var c=new T.Color(hex).convertSRGBToLinear();return 'vec3('+[c.r,c.g,c.b].map(function(v){return v.toFixed(4);}).join(',')+')';}
function groundGLSL(T){return NOISE+`
uniform sampler2D uRoad;uniform vec4 uRoadBox;uniform float uTime;
float v4Road(vec2 p){vec2 uv=(p-uRoadBox.xy)/uRoadBox.zw;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return -2.;return (texture2D(uRoad,uv).r-.5)*4.;}
vec3 v4Grass(vec2 p){
 float big=v4f(p*.045+3.),mid=v4f(p*.19),st=v4n(vec2(p.x*.55+p.y*.22,p.y*2.6-p.x*.5)+mid*2.);
 vec3 c=mix(${lin(T,'#5a9340')},${lin(T,'#86b04c')},smoothstep(.25,.72,big));
 c=mix(c,${lin(T,'#b9b75c')},smoothstep(.52,.8,mid*.6+big*.45)*.62);
 return c*(.88+.24*st);
}
float v4Cloud(vec2 p){return 1.-.26*smoothstep(.56,.70,v4f(p*.018+vec2(uTime*.010,uTime*.006)));}
`;}
var RAMP=`
vec3 v4Ramp(float h){float a=smoothstep(.49,.63,h);float b=smoothstep(.70,.95,h);return vec3(a*(.86+.14*b))*mix(vec3(1.,.86,.80),vec3(1.),smoothstep(.0,.8,a));}
void RE_Direct_V4(const in IncidentLight directLight,const in GeometricContext geometry,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
 vec3 irr=v4Ramp(dot(geometry.normal,directLight.direction)*.5+.5)*directLight.color;
 #ifndef PHYSICALLY_CORRECT_LIGHTS
 irr*=PI;
 #endif
 reflectedLight.directDiffuse+=irr*BRDF_Diffuse_Lambert(material.diffuseColor);
}
#undef RE_Direct
#define RE_Direct RE_Direct_V4
`;
var RIM=`
 float v4r=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
 gl_FragColor.rgb+=gl_FragColor.rgb*smoothstep(.62,.95,v4r)*v4RimK*vec3(1.05,1.,.86);
`;
var WPOS=`
 #ifdef USE_INSTANCING
 vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
 #else
 vWP=(modelMatrix*vec4(transformed,1.)).xyz;
 #endif
`;

/* In-place patch: keeps the material object, so gameplay code that animates colour/emissive still works. */
function patch(m,key,opt){
 if(!m||!m.isMeshStandardMaterial||m.userData.v224)return m;
 opt=opt||{};m.userData.v224=true;m.metalness=0;m.roughness=1;
 m.onBeforeCompile=function(sh){
  Object.assign(sh.uniforms,opt.uniforms||{});
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;\n'+(opt.vHead||''));
  if(opt.vNormal)sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>',opt.vNormal);
  if(opt.vBegin)sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>',opt.vBegin);
  sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n'+WPOS);
  sh.fragmentShader=sh.fragmentShader
   .replace('#include <common>','#include <common>\nvarying vec3 vWP;\nconst float v4RimK='+(opt.rim===undefined?.22:opt.rim).toFixed(3)+';\n'+(opt.fHead||''))
   .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+RAMP)
   .replace('#include <color_fragment>','#include <color_fragment>\n'+(opt.fColor||''))
   .replace('#include <tonemapping_fragment>',RIM+'\n#include <tonemapping_fragment>');
  if(opt.fClip)sh.fragmentShader=sh.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+opt.fClip);
 };
 m.customProgramCacheKey=function(){return 'v224-'+key;};
 m.needsUpdate=true;return m;
}

/* ---------- geometry helpers ---------- */
function Merger(T){this.T=T;this.p=[];this.n=[];this.c=[];}
Merger.prototype.add=function(geo,matrix,color,flat,gamma){
 var T=this.T,g=geo.index?geo.toNonIndexed():geo,pa=g.attributes.position,na=g.attributes.normal,ca=color===null?null:g.attributes.color,
  v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(matrix),flip=matrix.determinant()<0,round=geo.type==='SphereGeometry'||geo.type==='TorusGeometry'||(geo.type==='CylinderGeometry'&&geo.parameters.radialSegments>=10),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),k=gamma||1;
 for(var i=0;i<pa.count;i+=3){
  var o=flip?[0,2,1]:[0,1,2],tri=[a,b,c],fn=null;
  for(var j=0;j<3;j++)tri[j].fromBufferAttribute(pa,i+o[j]).applyMatrix4(matrix);
  if((flat&&!round)||!na)fn=n.copy(c).sub(b).cross(v.copy(a).sub(b)).normalize().clone();
  for(j=0;j<3;j++){
   var q=tri[j];this.p.push(q.x,q.y,q.z);
   if(fn)this.n.push(fn.x,fn.y,fn.z);else{n.fromBufferAttribute(na,i+o[j]).applyMatrix3(nm).normalize();this.n.push(n.x,n.y,n.z);}
   var r=1,gg=1,bb=1;
   if(typeof color==='function'){var cc=color(q,n);r=cc.r;gg=cc.g;bb=cc.b;}
   else{if(color){r=color.r;gg=color.g;bb=color.b;}if(ca){r*=ca.getX(i+o[j]);gg*=ca.getY(i+o[j]);bb*=ca.getZ(i+o[j]);}}
   this.c.push(Math.pow(Math.max(0,r),k),Math.pow(Math.max(0,gg),k),Math.pow(Math.max(0,bb),k));
  }
 }
 if(g!==geo)g.dispose();return this;
};
Merger.prototype.build=function(){
 var T=this.T,g=new T.BufferGeometry(),n8=new Int8Array(this.n.length);
 // colours stay linear; 16 bits keep dark tones clean
 var c16=new Uint16Array(this.c.length);for(var i=0;i<c16.length;i++)c16[i]=clamp(Math.round(this.c[i]*65535),0,65535);
 for(i=0;i<n8.length;i++)n8[i]=clamp(Math.round(this.n[i]*127),-127,127);
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(this.p),3));
 g.setAttribute('normal',new T.BufferAttribute(n8,3,true));
 g.setAttribute('color',new T.BufferAttribute(c16,3,true));
 g.computeBoundingSphere();return g;
};
function mx(T,x,y,z,sx,sy,sz,rx,ry,rz){return new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0)),new T.Vector3(sx,sy===undefined?sx:sy,sz===undefined?sx:sz));}

/* ---------- vegetation ---------- */
function leafTexture(T,pine){
 var c=document.createElement('canvas');c.width=c.height=128;var x=c.getContext('2d');
 x.fillStyle='rgba(255,255,255,0)';x.clearRect(0,0,128,128);
 var N=pine?26:19;
 for(var i=0;i<N;i++){
  var a=i*2.399963,r=Math.sqrt(i/N)*43,px=64+Math.cos(a)*r,py=64+Math.sin(a)*r,s=(pine?9:14)+rng(i+4)*5,g=Math.round(205+rng(i+50)*50);
  x.save();x.translate(px,py);x.rotate(a+rng(i+9)*1.2);x.fillStyle='rgb('+g+','+g+','+g+')';
  x.beginPath();x.moveTo(-s*1.25,0);x.quadraticCurveTo(0,-s*(pine?.55:1),s*1.25,0);x.quadraticCurveTo(0,s*(pine?.55:1),-s*1.25,0);x.fill();x.restore();
 }
 // bleed colour under transparent texels so alpha-tested edges do not turn dark
 var im=x.getImageData(0,0,128,128),d=im.data;for(i=0;i<d.length;i+=4)if(d[i+3]<8){d[i]=d[i+1]=d[i+2]=225;d[i+3]=1;}x.putImageData(im,0,0);
 var t=new T.CanvasTexture(c);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;return t;
}
function foliage(T,blobs,cards,size,seed){
 // leaf cards on blob surfaces; normals point away from the crown centre for one soft, painterly light break
 var P=[],N=[],U=[],C=[],I=[],ctr=new T.Vector3(),lo=1e9,hi=-1e9,area=0;
 blobs.forEach(function(b){ctr.add(new T.Vector3(b[0],b[1],b[2]));lo=Math.min(lo,b[1]-b[3]);hi=Math.max(hi,b[1]+b[3]);area+=b[3]*b[3];});ctr.multiplyScalar(1/blobs.length);
 var q=new T.Quaternion(),z=new T.Vector3(0,0,1),d=new T.Vector3(),p=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3(),k=0;
 blobs.forEach(function(b,bi){var m=Math.max(6,Math.round(cards*b[3]*b[3]/area));
  for(var i=0;i<m;i++){
   var y=1-(i+.5)/m*1.86,r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.399963+bi;d.set(Math.cos(a)*r,y,Math.sin(a)*r);
   p.set(b[0],b[1],b[2]).addScaledVector(d,b[3]*.90);
   var inside=blobs.some(function(o,oi){return oi!==bi&&Math.hypot(p.x-o[0],p.y-o[1],p.z-o[2])<o[3]*.72;});if(inside)continue;
   n.copy(d);n.x+=(rng(seed+k)-.5)*.9;n.y+=(rng(seed+k+31)-.5)*.9;n.z+=(rng(seed+k+67)-.5)*.9;n.normalize();
   q.setFromUnitVectors(z,n);var roll=rng(seed+k+99)*6.283,s=size*(.78+rng(seed+k+7)*.5);
   u.set(Math.cos(roll),Math.sin(roll),0).applyQuaternion(q).multiplyScalar(s);v.set(-Math.sin(roll),Math.cos(roll),0).applyQuaternion(q).multiplyScalar(s);
   var base=P.length/3,t=clamp((p.y-lo)/(hi-lo),0,1),sh=(.50+.62*t)*(.90+rng(seed+k+13)*.2);
   var nn=p.clone().sub(ctr).normalize().lerp(d,.55);nn.y+=.18;nn.normalize();
   [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(e){P.push(p.x+u.x*e[0]+v.x*e[1],p.y+u.y*e[0]+v.y*e[1],p.z+u.z*e[0]+v.z*e[1]);N.push(nn.x,nn.y,nn.z);U.push(e[0]*.5+.5,e[1]*.5+.5);C.push(sh*(.86+.22*t),sh,sh*(1.12-.35*t));});
   I.push(base,base+1,base+2,base,base+2,base+3);k++;
  }});
 var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeBoundingSphere();return g;
}
function limb(T,M,a,b,r1,r2,col){var A=new T.Vector3().fromArray(a),B=new T.Vector3().fromArray(b),d=B.clone().sub(A),L=d.length(),g=new T.CylinderGeometry(r2,r1,L,7,1,true),m=new T.Matrix4().compose(A.add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),new T.Vector3(1,1,1));M.add(g,m,col);g.dispose();}
function treeKits(T,Q){
 var bark=new T.Color('#8a5a3a').convertSRGBToLinear(),bark2=new T.Color('#6d4a38').convertSRGBToLinear();
 function wood(p){return bark2.clone().lerp(bark,clamp(p.y/1.4,0,1));}
 function core(blobs,k){var m=new Merger(T),g=new T.IcosahedronGeometry(1,Q.name==='high'?2:1);blobs.forEach(function(b){m.add(g,mx(T,b[0],b[1],b[2],b[3]*k),function(p){var t=clamp((p.y-.8)/1.9,0,1),s=.36+.46*t;return {r:s*.86,g:s,b:s*1.06};});});g.dispose();return m.build();}
 var A=[[0,2.02,0,.70],[-.60,1.56,.14,.56],[.60,1.60,.10,.58],[.05,1.55,-.56,.56],[-.04,1.44,.55,.52],[.30,2.02,.30,.46]],
     B=[[0,2.28,0,.62],[-.42,1.74,.10,.58],[.44,1.80,-.12,.56],[0,1.58,.44,.50],[.05,1.62,-.44,.50]];
 function trunk(top){var m=new Merger(T);limb(T,m,[0,-.05,0],[.03,.55,0],.23,.15,wood);limb(T,m,[.03,.53,0],[-.02,top,.02],.15,.08,wood);
  [[-.52,1.45,.1],[.52,1.5,.08],[.04,1.45,-.48],[-.02,1.35,.46]].forEach(function(e){limb(T,m,[.01,.82,0],e,.09,.04,wood);});for(var i=0;i<5;i++){var a=i*1.2566;limb(T,m,[Math.cos(a)*.34,-.04,Math.sin(a)*.34],[Math.cos(a)*.08,.34,Math.sin(a)*.08],.05,.10,wood);}return m.build();}
 // conifer: five drooping skirts with uneven hems
 function pine(){var m=new Merger(T);for(var i=0;i<5;i++){var r=.86-i*.155,h=.74-i*.05,y=.62+i*.42,g=new T.ConeGeometry(r,h,18,2,true),pa=g.attributes.position;
   for(var k=0;k<pa.count;k++){var x=pa.getX(k),yy=pa.getY(k),zz=pa.getZ(k),rr=Math.hypot(x,zz)/r,a=Math.atan2(zz,x),w=1+.17*Math.sin(a*9+i*1.7)*rr;pa.setXYZ(k,x*w,yy-rr*rr*.10*(1+Math.sin(a*9+i*1.7)),zz*w);}
   g.computeVertexNormals();(function(y0,h0){m.add(g,mx(T,0,y0+h0/2,0,1),function(p){var t=clamp((p.y-y0+.1)/h0,0,1),s=.58+.5*(1-t)+.10*i/5;return {r:s*.9,g:s,b:s*.95};});})(y,h);g.dispose();}return m.build();}
 function pineTrunk(){var m=new Merger(T);limb(T,m,[0,-.05,0],[0,1.0,0],.17,.10,wood);return m.build();}
 // coastal palm: curved trunk and arched fronds
 function palm(){var m=new Merger(T),n=9,g=new T.BufferGeometry(),P=[],lc=new T.Color('#5d9c45').convertSRGBToLinear(),hc=new T.Color('#a9cf62').convertSRGBToLinear();
  for(var f=0;f<n;f++){var a=f*6.283/n,ca=Math.cos(a),sa=Math.sin(a),L=1.35+.2*(f%2),pr=null;for(var s=0;s<=6;s++){var t=s/6,x=t*L,y=.36*Math.sin(t*2.1)-t*t*.85+(f%2)*.10,w=.24*Math.sin(Math.min(1,t*1.15+.12)*3.0)+.015,o=[ [ca*x-sa*w,y-.09,sa*x+ca*w],[ca*x,y,sa*x],[ca*x+sa*w,y-.09,sa*x-ca*w] ];if(pr){[[0,1],[1,2]].forEach(function(e){P.push.apply(P,[].concat(pr[e[0]],pr[e[1]],o[e[1]],pr[e[0]],o[e[1]],o[e[0]]));});}pr=o;}}
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();m.add(g,mx(T,.22,2.62,0,1),function(p){return lc.clone().lerp(hc,clamp((p.y-2.0)/.9,0,1));});
  var pr=[0,-.05,0],w=.15;for(var i=1;i<=6;i++){var t=i/6,q=[.22*t*t,2.64*t,0];limb(T,m,pr,q,w,w-.012,i%2?bark:bark2);pr=q;w-=.012;}return m.build();}
 return {
  broad:{leaf:foliage(T,A,Q.cards,Q.name==='low'?.30:.235,11),core:core(A,.86),wood:trunk(1.9)},
  tall:{leaf:foliage(T,B,Q.cards,Q.name==='low'?.29:.23,57),core:core(B,.86),wood:trunk(2.05)},
  pine:{solid:pine(),wood:pineTrunk()},palm:{solid:palm()},
  bush:{leaf:foliage(T,[[0,.02,0,.78],[-.46,-.1,.1,.5],[.46,-.08,-.1,.52]],Math.round(Q.cards*.30),.36,91),core:core([[0,.02,0,.78],[-.46,-.1,.1,.5],[.46,-.08,-.1,.52]],.88)}
 };
}
function flowerKit(T){
 // the 1,000+ triangle blossoms become a 30-triangle blossom of the same size
 function petals(center){var m=new Merger(T),g=new T.BufferGeometry(),P=[];for(var i=0;i<5;i++){var a=i*1.25664,q=function(r,w,y){return [Math.cos(a+w)*r,y,Math.sin(a+w)*r];};var o=[0,.02,0],l=q(.62,-.50,.14),r=q(.62,.50,.14),t1=q(1.05,-.26,.20),t2=q(1.05,.26,.20);P.push.apply(P,[].concat(o,r,l,l,r,t1,t1,r,t2));}
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();m.add(g,mx(T,0,0,0,1),function(p){var s=.80+.2*clamp(Math.hypot(p.x,p.z),0,1);return {r:s,g:s,b:s};});if(center)m.add(centerGeo,mx(T,0,.12,0,.30,.22,.30),new T.Color(1,.62,.05));return m.build();}
 var centerGeo=new T.IcosahedronGeometry(1,0),pg=petals(false),c=new Merger(T).add(centerGeo,mx(T,0,.14,0,.30,.22,.30),new T.Color(1,.62,.05)).build();
 // sprout for flower beds: replaces the octahedron stems (same -1..1 extent)
 var sp=new Merger(T),sg=new T.BufferGeometry(),SP=[];for(var i=0;i<4;i++){var a=i*1.7,ca=Math.cos(a),sa=Math.sin(a),e=i?.62:.0,h=i?.35+.2*(i%2):1,w=i?.24:.10;SP.push(-sa*w,-1,ca*w, sa*w,-1,-ca*w, ca*e,h,sa*e);}
 sg.setAttribute('position',new T.Float32BufferAttribute(SP,3));sg.computeVertexNormals();sp.add(sg,new T.Matrix4(),function(p){var k=.62+.38*clamp((p.y+1)/2,0,1);return {r:k,g:k,b:k};});
 return {petals:pg,center:c,full:petals(true),sprout:sp.build()};
}

/* ---------- main ---------- */
function install(ctx){
 var T=ctx.T,scene=ctx.scene,renderer=ctx.renderer,Q=ctx.quality,state=ctx.state,api={quality:Q,level:0};
 var uTime={value:0},uFocus={value:new T.Vector3()},uCam={value:new T.Vector3()},uSee={value:0},uNight={value:0};
 var white=new T.Color(1,1,1),dynamic=new Set(ctx.dynamic),keep=new Set(ctx.keepMaterials);

 /* lights */
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=Q.soft?T.PCFSoftShadowMap:T.PCFShadowMap;
 renderer.toneMapping=T.LinearToneMapping;renderer.toneMappingExposure=1;
 var sun=ctx.sun,SUN=new T.Vector3(.52,.66,-.54).normalize(),half=0;
 sun.castShadow=true;sun.shadow.mapSize.set(Q.shadow,Q.shadow);sun.shadow.bias=-.0006;sun.shadow.normalBias=.045;sun.shadow.radius=1.4;sun.shadow.camera.near=1;sun.shadow.camera.far=190;scene.add(sun.target);
 ctx.fill.visible=false;ctx.rim.visible=false;

 /* road signed-distance field for the central village */
 var RB=[-56,-38,112,76],RW=Q.name==='low'?512:1024,RH=Math.round(RW*RB[3]/RB[2]),rd=new Uint8Array(RW*RH*4),dist=new Float32Array(RW*RH).fill(2),px=RB[2]/RW;
 ctx.roadSegments.forEach(function(s){var w=s.w-.10,R=w+2,x0=Math.floor((Math.min(s.a.x,s.b.x)-R-RB[0])/px),x1=Math.ceil((Math.max(s.a.x,s.b.x)+R-RB[0])/px),y0=Math.floor((Math.min(s.a.z,s.b.z)-R-RB[1])/px),y1=Math.ceil((Math.max(s.a.z,s.b.z)+R-RB[1])/px),dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,h=dx*dx+dz*dz;
  for(var y=Math.max(0,y0);y<Math.min(RH,y1);y++)for(var x=Math.max(0,x0);x<Math.min(RW,x1);x++){var wx=RB[0]+(x+.5)*px-s.a.x,wz=RB[1]+(y+.5)*px-s.a.z,t=h?clamp((wx*dx+wz*dz)/h,0,1):0,d=Math.hypot(wx-t*dx,wz-t*dz)-w,i=y*RW+x;if(d<dist[i])dist[i]=d;}});
 for(var i=0;i<dist.length;i++){rd[i*4]=clamp(Math.round((.5-dist[i]/4)*255),0,255);rd[i*4+3]=255;}
 var road=new T.DataTexture(rd,RW,RH,T.RGBAFormat);road.minFilter=road.magFilter=T.LinearFilter;road.needsUpdate=true;
 var occ=new T.WebGLRenderTarget(Q.occ,Q.occ,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,depthBuffer:true,stencilBuffer:false}),occBox={value:new T.Vector4(0,0,1,1)},occIsland=-1;
 var G=groundGLSL(T),gu={uRoad:{value:road},uRoadBox:{value:new T.Vector4(RB[0],RB[1],RB[2],RB[3])},uTime:uTime};

 /* terrain and blades are always lit as a surface facing the sky */
 function flatUp(m){var f=m.onBeforeCompile;m.onBeforeCompile=function(s){f(s);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 geometryNormal=normal;');};}
 /* painted terrain */
 var groundMat=patch(new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide}),'ground',{rim:0,uniforms:gu,fHead:G,fColor:`
  vec2 gp=vWP.xz;vec3 gc=v4Grass(gp);float rd=v4Road(gp);
  float wob=(v4n(gp*1.7)-.5)*.34+(v4n(gp*6.3)-.5)*.20;
  float dry=smoothstep(-.75,.12,rd+wob*1.3),rk=smoothstep(-.10,.07,rd+wob);
  gc=mix(gc,mix(${lin(T,'#b9b05c')},${lin(T,'#c9b884')},v4n(gp*3.)),dry*.62);
  float brush=v4n(vec2(gp.x*.7+gp.y*.3,gp.y*2.9-gp.x*.9))*.6+v4n(gp*vec2(4.1,3.3))*.4;
  vec3 rc=mix(${lin(T,'#a29ba0')},${lin(T,'#bdb3aa')},smoothstep(.2,.8,v4f(gp*.21+9.)));rc*=.91+.18*brush;
  rc=mix(rc,rc*vec3(1.05,1.0,.90),smoothstep(.55,.05,rd));
  gc=mix(gc,rc,rk);
  diffuseColor.rgb=gc*v4Cloud(gp);`});
 // The turf shapes are rotated +90° about X, so their geometric normal faces down: light them from above explicitly.
 var turfs=[];
 ctx.turfs.forEach(function(m){m.material=groundMat;m.receiveShadow=true;m.castShadow=false;turfs.push(m);});ctx.turfs[0].position.y=.597;
 function hide(o){o.layers.set(HIDDEN);}
 scene.children.forEach(function(o){if(o.isMesh&&(o.material===ctx.mat.path||o.material===ctx.mat.pathBorder)){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();if(o.geometry.boundingSphere.center.x>-58)hide(o);}});
 ctx.mat.path.color.set('#bdb3aa').convertSRGBToLinear();ctx.mat.pathBorder.color.set('#b9ab6c').convertSRGBToLinear();
 scene.traverse(function(o){if(o.material===ctx.blobShadow||o.material===ctx.shadeMat||(o.isInstancedMesh&&o.material.isMeshBasicMaterial&&o.material.map&&o.geometry.type==='PlaneGeometry'))hide(o);});
 if(ctx.clouds)ctx.clouds.forEach(hide);

 /* shared surface material for everything static */
 var surfHead=NOISE,surfColor=`
  diffuseColor.rgb/=1.+.26*max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
  float gr=smoothstep(.56,1.25,vWP.y);diffuseColor.rgb*=mix(.80,1.,gr);
  float bn=v4n(vWP.xz*2.3+vWP.y*1.9)*.55+v4n(vec2(vWP.x+vWP.z,vWP.y*3.)*5.1)*.45;diffuseColor.rgb*=.93+.14*bn;`;
 var solid=patch(new T.MeshStandardMaterial({color:0xffffff,vertexColors:true}),'solid',{fHead:surfHead,fColor:surfColor});
 var solid2=patch(new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide}),'solid2',{fHead:surfHead,fColor:surfColor});
 var glass=patch(new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,emissive:0xffc46a,emissiveIntensity:0}),'glass',{rim:.5,fHead:surfHead,fColor:`
  float sk=smoothstep(.35,.65,v4n(vec2((vWP.x+vWP.z)*1.1+vWP.y*1.3,vWP.y*.4)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.62,.74),.25+.35*sk);`});
 var glow=patch(new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,emissive:0xffb84d,emissiveIntensity:.12}),'solid',{fHead:surfHead,fColor:surfColor});

 /* leaves */
 var see=`uniform vec3 uFocus,uCam;uniform float uSee;`,seeClip=`
  if(uSee>.5){vec3 ab=uFocus-uCam;float t=dot(vWP-uCam,ab)/dot(ab,ab);if(t<.93){float d=length(vWP-(uCam+ab*clamp(t,0.,1.)));float k=smoothstep(.7,1.7,d+max(0.,t-.75)*2.);k=min(k,smoothstep(2.2,5.,length(vWP-uCam)));
   float b=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(k<b)discard;}}`;
 var su={uFocus:uFocus,uCam:uCam,uSee:uSee,uTime:uTime};
 var windV='uniform float uTime;\n',windB=`vec3 transformed=vec3(position);
  #ifdef USE_INSTANCING
  float wph=instanceMatrix[3][0]*.7+instanceMatrix[3][2]*.9;
  #else
  float wph=0.;
  #endif
  float wk=max(0.,position.y-.3)*.030;transformed.x+=sin(uTime*1.5+wph+position.y*1.3)*wk;transformed.z+=cos(uTime*1.15+wph+position.x*2.)*wk*.8;`;
 var tex=leafTexture(T,false);
 var leafMat=patch(new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,map:tex,alphaTest:.45,side:T.DoubleSide}),'leaf',{rim:.10,uniforms:su,vHead:windV,vBegin:windB,fHead:see,fClip:seeClip});
 var coreMat=patch(new T.MeshStandardMaterial({color:0xffffff,vertexColors:true}),'core',{rim:0,uniforms:su,vHead:windV,vBegin:windB,fHead:see,fClip:seeClip});
 var solidLeaf=patch(new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide}),'sleaf',{rim:.12,uniforms:su,vHead:windV,vBegin:windB,fHead:see,fClip:seeClip});
 var leafDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:tex,alphaTest:.45,side:T.DoubleSide});
 // Leaf cards keep one normal on both faces (r128 flips it on back faces, which would speckle the crown).
 [leafMat].forEach(function(m){var f=m.onBeforeCompile;m.onBeforeCompile=function(s){f(s);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;');};});

 if(ctx.pebble){ctx.pebble.color.set('#b9b2a6').convertSRGBToLinear();}
 var kits=treeKits(T,Q),fk=flowerKit(T),group=new T.Group();group.name='V224_static';scene.add(group);
 var CELL=26;
 function cellKey(x,z){return Math.floor(x/CELL)+','+Math.floor(z/CELL);}
 function shareGeo(g){var o=new T.BufferGeometry();for(var k in g.attributes)o.setAttribute(k,g.attributes[k]);if(g.index)o.setIndex(g.index);return o;}
 /* items:[{m:Matrix4,c:Color}] -> one InstancedMesh per cell with a correct bounding sphere (r128 culls by geometry bounds) */
 function instances(geo,mat,items,cast,receive,depth){
  var cells={};items.forEach(function(it){var e=it.m.elements,k=cellKey(e[12],e[14]);(cells[k]=cells[k]||[]).push(it);});
  Object.keys(cells).forEach(function(k){var list=cells[k],im=ctx.instanced(shareGeo(geo),mat,list.length),b=new T.Box3(),p=new T.Vector3(),r=0;
   if(!geo.boundingSphere)geo.computeBoundingSphere();
   list.forEach(function(it,i){im.setMatrixAt(i,it.m);im.setColorAt(i,it.c||white);p.setFromMatrixPosition(it.m);b.expandByPoint(p);r=Math.max(r,(geo.boundingSphere.radius+geo.boundingSphere.center.length())*it.m.getMaxScaleOnAxis());});
   var s=new T.Sphere();b.getBoundingSphere(s);s.radius+=r;im.geometry.boundingSphere=s;im.castShadow=!!cast;im.receiveShadow=!!receive;if(depth)im.customDepthMaterial=depth;im.matrixAutoUpdate=false;group.add(im);});
 }
 function tint(a,b,k){return new T.Color(a).convertSRGBToLinear().lerp(new T.Color(b).convertSRGBToLinear(),k);}

 /* trees: the painted billboards become real 3D trees at the same positions, sizes and collision radii */
 var tl={broad:[],tall:[],pine:[],palm:[]},tw={broad:[],tall:[],pine:[]};
 ctx.trees.forEach(function(t){
  t.group.updateWorldMatrix(true,false);var p=new T.Vector3().setFromMatrixPosition(t.group.matrixWorld),r=rng(t.id+3),r2=rng(t.id+77),s=t.size*(1.02+r*.16),kind=t.type===0?'pine':(r2<.38?'tall':'broad');
  if(t.palm)kind='palm';
  var m=mx(T,p.x,p.y-.02,p.z,s,s*(.96+r2*.16),s,0,t.id*2.4,0),c=t.type===2&&kind!=='palm'?tint('#e58a33','#f0c04a',r):kind==='pine'?tint('#3f8a52','#6aa84c',r):kind==='palm'?new T.Color(1,1,1):tint('#6fa83e','#a9c94c',r);
  tl[kind].push({m:m,c:c});if(tw[kind])tw[kind].push({m:m,c:white});
 });
 ['broad','tall'].forEach(function(k){instances(kits[k].leaf,leafMat,tl[k],true,true,leafDepth);instances(kits[k].core,coreMat,tl[k],true,false);instances(kits[k].wood,solid,tw[k],true,true);});
 instances(kits.pine.solid,solidLeaf,tl.pine,true,true);instances(kits.pine.wood,solid,tw.pine,true,true);
 instances(kits.palm.solid,solidLeaf,tl.palm,true,true);

 var wires=null;
 /* village props: utility poles with sagging wires, dry-stacked basalt walls */
 (function(){
  function L(h){return new T.Color(h).convertSRGBToLinear();}
  var pole=L('#8d8a88'),dark=L('#55565c'),ins=L('#dfe3e2'),yel=L('#e2b53c'),blk=L('#33343a'),wire=L('#4a4f57'),m=new Merger(T),wm=new Merger(T),bg=new T.BoxGeometry(1,1,1),H=5.6,tops=[];
  ctx.poles.sort(function(a,b){return a.i-b.i;}).forEach(function(p){var a=Math.atan2(p.x/46/46,p.z/29/29),ca=Math.cos(a),sa=Math.sin(a);limb(T,m,[p.x,.4,p.z],[p.x,.6+H,p.z],.115,.075,pole);
   for(var s=0;s<4;s++)limb(T,m,[p.x,.85+s*.2,p.z],[p.x,1.05+s*.2,p.z],.122,.121,s%2?yel:blk);
   var at=[];[[H-.15,.75],[H-.75,.55]].forEach(function(q){m.add(bg,mx(T,p.x,.6+q[0],p.z,.09,.09,q[1]*2,0,a+Math.PI/2,0),dark,true);[-1,1].forEach(function(k){var x=p.x+sa*q[1]*.88*k,z=p.z+ca*q[1]*.88*k;limb(T,m,[x,.6+q[0]+.03,z],[x,.6+q[0]+.17,z],.035,.045,ins);at.push([x,.6+q[0]+.17,z]);});});
   if(p.i%4===0)limb(T,m,[p.x-sa*.3,.6+H-1.75,p.z-ca*.3],[p.x-sa*.3,.6+H-1.1,p.z-ca*.3],.17,.17,pole);tops.push({p:p,at:at});});
  tops.forEach(function(t,i){var n=tops[(i+1)%tops.length];if(tops.length<2||Math.hypot(n.p.x-t.p.x,n.p.z-t.p.z)>27)return;t.at.forEach(function(a,k){var b=n.at[k],prev=a;for(var s=1;s<=9;s++){var u=s/9,q=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-Math.sin(Math.PI*u)*.55,a[2]+(b[2]-a[2])*u];limb(T,wm,prev,q,.014,.014,wire);prev=q;}});});
  if(m.p.length){var o=new T.Mesh(m.build(),solid);o.castShadow=o.receiveShadow=true;group.add(o);}
  if(wm.p.length){wires=new T.Mesh(wm.build(),solid);wires.castShadow=true;group.add(wires);}
  var rk=new T.IcosahedronGeometry(1,1),rp=rk.attributes.position;for(var i=0;i<rp.count;i++){var x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),f=1+.16*Math.sin(x*5+y*3)+.10*Math.cos(z*7-y*4);rp.setXYZ(i,x*f,y*f,z*f);}var rg=new Merger(T).add(rk,new T.Matrix4(),null,true).build(),it=[],tones=['#4b4e57','#5b5d64','#3f424b','#6a6a6e'];
  ctx.walls.forEach(function(w,wi){var ca=Math.cos(w.a),sa=Math.sin(w.a);for(var r=0;r<4;r++)for(var c=0;c<9;c++){var k=wi*97+r*11+c,u=(c+.5+(r%2)*.5-.25)/9-.5,u2=u*w.L,j=(rng(k)-.5)*.06;it.push({m:mx(T,w.x+ca*u2+sa*j,.70+r*.215,w.z-sa*u2+ca*j,.21+rng(k+3)*.05,.135+rng(k+5)*.03,.20-r*.012,rng(k+7)*.5,w.a+rng(k+9)*.7,(rng(k+8)-.5)*.4),c:L(tones[k%4])});}});
  if(it.length)instances(rg,solid,it,true,true);
 })();

 /* ---------- static batching ---------- */
 var skipNames=/^V220_SUMMIT/;
 function blocked(o){return dynamic.has(o)||skipNames.test(o.name)||o===group;}
 var lampSpots=[],bushItems=[],fullFlowers=[],swap=new Map([[ctx.geo.petals,fk.petals],[ctx.geo.center,fk.center]]);
 function bake(root){
  var cells={},shared=new Map(),count=new Map(),list=[],b=new T.Vector3(),col=new T.Color();
  root.updateMatrixWorld(true);
  (function walk(o){
   if(!o.visible||blocked(o)||o.userData.v224Done)return;
   if(o.isInstancedMesh){if(!turfs.includes(o)&&o.layers.mask===1)list.push(o);}
   else if(o.isMesh&&o.layers.mask===1&&!turfs.includes(o)&&!Array.isArray(o.material))list.push(o);
   o.children.slice().forEach(walk);
  })(root);
  list.forEach(function(o){count.set(o.geometry,(count.get(o.geometry)||0)+1);});
  list.forEach(function(o){
   var ma=o.material,g=o.geometry;
   if(o.isInstancedMesh){
    if(g===ctx.geo.petals||g===ctx.geo.center||g.userData.v224==='center'||g===ctx.geo.dome){
     var im=new T.Matrix4(),items=[];for(var k=0;k<o.count;k++){o.getMatrixAt(k,im);if(o.instanceColor)col.fromArray(o.instanceColor.array,k*3);else col.set(0xffffff);var c=col.clone();
      if(g===ctx.geo.dome){var f=(c.r+c.g)*.5;bushItems.push({m:im.clone(),c:tint('#5f9a3c','#9cc24c',clamp(f*1.1-.2,0,1))});continue;}
      if(g!==ctx.geo.petals){if(!g.boundingSphere)g.computeBoundingSphere();ctx.geo.center.computeBoundingSphere();}items.push({m:im.clone().multiply(mx(T,0,0,0,1.25*(g===ctx.geo.petals?1:g.boundingSphere.radius/ctx.geo.center.boundingSphere.radius))),c:c});}
     if(items.length)instances(g===ctx.geo.petals?fk.petals:fk.center,solid2,items,false,true);
    }else{ // rocks, fences, stems
     if(!ma.isMeshStandardMaterial)return;
     var it2=[];for(k=0;k<o.count;k++){im=new T.Matrix4();o.getMatrixAt(k,im);if(o.instanceColor)col.fromArray(o.instanceColor.array,k*3);else col.set(0xffffff);c=col.clone().multiply(ma.color);c.setRGB(Math.pow(c.r,1.7),Math.pow(c.g,1.7),Math.pow(c.b,1.7));it2.push({m:im.clone(),c:c});}
     var sprout=g.type==='IcosahedronGeometry'&&o.count>300&&g!==ctx.geo.rock;if(sprout){instances(fk.sprout,solid2,it2.map(function(q){q.c=tint('#4f8f36','#86b84a',rng(q.m.elements[12]*3+q.m.elements[14]));return q;}),false,true);hide(o);return;}
     var big=g===ctx.geo.rock,src=big?ctx.geo.rockLow:g;
     var gg=new Merger(T).add(src,new T.Matrix4(),null,ma.flatShading||big).build();instances(gg,solid,it2,o.count<1200,true);
    }
    hide(o);return;
   }
   if(!ma||!ma.isMeshStandardMaterial||ma.map||ma.transparent||keep.has(ma)||ma.userData.v224)return;
   if(g===ctx.geo.dome){col.copy(ma.color);bushItems.push({m:o.matrixWorld.clone(),c:tint('#5f9a3c','#9cc24c',rng(o.id))});hide(o);return;}
   if(g.userData.v224==='flower'){var fc=g.attributes.color;col.fromBufferAttribute(fc,0).multiply(ma.color);fullFlowers.push({m:o.matrixWorld.clone().multiply(mx(T,0,0,0,1.2)),c:col.clone()});hide(o);return;}
   var tris=(g.index?g.index.count:g.attributes.position.count)/3;
   if(count.get(g)>=10&&tris>70&&g.attributes.color){if(!shared.has(g))shared.set(g,[]);shared.get(g).push({m:o.matrixWorld.clone(),c:new T.Color(1,1,1)});hide(o);return;}
   var glowing=ma.emissive&&ma.emissive.r>=ma.emissive.b&&ma.emissiveIntensity*(ma.emissive.r+ma.emissive.g+ma.emissive.b)>.02,kind=ctx.glass.has(ma)?'glass':glowing?'glow':ma.side===T.DoubleSide?'solid2':'solid';
   if(!g.boundingSphere)g.computeBoundingSphere();b.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
   var key=kind+'|'+cellKey(b.x,b.z);if(!cells[key])cells[key]=new Merger(T);if(glowing&&g.type==='SphereGeometry'&&b.y>1.6&&b.y<3.4)lampSpots.push(b.clone());
   col.copy(ma.color);cells[key].add(g,o.matrixWorld,ma.vertexColors&&!g.attributes.color?null:col,ma.flatShading,1.55);hide(o);
  });
  shared.forEach(function(items,g){var gg=new Merger(T).add(g,new T.Matrix4(),white,false,1.35).build();instances(gg,solid,items,false,true);});
  Object.keys(cells).forEach(function(k){var kind=k.split('|')[0],m=new T.Mesh(cells[k].build(),{solid:solid,solid2:solid2,glass:glass,glow:glow}[kind]);m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;m.userData.v224Batch=true;group.add(m);});
  if(bushItems.length){instances(kits.bush.leaf,leafMat,bushItems,true,true,leafDepth);instances(kits.bush.core,coreMat,bushItems,false,false);bushItems=[];}
  if(fullFlowers.length){instances(fk.full,solid2,fullFlowers,false,true);fullFlowers=[];}
 }
 /* moving actors: merge the meshes of each rigid part, keep the animated joints */
 function mergeRigid(root){var nodes=[];root.traverse(function(o){nodes.push(o);});nodes.forEach(function(n){var m=null;n.children.slice().forEach(function(o){var a=o.material;if(!o.isMesh||o.children.length||o.isInstancedMesh||!a||!a.isMeshStandardMaterial||a.map||a.transparent||a.vertexColors||keep.has(a))return;o.updateMatrix();if(!m)m=new Merger(T);m.add(o.geometry,o.matrix,a.color,a.flatShading,1.3);n.remove(o);});if(m){var q=new T.Mesh(m.build(),solid);q.castShadow=q.receiveShadow=true;n.add(q);}});}
 function shadeMoving(root,cast){root.traverse(function(o){if(!o.isMesh)return;(Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){if(m&&m.isMeshStandardMaterial&&!m.userData.v224)patch(m,'std'+(m.map?'m':''),{rim:.30});});o.castShadow=cast&&!(o.material.transparent);o.receiveShadow=false;});}
 ctx.npc.forEach(function(o){mergeRigid(o.g);shadeMoving(o.g,true);});
 ctx.birds.forEach(function(b){mergeRigid(b);b.traverse(function(o){o.castShadow=false;});});ctx.boats.forEach(function(b){mergeRigid(b);b.traverse(function(o){o.castShadow=false;});});
 shadeMoving(ctx.actor,true);

 /* mountains and summit cones share the painted turf instead of one flat green */
 var hillside=patch(new T.MeshStandardMaterial({color:0xffffff}),'hillside',{rim:.12,uniforms:gu,fHead:G,fColor:`
  vec2 hp=vWP.xz+vec2(vWP.y*.45,vWP.y*.3);vec3 hc=v4Grass(hp*1.15);float st=v4n(vec2(vWP.y*2.2+v4f(vWP.xz*.5)*2.,vWP.x*.3+vWP.z*.3));
  hc=mix(hc*vec3(.80,.90,.86),hc,smoothstep(.2,.8,v4f(hp*.6)));hc*=.90+.2*st;diffuseColor.rgb=hc*v4Cloud(vWP.xz);`});
 state.islands.forEach(function(it,ii){
  (it.mountains||[]).forEach(function(mt,mi){mt.meshes.forEach(function(o){o.updateWorldMatrix(true,false);var q=new T.Mesh(new Merger(T).add(o.geometry,o.matrixWorld,white,true).build(),hillside);q.castShadow=q.receiveShadow=true;group.add(q);hide(o);});
   for(var j=0;j<16;j++){var a=j*2.399963+mi,t=.08+.72*rng(j*3+mi*17+ii*5),rr=mt.r*(1-t)*.93,sz=.28+rng(j+mi*9+ii)*.42;bushItems.push({m:mx(T,mt.x+Math.cos(a)*rr,.58+mt.h*t+sz*.2,mt.z+Math.sin(a)*rr,sz*1.2,sz,sz*1.1,0,a,0),c:tint('#5f9a3c','#9cc24c',rng(j+41))});}});
  var sm=it.summit;if(sm&&global.SummitV220)for(var j=0;j<26;j++){var a=j*2.399963,rr=sm.top+(sm.r-sm.top)*(.12+.8*rng(j+ii*31)),x=sm.x+Math.cos(a)*rr,z=sm.z+Math.sin(a)*rr;if(sm.points.some(function(p){return Math.hypot(p.x-x,p.z-z)<.95;}))continue;var sz=.20+rng(j+ii*7)*.26;bushItems.push({m:mx(T,x,.60+global.SummitV220.heightAt(sm,x,z)+sz*.2,z,sz*1.2,sz,sz*1.1,0,a,0),c:tint('#5f9a3c','#9cc24c',rng(j+71))});}
 });
 scene.children.forEach(function(o){if(skipNames.test(o.name))o.children.forEach(function(q){if(q.isMesh&&q.geometry.type==='CylinderGeometry'&&q.geometry.parameters.radialSegments===64)q.material=hillside;});});
 bake(scene);
 // anything still individually drawn (signs, lamps, summit decks, game props) shares the same light response
 scene.traverse(function(o){if(o.isMesh&&o.layers.mask===1&&o.material&&o.material.isMeshStandardMaterial&&!o.material.userData.v224){patch(o.material,'std'+(o.material.map?'m':''),{rim:.15});o.castShadow=!o.material.transparent;o.receiveShadow=true;}});

 // lamps: soft pools of light and halos that only exist at night
 var poolMat=null,haloMat=null,lampFx=new T.Group();lampFx.visible=false;scene.add(lampFx);
 (function(){if(!lampSpots.length)return;var c=document.createElement('canvas');c.width=c.height=128;var x=c.getContext('2d'),g=x.createRadialGradient(64,64,2,64,64,63);g.addColorStop(0,'rgba(255,214,140,1)');g.addColorStop(.35,'rgba(255,190,105,.42)');g.addColorStop(1,'rgba(255,170,80,0)');x.fillStyle=g;x.fillRect(0,0,128,128);var t=new T.CanvasTexture(c);
  poolMat=new T.MeshBasicMaterial({map:t,transparent:true,opacity:.42,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});haloMat=new T.PointsMaterial({map:t,size:1.5,transparent:true,opacity:.75,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false});
  var pools=ctx.instanced(new T.PlaneGeometry(1,1),poolMat,lampSpots.length),pts=[];lampSpots.forEach(function(q,i){pools.setMatrixAt(i,mx(T,q.x,.66,q.z,6.2,6.2,1,-Math.PI/2,0,0));pts.push(q.x,q.y,q.z);});pools.frustumCulled=false;pools.renderOrder=5;lampFx.add(pools);
  var pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(pts,3));var halo=new T.Points(pg,haloMat);halo.renderOrder=6;halo.frustumCulled=false;lampFx.add(halo);})();
 var faces=[];ctx.npc.map(function(o){return o.g;}).concat(ctx.actor).forEach(function(r){r.traverse(function(o){if(o.isMesh&&o.material.isMeshBasicMaterial)faces.push(o.material);});});

 /* facades are painted artwork: keep the paint, let sun and shadow fall on it */
 function facade(o){var m=o.material;var n=new T.MeshStandardMaterial({map:m.map,transparent:true,alphaTest:.5,color:0xffffff,emissive:0xffffff,emissiveMap:m.map,emissiveIntensity:.42});patch(n,'facade',{rim:0});n.color.setScalar(.60);o.material=n;o.receiveShadow=true;facades.push(n);
  o.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map,alphaTest:.5});o.castShadow=true;}
 var facades=[];
 api.building=function(shell,face){shell.updateWorldMatrix(true,true);bake(shell);facade(face);occIsland=-1;shadowDirty=true;};

 flatUp(groundMat);
 /* ---------- wind-blown grass around the player ---------- */
 var gGeo=new T.InstancedBufferGeometry(),gp=[],gt=[],gi=[],gn=[];
 for(i=0;i<Q.blades;i++){var a=i*2.399963,rr=.10+.16*rng(i+2),bx=Math.cos(a)*rr,bz=Math.sin(a)*rr,ya=rng(i+5)*6.28,w=(Q.thin?1.35:1)*(.019+.010*rng(i+7)),h=.72+.5*rng(i+8),lx=Math.cos(a)*.13,lz=Math.sin(a)*.13,dx=Math.cos(ya)*w,dz=Math.sin(ya)*w,v0=gp.length/3;
  if(Q.thin){gp.push(bx-dx,0,bz-dz,bx+dx,0,bz+dz,bx+lx,h,bz+lz);gn.push(0,1,0,0,1,0,0,1,0);gi.push(v0,v0+1,v0+2);continue;}
  gp.push(bx-dx,0,bz-dz,bx+dx,0,bz+dz,bx-dx*.7+lx*.45,h*.55,bz-dz*.7+lz*.45,bx+dx*.7+lx*.45,h*.55,bz+dz*.7+lz*.45,bx+lx,h,bz+lz);for(var k=0;k<5;k++)gn.push(0,1,0);
  gi.push(v0,v0+1,v0+2,v0+1,v0+3,v0+2,v0+2,v0+3,v0+4);}
 var off=new Float32Array(Q.grass*3);for(i=0;i<Q.grass;i++){off[i*3]=rng(i*1.37+.3)*Q.patch;off[i*3+1]=rng(i*2.11+9.7)*Q.patch;off[i*3+2]=rng(i+400);}
 gGeo.setAttribute('position',new T.Float32BufferAttribute(gp,3));gGeo.setAttribute('normal',new T.Float32BufferAttribute(gn,3));gGeo.setAttribute('aOff',new T.InstancedBufferAttribute(off,3));gGeo.setIndex(gi);gGeo.instanceCount=Q.grass;
 var uPatch={value:new T.Vector2()},uActor={value:new T.Vector3()};
 var grassMat=patch(new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide}),'grass',{rim:0,
  uniforms:Object.assign({uOcc:{value:occ.texture},uOccBox:occBox,uPatch:uPatch,uActor:uActor},gu),
  vHead:G+'attribute vec3 aOff;uniform sampler2D uOcc;uniform vec4 uOccBox;uniform vec2 uPatch;uniform vec3 uActor;varying vec3 vGC;\n#define PATCH '+Q.patch.toFixed(1)+'\n',
  vBegin:`vec3 transformed;{
   vec2 c=uPatch+mod(aOff.xy-uPatch+PATCH*.5,PATCH)-PATCH*.5;
   vec2 ouv=(c-uOccBox.xy)/uOccBox.zw;float ok=0.;if(ouv.x>0.&&ouv.y>0.&&ouv.x<1.&&ouv.y<1.)ok=smoothstep(.55,.95,texture2D(uOcc,ouv).r);
   float rd=v4Road(c)+(v4n(c*1.7)-.5)*.34;float edge=1.-smoothstep(-.34,-.02,rd);
   float fade=1.-smoothstep(PATCH*.34,PATCH*.5,length(c-uPatch));
   float tall=.55+.75*v4f(c*.33);float s=ok*edge*fade*tall*(.125+.085*aOff.z);
   float an=aOff.z*6.283,ca=cos(an),sa=sin(an);vec3 q=position;q.xz=mat2(ca,-sa,sa,ca)*q.xz;
   float gust=v4n(c*.22+vec2(uTime*.55,uTime*.31)),wv=(gust-.35)*.42+sin(uTime*2.6+c.x*1.7+c.y)*.06;
   q.xz+=vec2(.8,.45)*wv*q.y*q.y;
   vec2 aw=c-uActor.xz;float al=length(aw);q.xz+=normalize(aw+.001)*(1.-smoothstep(.15,.75,al))*q.y*.8;q.y*=mix(.45,1.,smoothstep(.1,.7,al));
   float wide=ok*edge*fade>.02?1.25:0.;
   transformed=vec3(c.x+q.x*wide*.9,.597+q.y*s,c.y+q.z*wide*.9);
   vec3 g=v4Grass(c);vGC=mix(g*.80,g*1.22+vec3(.030,.034,.0),clamp(position.y,0.,1.))*v4Cloud(c);vGC=mix(vGC,vGC*vec3(1.18,1.04,.62),smoothstep(-1.1,-.2,rd)*.55);
  }`,
  fHead:'varying vec3 vGC;',fColor:'diffuseColor.rgb=vGC;'});
 flatUp(grassMat);
 var grass=new T.Mesh(gGeo,grassMat);grass.frustumCulled=false;grass.receiveShadow=true;grass.castShadow=false;grass.name='V224_grass';scene.add(grass);

 /* top-down coverage map: white = open turf, black = something stands there */
 var occCam=new T.OrthographicCamera(-1,1,1,-1,.01,3),mWhite=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,toneMapped:false,fog:false}),mBlack=new T.MeshBasicMaterial({color:0,side:T.DoubleSide,toneMapped:false,fog:false});
 function coverage(idx){
  var it=state.islands[idx],R=Math.max(it.rx,it.rz)*1.05,s=new T.Scene(),cc=[];occBox.value.set(it.x-R,it.z-R,2*R,2*R);
  occCam.left=R;occCam.right=-R;occCam.top=R;occCam.bottom=-R;/* texture u,v follow world +x,+z */occCam.position.set(it.x,1.0,it.z);occCam.up.set(0,0,1);occCam.lookAt(it.x,0,it.z);occCam.updateProjectionMatrix();occCam.updateMatrixWorld(true);
  function put(o,m){var q=new T.Mesh(o.geometry,m);q.matrixAutoUpdate=false;o.updateWorldMatrix(true,false);q.matrix.copy(o.matrixWorld);q.frustumCulled=false;s.add(q);}
  turfs.forEach(function(o){put(o,mWhite);});
  scene.traverse(function(o){if(!o.isMesh||o.isInstancedMesh||o===grass||turfs.includes(o)||o.layers.mask!==1||(o.material&&o.material.transparent&&o.material.isMeshBasicMaterial))return;for(var p=o;p;p=p.parent){if(!p.visible||p===ctx.actor||cc.includes(p)||(p.userData&&p.userData.v224Sky))return;if(ctx.npc.some(function(n){return n.g===p;}))return;}if(o===ctx.ground)return;put(o,mBlack);});
  var old=renderer.getRenderTarget(),cl=new T.Color(),al=renderer.getClearAlpha();renderer.getClearColor(cl);renderer.setClearColor(0,1);renderer.setRenderTarget(occ);renderer.clear();var au=renderer.shadowMap.enabled;renderer.shadowMap.enabled=false;renderer.render(s,occCam);renderer.shadowMap.enabled=au;renderer.setRenderTarget(old);renderer.setClearColor(cl,al);occIsland=idx;
 }

 /* ---------- sky, distant hills, sea ---------- */
 var hor=new T.Color('#dcedf0'),zen=new T.Color(),skyU={uHor:{value:new T.Color()},uZen:{value:new T.Color()},uTime:uTime,uNight:uNight,uSun:{value:SUN},uGrey:{value:0}};
 var sky=new T.Mesh(new T.SphereGeometry(760,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:skyU,vertexShader:'varying vec3 vd;void main(){vd=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:NOISE+`varying vec3 vd;uniform vec3 uHor,uZen,uSun;uniform float uTime,uNight,uGrey;
  void main(){vec3 d=normalize(vd);float y=max(0.,d.y);vec3 c=mix(uHor,uZen,pow(smoothstep(-.02,.62,y),.72));
   float s=max(0.,dot(d,uSun));c+=vec3(1.,.86,.55)*(pow(s,9.)*.10+pow(s,220.)*.8)*(1.-uNight)*(1.-uGrey);
   vec2 q=d.xz/(y+.16);float n=v4f(q*1.15+vec2(uTime*.006,0.))*.72+v4f(q*3.4-uTime*.004)*.28;
   float cl=smoothstep(.55-.16*uGrey,.70,n)*smoothstep(.02,.16,y)*(1.-smoothstep(.62,.95,y)*.5);
   float lit=smoothstep(.55,.82,v4f(q*1.15+uSun.xz*.10+vec2(uTime*.006,0.))+.12);
   vec3 cc=mix(vec3(1.),vec3(.74,.85,.93),lit*.55);cc=mix(cc,vec3(.10,.15,.28),uNight);c=mix(c,cc,cl*.78);
   float st=step(.9965,v4h(floor(d.xz/(abs(d.y)+.3)*170.)))*smoothstep(.1,.4,y);c+=st*uNight*.8*(1.-cl);
   gl_FragColor=vec4(c,1.);}`}));
 sky.frustumCulled=false;sky.renderOrder=-1000;sky.userData.v224Sky=true;scene.add(sky);
 var hillU={uHor:skyU.uHor,uNight:uNight};
 var hillMat=new T.ShaderMaterial({uniforms:hillU,vertexColors:true,fog:false,side:T.DoubleSide,vertexShader:'varying vec3 vc;varying float vh;void main(){vc=color;vh=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 vc;varying float vh;uniform vec3 uHor;uniform float uNight;void main(){vec3 c=mix(vc,uHor,clamp(.62-vh*.012,.18,.75));gl_FragColor=vec4(mix(c,uHor*.55,uNight*.7),1.);}'});
 (function(){var P=[],C=[],I=[],cols=['#8fb8b4','#7fae9f','#74a585'],n=220;
  for(var L=0;L<3;L++){var R=560-L*50,base=P.length/3,c=new T.Color(cols[L]).convertSRGBToLinear();for(var i=0;i<=n;i++){var a=i/n*6.28318,h=(10+22*Math.pow(.5+.5*Math.sin(a*3+L*2.1),2)*(.6+.4*Math.sin(a*7+L))+5*Math.sin(a*13+L*4)+2.2*Math.sin(a*41+L)+1.2*Math.sin(a*83))*(1.25-L*.22);h=Math.max(0,h-(L===2?9:2));P.push(Math.cos(a)*R,-1.2,Math.sin(a)*R,Math.cos(a)*R,h,Math.sin(a)*R);C.push(c.r,c.g,c.b,c.r,c.g,c.b);if(i<n){var b=base+i*2;I.push(b,b+1,b+2,b+1,b+3,b+2);}}}
  var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);var m=new T.Mesh(g,hillMat);m.position.set(40,0,-40);m.frustumCulled=false;m.renderOrder=-900;m.userData.v224Sky=true;scene.add(m);api.hills=m;})();
 var shores=state.islands.map(function(it,i){return 'd=min(d,v4Shore(p,vec2('+it.x.toFixed(2)+','+it.z.toFixed(2)+'),vec2('+(i?it.rx*1.04:54).toFixed(2)+','+(i?it.rz*1.04:35.3).toFixed(2)+')));';}).join('');
 var sea=new T.ShaderMaterial({uniforms:{uTime:uTime,uNight:uNight,uHor:skyU.uHor,uZen:skyU.uZen,uGrey:skyU.uGrey,uFar:{value:500}},vertexShader:'varying vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:NOISE+`varying vec3 wp;uniform float uTime,uNight,uGrey,uFar;uniform vec3 uHor,uZen;
  float v4Shore(vec2 p,vec2 c,vec2 s){vec2 q=(p-c)/s;float a=atan(q.y,q.x);return (length(q)-1.-.022*sin(a*5.)-.017*cos(a*9.))*min(s.x,s.y);}
  void main(){vec2 p=wp.xz;vec3 V=cameraPosition-wp;float D=length(V);V/=D;float d=999.;${shores}
   float near=exp(-D*.011);float t=uTime;
   float sw=v4f(p*.05+vec2(t*.03,-t*.02)),rp=v4n(vec2(p.x*.55+t*.35,p.y*1.5-t*.22)+sw*3.),r2=v4n(vec2(p.x*1.7-t*.4,p.y*3.6+t*.3));
   vec3 deep=${lin(T,'#2b86b4')},mid=${lin(T,'#46a9c6')},shal=${lin(T,'#8fdcd2')};
   vec3 c=mix(deep,mid,smoothstep(.25,.75,sw)*.8);c=mix(c,shal,exp(-max(d,0.)*.17)*.92);
   c*=1.+(rp-.5)*.22*near;
   float fr=pow(1.-clamp(V.y,0.,1.),4.);c=mix(c,mix(uHor,uZen,.35),fr*.62);
   float gl=smoothstep(.70,.86,rp*.62+r2*.42)*near;c=mix(c,vec3(1.),gl*.42*(1.-uGrey));
   float n=v4n(p*.8+t*.1);float f1=smoothstep(.16,.0,abs(d-.9-.35*sin(t*.7+n*3.)-n*.7)),f2=smoothstep(.10,.0,abs(d-3.0-.6*sin(t*.55+n*4.)-n*1.5))*.55*smoothstep(.35,.6,v4n(p*.5-t*.05));
   c=mix(c,vec3(1.,1.,.98),clamp(f1+f2+smoothstep(.55,.0,d)*.6,0.,1.)*.85);
   c=mix(c,c*vec3(.10,.16,.34),uNight);c=mix(c,uHor,smoothstep(uFar*.35,uFar,D)*.85);
   gl_FragColor=vec4(c,1.);}`});
 ctx.ground.material=sea;ctx.ground.scale.setScalar(1.75);
 // both custom shaders write display-ready colour after an explicit linear->sRGB step
 [sky.material,hillMat,sea].forEach(function(m){m.fragmentShader=m.fragmentShader.replace(/gl_FragColor=vec4\(([\s\S]*?),1\.\);\}$/,'gl_FragColor=vec4($1,1.);gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(1./2.2));}');});

 scene.fog=new T.Fog('#dcedf0',60,520);
 var ngt=false,wth=0,shadowDirty=true,frameNo=0;
 function env(night,weather){
  ngt=night;wth=weather;uNight.value=night?1:0;skyU.uGrey.value=weather===2?1:weather===1?.6:0;
  var h=night?'#33507a':weather===2?'#b9c8c9':weather===1?'#d0dce0':'#d9eef1',z=night?'#0c1a3a':weather===2?'#7f99a3':weather===1?'#8fb2c4':'#62b4dc';
  skyU.uHor.value.set(h).convertSRGBToLinear();skyU.uZen.value.set(z).convertSRGBToLinear();
  scene.fog.color.copy(skyU.uHor.value);scene.background=scene.fog.color.clone();renderer.setClearColor(scene.fog.color,1);
  if(night){sun.color.setRGB(.50,.64,1.);sun.intensity=.42;ctx.hemi.color.setRGB(.30,.42,.85);ctx.hemi.groundColor.setRGB(.16,.20,.34);ctx.hemi.intensity=.42;ctx.ambience.color.setRGB(.5,.6,1.);ctx.ambience.intensity=.07;}
  else{sun.color.setRGB(1.,.885,.68);sun.intensity=weather===2?.48:weather===1?.74:.98;ctx.hemi.color.setRGB(.52,.68,1.);ctx.hemi.groundColor.setRGB(.56,.47,.42);ctx.hemi.intensity=weather?.66:.50;ctx.ambience.color.setRGB(.92,.80,.92);ctx.ambience.intensity=.14;}
  renderer.toneMappingExposure=1;
  glass.emissiveIntensity=night?.85:0;glow.emissiveIntensity=night?1.1:.10;
  facades.forEach(function(m){m.emissiveIntensity=night?.50:.42;});lampFx.visible=night;faces.forEach(function(m){if(night)m.color.setRGB(.42,.46,.66);else m.color.setRGB(1,1,1);});
  shadowDirty=true;
 }
 api.env=env;

 var fwd=new T.Vector3(),ctr=new T.Vector3(),X=new T.Vector3(),Y=new T.Vector3(),up=new T.Vector3(0,1,0);
 function shadowFit(h,cx,cz){
  if(h!==half){half=h;var c=sun.shadow.camera;c.left=c.bottom=-h;c.right=c.top=h;c.updateProjectionMatrix();sun.shadow.normalBias=.02+h*.0011;shadowDirty=true;}
  // snap to shadow texels so edges do not shimmer while walking
  X.crossVectors(up,SUN).normalize();Y.crossVectors(SUN,X);var s=2*h/Q.shadow,a=Math.round((cx*X.x+cz*X.z)/s)*s,b=Math.round((cx*Y.x+cz*Y.z)/s)*s;ctr.set(cx,0,cz);var a0=cx*X.x+cz*X.z,b0=cx*Y.x+cz*Y.z;ctr.addScaledVector(X,a-a0).addScaledVector(Y,b-b0);
  sun.target.position.copy(ctr);sun.position.copy(ctr).addScaledVector(SUN,95);sun.target.updateMatrixWorld();sun.updateMatrixWorld();
 }
 api.seeThrough=true;
 api.frame=function(cam,mode,time){
  frameNo++;uTime.value=time;var ov=mode==='overview',a=ctx.actor.position,sail=!!state.sailing;
  sky.position.copy(cam.position);
  if(cam.far!==1500||cam.near!==(ov?1:.2)){cam.far=1500;cam.near=ov?1:.2;cam.updateProjectionMatrix();}
  cam.getWorldDirection(fwd);fwd.y=0;if(fwd.lengthSq()>1e-6)fwd.normalize();
  var h=cam.position.y,k=clamp((h-14)/60,0,1);
  scene.fog.near=55+k*170;scene.fog.far=430+k*650;sea.uniforms.uFar.value=520+k*560;
  var it=state.islands[state.active];
  if(ov||h>26)shadowFit(ov?Math.min(66,Math.max(it.rx,it.rz)*1.12):50,ov?it.x:a.x+fwd.x*12,ov?it.z:a.z+fwd.z*12);
  else shadowFit(Q.name==='low'?24:32,(mode!=='walk'?cam.position.x:a.x)+fwd.x*15,(mode!=='walk'?cam.position.z:a.z)+fwd.z*15);
  uCam.value.copy(cam.position);uFocus.value.set(a.x,a.y+.9,a.z);uSee.value=mode==='walk'&&!sail?1:0;
  uActor.value.copy(a);if(!ctx.actor.visible)uActor.value.set(1e4,0,1e4);
  if(wires)wires.visible=mode==='walk'||ov; // keep lab close-ups free of cables
  grass.visible=!ov&&h<24&&!sail&&api.level<3;
  if(grass.visible){var fx=mode!=='walk'?cam.position.x+fwd.x*8:a.x+fwd.x*Q.patch*.24,fz=mode!=='walk'?cam.position.z+fwd.z*8:a.z+fwd.z*Q.patch*.24;uPatch.value.set(fx,fz);if(occIsland!==state.active)coverage(state.active);}
  if(shadowDirty||!(frameNo%(ov?6:Q.shadowEvery+(api.level>1?1:0)))){renderer.shadowMap.needsUpdate=true;shadowDirty=false;}
   renderer.setClearColor(scene.fog.color,1);renderer.render(scene,cam);
 };
 /* called when the frame rate stays low after resolution scaling bottomed out */
 api.degrade=function(){if(Q.locked||api.level>=3)return false;api.level++;if(api.level===1)gGeo.instanceCount=Math.round(Q.grass*.5);console.info('[V224] graphics level lowered to',api.level);return true;};
 api.restore=function(){occIsland=-1;shadowDirty=true;road.needsUpdate=true;tex.needsUpdate=true;};
 api.debugOcc=function(){var n=Q.occ,b=new Uint8Array(n*n*4);renderer.readRenderTargetPixels(occ,0,0,n,n,b);return {n:n,b:Array.from(b).filter(function(_,i){return i%4===0;})};};
 api.info=function(){return {tier:Q.name,level:api.level,grass:gGeo.instanceCount,batches:group.children.length,trees:ctx.trees.length,shadow:Q.shadow};};
 env(ctx.night(),0);
 return api;
}
global.VillageGfxV224={tier:tier,install:install};
})(window);
