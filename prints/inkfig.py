# Inks what cast.cpp sends and packs each figure on a sheet of its own.
import sys,subprocess,json,os,numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor
from ramps import *;from suits import *
cv2.setNumThreads(1)
_c={}
def noise(h,w,s,seed,o=3):
    k=(h,w,s,seed,o)
    if k in _c:return _c[k]
    r=np.random.RandomState(seed);z=np.zeros((h,w),'f4');a=1;t=0
    for i in range(o):
        g=r.rand(int(h/s)+3,int(w/s)+3).astype('f4');z+=a*cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC);t+=a;a*=.5;s=max(s/2,1)
    if len(_c)>60:_c.clear()
    _c[k]=z/t-.5;return _c[k]
FLOOR=1
def base(a,u):
    h,w=a.shape[:2];P=a[...,:3];N=a[...,3:6];m=a[...,6].astype(int);p=a[...,7].astype(int);ao=a[...,8];L=a[...,9:]
    b=dict(h=h,w=w,u=u,N=N,m=m,p=p,body=(m>0)&(m!=FLOOR),sh=L[...,-1]);body=b['body'];y,x=np.mgrid[0:h,0:w].astype('f4')
    n1=noise(h,w,26*u,1);n2=noise(h,w,7*u,2)
    W=(L[...,0]+L[...,1])*1.05;C=L[...,3]*.24+L[...,2]*1.15+.05*ao+.06
    v=(W+C)*(.55+.45*ao);v=v+(n1*.10+n2*.05)*np.sqrt(np.clip(v,0,1))
    wm=W/(W+C*1.25+1e-4)+n1*.10;b['wk']=np.clip((wm-.50)/.05+.5,0,1)[...,None];b['v']=v
    per=5.2*u;up=np.abs(N[...,2])>.6;ph=np.where(up,(x+y*.75),(x*-.35+y))/per+n1*1.1;b['q']=np.abs((ph%1)-.5)*2;b['q3']=np.abs((((x*.42+y)/per+n1)%1)-.5)*2;b['per']=per
    pp=np.where(p==144,144,p);pp=np.where(body,pp,0);dep=np.where(body,P@np.array([0,np.sin(.78),np.cos(.78)],'f4'),-9)
    sil=np.zeros((h,w),bool);par=sil.copy()
    for dy,dx in((0,1),(1,0),(1,1),(1,-1)):
        q2=np.roll(pp,(-dy,-dx),(0,1));e=np.roll(dep,(-dy,-dx),(0,1));par|=q2!=pp;sil|=(q2!=pp)&(np.abs(e-dep)>.16)
    nx=cv2.GaussianBlur(N,(0,0),.6);cre=np.zeros((h,w),'f4')
    for dy,dx in((0,2),(2,0)):cre=np.maximum(cre,1-(nx*np.roll(nx,(-dy,-dx),(0,1))).sum(-1))
    d1=cv2.distanceTransform((~sil).astype('u1'),cv2.DIST_L2,5);d2=cv2.distanceTransform((~par).astype('u1'),cv2.DIST_L2,5)
    T=cv2.dilate(np.where(body,d2,0).astype('f4'),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(9*u)|1,)*2));dk=np.clip(1-v*1.1,0,1)
    w1=np.minimum((1.30+.9*dk*body+1.0*n2+.6*n1)*u*.95,.30*T+.38*u);w2=np.minimum((.32+.5*dk+.9*n2)*u*.9,.20*T+.12*u)
    lo=np.clip(w1-d1+.5,0,1);b['lo']=lo;b['ln']=np.maximum(lo,np.clip(w2-d2+.5,0,1)*body);b['cc']=np.clip((cre-.34+.2*n2)/.12,0,1)*.9*(body)*(d1>1.5);b['n1']=n1;b['n2']=n2;return b
def colour(b,ramp,glow):
    h,w,u,m,v=b['h'],b['w'],b['u'],b['m'],b['v'];body=b['body'];t0,t1,t2=.085,.25,.66;aa=.012
    st=lambda t:np.clip((v-t)/(2*aa+.02)+.5,0,1)[...,None]
    cr=np.zeros((h,w,3,3),'f4');wr=cr.copy();big=np.zeros((h,w),bool);R={**FIX,**ramp}
    for i in np.unique(m):
        nm=R.get(int(i))
        if nm is None:continue
        k=m==i;c,q=N[nm];cr[k]=hexs(*c);wr[k]=hexs(*q)
        if nm in HATCH:big|=k
    wk=b['wk'];tone=lambda i:cr[:,:,i]*(1-wk)+wr[:,:,i]*wk
    im=tone(0)*(1-st(t1))+tone(1)*st(t1);im=im*(1-st(t2))+tone(2)*st(t2)
    g=np.clip((t1*1.35-v)/(t1*1.35-t0),0,1);th=.86*g**.9;hat=np.clip((th-b['q'])*b['per']/2.2+.5,0,1)*big*(g>.04)
    cc=b['cc'].copy();blk=1-st(t0)[...,0];ik=np.maximum(np.maximum(blk,hat),np.maximum(b['ln'],cc))
    for mm,gl in glow.items():
        k=m==mm
        if k.any():
            t=5 if mm==15 else 1.6
            d=cv2.distanceTransform(np.pad(k,1).astype('u1'),cv2.DIST_L2,5)[1:-1,1:-1]/u;t=min(t,max(d.max()*.42,1.));d=d+b['n2']*t;c=GLOWS[gl]
            z=np.where((d>t*1.15)[...,None],hexs(c[2])[0],np.where((d>t*.5)[...,None],hexs(c[1])[0],hexs(c[0])[0]));im=np.where(k[...,None],z,im);ik=np.where(k,0,ik)
    im=im*(1-ik[...,None])+INK*ik[...,None]
    pn=noise(h,w,1.6*u,5,2);im=im*(1+pn[...,None]*.06);im=im*np.array([1.0,.985,.95],'f4')+np.array([.012,.010,.006],'f4')
    lo=b['lo'];al=np.clip(cv2.GaussianBlur(body.astype('f4'),(0,0),.6)*1.6-.3,0,1);al=np.maximum(al,lo)
    sh=np.where(body|(m==0),1,b['sh']);sh=cv2.GaussianBlur(sh.astype('f4'),(0,0),1.2)
    sa=np.clip((.40-sh)/.10,0,1);hs=np.clip((np.clip((.80-sh)/.5,0,1)*.9-b['q3'])*b['per']/2.2+.5,0,1)*(sh<.78)
    s=np.maximum(sa,hs)*.70*(~body)
    col=im*al[...,None]+INK*(s*(1-al))[...,None];tot=al+s*(1-al);out=np.dstack([np.where((tot>1e-3)[...,None],col/np.maximum(tot,1e-3)[...,None],INK),tot])
    return (np.clip(out,0,1)*255+.5).astype('u1')
def trim(im,ax,A):
    k=im[...,3]>6
    if not k.any():return np.zeros((1,1,4),'u1'),0,0
    ys=np.where(k.any(1))[0];xs=np.where(k.any(0))[0];y0,y1,x0,x1=ys[0],ys[-1]+1,xs[0],xs[-1]+1
    return im[y0:y1,x0:x1],int(ax-x0),int(A-y0)
def down(f,k):
    if k==1:return f
    f=f.astype('f4');a=f[...,3:]/255;f[...,:3]*=a;f=cv2.resize(f,None,fx=k,fy=k,interpolation=cv2.INTER_AREA);f=f.reshape(f.shape[0],f.shape[1],4);a=np.maximum(f[...,3:]/255,1e-4);f[...,:3]/=a;return np.clip(f+.5,0,255).astype('u1')
def one(job):
    a,A,ax,t,d,f,geo,px=job;k=a[...,6]>0;ys=np.where(k.any(1))[0];xs=np.where(k.any(0))[0]
    if not len(ys):return [(v,np.zeros((1,1,4),'u1'),0,0,t,d,f) for v in GEO[geo]]
    y0,y1,x0,x1=max(ys[0]-6,0),ys[-1]+7,max(xs[0]-6,0),xs[-1]+7;a=a[y0:y1,x0:x1];b=base(a,2.3*px/160);k=136/px if px!=136 else 1;o=[]
    for v,(ramp,glow) in GEO[geo].items():
        im,x,y=trim(colour(b,ramp,glow),ax-x0,A-y0)
        im=down(im,k);o.append((v,im,round(x*k,1),round(y*k,1),t,d,f))
    return o
SHIP=('deckhand','monkey','brinebeard')
def frames(who,extra,env=None):
    px=int(os.environ.get('PXM',0)) or (136 if who.startswith('big') or who=='hollis' else 160)
    p=subprocess.Popen(['./ship' if who in SHIP else './cast',who]+extra,stdout=subprocess.PIPE)
    while True:
        b=p.stdout.read(32)
        if len(b)<32:break
        W,H,C,A,tag,d,f,ax=map(int,np.frombuffer(b,'i4'));a=np.frombuffer(p.stdout.read(W*H*C*4),'f4').reshape(H,W,C);yield a,A,ax,tag,d,f,who,px
def pack(sz,wid):
    o=sorted(range(len(sz)),key=lambda i:-sz[i][0]);x=y=rh=0;pos={}
    for i in o:
        h,w=sz[i]
        if x+w+2>wid:x=0;y+=rh+2;rh=0
        pos[i]=(x,y);x+=w+2;rh=max(rh,h)
    return pos,y+rh
def sheet(it,wid=None):
    sz=[i[1].shape[:2] for i in it];area=sum(h*w for h,w in sz);wid=wid or int(min(4000,max(np.sqrt(area)*1.05,max(w for h,w in sz)+4)));pos,Hh=pack(sz,wid);s=np.zeros((Hh,wid,4),'u1');m=[]
    for i,(v,im,ax,ay,t,d,f) in enumerate(it):
        x,y=pos[i];h,w=im.shape[:2];s[y:y+h,x:x+w]=im;m.append([t,d,f,x,y,w,h,ax,ay])
    return s,m
if __name__=='__main__':
    who=sys.argv[1];pv=sys.argv[2:];got={}
    from collections import deque
    with ProcessPoolExecutor(3) as ex:
        q=deque()
        def take():
            for r in q.popleft().result():got.setdefault(r[0],[]).append(r)
        for j in frames(who,pv):
            q.append(ex.submit(one,j))
            if len(q)>8:take()
        while q:take()
    os.makedirs('out',exist_ok=True)
    for v,it in got.items():
        if pv:
            s,m=sheet(it,1700);a=s[...,3:]/255.;b=np.array([.30,.40,.56])*(1-a)+s[...,:3]/255.*a;cv2.imwrite(f'/tmp/pv-{v}.png',(b[...,::-1]*255).astype('u1'))
        else:
            s,m=sheet(it);cv2.imwrite(f'out/{v}.png',s[...,[2,1,0,3]]);json.dump(m,open(f'out/{v}.json','w'))
        print(v,s.shape,len(m),flush=True)
