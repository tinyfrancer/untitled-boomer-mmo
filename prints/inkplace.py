# Inks a place twice, by its own light and by the lamp, and cuts out what stands in it.
import sys,json,os,subprocess,numpy as np,cv2
from PIL import Image
from ramps import hexs,INK,GLOWS
from inkfig import noise
cv2.setNumThreads(2)
M=dict(zip('GRASS PATH SAND ROCK ROCKF MASON MARSH BOARD LEAF BARK VOID TIN IRONV COAL HERB BLOOM SLAB BOG MCOB PLAS TIMB WILLOW THATCH HIDE COPPER PAGE DOOR REED EMBER CANDLE MUD CARVE BANNER DRESSED'.split(),range(100,134)))
K=dict(WATER=17,WOOD=18,IRON=29,GOLD=9,GLASS=23,COLD=16,FIRE=15,ROPE=24,DARK=34)
def T(c,w):return (c,w)
BASE={
'GRASS':T(('183744','2b5a55','55896a'),('4a4c2c','87873d','cdb35a')),'PATH':T(('3a3350','66586f','98888f'),('70412f','b87a4d','ecb779')),
'SAND':T(('4c4a74','8a7f9c','c0a9ac'),('a5624c','e3a46b','ffdc9e')),'ROCK':T(('2a3154','515d85','8f9fb8'),('663f3e','b27657','f0ba83')),
'ROCKF':T(('313858','5c678b','94a3ba'),('6c443f','b8805d','f2c28a')),'MASON':T(('1f2a47','364970','6480a0'),('4d2f3a','8f5a4e','dc9c6c')),
'MARSH':T(('1a2f38','33514b','5d7c5e'),('3f3d26','777039','b8a553')),'BOARD':T(('2b2340','57415a','8d7584'),('5d2c1f','a5592f','e79c55')),
'LEAF':T(('12313d','24574d','4c8a5b'),('3f4a22','7d8730','d2c44d')),'BARK':T(('241f38','4a3c50','7d6a74'),('4a2620','8a4f33','cc8850')),
'VOID':T(('0b0d1c','0b0d1c','0b0d1c'),('0b0d1c','0b0d1c','0b0d1c')),'TIN':T(('5f7c8f','a9c6cf','f2fbf4'),('8a7a72','d8c4a4','fff6d6')),
'IRONV':T(('6a3038','b85f42','eea468'),('8f3a1f','e07a34','ffc079')),'COAL':T(('0d1122','1b2136','4a5570'),('1d1018','38212a','7d5550')),
'HERB':T(('17473f','2f7f56','7fc574'),('3f5a24','84a038','dade62')),'BLOOM':T(('8a6d93','dcb9d4','fbf3ef'),('b8705f','f2bfa0','fff3d8')),
'SLAB':T(('26324f','3f5273','6f87a0'),('5a3a3f','a8705a','efb981')),'BOG':T(('14263a','22404c','44706a'),('35262a','6a452e','c4874a')),
'MCOB':T(('27325a','42558a','7089b4'),('5d3b4a','b27a62','f2c189')),'PLAS':T(('5c6791','8f9cba','c6d0d9'),('a3694f','e6b27c','ffe6b0')),
'TIMB':T(('241f38','46384e','75626e'),('4a2219','86462a','c98148')),'WILLOW':T(('1d3a40','3f6b55','86a868'),('555424','a09a3c','e6d866')),
'THATCH':T(('2a4258','4c7288','86acb0'),('6a4a30','b08848','e8cc78')),'HIDE':T(('3a2638','714a50','a88078'),('63301f','ad6538','eba866')),
'COPPER':T(('4a2a3a','9a5648','d89a72'),('7a3018','d06a2c','ffb868')),'PAGE':T(('6f7a9b','b8c5d0','f2f5ec'),('b07a5b','ecc89b','fff8dc')),
'DOOR':T(('173e49','2b6c6a','58a392'),('3d4a3a','6f8a55','bccb7b')),'REED':T(('1c3a3a','44684a','8c9a5a'),('4d4a22','938a38','dccb62')),
'EMBER':T(('8f2418','e8551f','ffb84a'),('8f2418','e8551f','ffc85a')),'CANDLE':T(('8a90a8','d8dce0','ffffff'),('c08a5a','f8dca8','fffbe0')),
'MUD':T(('1a2030','2c3244','4a5262'),('40262a','6a4236','9a6a4c')),'CARVE':T(('3a7080','74a8ac','c4e2d2'),('7a6a4a','bca46a','f0dc98')),
'BANNER':T(('3d1433','7a1f3d','b3384c'),('661621','a82a2c','e85f3d')),'DRESSED':T(('2b3856','4a5f82','8299b0'),('60404a','ab7560','f0bd8a')),
'WATER':T(('10254d','1b4477','3f7ba6'),('5b3040','b8684a','ffc06a')),'WOOD':T(('33283f','5e4a5c','8f7a81'),('5d2c1f','a5592f','e79c55')),
'IRON':T(('1d2540','38456a','7488a3'),('48292a','855043','d99a66')),'GOLD':T(('6b5433','b89447','f0d98a'),('96531b','e49a2b','ffe58a')),
'ROPE':T(('5a4d57','94805f','d1c08e'),('87512c','cf9450','ffdb98')),'DARK':T(('0d1122','141a30','232c4a'),('1d1018','2a171c','4c2a28'))}
LAND={
'strand':dict(over={'WATER':T(('1a2c5c','2b4f86','5c88b4'),('7a3f58','d6785a','ffc88a')),'GRASS':T(('2a4a50','4a7364','85a072'),('6a6a34','b0a448','f0d876')),'ROCK':T(('2f2f56','5d5782','9c93ac'),('74414a','c07a5e','f7c48c'))},sun=.70,sky=.18),
'cut':dict(over={'ROCK':T(('332f54','655b80','a596a8'),('7a4436','cc8450','ffcf8c')),'ROCKF':T(('38345a','6c6286','a89aac'),('83503f','cf8f5c','ffd698'))},sun=.66,sky=.17),
'road':dict(over={'MASON':T(('2e3050','575a80','9396ac'),('6a4040','b27a5a','f0c08a')),'SLAB':T(('33365a','5f6488','98a0b6'),('70483f','bc8660','f4c78e'))},sun=.66,sky=.18),
'mill':dict(moon=.56,sky=.17),'fen':dict(over={'WATER':T(('0a1226','101f36','244a5c'),('2a1f28','553428','a86c3c'))},moon=.52,sky=.19),
'greyford':dict(moon=.36,sky=.17),'deep':dict(moon=.24,sky=.14,over={'ROCKF':T(('24304e','3e4f74','6d84a0'),('5a3a3f','a8705a','efb981')),'ROCK':T(('1c2542','34446a','6078a0'),('4d2f3a','935d4e','e0a06f')),'WATER':T(('0a1226','12253e','2a5670'),('2a1f28','553428','a86c3c'))}),
'cellar':dict(moon=.20,sky=.13),'grotto':dict(moon=.30,sky=.15,over={'ROCKF':T(('23405a','3f6a80','74a3ac'),('5a3a3f','a8705a','efb981')),'ROCK':T(('16283e','2b4a62','5f8ea0'),('4a2f38','8f5b4c','dc9f70')),'SAND':T(('3d4566','737f9c','b1b9bd'),('8a5444','d0935f','f8d092')),'WATER':T(('0a1c38','12375a','3f8a9c'),('2f2832','66463c','c4905a'))}),'barrow':dict(moon=.24,sky=.14,over={'WATER':T(('0c1a34','143850','37808a'),('3a2a30','70483a','c98a55'))}),'inn':dict(moon=.0,sky=.19)}
HATCH=[M[k] for k in 'GRASS PATH SAND ROCK ROCKF MASON MARSH BOARD LEAF BARK SLAB MCOB PLAS TIMB WILLOW THATCH HIDE MUD DRESSED BANNER REED'.split()]+[18]
SMOOTH=[M[k] for k in 'GRASS PATH SAND MARSH MUD LEAF WILLOW HERB BOG'.split()]+[17]
class G:pass
def prep(a,px):
    g=G();h,w=a.shape[:2];g.h,g.w=h,w;g.u=u=2.35*px/136;g.P=a[...,:3];g.N=N=a[...,3:6];g.m=m=a[...,6].astype(int);g.p=p=a[...,7].astype(int);g.ao=a[...,8];g.pc=a[...,9].astype(int);g.sun=a[...,10];g.fire=a[...,11];g.cold=a[...,12]
    y,x=np.mgrid[0:h,0:w].astype('f4');g.n1=n1=noise(h,w,26*u,1);g.n2=n2=noise(h,w,7*u,2);g.per=per=5.2*u
    fl=np.abs(N[...,1])>.8;up=np.abs(N[...,2])>.6;g.fl=fl
    g.q=np.abs((np.where(fl,(x*.42+y),np.where(up,(x+y*.75),(x*-.35+y)))/per+n1*1.1)%1-.5)*2
    dep=g.P@np.array([0,np.sin(.78),np.cos(.78)],'f4');sil=np.zeros((h,w),bool);par=sil.copy()
    for dy,dx in((0,1),(1,0),(1,1),(1,-1)):
        q=np.roll(p,(-dy,-dx),(0,1));e=np.roll(dep,(-dy,-dx),(0,1));par|=q!=p;sil|=np.abs(e-dep)>.13
    sil&=True
    for e in(sil,par):e[0]=e[-1]=False;e[:,0]=e[:,-1]=False
    nx=cv2.GaussianBlur(N,(0,0),.7);c=np.zeros((h,w),'f4')
    for dy,dx in((0,2),(2,0)):c=np.maximum(c,1-(nx*np.roll(nx,(-dy,-dx),(0,1))).sum(-1))
    d1=cv2.distanceTransform((~sil).astype('u1'),cv2.DIST_L2,5);d2=cv2.distanceTransform((~par).astype('u1'),cv2.DIST_L2,5)
    g.d1,g.d2,g.c=d1,d2,c;g.T=cv2.dilate(d2,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(9*u)|1,)*2));g.x,g.y=x,y
    g.ground=(g.pc==0)&fl;return g
def draw(g,W,C,land,lamp):
    wt=(g.m==17)|(g.m==M['BOG']);W=np.where(wt,W*(.42 if lamp else .5),W);C=np.where(wt,C+(.20 if lamp else .10),C)
    m,u,N,ao,n1,n2=g.m,g.u,g.N,g.ao,g.n1,g.n2;h,w=g.h,g.w;v=(W+C)*(.50+.50*ao);big_=noise(h,w,150*u,9,2);v=v*(1+.42*big_*g.ground)+(n1*(.11+.07*g.ground)+n2*.05)*np.sqrt(np.clip(v,0,1));t0,t1,t2=.095,.26,.64
    st=lambda t,x=v:np.clip((x-t)/.044+.5,0,1)[...,None];R={**BASE,**land.get('over',{})}
    cr=np.zeros((h,w,3,3),'f4');wr=cr.copy();ids={**M,**K}
    for k in np.unique(m):
        nm=next((a for a,b in ids.items() if b==k),None)
        if nm is None or nm not in R:continue
        q=m==k;cr[q]=hexs(*R[nm][0]);wr[q]=hexs(*R[nm][1])
    wm=W/(W+C*1.25+1e-4)+n1*.10;wk=np.clip((wm-.50)/.05+.5,0,1)[...,None];g.wk=wk;tone=lambda i:cr[:,:,i]*(1-wk)+wr[:,:,i]*wk
    im=tone(0)*(1-st(t1))+tone(1)*st(t1);im=im*(1-st(t2))+tone(2)*st(t2)
    wat=m==17
    if wat.any():
        X,Z=g.P[...,0],g.P[...,2];f=np.sin(Z*11+1.7*np.sin(X*1.1+Z*1.6)+n1*7);r=(f>.88-.35*np.clip(W,0,1))&(np.sin(X*2.6+Z*15+n2*6)>-.1);L=tone(2);im=np.where((r&wat)[...,None],L,im)
        d=cv2.distanceTransform(wat.astype('u1'),cv2.DIST_L2,5)/u;fo=((d<2.6+1.6*n2)|(np.abs(d-9-5*n1)<.9+2.2*n2)|(np.abs(d-19-8*n1)<.4+2.4*n2))&wat;im=np.where(fo[...,None],np.minimum(L*1.18+.05,1),im)
    big=np.isin(m,HATCH);gg=np.clip((t1*1.35-v)/(t1*1.35-t0),0,1);th=.86*gg**.9;hat=np.clip((th-g.q)*g.per/2.2+.5,0,1)*big*(gg>.04)
    blk=1-st(t0)[...,0];blk=np.where(wat|(m==M['BOG']),0,blk);dk=np.clip(1-v*1.1,0,1)
    w1=np.minimum((.95+.9*dk+1.2*n2+.6*n1)*u*np.where(g.pc>0,1.12,.95),.30*g.T+.38*u);w2=np.minimum((.32+.5*dk+.9*n2)*u*np.where(g.ground,.62,.9),.20*g.T+.12*u)
    ln=np.maximum(np.clip(w1-g.d1+.5,0,1),np.clip(w2-g.d2+.5,0,1)*np.where(wat,.0,1))
    cc=np.clip((g.c-.34+.2*n2-.16*g.ground)/.12,0,1)*.9*~np.isin(m,SMOOTH);ln=np.maximum(ln,cc);lf=np.isin(m,[M['LEAF'],M['WILLOW'],M['HERB']]);ln=np.maximum(ln,np.clip((g.c-.50+.3*n2)/.12,0,1)*.85*lf)
    ik=np.maximum(np.maximum(blk,hat),ln);ik=np.where(m==M['VOID'],1,ik)
    for k,gl in((23,'glass'),(26,'glass'),(16,'cold'),(15,'fire'),(M['EMBER'],'coal')):
        q=m==k
        if q.any():
            d=cv2.distanceTransform(q.astype('u1'),cv2.DIST_L2,5)/u+n2*1.6;c=GLOWS[gl];z=np.where((d>2.2)[...,None],hexs(c[2])[0],np.where((d>.9)[...,None],hexs(c[1])[0],hexs(c[0])[0]));im=np.where(q[...,None],z,im);ik=np.where(q,ln*.6*(k>=100),ik)
    g.ik=ik;im=im*(1-ik[...,None])+INK*ik[...,None];pn=noise(h,w,1.6*u,5,2);pn2=noise(h,w,60*u,6,2);im=im*(1+pn[...,None]*.055+pn2[...,None]*.08)
    return np.clip(im*np.array([1.0,.985,.95],'f4')+np.array([.012,.010,.006],'f4'),0,1)
# --- small growing and lying things, cut straight into the plate
def stamp(ims,g,cx,cy,polys,cols,out):
    S=4;P=[np.array(p,'f4') for p in polys];lo=np.min([p.min(0) for p in P],0)-out-2;hi=np.max([p.max(0) for p in P],0)+out+2;x0,y0=int(cx+lo[0]),int(cy+lo[1]);x1,y1=int(cx+hi[0])+1,int(cy+hi[1])+1
    if x0<1 or y0<1 or x1>=g.w-1 or y1>=g.h-1:return
    for im,wk in ims:
        cv=np.zeros(((y1-y0)*S,(x1-x0)*S,4),'f4');t=wk[min(int(cy),g.h-1),min(int(cx),g.w-1),0]
        for pas in(0,1):
            for p,(c,q) in zip(P,cols):
                pt=((p+[cx-x0,cy-y0])*S).astype('i4')[None];col=tuple((hexs(c)[0]*(1-t)+hexs(q)[0]*t).tolist())+(1.,)
                if pas==0:cv2.polylines(cv,pt,True,tuple(INK.tolist())+(1.,),max(1,int(out*2*S)),cv2.LINE_AA);cv2.fillPoly(cv,pt,tuple(INK.tolist())+(1.,),cv2.LINE_AA)
                else:cv2.fillPoly(cv,pt,col,cv2.LINE_AA)
        cv=cv2.resize(cv,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA);a=np.clip(cv[...,3:],0,1);im[y0:y1,x0:x1]=im[y0:y1,x0:x1]*(1-a)+cv[...,:3]*a/np.maximum(a,1e-3)*np.minimum(a,1)
def blade(x,l,w,k):
    n=6;L=[];R=[]
    for i in range(n+1):
        t=i/n;cx=x+k*l*t*t;cy=-l*t;ww=w*(1-t)**.8;L.append((cx-ww,cy));R.append((cx+ww,cy))
    return L+R[::-1]
def litter(ims,g,reg,seed,px):
    r=np.random.RandomState(seed);A=g.w*g.h/px/px;n=int(A*5.5);k=px/136
    pts=np.stack([r.randint(20,g.w-20,n),r.randint(20,g.h-20,n)],1);pts=pts[np.argsort(pts[:,1])]
    for x,y in pts:
        m=g.m[y,x];q=r.rand()
        if g.pc[y,x] or g.N[y,x,1]<.86 or g.d1[y,x]<9*k:continue
        if m==M['GRASS']:
            if q<.42:
                c=('55896a','d9c05c') if r.rand()<.5 else ('3a6f5c','b0a848');ps=[blade((i-2)*3.4*k+r.randn()*1.2*k,(15+r.rand()*17)*k,2.0*k,(i-2)*.16+r.randn()*.12) for i in range(5)];stamp(ims,g,x,y,ps,[c]*5,1.15*k)
            elif q<.50:
                fc=[('e6c86a','ffd75a'),('b7a2d8','e8a0b8'),('e8ecf0','fff3d8')][r.randint(3)];ps=[blade(0,16*k,1.2*k,.1),blade(-3*k,9*k,1.6*k,-.4)]+[[(1.6*k+4.0*k*np.cos(t)*(1+.35*(i%2)),-17*k+3.6*k*np.sin(t)*(1+.35*(i%2))) for i,t in enumerate(np.linspace(0,6.283,11)[:-1])]];stamp(ims,g,x,y,ps,[('3a6f5c','b0a848')]*2+[fc],1.1*k)
        elif m==M['MARSH'] and q<.40:
            c=('6b8a60','c4b058') if r.rand()<.6 else ('46664f','8f8440');ps=[blade((i-1.5)*3.6*k,(17+r.rand()*22)*k,1.8*k,(i-1.5)*.12+r.randn()*.12) for i in range(4)];stamp(ims,g,x,y,ps,[c]*4,1.15*k)
        elif m in(M['SAND'],M['PATH'],M['ROCKF'],M['SLAB']) and q<(.13 if m!=M['SLAB'] else .05):
            z=(3.4+r.rand()*4.2)*k;ps=[[(z*np.cos(t)*(1+.25*r.rand()),z*.72*np.sin(t)*(1+.2*r.rand())) for t in np.linspace(0,6.283,8)[:-1]]];c=('94a3ba','f2c28a') if r.rand()<.7 else ('c0a9ac','ffe9c0');stamp(ims,g,x,y,ps,[c],1.2*k)
        elif m==M['SAND'] and q<.165:
            ps=[blade((i-1)*3.4*k,(16+r.rand()*16)*k,1.7*k,(i-1)*.25) for i in range(3)];stamp(ims,g,x,y,ps,[('7a9a78','d8cc70')]*3,1.1*k)
def lights(g,land,lamp):
    ny=np.clip(g.N[...,1]*.5+.5,0,1)
    if lamp:
        f=np.clip(g.N@np.array([-.25,.74,.62],'f4'),0,1);return .13+.52*f+.5*g.fire,.05+.0*ny
    W=g.fire*.95+land.get('sun',0)*g.sun;C=land['sky']*(.45+.55*ny)+land.get('moon',0)*g.sun*1.0+g.cold;return W,C
def save(im,f,q=78):
    a=(np.clip(im,0,1)*255+.5).astype('u1');Image.fromarray(a).save(f,quality=q,method=4,**({'alpha_quality':80} if a.shape[2]==4 else {}))
if __name__=='__main__':
    pid,px,src,o=sys.argv[1],float(sys.argv[2]),sys.argv[3],sys.argv[4];b=np.memmap(src,'u1','r');w,h,ch,_=np.frombuffer(b[:16],'i4');n=int(w)*int(h)*int(ch);d=np.frombuffer(b[16:],'f4');A=d[:n].reshape(h,w,ch);B=d[n:].reshape(h,w,ch);J=json.load(open(src+'.json'))
    reg=pid.split('-')[0];land=LAND[reg];seed=sum(map(ord,pid))
    g=prep(B.copy(),px);ims=[]
    for lamp in(0,1):
        W,C=lights(g,land,lamp);im=draw(g,W,C,land,lamp);ims.append((im,g.wk.copy()))
    if os.environ.get('SEA'): # only the water, cut out: it is laid over the ground it covers
        a=cv2.GaussianBlur((g.m==17).astype('f4'),(0,0),.8);save(np.dstack([ims[0][0],np.clip(a*2-.5,0,1)]),f'{o}/{pid}-sea.webp',80);print(pid,'sea',os.path.getsize(f'{o}/{pid}-sea.webp')//1024);sys.exit()
    litter(ims,g,reg,seed,px);save(ims[0][0],f'{o}/{pid}.webp');save(ims[1][0],f'{o}/{pid}-lamp.webp');floor=[i[0] for i in ims];del g
    g=prep(A.copy(),px);full=[]
    for lamp in(0,1):
        W,C=lights(g,land,lamp);full.append(draw(g,W,C,land,lamp))
    # cut every standing thing out with its own outer line, and pack them
    it=[]
    for k in sorted(set(np.unique(g.pc))-{0}):
        q=g.pc==k;ys=np.where(q.any(1))[0];xs=np.where(q.any(0))[0];e=int(4*g.u)+2;y0,y1,x0,x1=max(ys[0]-e,0),min(ys[-1]+e+1,h),max(xs[0]-e,0),min(xs[-1]+e+1,w);qq=q[y0:y1,x0:x1]
        # the outline runs onto whatever is behind: take it only where that is ground or wall, not another thing in front
        dd=cv2.distanceTransform((~qq).astype('u1'),cv2.DIST_L2,5);dep=g.P[y0:y1,x0:x1]@np.array([0,np.sin(.78),np.cos(.78)],'f4');oth=(g.pc[y0:y1,x0:x1]>0)&~qq
        al=np.clip(1.25*g.u-dd+.5,0,1)*np.where(oth,.0,1);al=np.maximum(al,qq);it.append((int(k),x0,y0,al,(slice(y0,y1),slice(x0,x1))))
    from inkfig import pack
    pieces=[]
    if it:
        sz=[i[3].shape for i in it];area=sum(a*b for a,b in sz);wid=int(min(4000,max(np.sqrt(area)*1.08,max(b for a,b in sz)+4)));pos,H=pack(sz,wid)
        for v,nm in((0,''),(1,'-lamp')):
            s=np.zeros((H,wid,4),'f4')
            for i,(k,x0,y0,al,sl) in enumerate(it):
                X,Y=pos[i];hh,ww=al.shape;s[Y:Y+hh,X:X+ww,:3]=np.where((g.pc[sl]==k)[...,None],full[v][sl],INK);s[Y:Y+hh,X:X+ww,3]=al
            save(s,f'{o}/{pid}-up{nm}.webp',78)
        for i,(k,x0,y0,al,sl) in enumerate(it):pieces.append([int(x0),int(y0),int(al.shape[1]),int(al.shape[0]),int(pos[i][0]),int(pos[i][1]),round(J['z'].get(str(k),0),2),k])
    json.dump({'w':int(w),'h':int(h),'top':J['top'],'px':J['px'],'up':pieces,'flames':[[round(a,2) for a in f] for f in J['flames']]},open(f'out/places/{pid}.json','w'))
    if len(sys.argv)>5:
        for v,nm in((0,''),(1,'L')):
            z=floor[v].copy()
            for i in sorted(range(len(it)),key=lambda i:J['z'].get(str(it[i][0]),0)):
                k,x0,y0,al,sl=it[i];z[sl]=z[sl]*(1-al[...,None])+np.where((g.pc[sl]==k)[...,None],full[v][sl],INK)*al[...,None]
            cv2.imwrite(f'/tmp/{pid}{nm}.png',(z[...,::-1]*255).astype('u1'))
    print(pid,w,h,[os.path.getsize(f'{o}/{pid}{s}.webp')//1024 for s in('','-lamp')+(('-up','-up-lamp') if it else ())])
