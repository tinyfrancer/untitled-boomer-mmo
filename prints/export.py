# Everything the page loads: figures packed small, the icons, and one file that says where each frame is.
import hashlib,json,os,sys,subprocess,glob,re,numpy as np,cv2
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
from suits import SUITS,ARMS,GEO
import inkfig
os.chdir(os.path.dirname(os.path.abspath(__file__)));O='../public/prints'
suits=[i for g in SUITS.values() for i in g];arms=[i for g in ARMS.values() for i in g]
def enc(im,f,q=74,a=40):
    al=im[...,3].astype('i4');al=np.where(al>244,255,np.where(al<8,0,al)).astype('u1');im=np.dstack([im[...,:3],al]);im[al==0]=[11,13,28,0]
    Image.fromarray(im,'RGBA').save(f,quality=q,alpha_quality=a,method=5);return os.path.getsize(f)
def load(p):return cv2.imread(p,-1)[...,[2,1,0,3]]
def rows(r):return [v for t in r for v in(*t[:7],round(t[7]*10),round(t[8]*10))]
def repack(im,rs):
    sz=[(r[6],r[5]) for r in rs];wid=int(max(np.sqrt(sum(a*b for a,b in sz))*1.1,max(b for a,b in sz)+4));pos,H=inkfig.pack(sz,wid);o=np.zeros((H,wid,4),'u1');n=[]
    for i,r in enumerate(rs):x,y=pos[i];o[y:y+r[6],x:x+r[5]]=im[r[4]:r[4]+r[6],r[3]:r[3]+r[5]];n.append([*r[:3],x,y,*r[5:]])
    return o,n
def do(i):
    im=load(f'out/{i}.png');rs=json.load(open(f'out/{i}.json'));out={};n=0
    if i in suits or i in arms:
        st=[r for r in rs if r[0]==7];a,b=repack(im,st);n+=enc(a,f'{O}/{i}-s.webp');out[i+'-s']=dict(px=136,rows=rows(b));im,rs=repack(im,[r for r in rs if r[0]!=7])
    n+=enc(im,f'{O}/{i}.webp');out[i]=dict(px=136,rows=rows(rs));return i,n,out
def pic(g):
    r=[]
    for f in inkfig.frames('pic-'+g[2:],[]):
        f=list(f);f[6]=g;f[7]=136
        for v,im,x,y,*_ in inkfig.one(tuple(f)):
            k=150/max(im.shape[:2]);r.append((v,inkfig.down(im,k) if k<1 else im))
    return r
if __name__=='__main__':
    os.makedirs(O,exist_ok=True);D={'sheets':{},'places':{},'icons':{}};ids=sorted(os.path.basename(p)[:-4] for p in glob.glob('out/*.png'));tot=0
    cache='out/sheets.cache.json';C=json.load(open(cache)) if os.path.exists(cache) and '--fast' in sys.argv else None
    if C:D['sheets']=C
    else:
        with ProcessPoolExecutor(3) as ex:
            for i,n,o in ex.map(do,ids):D['sheets'].update(o);tot+=n;print(i,n//1024,flush=True)
        # printed for the first two rooms, as they were approved: their pictures stay as they are
        D['sheets'].update(json.load(open('rooms.json')))
        # icons
        ic=[]
        for g in ARMS:ic+=pic(g)
        for s in suits:
            im=load(f'out/{s}.png');r=[r for r in json.load(open(f'out/{s}.json')) if r[0]==7 and r[2]==0][0];_,_,_,x,y,w,h,ax,ay=r;c=im[y:y+int(ay*.66),x:x+w].copy();q=(c[...,3]>200);xs=np.where(q.sum(0)>6)[0];ys=np.where(q.any(1))[0];c=c[ys[0]:,xs[0]:xs[-1]+1];k=150/max(c.shape[:2]);ic.append((s,inkfig.down(c,k) if k<1 else c))
        sz=[i.shape[:2] for _,i in ic];pos,H=inkfig.pack(sz,1400);A=np.zeros((H,1400,4),'u1');at={}
        for j,(n,i) in enumerate(ic):x,y=pos[j];A[y:y+i.shape[0],x:x+i.shape[1]]=i;at[n]=[int(x),int(y),i.shape[1],i.shape[0]]
        tot+=enc(A,f'{O}/icons.webp',82,80);D['sheets']['__icons']=dict(w=1400,h=int(H),at=at);json.dump(D['sheets'],open(cache,'w'),separators=(',',':'));print('icons',H,len(ic),'total',tot//1024)
    D['icons']=D['sheets'].pop('__icons')
    for p in sorted(glob.glob('out/places/*.json')):D['places'][os.path.basename(p)[:-5]]=json.load(open(p))
    # each file by what is in it, so a phone keeps the ones that haven't changed
    F={os.path.basename(p)[:-5]:hashlib.sha256(open(p,'rb').read()).hexdigest()[:10] for p in sorted(glob.glob(f'{O}/*.webp'))}
    open('../src/ink/prints.json','w').write(json.dumps({'files':F,**D},separators=(',',':'))+'\n');print('files',len(F),'places',len(D['places']))
