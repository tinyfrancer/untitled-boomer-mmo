#include "poses.h"
#include "beasts.h"
#include "eng.h"
#include <map>
// ./cast <who> [only-dir] : every way a figure stands.
static const F PI=3.14159265f;
static bool PV=false;static int OD=-1;
struct Kin{HP h;V bow,bfwd,str;bool drawn=false;};
static V elH={.6,-.6,-.4};
static void refit(Pose&q){fit(q,{.12,0,1},{-.12,0,1},{.6,-.6,-.4},{-.7,-.4,-.6});}
// a staff in the right hand, the left free
static HP wizPose(const std::string&a,int i,int n){HP h=heroPose(a=="cast"||a=="hold"?"idle":a,i,n);Pose&q=h.q;F u=(F)i/n,ph=u*6.2832f;h.sn={1,0,0};
 if(a=="idle"||a=="stand"){q=stand();F b=sinf(ph);q.footL={.14,.05,.10};q.footR={-.16,.05,-.04};q.chest.y+=.008f*b;q.haR={-.43f,1.12f+.006f*b,.26f};h.sd={-.04,1,.04};q.haL={.27f,1.06f+.010f*b,.30f};h.trail=.04f;h.wind=.02f*b;h.ph=ph;}
 else if(a=="run"){q.haR={-.42f,1.02f,.16f+.08f*cosf(ph)};h.sd={.10f,.80f+.05f*sinf(ph),.62f};q.haL={.38f,1.12f,.22f-.14f*cosf(ph)};}
 else if(a=="cast"){lean(q,i==0?-.07f:i==1?.20f:.10f,i==0?.05f:-.08f);q.footL={.16,.05,-.18};q.footR={-.18,.05,i?.32f:.16f};q.haR=i==0?V{-.46,1.62,-.06}:i==1?V{-.16,1.36,.60}:V{-.24,1.24,.46};h.sd=i==0?V{-.12,.92,-.36}:i==1?V{.02,.42,.91}:V{-.02,.74,.67};q.haL=i==0?V{.38,1.30,.36}:i==1?V{.46,1.22,-.06}:V{.36,1.10,.14};h.trail=i==1?.42f:.20f;h.wind=.06f*(i-1);h.ph=i*1.7f;}
 else if(a=="hold"){F b=sinf(ph);lean(q,-.05f,0);q.footL={.18,.05,.04};q.footR={-.18,.05,-.06};q.haR={-.40f,1.60f+.015f*b,.18f};h.sd={-.03,1,.10};q.haL={.40f,1.52f+.02f*b,.26f};h.trail=.26f+.05f*b;h.wind=.05f*b;h.ph=i*2.4f;}
 else if(a=="raise"){q.haR={-.38,1.66,.14};h.sd={-.05,1,.04};q.haL={.40,1.60,.10};}
 else if(a=="hurt"){h.sd={-.30,.90,.2};q.haR={-.56,1.10,.02};}
 else if(a=="dead"){if(i==0){q.haR={-.36,.80,.36};h.sd={.10,.95,.20};}else{q.haR={-.62,1.05,.04};h.sd={-.40,.92,.0};h.sn={0,0,1};}}
 refit(q);return h;}
static Kin bowPose(const std::string&a,int i,int n){Kin k;HP&h=k.h;h=heroPose(a=="shoot"||a=="hold"?"idle":a,i,n);Pose&q=h.q;F u=(F)i/n,ph=u*6.2832f;V x={0,1,0},f={0,0,1};
 if(a=="idle"||a=="stand"){F b=sinf(ph);if(a=="stand"){q=stand();}q.haL={.42f,.98f+.006f*b,.24f};x={-.18,.95,.22};f={.55,-.10,.80};q.haR={-.36f,.98f,.16f};h.trail=.05f;h.wind=.03f*b;h.ph=ph;}
 else if(a=="run"){q.haL={.42f,1.02f,.14f-.08f*cosf(ph)};x={.10,.42,.90};f={.35,-.86,.36};q.haR={-.40f,1.06f,.04f+.20f*cosf(ph)};}
 else if(a=="shoot"||a=="hold"){int s=a=="hold"?0:i;q.footL={.12,.05,.30};q.footR={-.20,.05,-.24};lean(q,s==1?-.02f:.02f,.13f);q.haL={.10,1.40,.62};x={.16,.98,.0};f={-.02,0,1};if(s==0){q.haR={-.20,1.42,.00};k.drawn=true;}else if(s==1)q.haR={-.40,1.46,-.22};else{q.haR={-.36,1.18,.10};q.haL={.20,1.24,.50};}h.trail=s==1?.22f:.08f;h.wind=s==1?-.10f:0;h.ph=s;}
 else if(a=="raise"){q.haL={.40,1.72,.12};x={.2,.6,.75};f={-.3,.8,-.5};q.haR={-.36,1.30,.30};}
 else if(a=="hurt"){q.haL={.40,1.16,.34};x={-.35,.90,.1};f={.5,.2,.85};q.haR={-.50,1.04,.06};}
 else if(a=="dead"){if(i==0){q.haL={.40,.70,.30};x={.1,.45,.88};f={.8,.3,-.3};q.haR={-.30,.72,.36};}else{q.haL={.66,1.12,.05};x={.45,.88,0};f={.88,-.45,0};q.haR={-.60,1.02,.04};}}
 refit(q);k.bow=q.haL+V{0,.02,.05};k.bfwd=f;h.sd=x;h.sn=cross(x,f);k.str=q.haR+V{.05,.02,.05};return k;}
// everybody who isn't you
static HP foePose(const std::string&a,int i,int n){HP h;F ph=(F)i/n*6.2832f;
 if(a=="walk"){h=heroPose("run",i*2,8);Pose&q=h.q;q.haR={-.44f,1.00f,.10f+.10f*cosf(ph)};h.sd={-.50,.42,.76};h.sn={.2,.8,-.35};q.haL={.40f,1.02f,.12f-.14f*cosf(ph)};h.trail=.40f;}
 else if(a=="aim"){h=heroPose("swing",0,4);h.q.haL={.36,1.12,.42};}
 else if(a=="swing")h=heroPose("swing",i?2:1,4);
 else if(a=="dash"){h=heroPose("run",i*4+1,8);Pose&q=h.q;lean(q,.12f,0);q.haR={-.30,1.10,.52};h.sd={.06,.12,1};h.sn={.1,1,.1};q.haL={.44,1.06,-.10};h.trail=.75f;}
 else if(a=="open"){h=heroPose("dead",0,2);Pose&q=h.q;move(q,{0,.22f+.01f*i,0});q.footL={.20,.05,.16};q.footR={-.20,.05,-.12};q.head.y-=.02f;q.haR={-.30f,.86f,.34f};h.sd={-.1,-.75,.45};q.haL={.32f,.98f+.03f*i,.36f};}
 else if(a=="dead")h=heroPose("dead",i,2);
 else if(a=="stand"){h=heroPose("stand",i,n);Pose&q=h.q;q.footR={-.17,.05,.05};q.haL={.34f,.90f,.12f};q.haR={-.36f,.90f,.12f};q.headYaw=0;h.sd={0,-.1,1};h.sn={1,0,0};}
 else h=heroPose(a,i,n);refit(h.q);return h;}
typedef std::initializer_list<std::pair<const char*,int>> List;
static void each(List A,std::function<void(const std::string&,int,int,F,int,int)> go){int tag=0;for(auto&a:A){std::string s=a.first;bool one=s=="stand"||s=="dead1";if(s=="dead1")s="dead";for(int d=0;d<(one?1:5);d++)for(int i=0;i<a.second;i++)if(!PV||((OD<0?true:d==OD)&&i==min(s=="run"?2:1,a.second-1)))go(s,i,a.second,d*PI/4,d,tag);tag++;}}
static V wrap(V p,F yaw,const HP&h,F S){V l=ry(p*(1/S),-yaw);if(h.roll!=0){l=l-V{0,h.lift,0};l.z-=.8f;l=rx(l,-h.roll);}return l;}
struct Suit{Look k;};
int main(int c,char**v){std::string who=v[1];if(c>2){PV=true;OD=atoi(v[2]);}if(getenv("NT"))NT=atoi(getenv("NT"));if(getenv("PXM"))PX=atof(getenv("PXM"));
 auto L=[](Head h,Torso t,bool gr,int cl,Off off,int beard,int hair,bool mask,bool trim){Look k;k.head=h;k.torso=t;k.greaves=gr;k.cloak=cl;k.off=off;k.beard=beard;k.hair=hair;k.mask=mask;k.trim=trim;return k;};
 std::map<std::string,Look> W={
  {"w-road",L(BARE,JERK,false,1,ROUND_,1,0,false,false)},{"w-stud",L(CAPP,STUD,false,1,ROUND_,1,0,false,false)},{"w-plate",L(HELM,PLATET,true,1,HEATER_,1,0,false,true)},{"w-militia",L(CAPP,PLATET,true,1,ROUND_,1,0,false,true)},{"w-rags",L(BANDANA,STUD,false,2,ROUND_,1,0,false,false)},{"w-oil",L(SOU,COATT,false,0,ROUND_,1,0,false,true)},{"w-grave",L(HELM,PLATET,true,1,ROUND_,1,0,false,true)},{"w-drover",L(BROAD,COATT,false,2,ROUND_,1,0,false,true)}};
 std::map<std::string,Look> Z={
  {"z-plain",L(BARE,ROBET,false,0,NONE_,2,1,false,false)},{"z-hat",L(HATH,ROBET,false,3,ORB_,2,1,false,true)},{"z-hood",L(HOODH,ROBET,false,0,ORB_,2,1,false,true)},{"z-wool",L(HOODH,ROBET,false,0,NONE_,2,1,false,true)},{"z-lamp",L(HOODH,ROBET,false,0,LANT_,2,1,false,true)},{"z-cowl",L(COWLH,COATT,false,0,ORB_,2,1,false,true)},{"z-oil",L(SOU,COATT,false,0,ORB_,2,1,false,true)}};
 std::map<std::string,Look> R={
  {"r-hide",L(BARE,JERK,false,2,QUIV_,0,1,false,false)},{"r-hood",L(HOODH,COATT,false,2,QUIV_,0,1,false,true)},{"r-stud",L(CAPP,STUD,false,2,QUIV_,0,1,false,false)},{"r-scarf",L(BANDANA,JERK,false,2,QUIV_,0,1,false,false)},{"r-oil",L(SOU,COATT,false,0,QUIV_,0,1,false,true)},{"r-grave",L(HOODH,STUD,false,2,QUIV_,0,1,false,true)},{"r-carter",L(BROAD,COATT,false,2,QUIV_,0,1,false,true)},{"r-watch",L(COWLH,COATT,false,2,QUIV_,0,1,false,true)}};
 const List TW={{"idle",4},{"run",8},{"swing",4},{"crush",3},{"raise",2},{"hurt",1},{"dead",2},{"stand",4}},TZ={{"idle",4},{"run",8},{"cast",3},{"hold",2},{"raise",2},{"hurt",1},{"dead",2},{"stand",4}},TR={{"idle",4},{"run",8},{"shoot",3},{"hold",1},{"raise",2},{"hurt",1},{"dead",2},{"stand",4}};
 const F HS=.93f; // the approved hero stood 1.0 in the hall; everyone is a touch smaller on the road
 (void)HS;
 auto body=[&](const HP&h){gTrail=h.trail;gPh=h.ph;};
 std::map<std::string,Arm> AW={{"a-sword",A_SWORD},{"a-axe",A_AXE},{"a-cutlass",A_CUTLASS},{"a-pick",A_PICK},{"a-fell",A_FELL},{"a-maul",A_MAUL},{"a-leaf",A_LEAF},{"a-hook",A_HOOK},{"a-staff1",A_STAFF1},{"a-staff2",A_STAFF2},{"a-staff3",A_STAFF3},{"a-bow1",A_BOW1},{"a-bow2",A_BOW2}};
 V BC={0,.95,0};F BR=1.30f;
 if(W.count(who)){Look k=W[who];each(TW,[&](const std::string&a,int i,int n,F yaw,int d,int tag){HP h=heroPose(a,i,n);if(a=="stand"){h.q.haL={.36f,.96f,.16f};h.shn={.55,.1,.85};refit(h.q);}body(h);Fn f=[=](V p){return person(wrap(p,yaw,h,1),h.q,k,h.wind,h.q.haL+V{.05,.06,.03},h.shn);};render({f,nullptr,h.roll!=0?V{0,.3,0}:BC,h.roll!=0?1.5f:BR,1.05f,true,tag,d,i});});}
 else if(Z.count(who)){Look k=Z[who];each(TZ,[&](const std::string&a,int i,int n,F yaw,int d,int tag){HP h=wizPose(a,i,n);body(h);Fn f=[=](V p){return person(wrap(p,yaw,h,1),h.q,k,h.wind,{0,0,0},{0,0,1});};render({f,nullptr,h.roll!=0?V{0,.3,0}:BC,h.roll!=0?1.5f:BR,1.0f,true,tag,d,i});});}
 else if(R.count(who)){Look k=R[who];each(TR,[&](const std::string&a,int i,int n,F yaw,int d,int tag){Kin b=bowPose(a,i,n);HP h=b.h;body(h);Fn f=[=](V p){return person(wrap(p,yaw,h,1),h.q,k,h.wind,{0,0,0},{0,0,1});};render({f,nullptr,h.roll!=0?V{0,.3,0}:BC,h.roll!=0?1.5f:BR,1.0f,true,tag,d,i});});}
 else if(AW.count(who)){Arm A=AW[who];int cls=A<=A_HOOK?0:A<=A_STAFF3?1:2;Look k=cls==0?W["w-plate"]:cls==1?Z["z-hood"]:R["r-hood"];
  each(cls==0?TW:cls==1?TZ:TR,[&](const std::string&a,int i,int n,F yaw,int d,int tag){HP h;Fr3 f3;V str={0,0,0};bool dr=false;if(cls==2){Kin b=bowPose(a,i,n);h=b.h;f3=frame3(b.bow,h.sd,h.sn);str=b.str;dr=b.drawn;}else{h=cls==1?wizPose(a,i,n):heroPose(a,i,n);if(a=="stand"&&cls==0){h.q.haL={.36f,.96f,.16f};h.shn={.55,.1,.85};refit(h.q);h.sd={-.25,-.35,.9};h.sn={1,.3,0};}f3=frame3(h.q.haR,h.sd,h.sn);}
   body(h);Fn f=[=](V p){return arms(wrap(p,yaw,h,1),A,f3,str,dr);};Fn oc=[=](V p){return person(wrap(p,yaw,h,1),h.q,k,h.wind,h.q.haL+V{.05,.06,.03},h.shn);};
   V bc=f3.h+f3.x*(cls==0?.42f:.0f);bc=ry(bc,yaw);if(h.roll!=0)bc={0,.3,0};render({f,oc,bc,h.roll!=0?2.2f:cls==0?.85f:cls==1?1.36f:1.0f,.01f,false,tag,d,i});});}
 else if(who.substr(0,4)=="pic-"){ // a weapon alone, for the book
  Arm A=AW["a-"+who.substr(4)];int cls=A<=A_HOOK?0:A<=A_STAFF3?1:2;PX=cls==0?150:cls==1?96:130;V dir=norm(V{.62,.80,0});V Zr={0,SI,CO};dir=norm(V{.62f,.80f*CO,-.80f*SI});Fr3 f3=frame3(cls==0?dir*-.38f:V{0,0,0},dir,Zr*-1.f);if(cls==2)f3=frame3(V{.05,.0,0},dir,Zr);Fn f=[=](V p){return arms(p-V{0,2,0},A,f3,{0,0,0},false);};if(A==A_STAFF1||A==A_STAFF2||A==A_STAFF3){PX=170;f3.h=dir*-.78f;f=[=](V p){return arms(p-V{0,2,0},A,f3,{0,0,0},false);};}
  render({f,nullptr,{0,2,0},cls==1?1.0f:1.05f,.01f,false,0,0,0});}
 else{
  struct FD{Look k;Arm a,b;F S,px;};
  std::map<std::string,FD> M={
   {"rag",{L(BANDANA,JERK,false,0,NONE_,0,0,true,false),A_KNIFE,A_KNIFE,.98f,160}},
   {"raider",{L(HOODH,COATT,false,0,NONE_,2,0,false,true),A_GAFF,A_NONE,.98f,160}},
   {"goblin",{L(BARE,JERK,false,0,NONE_,0,1,false,false),A_LADLE,A_NONE,.78f,160}},
   {"miner",{L(GOBCAP,JERK,false,0,NONE_,0,0,false,false),A_PICK,A_NONE,.80f,160}},
   {"big-rag",{L(BANDANA,STUD,false,2,NONE_,0,0,true,false),A_CLEAVER,A_KNIFE,1.42f,136}},
   {"big-goblin",{L(CROWNH,COATT,false,1,NONE_,0,0,false,true),A_LADLE,A_NONE,1.36f,136}},
   {"hollis",{L(BROAD,STUD,false,1,NONE_,1,0,false,true),A_CLEAVER,A_CLEAVER,1.42f,136}},
   {"innkeeper",{L(BARE,APRONT,false,0,NONE_,0,1,false,false),A_NONE,A_NONE,1.f,160}},
   {"outfitter",{L(BARE,COATT,false,0,NONE_,0,3,false,true),A_NONE,A_NONE,1.f,160}},
   {"fettler",{L(BARE,APRONT,false,0,NONE_,1,0,false,false),A_MAUL,A_NONE,1.f,160}}};
  if(M.count(who)){FD D=M[who];if(who=="goblin"||who=="miner"||who=="big-goblin"){D.k.kind=1;}if(!getenv("PXM"))PX=D.px;KW=max(1.f,D.S);F S=D.S;bool ppl=who=="innkeeper"||who=="outfitter"||who=="fettler";
   List TF={{"walk",4},{"aim",1},{"swing",2},{"dash",2},{"open",1},{"dead1",2},{"stand",4}},TP={{"stand",4}};bool big=S>1.2f;
   each(ppl?TP:TF,[&](const std::string&a,int i,int n,F yaw,int d,int tag){HP h=foePose(a,i,n);if(who=="fettler"){h.q.haR={-.40,.98,.16};h.sd={-.10,-.86,.30};h.sn={0,.3,1};refit(h.q);}if(who=="innkeeper"){h.q.haL={.17,1.02,.26};h.q.haR={-.17,1.0,.27};refit(h.q);}if(who=="raider"&&(a=="walk")){h.sd={.10,.85,.50};}if(who=="raider"&&a=="aim"){h.q.haR={-.40,1.30,-.10};h.sd={.10,.05,1};refit(h.q);}if(who=="raider"&&a=="swing"){h.q.haR=i?V{-.12,1.12,.66}:V{-.24,1.20,.40};h.sd={.05,-.05,1};refit(h.q);}
    if(who=="raider"&&a=="open")h.sd={-.1,.9,.2};body(h);Look k=D.k;Fr3 f3=frame3(h.q.haR,h.sd,h.sn);V ld=a=="walk"||a=="dash"?V{.45,.3,.85}:a=="open"?V{.1,-.7,.4}:V{.3,.35,.9};if(a=="dead")ld={.9,.2,.1};Fr3 g3=frame3(h.q.haL,ld,a=="dead"?V{0,0,1}:V{-.1,1,-.2});Arm A=D.a,B=D.b;
    Fn f=[=](V p){V l=wrap(p,yaw,h,S);H o=person(l,h.q,k,h.wind,{0,0,0},{0,0,1});if(A!=A_NONE){H w=arms(l,A,f3,{0,0,0},false);if(w.d<o.d)o=w;}if(B!=A_NONE){H w=arms(l,B,g3,{0,0,0},false);if(w.d<o.d){o=w;o.p+=10;}}o.d*=S;return o;};
    render({f,nullptr,(h.roll!=0?V{0,.3,0}:BC)*S,(h.roll!=0?1.6f:who=="raider"?2.15f:D.a!=A_NONE?1.78f:1.38f)*S,1.05f*S,true,tag,d,i});(void)big;});}
  else if(who=="rat"||who=="big-rat"||who=="crab"||who=="big-crab"||who=="crawler"||who=="big-crawler"||who=="lurker"||who=="big-lurker"){bool B=who[0]=='b';std::string w=B?who.substr(4):who;F S=w=="rat"?(B?1.95f:1.12f):w=="lurker"?(B?1.75f:1.02f):(B?1.75f:.92f);if(!getenv("PXM"))PX=B?136:160;KW=S;
   each({{"walk",4},{"aim",1},{"swing",2},{"dash",2},{"open",1},{"dead1",2}},[&](const std::string&a,int i,int n,F yaw,int d,int tag){BP b;F ph=(F)i/n*2*PI;b.ph=ph;if(a=="walk")b.run=1;if(a=="aim"){b.crouch=1;b.claw=1;}if(a=="swing"){b.gape=i?1:.4f;b.claw=i?.25f:.7f;b.leap=w=="rat"?(i?.8f:.4f):w=="lurker"?.5f*i:0;b.tongue=w=="lurker"&&i?1:0;}if(a=="dash"){b.leap=1;b.run=.6f;b.gape=.6f;b.ph=i*PI;if(w=="crab"){b.leap=0;b.run=1;b.claw=.35f;b.ph=i*PI+.6f;}if(w=="crawler"){b.ball=1;b.ph=i*.45f;}}if(a=="open"){b.limp=1;}if(a=="dead"){b.limp=1;b.flip=i?1:.45f;}
    Fn f=[=](V p){V l=ry(p*(1/S),-yaw);H o=w=="rat"?rat(l,b,B):w=="lurker"?toad(l,b,B):crab(l,b,w=="crawler");o.d*=S*.92f;return o;};
    F r=w=="rat"?1.02f:w=="lurker"?1.05f:1.0f;V bc=V{0,.34,0}*S;if(b.tongue>0)r=1.5f;render({f,nullptr,bc,r*S,(w=="rat"?.80f:.92f)*S,true,tag,d,i});});}
  else if(who=="wick"||who=="calling"||who=="wisp"){for(int i=0;i<8;i++){if(PV&&i!=1)continue;int m=who!="wick";Fn f=[=](V p){return spirit(p,i/8.f,m);};render({f,nullptr,{0,.35,0},.55f,.01f,false,0,0,i});}}
  else if(who=="crow"){for(int i=0;i<8;i++){if(PV&&i!=1)continue;Fn f=[=](V p){return crowOnPost(p,i/8.f);};render({f,nullptr,{0,.72,0},.82f,.6f,true,0,0,i});}}
  else{fprintf(stderr,"who is %s\n",who.c_str());return 1;}}
}
