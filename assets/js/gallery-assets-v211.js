/* Optional local GLB/PBR adapter. No downloads unless explicitly configured. */
(function(){'use strict';
const settings=window.CoinGalleryAssetConfig||{halls:[{},{},{},{}]};
function dispose(root){const g=new Set(),m=new Set(),t=new Set();root?.traverse(o=>{if(o.geometry)g.add(o.geometry);for(const a of [].concat(o.material||[])){m.add(a);for(const v of Object.values(a))if(v?.isTexture)t.add(v);}});t.forEach(x=>x.dispose());m.forEach(x=>x.dispose());g.forEach(x=>x.dispose());}
function attach({T,index,guide,sign,pick,materials,active}){
 const cfg=settings.halls?.[index]||{};let phase=0,mixer=null,idle=null,wave=null,waving=false,model=null;const fallback=guide.children.filter(o=>o!==sign);
 const errors=[];function report(e){errors.push(String(e?.message||e));console.warn('[gallery assets]',e);}
 const jobs=[];
 if(cfg.guide?.url)jobs.push((async()=>{try{
 const Loader=T.GLTFLoader||window.GLTFLoader;if(!Loader&&!window.CoinLocalGLB)throw Error('Matching GLTFLoader is not installed');
 const gltf=cfg.guide.local&&window.CoinLocalGLB?await window.CoinLocalGLB.load(cfg.guide.url,T):await new Promise((ok,fail)=>new Loader().load(cfg.guide.url,ok,undefined,fail));const obj=gltf.scene;if(!active()){dispose(obj);return;}
 try{const bounds=new T.Box3().setFromObject(obj),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());if(!Number.isFinite(size.y)||size.y<.001)throw Error('Invalid guide bounds');const scale=1.76/size.y;obj.scale.multiplyScalar(scale);obj.position.x-=center.x*scale;obj.position.z-=center.z*scale;obj.position.y-=bounds.min.y*scale;const wrapper=new T.Group();wrapper.rotation.y=Number(cfg.guide.yaw)||0;wrapper.add(obj);
 let nextMixer=null,nextIdle=null,nextWave=null;if(T.AnimationMixer&&gltf.animations?.length){nextMixer=new T.AnimationMixer(obj);const find=name=>gltf.animations.find(c=>c.name===name);const a=find(cfg.guide.idle),b=find(cfg.guide.wave);if(a){nextIdle=nextMixer.clipAction(a);nextIdle.play();}if(b){nextWave=nextMixer.clipAction(b);nextWave.setLoop(T.LoopOnce,1);nextWave.clampWhenFinished=true;}}
 guide.add(wrapper);model=obj;mixer=nextMixer;idle=nextIdle;wave=nextWave;fallback.forEach(o=>o.visible=false);pick.splice(0,pick.length);obj.traverse(o=>{if(o.geometry){o.userData.guide=true;pick.push(o);}});if(sign.geometry)pick.push(sign);
 }catch(e){dispose(obj);throw e;}
 }catch(e){report(e);}})());
 for(const [slot,paths] of Object.entries(cfg.materials||{})){const mat=materials[slot];if(!mat||!paths)continue;jobs.push((async()=>{const loaded={};try{
 const keys=['map','normalMap','roughnessMap','metalnessMap'];for(const key of keys){if(!paths[key])continue;const tex=await new Promise((ok,fail)=>new T.TextureLoader().load(paths[key],ok,undefined,fail));loaded[key]=tex;if(!active())throw Error('Gallery closed');tex.encoding=key==='map'?T.sRGBEncoding:T.LinearEncoding;if(T.RepeatWrapping!==undefined){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(paths.repeat||1,paths.repeat||1);}}
 if(!active())throw Error('Gallery closed');for(const [k,v] of Object.entries(loaded)){const old=mat[k];mat[k]=v;if(old)retired.add(old);}if(loaded.map)mat.color.set(0xffffff);if(Number.isFinite(paths.roughness))mat.roughness=Math.max(0,Math.min(1,paths.roughness));if(Number.isFinite(paths.metalness))mat.metalness=Math.max(0,Math.min(1,paths.metalness));mat.needsUpdate=true;
 }catch(e){Object.values(loaded).forEach(t=>t.dispose());if(active())report(e);}})());}
 const retired=new Set();return {ready:Promise.all(jobs),errors,update(dt,greet,reduced){if(model?.userData?.waveArm){const a=model.userData.waveArm;phase+=dt;const goal=greet&&!reduced?2.1+Math.sin(phase*9)*.22:0;a.rotation.z+=(goal-a.rotation.z)*Math.min(1,dt*9);}if(!mixer)return;if(greet&&!waving&&!reduced&&wave){idle?.fadeOut(.15);wave.reset().fadeIn(.15).play();}if(!greet&&waving&&wave){wave.fadeOut(.15);idle?.reset().fadeIn(.15).play();}waving=greet;mixer.update(reduced?0:dt);},close(){mixer?.stopAllAction();if(model)mixer?.uncacheRoot(model);retired.forEach(t=>t.dispose());}};
}
window.CoinGalleryAssets={attach};})();
