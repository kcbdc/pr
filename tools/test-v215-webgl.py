from pathlib import Path
import base64,json,struct
from PIL import Image
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
assets=root/'assets/gallery-v215'
# Actual WebGL draw of the bundled GLB geometry through the same decoder, with a minimal test harness rather than Three.js.
shim='''class Group{constructor(){this.children=[];this.userData={};this.position={v:[0,0,0],set(...v){this.v=v}};this.rotation={z:0}}add(o){this.children.push(o)}traverse(fn){fn(this);this.children.forEach(o=>o.traverse(fn))}}class Mesh extends Group{constructor(g,m){super();this.geometry=g;this.material=m}}class BufferGeometry{setAttribute(n,a){this[n]=a}setIndex(a){this.index=a}computeVertexNormals(){}dispose(){}}class BufferAttribute{constructor(array,n){this.array=array;this.itemSize=n}}class Color{setRGB(...c){this.c=c;return this}convertSRGBToLinear(){return this}}class MeshStandardMaterial{constructor(a){Object.assign(this,a)}dispose(){}}window.T={Group,Mesh,BufferGeometry,BufferAttribute,Color,MeshStandardMaterial};'''
shader='''(data)=>{const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));const {scene}=CoinLocalGLB.parse(bytes.buffer,T);const canvas=document.querySelector('canvas');const gl=canvas.getContext('webgl',{preserveDrawingBuffer:true});if(!gl)throw Error('No real WebGL context');const v=gl.createShader(gl.VERTEX_SHADER);gl.shaderSource(v,'attribute vec3 p; uniform vec3 offset; void main(){vec3 q=p+offset; gl_Position=vec4(q.x*1.02,(q.y-.88)*1.02,-q.z,1.); }');gl.compileShader(v);const f=gl.createShader(gl.FRAGMENT_SHADER);gl.shaderSource(f,'precision mediump float; uniform vec3 color; void main(){gl_FragColor=vec4(color,1.);}');gl.compileShader(f);const prog=gl.createProgram();gl.attachShader(prog,v);gl.attachShader(prog,f);gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.92,.92,.92,1);gl.enable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);let count=0;function draw(o,offset){const p=o.position.v;offset=offset.map((v,i)=>v+p[i]);if(o.geometry){const g=o.geometry,b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,g.position.array,gl.STATIC_DRAW);let loc=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);const idx=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,g.index.array,gl.STATIC_DRAW);gl.uniform3fv(gl.getUniformLocation(prog,'offset'),offset);gl.uniform3fv(gl.getUniformLocation(prog,'color'),o.material.color.c);gl.drawElements(gl.TRIANGLES,g.index.array.length,gl.UNSIGNED_SHORT,0);count++;gl.deleteBuffer(b);gl.deleteBuffer(idx);}o.children.forEach(c=>draw(c,offset))}draw(scene,[0,0,0]);const pix=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pix);let changed=0;for(let i=0;i<pix.length;i+=4)if(Math.abs(pix[i]-235)>8||Math.abs(pix[i+1]-235)>8||Math.abs(pix[i+2]-235)>8)changed++;return {count,changed,error:gl.getError(),renderer:gl.getParameter(gl.RENDERER),arm:scene.userData.waveArm.children.length}}'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl'])
 page=b.new_page();page.set_content('<canvas width="384" height="384"></canvas>');page.add_script_tag(content=shim);page.add_script_tag(content=(root/'assets/js/gallery-local-glb-v215.js').read_text())
 available=page.evaluate("!!document.querySelector('canvas').getContext('webgl')")
 for f in sorted(assets.glob('*.glb')):
  data=f.read_bytes();assert data[:4]==b'glTF';j=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]]);assert len(j['meshes'])==48
  encoded=base64.b64encode(data).decode()
  r=page.evaluate("data=>{const a=Uint8Array.from(atob(data),c=>c.charCodeAt(0));const root=CoinLocalGLB.parse(a.buffer,T).scene;let count=0;root.traverse(o=>{if(o.geometry){count++;if(!o.geometry.position.array.every(Number.isFinite))throw Error('nonfinite positions');if(o.geometry.index.array.some(i=>i>=o.geometry.position.array.length/3))throw Error('invalid indices')}});return [count,root.userData.waveArm.children.length]}",encoded);assert r==[48,6],r;print(f.name,'decoded',r)
  if available:
   r=page.evaluate(shader,encoded);assert r['count']==48 and r['changed']>10000 and r['error']==0 and r['arm']==6,r;print('WebGL draw',r)
 b.close()
for f in assets.glob('*.jpg'):
 with Image.open(f) as im:assert im.size==(1024,1024);im.verify()
assert len(list(assets.glob('*.jpg')))==12
print('12 texture maps validated')
print('WebGL geometry draw passed; not full gallery' if available else 'BLOCKED: browser cannot create WebGL context; no render quality verification')
