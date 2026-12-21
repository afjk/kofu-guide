import xml.etree.ElementTree as E, json, collections, math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
doc=E.parse('kofu-geo/map.osm')
def tags(e): return {t.attrib['k']:t.attrib['v'] for t in e.iter('tag')}
def xy(a):return [round(340+(float(a['lon'])-138.57105)*90540,2),round(320-(float(a['lat'])-35.66535)*110950,2)]
nd={e.attrib['id']:xy(e.attrib) for e in doc.iter('node')}
ways={w.attrib['id']:([nd[n.attrib['ref']] for n in w.iter('nd')],tags(w)) for w in doc.iter('way')}
def center(p):return [round((max(a)+min(a))/2,1) for a in zip(*p)]
D=str((__import__('pathlib').Path(__file__).resolve().parent.parent/'dist'))+'/'
K=4
size=(680*K,640*K)
im=Image.new('RGB',size,'#e4dfc9')
g=ImageDraw.Draw(im)
def pts(p):return [(int(x*K),int(y*K)) for x,y in p]
def fill(p,c,out=None,w=1):g.polygon(pts(p),c,out,int(w*K))
def line(p,c,w=1):g.line(pts(p),c,int(w*K),joint='curve')
import random
from scipy import ndimage as ndi
random.seed(298)
rng=np.random.default_rng(9)
border=[(65,79),(152,103),(171,46),(260,72),(280,6),(320,13),(455,71),(576,125),(551,201),(603,226),(580,285),(580,356),(535,451),(467,487),(442,605),(402,596),(393,633),(207,590),(135,577),(148,511),(99,500),(125,399),(78,387),(107,275),(31,253),(65,79)]
mask=Image.new('L',size);ImageDraw.Draw(mask).polygon(pts(border),255)
def imagefile(img,name):
 img=img.convert('RGB')
 img.putalpha(mask)
 img.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(D+name+'.webp',quality=88,method=5)
ortho=Image.open('kofu-scan/ortho.webp')
imagefile(ortho,'aerial')
dem=np.fromfile('kofu-scan/surface.bin','<f4').reshape(1281,1361);dsm=np.fromfile('kofu-scan/dsm.bin','<f4').reshape(1281,1361)
# Fade the last two metres of the cutaway into the ground at the model edge.
edge=ndi.distance_transform_edt(np.array(mask)[::2,::2])
blend=np.pad(np.clip((edge-2)/4,0,1),((0,1),(0,1)))
surface=(dem+blend*np.maximum(ndi.median_filter(dsm,3)-dem,0)).astype('<f4')
for name,z in [('surface',dem),('scan',surface)]:
 for s in [1,2]:
  z[::-s,::s].tofile(D+name+str(2//s)+'.bin')
def offset(p,x,y):return [(a+x,b+y) for a,b in p]
def key(way):return ways[str(way)][0]
park=key(129722779); north=key(798620535); town=key(1425301327); dream=key(226737900)
im.paste('#e8e1ce',(0,0,*size))
fill(park,'#c8d58b','#9baa74',2);fill(north,'#bbcc85')
for p in [town,dream]:fill(p,'#efc478','#bd9254',1.6)
buildings=[];trees=[]
def inside(p):
 x,y=p
 return 1<x<679 and 1<y<639 and mask.getpixel((int(x*K),int(y*K)))
def centerpath(p):return [(round(x,2),round(y,2)) for x,y in p]
for k,(p,t) in ways.items():
 if t.get('landuse')=='forest' or t.get('leisure')=='garden' or t.get('landuse')=='grass':fill(p,random.choice(['#a5bf76','#a8bb6c','#94b574','#b8c678']))
 if t.get('natural')=='bare_rock':fill(p,'#88826e')
 if t.get('natural')=='water':
  fill(p,'#599695','#627c67',1)
  water=Image.new('L',size);ImageDraw.Draw(water).polygon(pts(p),255)
  for a,w,c in [(13,1,'#699f95'),(9,1,'#66aaa3'),(5,1,'#7bb8ae')]:
   part=Image.fromarray(ndi.minimum_filter(np.asarray(water),a));im.paste(c,mask=part)
  for _ in range(2400):
   x=random.uniform(210,440);y=random.uniform(415,481)
   if part.getpixel((int(x*K),int(y*K))):line([(x,y),(x+random.random()*2,y-.3)],random.choice(['#97c5ad','#6da29c','#59978b']),.25)
for k,(p,t) in ways.items():
 if t.get('railway')=='rail':
  line(p,'#b0a595',3.7);line(p,'#7d7772',1.8);line(p,'#e9d8b9',.8)
 if t.get('barrier')=='hedge':line(p,'#7b9953',1.8)
 if t.get('barrier') in ['wall','retaining_wall']:line(p,'#827862',1.6);line(p,'#c3b594',.55)
roads=[]
for k,(p,t) in ways.items():
 h=t.get('highway')
 if not h or t.get('tunnel') or t.get('access')=='private':continue
 w={'primary':14,'tertiary':9,'secondary':10,'residential':5,'service':4,'unclassified':5,'path':2,'steps':2.6}.get(h,2.7)
 if k=='1425301326':w=4
 bridge=t.get('bridge')=='yes'
 roads.append((p,h,w,bridge,k))
 if not bridge:line(p,'#c0ac84' if w<4 else '#ccc2ac',w+.9)
for p,h,w,b,k in sorted(roads,key=lambda a:a[3]):
 if b:line(p,'#74533c',w+1.5)
 line(p,'#fff8e2' if w>=4 else '#f9e5b3',w)
 if h=='steps' or b:
  for (x,y),(a,c) in zip(p,p[1:]):
   d=math.hypot(a-x,c-y)
   if d<.3:continue
   for i in np.arange(0,d,1.1):
    dx=(a-x)/d;dy=(c-y)/d
    line([(x+i*dx+q*dy,y+i*dy-q*dx) for q in [-w/2,w/2]],'#ab8563',.33)
for k,(p,t) in ways.items():
 if not (t.get('building') or t.get('historic') in ('city_gate','monument')):continue
 x,y=center(p)
 special=1425301329<=int(k)<=1425301338 or t.get('historic') or t.get('name') in ['稲荷櫓','山手門'] or (315<x<460 and 110<y<188)
 if special and inside((x,y)):
  buildings.append([p,'special',t.get('name','町家')]);fill(offset(p,1,2),'#a69672');fill(p,'#685b4c');continue
 if not (169<x<515 and 208<y<479) and not (272<x<375 and 468<y<605):
  fill(offset(p,.6,1.4),'#cec4a9')
  fill(p,random.choice(['#d4cbb5','#dbd1b6','#dfd5bd','#d6c6aa']),'#bfb499',.55)
  line(offset(p,-.6,-.7),'#eee5d0',.4)
 elif inside((x,y)):
  buildings.append([p,'plain',t.get('name','')]);fill(p,'#b69b78')
# Accentuate measured steep faces in the fortress with a stippled stone pattern.
a=np.array(im,dtype=np.float32)
dy,dx=np.gradient(ndi.gaussian_filter(dem,1.45),.5)
sl=np.hypot(dx,dy)
def fit(ar):return np.array(Image.fromarray(ar).resize(size,Image.Resampling.BILINEAR))
rock=fit(np.clip((sl-.48)*1.6,0,1))
fort=Image.new('L',size);g2=ImageDraw.Draw(fort)
for p in [park,north]:g2.polygon(pts(p),255)
rock*=np.asarray(fort)/255
yy,xx=np.mgrid[0:size[1],0:size[0]].astype('float32')
blocks=(yy//3*541+((xx+2*(yy//3%2))//5))%12349
shade=rng.normal(0,14,12350)[blocks.astype(int)]-20*((yy%3==0)|((xx+2*(yy//3%2))%5==0))
r=rock[:,:,None]
a=(1-r)*a+r*(np.array([148,139,116])+shade[:,:,None])
a+=rng.normal(0,4,yy.shape)[:,:,None]+fit(rng.normal(0,4,(190,207)).astype('f'))[:,:,None]
im=Image.fromarray(np.clip(a,0,255).astype('uint8'))
g=ImageDraw.Draw(im)
# Use canopy heights to locate tree symbols within the castle grounds, omitting structures and roads.
hm=ndi.gaussian_filter(np.clip(dsm-dem,0,15),3)
ok=fort.copy();pen=ImageDraw.Draw(ok)
for p,_,_ in buildings:pen.polygon(pts(p),0);pen.line(pts(p),0,16)
for p,h,w,b,k in roads:pen.line(pts(p),0,int((w+2)*4))
def tree(x,y,r):
 if not inside((x,y)) or water.getpixel((int(x*K),int(y*K))):return
 if any((x-a)**2+(y-b)**2<(r+c)**2*.50 for a,b,c,_,_ in trees):return
 trees.append([round(x,1),round(y,1),round(r,1),random.choice([0,1,0,1,2,3,4,5,6,7]),random.randrange(4)])
 g.ellipse(pts([(x-.75*r,y-.45*r),(x+1.35*r,y+1.35*r)]),'#93a15e')
for y,x in zip(*np.where((hm==ndi.maximum_filter(hm,11)) & (hm>2.4))):
 if x<1360 and y<1280 and ok.getpixel((2*x,2*y)):tree(x/2,y/2,min(5,hm[y,x]*.4+1))
for k,(p,t) in ways.items():
 if t.get('landuse')=='forest' or t.get('barrier')=='hedge':
  for x,y in p:tree(x,y,random.uniform(1.9,3))
for x,y,u,v,n in [(226,319,202,434,12),(322,226,422,235,9),(267,431,358,424,8),(467,406,494,364,6),(291,111,305,50,6),(208,465,186,543,7),(259,174,239,249,8),(488,283,499,322,4),(397,583,429,483,7)]:
 for t in np.linspace(0,1,n):tree(x*(1-t)+u*t,y*(1-t)+v*t,random.uniform(2.6,4.2))
line(border,'#b3ab86',1.5)
im.resize((680,640)).save('k-check.jpg',quality=94)
imagefile(im,'garden')
outline=[]
for a,b in zip(border,border[1:]):
 for u in np.arange(0,1,1/math.ceil(math.dist(a,b)/5)):outline.append([round(x*(1-u)+y*u,2) for x,y in zip(a,b)])
outline.append(border[0])
open(D+'landscape.js','w').write('window.landscape='+json.dumps(dict(border=outline,park=park,trees=trees,buildings=buildings),default=float,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(trees),len(buildings))
