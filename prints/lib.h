#pragma once
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <thread>
#include <atomic>
#include <algorithm>
#include <string>
using std::min; using std::max;
typedef float F;
struct V{F x,y,z;};
static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}
static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
static inline V operator*(V a,F s){return{a.x*s,a.y*s,a.z*s};}
static inline V operator*(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};}
static inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static inline F len(V a){return sqrtf(dot(a,a));}
static inline V norm(V a){F l=len(a);return l>1e-9f?a*(1/l):V{0,1,0};}
static inline F cl(F x,F a,F b){return x<a?a:(x>b?b:x);}
static inline F cl1(F x){return cl(x,0,1);}
static inline F mix(F a,F b,F t){return a+(b-a)*t;}
static inline V mix(V a,V b,F t){return a+(b-a)*t;}
static inline F ss(F a,F b,F x){F t=cl1((x-a)/(b-a));return t*t*(3-2*t);}
static inline F fr(F x){return x-floorf(x);}
static inline F h1(F n){return fr(sinf(n*127.1f+3.7f)*43758.5453f);}
static inline F h2(F a,F b){return fr(sinf(a*127.1f+b*311.7f)*43758.5453f);}
static inline V rx(V p,F a){F c=cosf(a),s=sinf(a);return{p.x,c*p.y-s*p.z,s*p.y+c*p.z};}
static inline V ry(V p,F a){F c=cosf(a),s=sinf(a);return{c*p.x+s*p.z,p.y,-s*p.x+c*p.z};}
static inline V rz(V p,F a){F c=cosf(a),s=sinf(a);return{c*p.x-s*p.y,s*p.x+c*p.y,p.z};}
static inline F vn(F x,F y){F i=floorf(x),j=floorf(y),u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
 return mix(mix(h2(i,j),h2(i+1,j),u),mix(h2(i,j+1),h2(i+1,j+1),u),v);}
static inline F fbm(F x,F y){return .5f*vn(x,y)+.3f*vn(x*2.1f+7,y*2.1f+3)+.2f*vn(x*4.3f+1,y*4.3f+9);}
// ---- primitives
static inline F sph(V p,V c,F r){return len(p-c)-r;}
static inline F ell(V p,V c,V r){V q=p-c;V a={q.x/r.x,q.y/r.y,q.z/r.z};F k0=len(a);V b={a.x/r.x,a.y/r.y,a.z/r.z};F k1=len(b);return k1>1e-6f?k0*(k0-1)/k1:-min(r.x,min(r.y,r.z));}
static inline F cap(V p,V a,V b,F ra,F rb){V pa=p-a,ba=b-a;F h=cl1(dot(pa,ba)/dot(ba,ba));return len(pa-ba*h)-mix(ra,rb,h);}
static inline F cap(V p,V a,V b,F r){return cap(p,a,b,r,r);}
static inline F box(V p,V c,V b,F r=0){V q=p-c;q={fabsf(q.x)-b.x+r,fabsf(q.y)-b.y+r,fabsf(q.z)-b.z+r};V m={max(q.x,0.f),max(q.y,0.f),max(q.z,0.f)};return len(m)+min(max(q.x,max(q.y,q.z)),0.f)-r;}
static inline F cyl(V p,V c,F r,F h,F rd=0){V q=p-c;F dx=sqrtf(q.x*q.x+q.z*q.z)-r+rd,dy=fabsf(q.y)-h+rd;return min(max(dx,dy),0.f)+sqrtf(max(dx,0.f)*max(dx,0.f)+max(dy,0.f)*max(dy,0.f))-rd;}
static inline F tor(V p,V c,F R,F r){V q=p-c;F a=sqrtf(q.x*q.x+q.z*q.z)-R;return sqrtf(a*a+q.y*q.y)-r;}
static inline F smin(F a,F b,F k){F h=cl1(.5f+.5f*(b-a)/k);return mix(b,a,h)-k*h*(1-h);}
static inline F smax(F a,F b,F k){return -smin(-a,-b,k);}
struct H{F d;int m;int p;};
static inline void U(H&h,F d,int m,int p){if(d<h.d){h.d=d;h.m=m;h.p=p;}}
enum{FLOOR=1,WALL,STEEL,RED,LEATHER,SKIN,HAIR,BLUE,GOLD,BONE,KCLOTH,KARM,SHROUD,RUST,FIRE,COLD,WATER,WOOD,PLASTER,ROOF,OIL,WHITE,GLASS,ROPE,MOSS,WINDOW,PAINT,BOOT,IRON,COBBLE,TROUS,CAT,KCLOAK,DARK};
// two bone joint
static V elbow(V a,V b,F l1,F l2,V hint){V d=b-a;F L=len(d);F m=min(L,(l1+l2)*.999f);V u=d*(1/L);F x=(l1*l1-l2*l2+m*m)/(2*m);F h=sqrtf(max(0.f,l1*l1-x*x));V n=hint-u*dot(hint,u);n=norm(n);return a+u*x+n*h;}
// sword along unit axis dir from hand h; flat normal n
static void sword(H&o,V p,V h,V dir,V nrm,F L,F w,int m,int id,int gm=GOLD){V x=norm(dir),z=norm(nrm-x*dot(nrm,x)),y=cross(z,x);V q=p-h;V l={dot(q,x),dot(q,y),dot(q,z)};
 F t=cl((l.x-.12f)/L,0,1);F ww=w*(t<.82f?mix(1.f,.8f,t/.82f):.8f*(1-t)/.18f);
 F a=max(fabsf(l.y)-ww,max(.12f-l.x,l.x-.12f-L));F th=.022f*(1-.7f*cl1(fabsf(l.y)/max(ww,.01f)))+ .004f;th-=.010f*ss(.012f,.0f,fabsf(l.y)-.004f)*(t<.7f);
 U(o,max(a,fabsf(l.z)-th)*.7f,m,id);
 U(o,cap(l,{.1f,-w*2.1f,0},{.1f,w*2.1f,0},.026f),gm,id+1);U(o,sph(l,{.1f,-w*2.1f,0},.036f),gm,id+1);U(o,sph(l,{.1f,w*2.1f,0},.036f),gm,id+1);
 U(o,cap(l,{-.13f,0,0},{.1f,0,0},.024f),LEATHER,id+2);U(o,sph(l,{-.155f,0,0},.043f),gm,id+1);}
