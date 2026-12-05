from pathlib import Path
import math,random, cairosvg
from PIL import Image
from io import BytesIO
out=Path(__file__).resolve().parents[1]/'assets/arcade-art';out.mkdir(parents=True,exist_ok=True)
colors=['#e9a84e','#eea257','#ddaa54','#c9a64c','#9475cf','#498fe1','#577fd1','#559ed8','#38b6b2','#398da7','#a27cde','#d27bc2']
for i,c in enumerate(colors):
 s=[]
 def add(x):s.append(x)
 def rect(x,y,w,h,f,rx=0,st='none'):add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{f}" stroke="{st}" stroke-width="3"/>')
 def el(x,y,a,b,f,st='none'):add(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{f}" stroke="{st}" stroke-width="3"/>')
 def path(d,f,st='none',w=3):add(f'<path d="{d}" fill="{f}" stroke="{st}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>')
 def coin(x,y,r=24):el(x,y,r,r,'url(#gold)','#ffdf96');el(x,y,r*.75,r*.75,'none','#a36724');path(f'M{x-r*.35} {y-r*.2} l{r*.7} 0 m{-r*.35} {-r*.2} v{r*.7}','none','#9c631e',3)
 def car(x,y,col):el(x,y+22,65,13,'#080f2c');rect(x-63,y-18,126,40,col,20,'#ffe5ad');rect(x-32,y-42,64,35,'url(#glass)',14);el(x-40,y+23,14,14,'#142038');el(x+40,y+23,14,14,'#142038')
 add(f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 600 337.5"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#101b43"/><stop offset="1" stop-color="{c}"/></linearGradient><linearGradient id="gold" x2=".8" y2="1"><stop stop-color="#fff1ae"/><stop offset=".45" stop-color="#efb747"/><stop offset="1" stop-color="#a66b24"/></linearGradient><linearGradient id="glass" x2="0" y2="1"><stop stop-color="#c4f6ff"/><stop offset="1" stop-color="#376c9e"/></linearGradient><radialGradient id="glow"><stop stop-color="{c}" stop-opacity=".8"/><stop offset="1" stop-color="{c}" stop-opacity="0"/></radialGradient></defs>')
 rect(0,0,600,338,'url(#sky)');el(300,145,275,170,'url(#glow)');r=random.Random(i+176)
 for k in range(45):
  x,y=r.randrange(600),r.randrange(10,220);el(x,y,r.choice([1,2,3]),2,'#f9e4a4')
 for k in range(9):
  x=k*75-20;h=r.randrange(25,90);rect(x,260-h,48,h,'#203453',6);path(f'M{x-5} {260-h} l29 -25 l29 25Z','#293c60');rect(x+18,270-h,10,15,'#f2c779',3)
 path('M0 277 Q150 230 300 277 T600 277 V338 H0Z','#17283e');path('M0 285 Q150 238 300 285 T600 285','none','#edc87b',2)
 if i==0:
  for x,y in [(110,250),(225,185),(390,245),(460,105),(145,85)]:rect(x-48,y,96,15,'#5cce99',7,'#b6f3b4')
  el(300,245,58,13,'#101a33');el(300,182,46,50,'#f4ead7');el(271,105,15,48,'#f4ead7');el(329,105,15,48,'#f4ead7');el(271,105,7,33,'#ed9ba3');el(329,105,7,33,'#ed9ba3');el(300,155,42,35,'#fff8e6');el(286,151,5,7,'#18243c');el(314,151,5,7,'#18243c');el(300,166,6,4,'#df8491');rect(275,192,50,28,'#3d83c4',12);coin(404,170)
 elif i==1:
  for x,y in [(150,235),(300,254),(450,235)]:path(f'M{x-48} {y-45} l16 78 h64 l16 -78Z','#b86c42','#ffdc9b');el(x,y-45,48,16,'#422c36','#ffde95')
  for x,y in [(300,70),(264,125),(325,169)]:coin(x,y,25)
 elif i in (2,3):
  el(300,170,140,140,'none','#ffd486');el(300,170,110,110,'none','#b8854e');
  for k in range(8):
   a=k*math.pi/4;x=300+125*math.cos(a);y=170+125*math.sin(a);path(f'M300 170 L{x} {y}','none','#d5aa68',4);rect(x-22,y-12,44,30,c,8,'#f8dfa3');rect(x-15,y-7,30,13,'url(#glass)',5)
  coin(300,170,36)
  if i==2:path('M135 74 L300 20 L465 74 L430 92 H170Z','#9b355c','#ffe3a0');rect(292,78,16,190,'url(#gold)',4)
 elif i==4:
  path('M85 225 L440 130 L540 225 L185 315Z','#52637b','#b8d8e9');
  for x,y in [(170,226),(280,200),(390,172)]:rect(x-54,y-25,108,50,'#b4d6b1',5,'#e6f0ca');el(x,y,15,15,'none','#477c6c');path(f'M{x-42} {y-12} h20 m45 24 h20','none','#477c6c',2)
  el(315,142,65,65,'#709eac','#f8db94');el(315,142,49,49,'#a2e5ec','#d9f8ff');path('M359 190 L416 252','none','#e9b75c',22)
 elif i==5:
  for k in [-1,1]:path(f'M{300+k*180} 338 Q{300+k*60} 180 {300+k*85} 100 Q{300+k*120} 45 300 35','none','#f6ce77',9)
  for y in range(140,338,25):path(f'M{300-(y-80)*.7} {y} H{300+(y-80)*.7}','none','#a77e53',5)
  car(300,258,'#3262b5');coin(300,120);coin(300,180)
 elif i==6:
  for k in range(6):rect(160+k*12,285-k*33,280-k*24,28,['#cf9850','#698cce','#5abeb2'][k%3],5,'#e5d5b6')
  rect(270,55,145,27,'url(#gold)',5,'#ffebbe');path('M340 86 V116','none','#fff0af',3)
 elif i==7:
  for rr,col in [(113,'#d7eaf4'),(87,'#d94e72'),(60,'#f5ce6a'),(28,'#c74a67')]:el(300,155,rr,rr,col,'#f8edcf')
  path('M300 20 V290 M165 155 H435','none','#63e8ed',3);coin(420,245,35)
 elif i==8:
  path('M220 30 Q350 100 190 185 T190 338 H480 Q320 250 430 175 T380 30Z','#3aa4c3','#8de8e8',5)
  for x,y in [(270,80),(350,155),(245,275)]:path(f'M{x-25} {y} l16 -20 30 8 13 20 -20 12Z','#596a80','#a1b7bc')
  for k in range(5):rect(230+k*26,213,24,77,'#b98146',10,'#f5c77d')
  coin(385,224)
 elif i==9:
  path('M0 250 Q80 230 160 250 T320 250 T480 250 T640 250 V338 H0Z','#236c98');path('M130 211 L480 211 L429 281 H190Z','#8d5034','#eac184');path('M300 55 V216','none','#e0b77a',9);path('M307 65 Q425 105 395 195 H307Z','#e5d4aa','#f6e8c3');path('M290 78 Q200 116 230 185 H290Z','#d8c49a','#f8e8bd');coin(465,140)
 elif i==10:
  el(300,180,128,43,'#698bb7','#bce9f8');el(300,150,72,52,'url(#glass)','#bce9f8');el(300,186,110,22,'#30416d');
  for x in range(215,400,34):el(x,188,8,6,'#ffe694')
  path('M256 211 L185 310 H415 L344 211Z','#8ef3d5','none');coin(300,270)
 else:
  car(170,145,'#cd6b85');car(430,155,'#568acf');car(300,255,'#e4a548');coin(300,110)
 add('</svg>');svg=''.join(s);im=Image.open(BytesIO(cairosvg.svg2png(bytestring=svg.encode()))).convert('RGB');im.save(out/f'game-{i+1:02}.webp',quality=91,method=6)
