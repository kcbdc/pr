/* V221: exact-endpoint A* with collision checked edges and binary heap. */
(function(g){'use strict';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function route(start,goal,allowed,segment,step=.65,limit=26000){
 if(!allowed(start.x,start.z)||!allowed(goal.x,goal.z))return [];
 if(segment(start.x,start.z,goal.x,goal.z))return [goal];
 const heap=[],best=new Map(),cells=new Map(),dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 const key=(i,j)=>i+','+j,point=(i,j)=>({x:i*step,z:j*step});
 function push(n){let i=heap.length;heap.push(n);while(i){let p=(i-1)>>1;if(heap[p].f<=n.f)break;heap[i]=heap[p];i=p;}heap[i]=n;}
 function pop(){const r=heap[0],n=heap.pop();if(heap.length){let i=0;while(2*i+1<heap.length){let j=2*i+1;if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;if(heap[j].f>=n.f)break;heap[i]=heap[j];i=j;}heap[i]=n;}return r;}
 function open(i,j,cost,parent){const k=key(i,j);if(cost>=(best.get(k)??Infinity)-1e-9)return;const p=point(i,j);best.set(k,cost);push({i,j,p,cost,f:cost+dist(p,goal),parent});}
 function free(i,j){const k=key(i,j);if(!cells.has(k)){const p=point(i,j);cells.set(k,allowed(p.x,p.z));}return cells.get(k);}
 const si=Math.round(start.x/step),sj=Math.round(start.z/step);
 for(let i=si-2;i<=si+2;i++)for(let j=sj-2;j<=sj+2;j++){const p=point(i,j);if(free(i,j)&&segment(start.x,start.z,p.x,p.z))open(i,j,dist(start,p),null);}
 let expanded=0;
 while(heap.length&&expanded<limit){const n=pop();if(n.cost!==best.get(key(n.i,n.j)))continue;expanded++;
  if(dist(n.p,goal)<=step*3&&segment(n.p.x,n.p.z,goal.x,goal.z)){
   const raw=[goal];let q=n;while(q){raw.push(q.p);q=q.parent;}raw.reverse();const out=[];let cur=start,k=0;
   while(k<raw.length){let far=raw.length-1;while(far>=k&&!segment(cur.x,cur.z,raw[far].x,raw[far].z))far--;if(far<k)return [];cur=raw[far];if(!out.length||dist(out[out.length-1],cur)>1e-8)out.push(cur);k=far+1;}return out;
  }
  for(const [di,dj] of dirs){const i=n.i+di,j=n.j+dj,k=key(i,j),cost=n.cost+step*Math.hypot(di,dj);if(cost>=(best.get(k)??Infinity)-1e-9||!free(i,j))continue;const p=point(i,j);if(segment(n.p.x,n.p.z,p.x,p.z))open(i,j,cost,n);}
 }return [];
}
function corridor(x,z,r=0){const dx=x-32,dz=z-20,c=Math.cos(.65),s=Math.sin(.65),u=dx*c-dz*s,v=dx*s+dz*c;return Math.abs(u)<3.0+r&&v>-13-r&&v<17+r;}
function footprint(o,x,z,pad=.17){const dx=x-o.x,dz=z-o.z;if(o.r)return Math.hypot(dx,dz)<o.r+pad;const a=o.a||0;return Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<(o.w||0)+pad&&Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<(o.d||0)+pad;}
function index(props){const cells=new Map(),s=3;for(const o of props){const r=o.r||Math.hypot(o.w||0,o.d||0),e=r+.3;for(let i=Math.floor((o.x-e)/s);i<=Math.floor((o.x+e)/s);i++)for(let j=Math.floor((o.z-e)/s);j<=Math.floor((o.z+e)/s);j++){const k=i+','+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(o);}}return (x,z)=> (cells.get(Math.floor(x/s)+','+Math.floor(z/s))||[]).some(o=>footprint(o,x,z));}
g.V221Navigation={route,corridor,footprint,index,dist};if(typeof module!=='undefined')module.exports=g.V221Navigation;
})(typeof window!=='undefined'?window:globalThis);
