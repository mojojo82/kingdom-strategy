import json,struct,io,sys,numpy as np
from PIL import Image
try: from skimage import color
except ImportError:
    import subprocess;subprocess.run([sys.executable,'-m','pip','install','-q','--break-system-packages','scikit-image']);from skimage import color
def load(p):
    b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);return j,b[20+n+8:]
def tex(p,k='baseColorTexture'):
    j,B=load(p);t=j['materials'][0]['pbrMetallicRoughness'][k]['index'];v=j['bufferViews'][j['images'][j['textures'][t]['source']]['bufferView']];return Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB').resize((1024,1024),Image.LANCZOS)
U='/mnt/user-data/uploads/outputs/town_tree_'
a=color.rgb2lab(np.asarray(tex(U+'meshy_round_3k.glb'))/255.);b=color.rgb2lab(np.asarray(tex(U+'meshy_3k.glb'))/255.);r=color.rgb2lab(np.asarray(Image.open('/home/claude/kingdom-strategy/art/originals/town/tree/tree-2d-ref.png').convert('RGB'))/255.)
g=lambda x:(x[...,1]<-6)&(x[...,2]>12)&(x[...,0]>12)
for n,x in(('new',a),('old',b),('2d',r)):print(n,x[g(x)].mean(0).round(1),x[g(x)].std(0).round(1))
t=np.array([47.5,-26.0,43.0]);m=a[g(a)].mean(0);w=np.clip((-a[...,1]-2)/10,0,1)[...,None]*(a[...,2:3]>5)
o=a.copy();s=np.array([1.28,1.0,.95]);o=(a-m)*s+t;o=a*(1-w)+o*w
Image.fromarray((np.clip(color.lab2rgb(o),0,1)*255).round().astype('uint8')).save('/tmp/gt/round_col.png')
