# Adds new prints to the ones there are, and leaves every other picture as it was approved: python3 add.py deckhand boarding-axe grotto ...
# Figures and arms want inkfig.py run for them first, and places place and inkplace.py.
import sys,json,os,glob,hashlib,numpy as np
from PIL import Image
import export as e
from inkfig import pack
P=json.load(open('../src/ink/prints.json'));ic=[]
for i in sys.argv[1:]:
    if os.path.exists(f'out/places/{i}.json'):P['places'][i]=json.load(open(f'out/places/{i}.json'));continue
    if os.path.exists(f'out/{i}.json'):_,n,o=e.do(i);P['sheets'].update(o);print(i,n//1024)
    g=next((g for g,v in e.ARMS.items() if i in v),None)
    if g and i not in P['icons']['at']:ic+=[(n,im) for n,im in e.pic(g) if n==i]
if ic:
    f=f'{e.O}/icons.webp';a=np.array(Image.open(f).convert('RGBA'));w=a.shape[1];pos,h=pack([i.shape[:2] for _,i in ic],w);b=np.zeros((h+2,w,4),'u1')
    for k,(n,i) in enumerate(ic):
        x,y=pos[k];b[y:y+i.shape[0],x:x+i.shape[1]]=i;P['icons']['at'][n]=[int(x),int(y)+a.shape[0]+2,i.shape[1],i.shape[0]]
    a=np.vstack([a,np.zeros((2,w,4),'u1'),b]);P['icons']['h']=int(a.shape[0]);print('icons',e.enc(a,f,92,90)//1024)
P['files']={os.path.basename(p)[:-5]:hashlib.sha256(open(p,'rb').read()).hexdigest()[:10] for p in sorted(glob.glob(f'{e.O}/*.webp'))}
open('../src/ink/prints.json','w').write(json.dumps(P,separators=(',',':'))+'\n');print('files',len(P['files']))
