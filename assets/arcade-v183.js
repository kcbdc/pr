/* V177–183: offline procedural sprite atlas and themed gameplay renderer. */
const Arcade183=(()=>{
 const frames=8,cell=96,types=['🐰','☕','🐴','🎢','🛶','⛵','🚢','🛸','🚗','🚙','🚓','🪙','💎','💣','💰','⏰','🚧','🛡️','🪨','👾','🦠','⭐','🔍','☁️','⚫','🏴‍☠️','🔥','✨','👑','⏫'];
 const atlas=document.createElement('canvas');atlas.width=cell*frames;atlas.height=cell*types.length;const c=atlas.getContext('2d');
 const ellipse=(x,y,a,b,col)=>{c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=col;c.fill()};
 const box=(x,y,w,h,r,col)=>{c.fillStyle=col;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fill()};
 const poly=(pts,col)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill()};
 function metal(x,y,w,h,a,b){let g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,a);g.addColorStop(.42,'#fff0be');g.addColorStop(.7,b);g.addColorStop(1,a);return g}
 function sprite(type,k){const q=Math.sin(k*Math.PI/4),r=Math.cos(k*Math.PI/4),gold=metal(12,12,72,70,'#a96b1c','#e3a439');ellipse(48,82,28,5,'#0003');
 switch(type){case '🐰':c.save();c.translate(0,q*3);ellipse(30,23,9,21,'#fff5e7');ellipse(58,23,9,21,'#fff5e7');ellipse(30,22,4,14,'#efa4ad');ellipse(58,22,4,14,'#efa4ad');ellipse(48,63,22,24,'#c9eaff');ellipse(48,43,27,23,'#fff5e7');ellipse(37,41,4,6,'#273c56');ellipse(59,41,4,6,'#273c56');ellipse(48,50,4,3,'#df8797');ellipse(30+q*6,78,13,7,'#fff5e7');ellipse(66-q*6,78,13,7,'#fff5e7');ellipse(48,69,8,8,gold);c.restore();break;
 case '🪙':{const w=12+24*Math.abs(r);ellipse(48,47,w+3,36,'#875318');ellipse(48,45,w,35,gold);ellipse(48,45,w*.76,27,'#f7c65b');c.fillStyle='#9b621d';c.font='bold '+Math.min(32,w)+'px sans-serif';c.textAlign='center';c.fillText('₩',48,54);break}
 case '☕':box(12,26,72,54,14,'#a35f25');box(15,24,66,48,12,gold);ellipse(48,24,34,13,'#fff0b6');ellipse(48,24,27,8,'#5c3a28');ellipse(48,50,11,11,'#fff1a8');break;
 case '🐴':ellipse(46,52,29,15,'#e8bb83');box(57,21,15,38,7,'#e8bb83');ellipse(69,22,15,10,'#f8d9a8');ellipse(70,18,3,3,'#302b35');for(let i=0;i<4;i++)box(24+i*12,58,7,23+(i%2?q:-q)*5,3,'#ac7144');box(33,37,26,13,5,'#d44a65');break;
 case '🚗':case '🚙':case '🚓':case '🎢':{const a=type==='🚗'?'#ee555e':type==='🚙'?'#41b7e5':type==='🚓'?'#e6eafb':'#e6ac3c';box(15,16,66,65,18,'#263449');box(19,13,58,66,17,a);box(27,23,42,23,8,'#a7e6fa');box(28,49,40,18,7,'#304b66');box(22,15,13,7,3,'#fff7c4');box(61,15,13,7,3,'#fff7c4');if(type==='🚓')box(35,45,26,6,3,k%2?'#f04b5a':'#5a91ff');break}
 case '🛸':ellipse(48,58,37,16,'#405d84');ellipse(48,50,37,16,metal(10,30,75,45,'#6885b5','#819fc8'));ellipse(48,37,19,19,'#86e3ec');ellipse(43,30,7,5,'#d6ffff');for(let i=0;i<5;i++)ellipse(20+i*14,58,4,3,(i+k)%3?'#ffe29a':'#fff');break;
 case '🛶':case '⛵':case '🚢':poly([[8,49],[88,49],[74,72],[25,72]],'#8a532e');poly([[13,45],[83,45],[73,63],[25,63]],gold);if(type!=='🛶'){box(46,12,4,40,2,'#704c31');poly([[50,14],[77,43],[50,43]],'#fff0c5');poly([[43,16],[20,43],[43,43]],'#f6f4e8')}else{box(45+q*13,29,6,42,3,'#d9c09a')}break;
 case '💎':poly([[48,12],[82,35],[48,82],[14,35]],'#41c8e8');poly([[48,12],[63,35],[48,82],[33,35]],'#c5fbff');poly([[14,35],[48,35],[48,82]],'#2598c7');break;
 case '👾':case '🦠':ellipse(48,48,28,26,type==='👾'?'#aa79de':'#69ba85');for(let i=0;i<5;i++)ellipse(24+i*12,73+q*(i%2?3:-3),6,9,'#79bba0');ellipse(36,42,7,9,'#f8ffff');ellipse(60,42,7,9,'#f8ffff');ellipse(36,43,3,5,'#23354e');ellipse(60,43,3,5,'#23354e');break;
 case '⚫':ellipse(48,48,23,23,metal(24,24,48,48,'#253346','#647488'));break;
 default:c.font='60px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(type,48,47+q*2);break;
 }}
 types.forEach((t,i)=>{for(let k=0;k<frames;k++){c.save();c.translate(k*cell,i*cell);sprite(t,k);c.restore()}});
 const themes=['#7dd9ff','#f5b86a','#b986e7','#82b6e5','#253c55','#688be6','#719ac5','#ce99e1','#3abfc1','#4387ba','#453675','#6454a7'];
 function scene(x,i,t){x.save();x.globalAlpha=.17;const a=themes[i]||themes[0];x.fillStyle=a;for(let n=0;n<7;n++){let xx=n*65-40,yy=110+Math.sin(n*2+i)*38; x.beginPath();x.moveTo(xx,480);x.lineTo(xx,yy+40);x.lineTo(xx+29,yy);x.lineTo(xx+58,yy+40);x.lineTo(xx+58,480);x.fill();}x.globalAlpha=.22;x.strokeStyle='#fff';x.lineWidth=1;for(let n=0;n<12;n++){let yy=(n*45+t*12)%480;x.beginPath();x.moveTo(0,yy);x.lineTo(360,yy);x.stroke()}x.restore()}
 function draw(x,e,px,py,s,r,t){const i=types.indexOf(e);if(i<0)return false;const k=Math.floor(t*12)%frames;x.save();x.translate(px,py);x.rotate(r);x.drawImage(atlas,k*cell,i*cell,cell,cell,-s*.65,-s*.65,s*1.3,s*1.3);x.restore();return true}
 return {draw,scene,atlas,types,frames};
})();
