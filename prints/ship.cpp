#define SHIP
#include "poses.h"
#include "eng.h"
#include <map>
// ./ship <who> [only-dir] : the crew of the Grotto and their captain, the shapes they have in Hearth, every way they stand on the road.
static const F PI=3.14159265f;static bool PV=false;static int OD=-1;
static void refit(Pose&q){fit(q,{.12,0,1},{-.12,0,1},{.6,-.6,-.4},{-.7,-.4,-.6});}
static HP foePose(const std::string&a,int i,int n){HP h;F ph=(F)i/n*6.2832f;
 if(a=="walk"){h=heroPose("run",i*2,8);Pose&q=h.q;q.haR={-.44f,1.00f,.10f+.10f*cosf(ph)};h.sd={-.50,.42,.76};h.sn={.2,.8,-.35};q.haL={.40f,1.02f,.12f-.14f*cosf(ph)};h.trail=.40f;}
 else if(a=="aim"){h=heroPose("swing",0,4);h.q.haL={.36,1.12,.42};}
 else if(a=="swing")h=heroPose("swing",i?2:1,4);
 else if(a=="dash"){h=heroPose("run",i*4+1,8);Pose&q=h.q;lean(q,.12f,0);q.haR={-.30,1.10,.52};h.sd={.06,.12,1};h.sn={.1,1,.1};q.haL={.44,1.06,-.10};h.trail=.75f;}
 else if(a=="open"){h=heroPose("dead",0,2);Pose&q=h.q;move(q,{0,.22f+.01f*i,0});q.footL={.20,.05,.16};q.footR={-.20,.05,-.12};q.head.y-=.02f;q.haR={-.30f,.86f,.34f};h.sd={-.1,-.75,.45};q.haL={.32f,.98f+.03f*i,.36f};}
 else if(a=="dead")h=heroPose("dead",i,2);
 else{h=heroPose("stand",i,n);Pose&q=h.q;q.footR={-.17,.05,.05};q.haL={.34f,.90f,.12f};q.haR={-.36f,.90f,.12f};q.headYaw=0;h.sd={0,-.1,1};h.sn={1,0,0};}
 return h;}
// a keg in both hands, lit
static void keg(H&o,V p,const Pose&q){V b=mix(q.haL,q.haR,.5f)+V{0,.06,.10};U(o,cyl(p,b,.115f,.135f,.03f),S_HAFT,230);for(int s=-1;s<=1;s+=2)U(o,cyl(p,b+V{0,s*.085f,0},.124,.014,.004),S_BLADE,231);U(o,smin(cap(p,b+V{0,.13,0},b+V{.02,.20,.01},.010),cap(p,b+V{.02,.20,.01},b+V{.06,.24,.03},.010),.01),S_STRING,232);U(o,sph(p,b+V{.066,.25,.034},.030),FIRE,233);}
static void weed(H&o,V p,const Pose&q){for(int i=0;i<4;i++)U(o,cap(p,q.head+V{(i-1.5f)*.05f,-.12,.17},q.head+V{(i-1.5f)*.065f,-.30f+.05f*(i%2),.20},.014,.006),S_EXTRA,230+i);}
static void stripes(H&o,V p,const Pose&q){V b=q.chest+V{-.02,-.02,.0};for(int i=0;i<4;i++)U(o,max(fabsf(ell(p,b,{.236,.286,.176}))-.006f,fabsf(p.y-b.y-.16f+.10f*i)-.018f),S_TTRIM,234+i%2);}
int main(int c,char**v){std::string who=v[1];if(c>2){PV=true;OD=atoi(v[2]);}if(getenv("NT"))NT=atoi(getenv("NT"));gLeg=.41f;gBrow=1;
 auto L=[](Head h,Torso t,int hair,int beard,bool trim){Look k;k.head=h;k.torso=t;k.hair=hair;k.beard=beard;k.trim=trim;k.cloak=0;return k;};
 Look k;Arm A=A_NONE;F S=1;PX=160;bool cap_=who=="brinebeard",mon=who=="monkey";
 if(cap_){k=L(TRI,COATT,SHORT_,5,true);A=A_ANCHOR;S=1.46f;PX=136;gEyes=5;}
 else if(mon){k=L(BARE,TUNIC,BALD_,0,false);S=.80f;gMouth=3;gBrow=2;}
 else{k=L(BANDANA,TUNIC,SHORT_,1,false);A=A_CUTLASS;gMouth=3;gEar=1;}
 if(getenv("PXM"))PX=atof(getenv("PXM"));KW=max(1.f,S);
 struct T{const char*a;int n;};static const T TF[]={{"walk",4},{"aim",1},{"swing",2},{"dash",2},{"open",1},{"dead",2},{"stand",4}};
 for(int tag=0;tag<7;tag++){std::string a=TF[tag].a;int n=TF[tag].n;for(int d=0;d<(a=="stand"||a=="dead"?1:5);d++)for(int i=0;i<n;i++){if(PV&&!((OD<0||d==OD||a=="stand"||a=="dead")&&i==min(1,n-1)))continue;F yaw=d*PI/4;
  HP h=foePose(a,i,n);Pose&q=h.q;F ph=(F)i/n*2*PI;bool lit=false;
  if(mon){lit=a=="walk"||a=="stand"||a=="aim";if(a=="walk"||a=="stand"){q.haL={.13f,1.06f+.02f*sinf(ph),.30f};q.haR={-.13f,1.06f+.02f*sinf(ph),.30f};}if(a=="aim"){q.haL={.14,1.70,-.02};q.haR={-.14,1.70,-.02};lean(q,-.06f,0);}if(a=="swing"){if(i==0){q.haL={.16,1.52,.46};q.haR={-.16,1.52,.46};}else{q.haL={.20,1.06,.52};q.haR={-.20,1.06,.52};}}if(a=="dash"){q.haL={.42,1.20,.26};q.haR={-.42,1.02,-.16};}if(a=="open"){q.haL={.13f,1.62f,.10f};q.haR={-.13f,1.62f,.10f};}}
  if(cap_){ // the anchor: over a shoulder on the way, let hang when he is stood, and down hard
   if(a=="walk"){q.haR={-.30f,1.26f+.02f*cosf(ph),.26f};h.sd={-.16,.72,-.68};h.sn={1,.1,0};}
   if(a=="stand"){q.haR={-.44f,.96f+.006f*sinf(ph),.16f};h.sd={-.10,-.62,.70};h.sn={1,.2,.1};q.haL={.30f,.98f,.18f};}
   if(a=="aim"){q.haR={-.30,1.84,.0};h.sd={-.18,.86,-.42};h.sn={1,0,.2};q.haL={.44,1.36,.30};lean(q,-.06f,.05f);}
   if(a=="swing"){if(i==0){q.haR={-.40,1.34,.44};h.sd={-.52,.10,.84};h.sn={.1,1,.1};}else{q.haR={.10,1.02,.56};h.sd={.80,-.12,.58};h.sn={.1,1,.1};}}
   if(a=="dash"){q.haR={-.34,1.10,-.12};h.sd={-.22,-.30,-.92};h.sn={1,.2,0};q.haL={.40,1.24,.40};}
   if(a=="open"){q.haR={-.24f,.92f,.40f};h.sd={-.06,-.70,.62};}}
  refit(q);gTrail=h.trail;gPh=h.ph;Fr3 f3=frame3(q.haR,h.sd,h.sn);bool st=who=="deckhand";
  Fn f=[=](V p){V l=ry(p*(1/S),-yaw);if(h.roll!=0){l=l-V{0,h.lift,0};l.z-=.8f;l=rx(l,-h.roll);}H o=person(l,h.q,k,h.wind,{0,0,0},{0,0,1});if(A!=A_NONE){H w=arms(l,A,f3,{0,0,0},false);if(w.d<o.d)o=w;}if(lit)keg(o,l,h.q);if(cap_)weed(o,l,h.q);if(st)stripes(o,l,h.q);o.d*=S;return o;};
  render({f,nullptr,(h.roll!=0?V{0,.3,0}:V{0,.95,0})*S,(h.roll!=0?2.0f:cap_?2.0f:A!=A_NONE?1.78f:1.5f)*S,1.05f*S,true,tag,d,i});}}}
