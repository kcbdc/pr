const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../assets/js/village-3d.js'),'utf8');
const start=src.indexOf('// COIN LAND: a dedicated sixth island');const end=src.indexOf('// COIN LAND interaction panel',start);assert(start>=0&&end>start);
class Obj{constructor(){this.children=[];this.position={set(){}};this.rotation={};this.scale={set(){}};}add(o){this.children.push(o);}}
const T={Group:Obj,Mesh:Obj};for(const type of ['BoxGeometry','CylinderGeometry','SphereGeometry','TorusGeometry','ConeGeometry','RingGeometry','CircleGeometry','MeshStandardMaterial'])T[type]=class{};
const islands=Array.from({length:6},()=>({x:0,z:0,props:[]})),state={islands},scene=new Obj();
const add=(g)=>{const o=new Obj();g.add(o);return o;};
const ctx={T,state,scene,M:()=>({}),box:add,cyl:add,sphere:add,add,Math};
vm.runInNewContext(src.slice(start,end),ctx);assert.equal(state.exhibits.length,4);assert.equal(state.coinLandRides.length,12);assert.equal(islands[5].props.length,16);assert.equal(scene.children[0].children.length,19);console.log('Actual Coin Land construction block: 4 exhibits, 12 rides, 16 collision entries; passed (mock geometry).');
