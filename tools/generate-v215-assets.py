import numpy as np, trimesh as tr
from PIL import Image, ImageColor
from pathlib import Path
p=Path(__file__).resolve().parents[1]/'assets/gallery-v215';p.mkdir(parents=True,exist_ok=True)
# Authored rounded robot guide, connected by overlapping joint shells, +Y up and +Z front.
for i,(name,col) in enumerate(zip(['heritage','mint','finance','ai'],['#966239','#28738d','#4b5b9d','#398268'])):
 s=tr.Scene(); colors={'coat':col,'ivory':'#f5e9d4','navy':'#233847','gold':'#c99b53','face':'#e9bfa1','dark':'#243b4a','white':'#fff8e8'}
 def ell(name,pos,scale,color):
  m=tr.creation.icosphere(subdivisions=2);m.apply_scale(scale);m.apply_translation(pos);m.visual=tr.visual.TextureVisuals(material=tr.visual.material.PBRMaterial(baseColorFactor=ImageColor.getrgb(colors.get(color,color))+(255,),metallicFactor=.12 if color=='gold' else .02,roughnessFactor=.45));s.add_geometry(m,node_name=name,geom_name=name)
 ell('torso',(0,.88,0),(.30,.37,.19),'coat');ell('pelvis',(0,.65,0),(.245,.17,.17),'coat');ell('neck',(0,1.19,0),(.105,.16,.11),'face');ell('head',(0,1.44,.025),(.30,.31,.255),'face');ell('hair',(0,1.58,-.055),(.302,.185,.24),'navy');ell('fringe',(0,1.62,.125),(.27,.09,.15),'navy');ell('nose',(0,1.43,.269),(.037,.038,.039),'face')
 for side in [-1,1]:
  tag='L' if side<0 else 'R';x=side
  ell('ear'+tag,(x*.285,1.44,.014),(.065,.085,.06),'face');ell('eye'+tag,(x*.104,1.49,.251),(.068,.055,.025),'white');ell('pupil'+tag,(x*.104,1.49,.274),(.033,.039,.017),'dark');ell('glint'+tag,(x*.104-.009,1.505,.287),(.010,.012,.005),'white');ell('brow'+tag,(x*.107,1.565,.24),(.071,.013,.017),'navy')
  ell('leg'+tag,(x*.135,.38,0),(.118,.30,.13),'navy');ell('shoe'+tag,(x*.135,.105,.052),(.135,.105,.205),'navy');ell('arm'+tag+'shoulder',(x*.265,1.015,0),(.117,.15,.126),'coat');ell('arm'+tag+'upper',(x*.33,.88,0),(.105,.19,.108),'coat');ell('arm'+tag+'elbow',(x*.36,.735,.015),(.101,.11,.101),'coat');ell('arm'+tag+'lower',(x*.37,.63,.025),(.092,.16,.09),'coat');ell('arm'+tag+'cuff',(x*.37,.53,.027),(.094,.058,.092),'ivory');ell('arm'+tag+'hand',(x*.37,.47,.037),(.081,.105,.078),'face')
 # smile made of small overlapping rounded segments
 for j,t in enumerate(np.linspace(-1,1,9)):ell('smile'+str(j),(t*.062,1.353+.029*t*t,.255),(.012,.009,.009),'#9b5447')
 ell('shirt',(0,1.065,.158),(.145,.125,.055),'ivory');ell('tie',(0,1.025,.209),(.038,.097,.022),'gold');ell('badge',(.16,.94,.165),(.057,.057,.025),'gold')
 for j in range(3):ell('button'+str(j),(0,.90-j*.09,.187),(.019,.019,.015),'gold')
 (p/(name+'.glb')).write_bytes(s.export(file_type='glb'))
# Own procedural PBR maps, not scans; periodic grain and relief.
N=1024;rng=np.random.default_rng(215);y,x=np.mgrid[0:N,0:N]/N
for name,base in [('walnut',(126,83,49)),('stone',(183,172,151)),('oak',(172,124,76)),('metal',(157,168,172))]:
 noise=rng.normal(0,1,(N,N));fine=np.sin(2*np.pi*(x*5+np.sin(y*2*np.pi)*.2));grain=np.sin(2*np.pi*(x*85+np.sin(y*2*np.pi)*.45+fine*.18));
 if name in ['walnut','oak']:h=.5+.12*fine+.07*grain+.018*noise;h-=.12*(np.mod(x*4,1)<.009)
 elif name=='stone':h=.5+.07*np.sin(2*np.pi*(x*3+y*2)+np.sin(y*2*np.pi)*2)+.025*noise
 else:h=.5+.025*np.sin(2*np.pi*y*170)+.008*noise
 rgb=np.clip(np.array(base)[None,None,:]*(.72+.56*h[:,:,None]),0,255).astype('uint8');Image.fromarray(rgb).save(p/(name+'-color.jpg'),quality=91)
 dx=(np.roll(h,-1,1)-np.roll(h,1,1))*3;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*3;v=np.stack([-dx,dy,np.ones_like(h)],-1);v/=np.linalg.norm(v,axis=-1,keepdims=True);Image.fromarray(((v*.5+.5)*255).astype('uint8')).save(p/(name+'-normal.jpg'),quality=90)
 rough=np.clip((.37 if name=='metal' else .72)+(h-.5)*.4,.1,.95);Image.fromarray(np.repeat((rough*255).astype('uint8')[:,:,None],3,2)).save(p/(name+'-rough.jpg'),quality=90)
