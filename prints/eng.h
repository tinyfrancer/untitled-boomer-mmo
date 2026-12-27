#pragma once
#ifdef SHIP
#include "fig2.h"
#else
#include "fig.h"
#endif
#include <functional>
#include <cstring>
#include <unistd.h>
typedef std::function<H(V)> Fn;
struct Light{V p;F pw;F soft;};
static std::vector<Light> LT={{{-1.9,1.5,1.5},3.0,9},{{2.1,1.4,-.7},2.9,9},{{.75,2.6,2.2},2.75,9},{{-4,9,6},0,14},{{-1.4,9,2.2},0,7}};
static F PX=160,KW=1;static const F camE=.78f;static const F SI=sinf(camE),CO=cosf(camE);
static int NT=4;
template<class X>static void par(int n,X f){std::atomic<int> r{0};std::vector<std::thread> T;auto w=[&]{for(;;){int i=r++;if(i>=n)break;f(i);}};for(int i=0;i<NT;i++)T.emplace_back(w);for(auto&t:T)t.join();}
static bool emis(int m){return m==FIRE||m==COLD||m==GLASS||m==WINDOW||m==S_GLOW;}
struct Job{Fn f;Fn occ;V c;F r;/*bounding ball*/ F sh;/*shadow reach*/bool floor=true;int tag,dir,fr;F lift=0;};
static F shadowRay(const Fn&f,V p,V l,F soft,V bc,F br){V d=l-p;F L=len(d);d=d*(1/L);F t=.03f,r=1;F end=min(L-.05f,6.f);
 // skip to the ball round it, and stop on leaving it
 V oc=p-bc;F b=dot(oc,d),c=dot(oc,oc)-br*br;F q=b*b-c;if(q<0)return 1;q=sqrtf(q);if(-b+q<0)return 1;t=max(t,-b-q);end=min(end,-b+q);
 for(int i=0;i<60&&t<end;i++){H h=f(p+d*t);if(emis(h.m)&&h.d<.06f){t+=.05f;continue;}r=min(r,soft*h.d/t);if(h.d<.0015f)return 0;t+=cl(h.d,.012f,.35f);}return cl1(r);}
// One figure, one frame, on a bare floor, to stdout: only the part of the sheet it covers.
static void render(const Job&J){const V R={1,0,0},Up={0,CO,-SI},D={0,-SI,-CO};const int B=8;int nl=LT.size(),ch=9+nl;F ps=1/PX;
 // the window: the ball round the figure and the shadow it throws
 F cx=J.c.x,cy=dot(J.c,Up);F rs=J.r+.06f;F x0=min(cx-rs,cx-J.sh*1.45f*0-rs),x1=cx+max(rs,J.sh),y0=min(cy-rs,-J.sh*SI),y1=max(cy+rs,J.sh*SI);x0=min(x0,-J.sh);
 int A=(int)ceilf(y1/ps/B)*B,BB=(int)ceilf(-y0/ps/B)*B;int lx=(int)ceilf(-x0/ps/B)*B,rx_=(int)ceilf(x1/ps/B)*B;int W=lx+rx_,Hh=A+BB;
 std::vector<F> buf((size_t)W*Hh*ch,0.f);int bw=W/B,bh=Hh/B;std::vector<F> st(bw*bh,-1);F cone=B*.5f*1.4143f*ps+.002f;
 auto org=[&](F x,F y){return R*((x-lx)*ps)+Up*((A-y)*ps)-D*9.f;};
 par(bh,[&](int j){for(int i=0;i<bw;i++){V o=org(i*B+B*.5f,j*B+B*.5f);V oc=o-J.c;F b=dot(oc,D),c=dot(oc,oc)-powf(J.r+cone,2);F q=b*b-c;if(q<0)continue;q=sqrtf(q);F t=-b-q,e=-b+q;for(int k=0;k<160&&t<e;k++){F d=J.f(o+D*t).d;if(d<cone){st[j*bw+i]=max(0.f,t-cone*1.5f);break;}t+=max(d*.86f-.0f,.004f);}}});
 par(Hh,[&](int y){for(int x=0;x<W;x++){F*b=&buf[((size_t)y*W+x)*ch];V o=org(x+.5f,y+.5f);F t=st[(y/B)*bw+x/B];H h{1e9,0,0};bool hit=false;
   // the plane it stands on
   F tf=(o.y+J.lift)/SI;V pf=o+D*tf;
   if(t>=0){for(int i=0;i<200;i++){h=J.f(o+D*t);if(h.d<.0011f){hit=true;break;}t+=h.d*.86f;if(t>tf||t>18)break;}}
   if(hit&&J.occ){V oc=o-J.c;F b0=dot(oc,D),c0=dot(oc,oc)-powf(2.2f,2);F q=b0*b0-c0;F u=q<0?t:max(0.f,-b0-sqrtf(q));for(int i=0;i<200&&u<t-.004f;i++){F d=J.occ(o+D*u).d;if(d<.0011f){hit=false;break;}u+=max(d*.86f,.0015f);}if(!hit)continue;}
   if(!hit){if(!J.floor)continue;F ex=(pf.x)/(1.05f*J.sh),ez=(pf.z)/(1.02f*J.sh);if(ex*ex+ez*ez>1)continue;b[0]=pf.x;b[1]=pf.y;b[2]=pf.z;b[4]=1;b[6]=FLOOR;b[7]=1;b[8]=1;F s=shadowRay(J.f,pf+V{0,.012,0},LT[nl-1].p,LT[nl-1].soft,J.c,J.r);F e=sqrtf(ex*ex+ez*ez);b[9+nl-1]=1-(1-s)*cl1((1-e)/.18f);continue;}
   V p=o+D*t;const F e=.0022f;V k1={1,-1,-1},k2={-1,-1,1},k3={-1,1,-1},k4={1,1,1};V n=norm(k1*J.f(p+k1*e).d+k2*J.f(p+k2*e).d+k3*J.f(p+k3*e).d+k4*J.f(p+k4*e).d);
   b[0]=p.x;b[1]=p.y;b[2]=p.z;b[3]=n.x;b[4]=n.y;b[5]=n.z;b[6]=h.m;b[7]=h.p;F ao=0,sc=1;for(int j=1;j<=5;j++){F q=.045f*j*j*.55f;V z=p+n*q;ao+=(q-min(J.f(z).d,z.y+J.lift))*sc;sc*=.62f;}b[8]=cl1(1-1.9f*ao);
   for(int l=0;l<nl-1;l++){Light L=LT[l];if(KW!=1&&L.pw>0){L.p=L.p*KW;}V d=L.p-p;F dist=len(d);d=d*(1/dist);F nd=max(0.f,dot(n,d)*.88f+.12f);F ds=dist/KW;F att=L.pw>0?L.pw/(1+.55f*ds+.42f*ds*ds):1.f;if(nd*att<.004f)continue;b[9+l]=nd*att*shadowRay(J.f,p+n*.012f,L.p,L.soft,J.c,J.r);}}});
 int hd[8]={W,Hh,ch,A,J.tag,J.dir,J.fr,lx};fwrite(hd,4,8,stdout);fwrite(buf.data(),4,buf.size(),stdout);fflush(stdout);}
