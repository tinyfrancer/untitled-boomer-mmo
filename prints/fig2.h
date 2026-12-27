#pragma once
#include "people.h"
// Slots: what a part is made of is decided when it is inked, so one drawing serves several suits.
enum{S_HEAD=60,S_HTRIM,S_TORSO,S_TTRIM,S_SLEEVE,S_ARM,S_LEGS,S_KNEE,S_SKIRT,S_CLOAK,S_OFF,S_OFF2,S_OFF3,S_HAIR,S_BOOT,S_BELT,S_GLOVE,S_PAUL,S_SKIN,S_PLUME,S_BLADE,S_FIT,S_HAFT,S_GEM,S_STRING,S_BEARD,S_EXTRA,S_EXTRA2,S_GLOW,S_EYE,S_TOOTH,S_BELLY,S_NECK,S_WRIST};
enum Head{BARE,HELM,CAPP,BANDANA,HOODH,COWLH,HATH,SOU,BROAD,GOBCAP,CROWNH,SKULL,NASAL,FLAPS,TRI,SLOUCH,MUSH,KNIT,TURB,FLATC,STRAW,WIG,BOWL};
static int gEyes=0,gMouth=0,gEar=0,gBrow=0,gFem=0; // eyes: 0 dots 1 creased shut 2 a patch 3 glasses 4 a monocle 5 heavy lids; mouth: 0 a line 1 a laugh 2 a smirk 3 a grin 4 an o
enum Torso{JERK,STUD,COATT,PLATET,ROBET,APRONT,TUNIC,MAILT,DISC};
enum Off{NONE_,ROUND_,HEATER_,ORB_,LANT_,QUIV_,KITE_,SCALE_,SHELL_,SPY_};
struct Look{int neckl=0,wrist=0;Head head=BARE;Torso torso=JERK;bool greaves=false;int cloak=1;Off off=NONE_;int beard=1;int hair=0;bool mask=false;bool trim=false;int kind=0;/*0 human 1 goblin*/F big=1,headk=1;};
static F fold(F an,F t,F k){return (.010f+.030f*t)*(sinf(an*k)+.5f*sinf(an*(k*1.9f)+2));}

static void shieldAt(H&o,V p,V c,V n,Off kind){V z=norm(n),x=norm(cross({0,1,0},z)),y=cross(z,x);V r=p-c;V l={dot(r,x),dot(r,y),dot(r,z)};
 if(kind==HEATER_){F bow=.16f*(l.x*l.x)+.08f*l.y*l.y;F ww=.25f*(l.y>-.05f?1.f:sqrtf(max(0.f,1-powf((-.05f-l.y)/.36f,2.f))));F out=max(fabsf(l.x)-ww,max(l.y-.27f,-l.y-.41f));
  U(o,max(out,fabsf(l.z+bow)-.018f)*.8f,S_OFF,170);U(o,max(max(out,-(out+.032f)),fabsf(l.z+bow)-.03f)*.8f,S_OFF2,171);
  F cr=min(max(fabsf(l.x)-.026f,out+.03f),max(fabsf(l.y-.05f)-.026f,out+.03f));U(o,max(cr,fabsf(l.z+bow-.012f)-.014f)*.8f,S_OFF3,172);U(o,sph(l,{0,.05,.012},.05),S_OFF3,173);}
 else if(kind==KITE_){F bow=.18f*l.x*l.x+.10f*l.y*l.y;F ww=.27f*(l.y>.08f?1.f:sqrtf(max(0.f,1-powf((.08f-l.y)/.62f,1.7f))));F out=max(fabsf(l.x)-ww,max(l.y-.33f+.35f*l.x*l.x,-l.y-.54f));U(o,max(out,fabsf(l.z+bow)-.018f)*.75f,S_OFF,170);U(o,max(max(out,-(out+.036f)),fabsf(l.z+bow)-.031f)*.75f,S_OFF2,171);F cr=min(max(fabsf(l.x)-.030f,out+.03f),max(fabsf(l.y-.09f)-.030f,out+.03f));U(o,max(cr,fabsf(l.z+bow-.012f)-.014f)*.75f,S_OFF3,172);}
 else if(kind==SCALE_){F bow=.22f*l.x*l.x+.12f*l.y*l.y;F ww=.27f*sqrtf(max(0.f,1-powf(fabsf(l.y+.02f)/.38f,2.6f)));F out=max(fabsf(l.x)-ww,fabsf(l.y+.02f)-.38f);F row=(l.y+.4f)/.115f;int j=(int)floorf(row);F u=fr(row),x=(l.x/.115f+(j%2)*.5f);F lip=.020f*(1-u)*(1-1.2f*powf(fabsf(fr(x)-.5f)*2,2.f)*.5f);U(o,max(out,fabsf(l.z+bow)-.014f-lip)*.6f,S_OFF,170);U(o,max(max(out,-(out+.030f)),fabsf(l.z+bow)-.036f)*.7f,S_OFF2,171);}
 else if(kind==SHELL_){F d=ell(l,{0,0,-.02},{.30,.34,.13});F an=atan2f(l.x,l.y),r=len(V{l.x,l.y,0});d+=.012f*(1-ss(0,.10f,fabsf(fr(an*6/6.2832f)-.5f)*2))*cl1(r*9-1)+.010f*(1-ss(0,.022f,fabsf(r-.13f)));U(o,max(d,-(l.z+.045f))*.7f,S_OFF,170);U(o,max(ell(l,{0,0,-.02},{.325,.365,.12}),fabsf(l.z+.045f)-.022f)*.7f,S_OFF2,171);for(int i=0;i<4;i++){F a=i*1.7f+.5f;U(o,ell(l,{.17f*sinf(a),.20f*cosf(a),.055f},{.075,.055,.028}),S_OFF3,172);}}
 else{F rr=sqrtf(l.x*l.x+l.y*l.y),bow=.30f*rr*rr;F gr=.006f*(1-ss(0,.012f,fabsf(fr(l.x/.12f+.5f)-.5f)*.12f));U(o,max(rr-.30f,fabsf(l.z+bow)-.018f+gr)*.8f,S_OFF,170);U(o,max(fabsf(rr-.285f)-.028f,fabsf(l.z+bow)-.032f)*.8f,S_OFF2,171);U(o,ell(l,{0,0,.012},{.085,.085,.06}),S_OFF2,172);
  for(int i=0;i<6;i++){F a=i*1.0472f;U(o,sph(l,{.285f*cosf(a),.285f*sinf(a),-.30f*.081f+.03f},.022),S_OFF3,173);}}}

// ---- hair, by the names the game keeps: short long braid shaggy bald ponytail topknot curly mohawk bob twin_braids
enum Hair{SHORT_,LONG_,BRAID_,SHAGGY_,BALD_,PONY_,KNOT_,CURLY_,MOHAWK_,BOB_,TWIN_};
static void plait(H&o,V l,V a,V b,V c,F r,int n,int id){for(int i=0;i<n;i++){F t=(i+.5f)/n;V q=mix(mix(a,b,t),mix(b,c,t),t);F k=r*(1-.35f*t);U(o,ell(l,q+V{(i%2?1:-1)*k*.22f,0,0},{k*1.05f,r*1.15f,k}),S_HAIR,id+i%2);}V e=c;U(o,cap(l,e+V{0,.012f,0},e+V{0,-.05f,.0f},r*.55f,.006f),S_HAIR,id+2);U(o,cyl(l,e+V{0,.018f,0},r*.62f,.010f,.004f),S_FIT,id+3);}
static void hairdo(H&o,V l,int st,bool hatted){
 if(st==BALD_)return;
 auto crop=[&](F g){F hr=ell(l,{0,.06,-.045},{.140f+g,.135f+g,.135f+g});hr=smin(hr,ell(l,{0,-.03,-.075},{.115f+g,.13f+g,.085f+g}),.04);if(hatted)hr=max(hr,l.y-.05f);U(o,max(hr,l.z-.035f-.5f*max(0.f,l.y-.06f)),S_HAIR,147);};
 auto locks=[&](F g){static const F K[8][6]={{-.02f,.165f,.05f,.075f,.095f,.135f},{-.03f,.165f,.05f,-.005f,.088f,.150f},{-.05f,.160f,.04f,-.075f,.090f,.125f},{-.07f,.150f,.02f,-.128f,.060f,.065f},{.03f,.165f,.04f,.122f,.075f,.075f},{.06f,.150f,.0f,.142f,.01f,.02f},{-.08f,.140f,.0f,-.142f,.0f,.015f},{.0f,.175f,.02f,.11f,.13f,.05f}};
   for(int i=0;i<8;i++){V s={K[i][0],K[i][1]+g*.6f,K[i][2]},e=V{K[i][3],K[i][4],K[i][5]}*(1+g*1.6f)+V{0,-g*.9f,0};V m=(s+e)*.5f+V{0,.022f+g,.02f};F w=.034f+g*.35f;U(o,smin(cap(l,s,m,w,w),cap(l,m,e,w,.009f),.01f),S_HAIR,180+i);}};
 auto side=[&]{for(int s=-1;s<=1;s+=2)U(o,cap(l,{s*.115f,.06,.02},{s*.13f,-.05,.03},.028,.012),S_HAIR,180+(s>0));};
 auto flow=[&](F drop){F hr=ell(l,{0,.055,-.04},{.146,.140,.142});hr=smin(hr,ell(l,{0,-.10f*drop,-.085},{.135,.10f+.07f*drop,.09}),.06);if(hatted)hr=max(hr,l.y-.055f);U(o,max(hr,l.z-.035f-.45f*max(0.f,l.y-.05f)),S_HAIR,147);};
 auto front=[&]{if(!hatted)for(int s=-1;s<=1;s+=2){V a={s*.01f,.172,.035},m={s*.075f,.135,.115},e={s*.13f,.03,.075};U(o,smin(cap(l,a,m,.032,.034),cap(l,m,e,.034,.012),.012),S_HAIR,188+(s>0));}};
 auto hang=[&](F k){for(int s=-1;s<=1;s+=2)for(int i=0;i<3;i++){V a={s*(.105f+.012f*i),.07f-.02f*i,.055f-.055f*i},m={s*(.145f+.008f*i),-.08f*k,.045f-.055f*i},e={s*(.135f+.02f*i),(-.25f-.03f*i)*k,.055f-.06f*i};U(o,smin(cap(l,a,m,.03,.034),cap(l,m,e,.034,.010),.012),S_HAIR,180+i+(s>0?4:0));}};
 switch(st){
 case SHORT_:crop(0);if(hatted)side();else locks(0);break;
 case SHAGGY_:crop(.012f);if(hatted){side();for(int s=-1;s<=1;s+=2)U(o,cap(l,{s*.13f,.03,-.03},{s*.17f,-.12,-.05},.034,.010),S_HAIR,183+(s>0));}else{locks(.040f);for(int s=-1;s<=1;s+=2)for(int i=0;i<2;i++)U(o,cap(l,{s*.12f,.05,-.03f-.05f*i},{s*(.18f+.01f*i),-.10f-.03f*i,-.02f-.07f*i},.038,.008),S_HAIR,190-2+i);}break;
 case LONG_:flow(1);hang(1);front();break;
 case BOB_:{F hr=ell(l,{0,.045,-.025},{.160,.150,.150});hr=smin(hr,ell(l,{0,-.05,-.04},{.165,.085,.125}),.05);hr=max(hr,-(l.y+.115f));if(hatted)hr=max(hr,l.y-.055f);F cut=max(fabsf(l.x)-.098f-.10f*max(0.f,.02f-l.y),-l.z+.0f);U(o,max(max(hr,l.z-.12f),-max(cut*-1.f*-1.f,-(.075f-l.y))*1.f>0?-1.f:hr),S_HAIR,147);
   if(!hatted)U(o,max(max(ell(l,{0,.05,-.01},{.150,.146,.158}),-(l.y-.075f)),-l.z+.02f),S_HAIR,181);for(int s=-1;s<=1;s+=2)U(o,cap(l,{s*.135f,.06,.05},{s*.135f,-.10,.06},.036,.026),S_HAIR,183+(s>0));break;}
 case PONY_:crop(0);if(hatted)side();else locks(0);U(o,sph(l,{0,.07,-.185},.034),S_FIT,186);{V a={0,.07,-.20},b={.01,.02,-.30},c={.02,-.20,-.27};U(o,smin(cap(l,a,b,.040,.052),cap(l,b,c,.052,.010),.03),S_HAIR,189);}break;
 case KNOT_:{F hr=ell(l,{0,.055,-.025},{.134,.128,.142});if(hatted)hr=max(hr,l.y-.05f);U(o,max(hr,l.z-.05f-.55f*max(0.f,l.y-.03f)),S_HAIR,147);if(!hatted){U(o,cyl(l,{0,.185,-.03},.036,.014,.006),S_FIT,186);U(o,ell(l,{0,.235,-.035},{.062,.056,.062}),S_HAIR,181);U(o,cap(l,{.02,.25,-.05},{.05,.30,-.09},.022,.004),S_HAIR,182);}break;}
 case CURLY_:{crop(.010f);for(int i=0;i<22;i++){F a=i*2.39996f,z=1-1.25f*(i+.5f)/22;F r=sqrtf(max(0.f,1-z*z));V c={r*cosf(a)*.145f,.06f+z*.135f,-.025f+r*sinf(a)*.145f};if(c.z>.055f&&c.y<.105f)continue;if(hatted&&c.y>.02f)continue;U(o,sph(l,c,.047f+.008f*h1(i)),S_HAIR,180+i%7);}break;}
 case MOHAWK_:{if(hatted){break;}for(int i=0;i<7;i++){F t=i/6.f;F a=mix(-.55f,2.35f,t);V b={0,.05f+.125f*cosf(a-.35f),-.01f-.135f*sinf(a-.35f)};V d=norm(b-V{0,.03,-.01});U(o,cap(l,b,b+d*(.13f-.05f*fabsf(t-.35f)*2)+V{0,0,-.03f},.040,.006),S_HAIR,180+i);}F s=max(max(ell(l,{0,.04,-.012},{.124,.142,.134}),-(l.y-.02f)),l.z-.05f);U(o,s,S_BEARD,147);break;}
 case BRAID_:flow(.35f);front();if(hatted)side();plait(o,l,{.10,-.02,-.07},{.17,-.13,.02},{.13,-.38,.13},.040,7,180);break;
 case TWIN_:flow(.30f);front();for(int s=-1;s<=1;s+=2)plait(o,l,{s*.12f,-.01,-.02},{s*.185f,-.12,.05},{s*.15f,-.33,.13},.036,6,s>0?180:184);break;}}
// none stubble moustache short full braided chops
static void beardo(H&o,V l,int b){
 auto tache=[&](F w,F drop){for(int s=-1;s<=1;s+=2)U(o,cap(l,{s*.005f,-.052,.132},{s*w,-.066f-drop,.112},.0145,.006),S_BEARD,191);};
 if(b==1){F bd=ell(l,{0,-.100,.040},{.082,.055,.078});bd=max(bd,-ell(l,{0,-.074,.125},{.036,.014,.04}));U(o,max(bd,l.y+.050f),S_BEARD,190);}
 else if(b==2)tache(.070f,.020f);
 else if(b==3||b==6){if(b==3){F bd=ell(l,{0,-.105,.05},{.075,.058,.072});bd=smin(bd,cap(l,{.082,-.05,.03},{.05,-.115,.06},.026),.02);bd=smin(bd,cap(l,{-.082,-.05,.03},{-.05,-.115,.06},.026),.02);bd=max(bd,-ell(l,{0,-.072,.125},{.034,.010,.03}));U(o,bd,S_BEARD,190);tache(.044f,0);}
  else for(int s=-1;s<=1;s+=2){U(o,cap(l,{s*.112f,.02,.02},{s*.098f,-.085,.060},.026,.034),S_BEARD,190);U(o,cap(l,{s*.098f,-.085,.060},{s*.062f,-.080,.108},.030,.010),S_BEARD,192);}}
 else if(b==4||b==5){for(int i=0;i<5;i++){F x=(i-2)*.036f;V a={x,-.065f+.010f*fabsf(i-2.f),.086f-.010f*fabsf(i-2.f)},c={x*1.1f+.01f*sinf(i*2.f),(b==5?-.17f:-.245f)+.045f*fabsf(i-2.f),.120f};U(o,cap(l,a,c,.036,.010),S_BEARD,190+i);}tache(.078f,.036f);if(b==5)plait(o,l,{0,-.14,.115},{0,-.20,.13},{0,-.33,.13},.030,5,195-0);}
 if(gMouth==1){U(o,max(ell(l,{0,-.076,.108},{.040,.032,.018}),l.y+.070f),DARK,142);U(o,box(l,{0,-.074,.118},{.026,.006,.008},.003),S_TOOTH,142);}
 else if(gMouth==2){U(o,cap(l,{-.030,-.084,.112},{.018,-.082,.114},.0065),DARK,142);U(o,cap(l,{.018,-.082,.114},{.042,-.068,.106},.0065),DARK,142);}
 else if(gMouth==3){U(o,box(l,{0,-.080,.108},{.038,.015,.012},.008),S_TOOTH,142);U(o,max(box(l,{0,-.080,.108},{.044,.021,.010},.010),-1.f),DARK,142);}
 else if(gMouth==4)U(o,ell(l,{0,-.082,.110},{.014,.017,.012}),DARK,142);
 else if(gFem)U(o,cap(l,{-.018,-.082,.112},{.018,-.082,.112},.0100),RED,142);
 else if(b==0||b==1||b==2||b==6)U(o,cap(l,{-.026,-.082,.112},{.026,-.082,.112},.0065),DARK,142);}
static void face(H&o,V l,int beard,int hair,bool hatted,bool mask,int kind){
 if(kind==1){ // goblin
  F d=ell(l,{0,.0,0},{.135,.118,.120});d=smin(d,ell(l,{0,-.075,.05},{.085,.055,.075}),.05);U(o,d,S_SKIN,141);
  {F n=smin(cap(l,{0,.0,.115},{0,-.03,.21},.026,.024),ell(l,{0,-.036,.205},{.028,.024,.03}),.02);U(o,n,S_SKIN,142);}
  for(int s=-1;s<=1;s+=2){V q=l;q.x*=s;{V a={.115,.01,-.01},b={.36,.085,-.06};V ba=b-a,pa=q-a;F t=cl1(dot(pa,ba)/dot(ba,ba));V c=pa-ba*t;F w=.062f*sinf(3.1416f*powf(t*.93f+.05f,.7f))+.006f;V up=norm(V{-.18,1,-.1});F u=dot(c,up),v=len(c-up*u);F e=sqrtf(u*u+ (v*3.2f)*(v*3.2f))-w;U(o,e*.45f,S_SKIN,143+(s>0));F e2=sqrtf(u*u+(v*3.2f)*(v*3.2f))-w*.5f;(void)e2;}
   U(o,ell(q,{.052,.014,.108},{.030,.027,.018}),S_EYE,146);U(o,ell(q,{.050,.010,.123},{.010,.016,.010}),DARK,147);U(o,cap(q,{.018,.036,.120},{.088,.060,.098},.013,.010),S_SKIN,148);
   U(o,cap(q,{.045,-.092,.112},{.047,-.066,.120},.010,.003),S_TOOTH,149);}
  U(o,cap(l,{-.055,-.088,.110},{.055,-.088,.110},.0075),DARK,150);
  if(hair){for(int i=0;i<3;i++)U(o,cap(l,{(i-1)*.03f,.105f,-.02f},{(i-1)*.07f,.18f-.02f*fabsf(i-1.f),-.05f},.018,.004),S_HAIR,151);}
  return;}
 if(kind==2){ // the hag: all nose and chin, and a hedge for hair
  F d=ell(l,{0,.02,0},{.112,.142,.120});d=smin(d,ell(l,{0,-.105,.055},{.055,.060,.062}),.05);U(o,d,S_SKIN,141);U(o,smin(cap(l,{0,.015,.115},{0,-.030,.190},.022,.026),cap(l,{0,-.030,.190},{0,-.072,.185},.026,.010),.02),S_SKIN,142);U(o,sph(l,{.03,-.045,.188},.011),S_SKIN,143);
  for(int s=-1;s<=1;s+=2){U(o,ell(l,{s*.048f,.006,.112},{.021,.017,.014}),S_EYE,144);U(o,sph(l,{s*.048f,.004,.126},.008),DARK,145);U(o,cap(l,{s*.014f,.030,.126},{s*.092f,.055,.096},.016,.009),S_SKIN,146);U(o,cap(l,{s*.075f,-.05,.10},{s*.05f,-.10,.105},.012,.006),S_SKIN,147);}
  U(o,cap(l,{-.040,-.080,.108},{.040,-.080,.108},.007),DARK,148);U(o,cap(l,{.018,-.080,.116},{.020,-.058,.120},.008,.003),S_TOOTH,149);
  for(int i=0;i<26;i++){F a=(i-12.5f)*.215f;F up=.5f+.5f*cosf(a);V s={.10f*sinf(a),.05f+.09f*up,-.03f-.03f*(i%3)};V e=s+V{sinf(a)*(.15f+.05f*(i%3)),.06f*up*(1+i%2)-.18f*(1-up),-.03f+.05f*((i*7)%3-1)};V m=mix(s,e,.55f)+V{0,.035,.0};U(o,min(cap(l,s,m,.034,.020),cap(l,m,e,.020,.004)),S_HAIR,180+i%6);if(i%3==0){U(o,ell(l,m+V{0,.02,.02},{.030,.014,.022}),S_PLUME,190);U(o,sph(l,e,.015),RED,191);}}
  return;}
 F d=ell(l,{0,.02,0},{.118,.142,.125});d=smin(d,ell(l,{0,-.075,.035},{.082,.07,.078}),.05);U(o,d,S_SKIN,141);
 U(o,cap(l,{0,.0,.118},{0,-.035,.142},.012,.021),S_SKIN,142);U(o,ell(l,{.118,-.01,-.005},{.022,.035,.026}),S_SKIN,143);U(o,ell(l,{-.118,-.01,-.005},{.022,.035,.026}),S_SKIN,143);
 if(gEyes==1)for(int s=-1;s<=1;s+=2){U(o,cap(l,{s*.028f,-.006,.121},{s*.047f,.008,.119},.0065),DARK,141);U(o,cap(l,{s*.047f,.008,.119},{s*.068f,-.006,.108},.0065),DARK,141);}
 else for(int s=-1;s<=1;s+=2){if(gEyes==2&&s>0){U(o,ell(l,{.050,.000,.108},{.036,.034,.024}),DARK,141);continue;}U(o,ell(l,{s*.047f,-.002,.112},{.0165,.022,.014}),DARK,141);if(gEyes==5)U(o,ell(l,{s*.047f,.014,.112},{.024,.012,.018}),S_SKIN,144);}
 if(gEyes==2)U(o,max(fabsf(ell(l,{0,.035,-.01},{.128,.135,.132}))-.004f,fabsf(l.y-.035f+.42f*l.x)-.007f),DARK,143);
 if(gEyes==3)for(int s=-1;s<=1;s+=2){V c={s*.050f,-.002,.126};V q=l-c;U(o,max(fabsf(sqrtf(q.x*q.x+q.y*q.y)-.034f)-.005f,fabsf(q.z+.9f*q.x*q.x*6)-.008f),S_FIT,146);U(o,cap(l,{s*.084f,.004,.118},{s*.120f,.01,.0},.005),S_FIT,146);}
 if(gEyes==3)U(o,cap(l,{-.016,.004,.132},{.016,.004,.132},.005),S_FIT,146);
 if(gEyes==4){V q=l-V{.050,-.002,.126};U(o,max(fabsf(sqrtf(q.x*q.x+q.y*q.y)-.035f)-.0055f,fabsf(q.z+5*q.x*q.x)-.008f),S_FIT,146);U(o,cap(l,{.078,-.03,.115},{.095,-.16,.09},.004),S_FIT,146);}
 if(gEar)U(o,tor(V{l.x+0*l.y,l.y,l.z}*1.f,V{-.128,-.060,-.004},.018f,.0055f),S_FIT,148);
 for(int s=-1;s<=1;s+=2)U(o,cap(l,{s*.024f,gBrow==1?.050f:gBrow==2?.066f:.057f,.124},{s*.082f,gBrow==1?.066f:.061f,.100},gFem?.0085f:.0135f,gFem?.005f:.008f),S_BEARD,145);
 if(gFem&&gEyes!=1)for(int s=-1;s<=1;s+=2)U(o,cap(l,{s*.056f,.010,.112},{s*.082f,.020,.098},.007,.003),DARK,141);
 hairdo(o,l,hair,hatted);
 if(!mask)beardo(o,l,beard);
 if(mask){F m=ell(l,{0,-.06,.02},{.128,.095,.134});m=max(m,l.y+.012f-.03f*cl1(fabsf(l.x)*9));m=smin(m,cap(l,{0,-.10,.115},{0,-.19,.10},.05,.012),.03);U(o,m,S_EXTRA,193);U(o,cap(l,{.10,-.05,-.05},{.05,-.07,-.14},.024),S_EXTRA,194);U(o,cap(l,{-.10,-.05,-.05},{-.05,-.07,-.14},.024),S_EXTRA,194);U(o,cap(l,{0,-.07,-.14},{.05,-.18,-.20},.026,.010),S_EXTRA,195);}
}
static void headgear(H&o,V l,Head h,F wind,bool trim){
 if(h==HELM){F d=ell(l,{0,.03,0},{.145,.165,.158});d=smin(d,ell(l,{0,-.05,.015},{.13,.115,.14}),.05);U(o,d,S_HEAD,141);
   U(o,max(ell(l,{0,.03,0},{.156,.177,.17}),fabsf(l.y+.0f)-.016f),S_HTRIM,142);U(o,max(ell(l,{0,.035,0},{.158,.19,.176}),fabsf(l.x)-.013f),S_HTRIM,143);
   for(int i=0;i<5;i++){F t=i/4.f;V a=V{0,.2f-.02f*t,-.02f-.1f*t},b=V{wind*.18f*(1+t)+.03f*sinf(gPh+i),.23f-.10f*t-.05f*i,-.18f-.09f*i};U(o,cap(l,a,b,.036f-.004f*i,.013f),S_PLUME,144);}
   U(o,box(l,{0,-.012,.142},{.095,.013,.016},.006),DARK,145);}
 else if(h==CAPP){U(o,max(ell(l,{0,.055,-.005},{.146,.150,.156}),-(l.y-.052f)),S_HEAD,200);F r=sqrtf(l.x*l.x+l.z*l.z*.9f);U(o,max(r-.195f,fabsf(l.y-.060f+.16f*max(0.f,r-.13f))-.011f)*.8f,S_HEAD,201);U(o,max(fabsf(l.y-.082f)-.013f,ell(l,{0,.055,-.005},{.152,.156,.162})),S_HTRIM,202);U(o,max(ell(l,{0,.055,-.005},{.153,.161,.163}),max(fabsf(l.x)-.012f,-(l.y-.09f))),S_HTRIM,203);U(o,cap(l,{.118,.04,.03},{.055,-.12,.06},.011),S_BELT,204);U(o,cap(l,{-.118,.04,.03},{-.055,-.12,.06},.011),S_BELT,204);}
 else if(h==BANDANA){F d=ell(l,{0,.055,-.012},{.146,.140,.148});U(o,max(d,-(l.y-.040f-.12f*max(0.f,l.z))),S_HEAD,200);U(o,max(fabsf(ell(l,{0,.055,-.012},{.149,.143,.151}))-.012f,fabsf(l.y-.062f-.12f*max(0.f,l.z))-.018f),S_HEAD,201);U(o,sph(l,{.05,.05,-.155},.032),S_HEAD,202);U(o,cap(l,{.05,.05,-.16},{.12f+wind*.3f,-.05,-.23},.024,.012),S_HEAD,203);U(o,cap(l,{.05,.05,-.16},{.04f+wind*.3f,-.10,-.22},.024,.012),S_HEAD,204);}
 else if(h==HOODH||h==COWLH){F k=h==COWLH?1.06f:1;F e=ell(l,{0,.035,-.02},{.158f*k,.175f*k,.165f*k});e=smin(e,cap(l,{0,.13,-.06},{.02f+wind*.3f,h==COWLH?.05f:.12f,h==COWLH?-.30f:-.20f},.085,.018),.05);F op=ell(l,{0,-.015,.16},{.112,.150,.13});F d=max(e,-op);d=max(d,-(l.y+.21f));U(o,d*.85f,S_HEAD,200);
  {F rim=max(fabsf(op)-.017f,max(e-.004f,-e-.05f));U(o,rim*.8f,S_HTRIM,201);}}
 else if(h==HATH||h==BROAD){bool W=h==HATH;V m=rx(l-V{0,W?.105f:.095f,-.03},W?.30f:.26f);F r=sqrtf(m.x*m.x+m.z*m.z*.92f);F yb=-.30f*max(0.f,r-.12f)*(W?1:.4f)+.018f*sinf(atan2f(m.x,m.z)*3+1)*cl1(r*4)+(W?0:.8f*max(0.f,fabsf(m.x)-.17f));U(o,max(r-(W?.285f:.27f),fabsf(m.y-yb)-.013f)*.65f,S_HEAD,200);
  if(W){V a={0,.0,0},b={.01,.17,-.02},c={.045f+wind*.2f,.30,-.09},e={.10f+wind*.4f,.36,-.20};F d=smin(cap(m,a,b,.145,.085),cap(m,b,c,.085,.045),.03);d=smin(d,cap(m,c,e,.045,.010),.02);d=max(d,-(m.y-.0f));U(o,d*.9f,S_HEAD,201);U(o,max(fabsf(m.y-.032f)-.020f,cap(m,a,b,.153,.09)),S_HTRIM,202);U(o,box(m,{0,.034,.146},{.026,.024,.012},.006),S_HTRIM,203);}
  else{F d=max(ell(m,{0,.03,0},{.146,.125,.15}),-(m.y));d=smax(d,-ell(m,{0,.17,.0},{.03,.045,.12}),.03);U(o,d,S_HEAD,201);U(o,max(fabsf(m.y-.026f)-.018f,ell(m,{0,.03,0},{.153,.13,.157})),S_HTRIM,202);U(o,cap(m,{-.14,.04,.02},{-.20,.20,-.12},.018,.004),S_PLUME,203);U(o,cap(m,{-.14,.04,.0},{-.17,.24,-.06},.016,.004),S_PLUME,203);}}
 else if(h==SOU){U(o,max(ell(l,{0,.065,-.015},{.150,.15,.158}),-(l.y-.060f)),S_HEAD,200);V m=rx(l-V{0,.085,-.035},-.22f);F r=sqrtf(m.x*m.x+m.z*m.z*.72f);F yb=-.32f*max(0.f,r-.14f)-(m.z<0?.25f*max(0.f,-m.z-.1f):0)+(m.z>0?.75f*max(0.f,m.z-.08f):0);U(o,max(r-.240f,fabsf(m.y-yb)-.013f)*.7f,S_HEAD,201);U(o,max(fabsf(m.y-.026f)-.016f,ell(l,{0,.065,-.015},{.156,.156,.164})),S_HTRIM,202);}
 else if(h==GOBCAP){U(o,max(ell(l,{0,.045,-.005},{.150,.128,.142}),-(l.y-.045f)),S_HEAD,200);U(o,tor(l,{0,.048,-.005},.146,.014),S_HTRIM,201);U(o,cyl(l,{0,.125,.105},.026,.034,.006),S_TOOTH,202);U(o,ell(l,{0,.195,.105},{.022,.042,.022}),FIRE,203);}
 else if(h==SKULL){U(o,max(ell(l,{0,.050,-.008},{.150,.152,.160}),-(l.y-.034f)),S_HEAD,200);U(o,max(ell(l,{0,.050,-.008},{.160,.162,.170}),fabsf(l.y-.040f)-.020f),S_HTRIM,201);U(o,max(ell(l,{0,.050,-.008},{.158,.168,.170}),max(fabsf(l.x)-.016f,-(l.y-.05f))),S_HTRIM,202);for(int i=0;i<8;i++){F a=i*.7854f+.39f;U(o,sph(l,{.158f*sinf(a),.040,-.008f+.168f*cosf(a)},.011),S_FIT,203);}}
 else if(h==NASAL){F t=cl1((l.y-.03f)/.27f);F R=.150f*sqrtf(max(0.f,1-t*t*.98f))*(1-.10f*t);F r=sqrtf(l.x*l.x+powf(l.z+.008f,2)*.90f);U(o,max((r-R)*.75f,max(-(l.y-.030f),l.y-.300f)),S_HEAD,200);U(o,max(fabsf(r-.156f)-.010f,fabsf(l.y-.040f)-.022f),S_HTRIM,201);U(o,box(l,{0,-.018,.158},{.017,.062,.010},.006),S_HTRIM,202);U(o,max((r-R-.008f)*.75f,max(fabsf(l.x)-.012f,max(-(l.y-.04f),l.y-.30f))),S_HTRIM,203);{F q=max(fabsf(r-.140f)-.012f,max(l.y-.035f,-(l.y+.135f+.02f*sinf(l.x*90)*sinf(l.z*90))));q=max(q,l.z-.045f);U(o,q*.7f,S_ARM,204);}}
 else if(h==FLAPS){U(o,max(ell(l,{0,.055,-.005},{.146,.150,.156}),-(l.y-.046f)),S_HEAD,200);U(o,max(fabsf(l.y-.060f)-.022f,ell(l,{0,.055,-.005},{.154,.156,.164})),S_HTRIM,201);U(o,max(ell(l,{0,.055,-.005},{.151,.156,.161}),max(fabsf(l.x)-.008f,-(l.y-.07f))),S_HTRIM,202);for(int s=-1;s<=1;s+=2){U(o,ell(l,{s*.137f,-.02,-.005},{.022,.085,.060}),S_HEAD,203);U(o,cap(l,{s*.135f,-.09,.01},{s*.115f,-.19,.05},.009,.006),S_BELT,204);}}
 else if(h==TRI){V m=rx(l-V{0,.075,-.015},.10f);F an=atan2f(m.x,m.z);F r=sqrtf(m.x*m.x+m.z*m.z);F R=.250f+.045f*cosf(3*an);F lift=.55f*max(0.f,r-.13f)*(1-.55f*cosf(3*an))+.02f;U(o,max(r-R,fabsf(m.y-lift)-.013f)*.62f,S_HEAD,200);U(o,max(fabsf(r-R)-.007f,fabsf(m.y-lift)-.015f)*.62f,S_HTRIM,201);U(o,max(ell(m,{0,.02,0},{.142,.130,.146}),-m.y),S_HEAD,202);U(o,sph(m,{-.15,.10,.14},.026),S_FIT,203);U(o,cap(m,{-.15,.11,.13},{-.22,.24,-.02},.026,.006),S_PLUME,204);U(o,cap(m,{-.22,.24,-.02},{-.21,.27,-.13},.018,.004),S_PLUME,204);}
 else if(h==SLOUCH){V m=l-V{0,.09,-.01};U(o,max(fabsf(m.y+.022f)-.020f,ell(l,{0,.055,-.005},{.152,.152,.160})),S_HTRIM,200);F d=ell(m,{-.045,.060,-.02},{.195,.085,.180});d=smin(d,ell(m,{-.14,.02,-.02},{.10,.075,.11}),.05f);d+=.008f*sinf(m.x*26+m.z*17);U(o,max(d,-(m.y+.012f)-.5f*max(0.f,-m.x-.1f))*.8f,S_HEAD,201);U(o,sph(m,{.05,-.012,.155},.024),S_FIT,202);U(o,cap(m,{.05,-.01,.15},{.13,.14,.06},.020,.005),S_PLUME,203);}
 else if(h==MUSH){V m=l-V{0,.055,-.005};F r=sqrtf(m.x*m.x+m.z*m.z);U(o,max(ell(m,{0,-.01,0},{.285,.205,.285}),-(m.y-.008f+.05f*r))*.85f,S_HEAD,200);U(o,max(fabsf(r-.150f)-.012f,fabsf(m.y+.02f)-.03f),S_HTRIM,201);{F q=max(r-.268f,fabsf(m.y+.004f-.03f*r)-.012f-.006f*sinf(atan2f(m.x,m.z)*40));U(o,q*.6f,S_HTRIM,202);}for(int i=0;i<9;i++){F a=i*2.4f,z=.22f+.70f*h1(i+3);F e=sqrtf(max(0.f,1-z*z));V c={.283f*e*sinf(a),-.01f+.203f*z,.283f*e*cosf(a)};U(o,ell(m,c,V{.040f+.012f*h1(i),.022,.040f+.012f*h1(i)}),S_TOOTH,203);}}
 else if(h==KNIT){F d=max(ell(l,{0,.07,-.01},{.150,.160,.158}),-(l.y-.050f));d-=.005f*fabsf(sinf(atan2f(l.x,l.z)*14));U(o,d*.8f,S_HEAD,200);U(o,(max(fabsf(l.y-.055f)-.030f,ell(l,{0,.06,-.008},{.162,.165,.170}))-.004f*fabsf(sinf(atan2f(l.x,l.z)*16)))*.8f,S_HTRIM,201);}
 else if(h==TURB){for(int i=0;i<5;i++){F t=i/4.f;V c={0,.075f+.085f*t,-.015f};F R=.128f*(1-.42f*t*t);V q=rz(rx(l-c,.16f*((i%2)*2-1)),.14f*((i%2)*2-1));U(o,tor(q,{0,0,0},R,.046f-.006f*t),i%2?S_HTRIM:S_HEAD,200+i);}U(o,ell(l,{0,.17,-.015},{.10,.06,.10}),S_HEAD,205);U(o,ell(l,{0,.10,.165},{.022,.030,.014}),S_FIT,206);U(o,cap(l,{0,.12,.155},{0,.25,.10},.020,.006),S_TOOTH,207);}
 else if(h==FLATC){V m=l-V{0,.085,.0};F d=ell(m,{0,.030,-.010},{.168,.070,.175});d=smin(d,ell(m,{0,.0,.110},{.115,.036,.085}),.04f);U(o,max(d,-(m.y+.030f)),S_HEAD,200);U(o,max(ell(m,{0,-.012,.150},{.105,.020,.075}),-1.f),S_HTRIM,201);U(o,sph(m,{0,.098,-.01},.016),S_HTRIM,202);}
 else if(h==STRAW){V m=rx(l-V{0,.085,-.01},-.06f);F r=sqrtf(m.x*m.x+m.z*m.z);F w=.004f*sinf(r*180);U(o,max(r-.265f-.006f*sinf(atan2f(m.x,m.z)*9),fabsf(m.y+.12f*max(0.f,r-.13f)-w)-.013f)*.75f,S_HEAD,200);U(o,(max(ell(m,{0,.0,0},{.142,.125,.148}),-m.y)+.003f*sinf(m.y*140))*.9f,S_HEAD,201);U(o,max(fabsf(r-.142f)-.011f,fabsf(m.y-.030f)-.020f),S_HTRIM,202);for(int i=0;i<4;i++){F a=.5f+i*.42f;V c={.155f*sinf(a),.045,.155f*cosf(a)};for(int j=0;j<5;j++){F e=j*1.257f;U(o,sph(m,c+V{.022f*cosf(e)*cosf(a),.022f*sinf(e),-.022f*cosf(e)*sinf(a)},.016),i%2?S_PLUME:S_TOOTH,203+i);}U(o,sph(m,c+V{.012f*sinf(a),0,.012f*cosf(a)},.013),S_FIT,207);}}
 else if(h==WIG){F hr=ell(l,{0,.075,-.03},{.150,.145,.150});U(o,max(hr,l.z-.045f-.35f*max(0.f,l.y-.06f)),S_HEAD,200);for(int s=-1;s<=1;s+=2)for(int i=0;i<4;i++)U(o,cap(l,V{s*.10f,.065f-.062f*i,-.02f+.0f*i},V{s*(.165f),.060f-.062f*i,.035f},.034,.030),S_HEAD,201+i);for(int i=0;i<3;i++)U(o,cap(l,{-.09f+.06f*i,.16,.02},{-.06f+.06f*i,.19,-.09},.035,.030),S_HEAD,205);}
 else if(h==BOWL){V m=l-V{0,.075,-.005};F r=sqrtf(m.x*m.x+m.z*m.z);U(o,max(r-.215f,fabsf(m.y-.35f*powf(max(0.f,r-.14f),1.f)+.0f)-.014f)*.8f,S_HEAD,200);U(o,max(ell(m,{0,.02,0},{.144,.150,.150}),-m.y),S_HEAD,201);U(o,max(fabsf(r-.147f)-.010f,fabsf(m.y-.032f)-.020f),S_HTRIM,202);}
 else if(h==CROWNH){F R=.128;V c={0,.095,-.01};U(o,max(fabsf(sqrtf(powf(l.x-c.x,2)+powf(l.z-c.z,2))-R)-.012f,fabsf(l.y-c.y)-.030f),S_HTRIM,200);for(int i=0;i<7;i++){F a=i*6.2832f/7;V b=c+V{sinf(a)*R,.02,cosf(a)*R},e=b+V{sinf(a)*.03f,.085f+.02f*(i%2),cosf(a)*.03f};U(o,cap(l,b,e,.024,.006),S_HTRIM,201);U(o,sph(l,e,.014),S_HTRIM,201);}}
}

// ------------------------------------------------ anybody on two legs
static H person(V p,const Pose&q,const Look&k,F wind,V shc,V shn){H o{1e9,0,0};bool rob=k.torso==ROBET;
 F lf=k.kind==1?.8f:1.f;
 // legs
 if(!rob){U(o,cap(p,q.hipL,q.kneeL,.108f*lf,.085f*lf),S_LEGS,101);U(o,cap(p,q.hipR,q.kneeR,.108f*lf,.085f*lf),S_LEGS,102);}
 if(!rob){boot(o,p,q.kneeL,q.footL,.25,S_BOOT,103);boot(o,p,q.kneeR,q.footR,-.25,S_BOOT,105);}
 else for(int s=-1;s<=1;s+=2){V f=s>0?q.footL:q.footR;V dir=ry(V{0,0,1},s*.25f);U(o,cap(p,f+V{0,.01,-.03},f+dir*.17f+V{0,-.005,0},.068,.058),S_BOOT,103+s);U(o,cap(p,f+V{0,.02,-.02},f+V{0,.16,-.04},.06),S_BOOT,103+s);}
 if(k.greaves){U(o,ell(p,q.kneeL+V{0,0,.045},{.075,.09,.06}),S_KNEE,107);U(o,ell(p,q.kneeR+V{0,0,.045},{.075,.09,.06}),S_KNEE,108);U(o,ell(p,mix(q.hipL,q.kneeL,.62f)+V{.01f,0,.035f},{.10,.15,.09}),S_KNEE,109);U(o,ell(p,mix(q.hipR,q.kneeR,.62f)+V{-.01f,0,.035f},{.10,.15,.09}),S_KNEE,199);}
 // skirt of whatever is worn
 if(rob){F top=q.pel.y+.16f;V l=p;F t=cl1((top-l.y)/(top-.04f));V c={q.pel.x*(1-t)+(q.footL.x+q.footR.x)*.5f*t,0,q.pel.z*(1-t)+(q.footL.z+q.footR.z)*.5f*t-gTrail*.55f*t*t};l.x-=c.x+wind*.4f*t*t;l.z-=c.z;F sp=fabsf(q.footL.z-q.footR.z);F an=atan2f(l.x,l.z);F R=mix(.17f,.36f,powf(t,.85f));F zz=1.2f-.62f*t*cl1(sp*1.1f);F r=sqrtf(l.x*l.x+l.z*l.z*zz);F hem=.055f+.02f*sinf(an*5+gPh)+.12f*gTrail*cl1(-cosf(an))*0+.03f*gTrail;
  U(o,max(r-R-fold(an,t,8),max(p.y-top,hem-p.y))*.6f,S_TORSO,110);if(k.trim)U(o,max(r-R-fold(an,t,8)-.010f,max(p.y-hem-.075f,hem-.01f-p.y))*.6f,S_TTRIM,111);
  if(k.trim){F zf=(R+fold(0,t,8))/sqrtf(zz)+.006f;U(o,max(fabsf(l.x)-.035f-.02f*t,max(fabsf(l.z-zf)-.012f,max(p.y-top,hem-p.y)))*.6f,S_TTRIM,112);}}
 else{V a=q.pel;V l=p-a;F lenS=k.torso==COATT?.52f:k.torso==PLATET?.33f:k.torso==MAILT?.36f:k.torso==TUNIC?.29f:.24f;F t=cl1(-(l.y-.1f)/(lenS+.09f));l.z+=gTrail*.35f*t*t*(k.torso==COATT);l.x-=wind*.3f*t*t;F R=mix(.175f,k.torso==COATT?.37f:.30f,t);F an=atan2f(l.x,l.z);F fo=.014f*t*sinf(an*9);F r=sqrtf(l.x*l.x+l.z*l.z*1.35f);F d=max(r-R-fo,max(l.y-.12f,-l.y-lenS-.02f*sinf(an*5)));if(k.torso==COATT)d=max(d,-max(fabsf(l.x)-.03f-.16f*t,-l.z));U(o,d*.72f,S_SKIRT,110);
  if(k.torso==PLATET||k.torso==COATT){F d2=max(r-R-fo-.008f,max(l.y+lenS-.04f,-l.y-lenS-.015f-.02f*sinf(an*5)));if(k.torso==COATT)d2=max(d2,-max(fabsf(l.x)-.03f-.16f*t,-l.z));U(o,d2*.72f,S_TTRIM,111);}}
 // trunk
 {F d=ell(p,q.chest+V{0,.02,0},{.225,.27,.165});d=smin(d,ell(p,q.pel+V{0,.12,0},{.165,.16,.135}),.09);d=smin(d,cap(p,q.shL,q.shR,.095),.06);U(o,d,S_TORSO,112);V l=p-q.chest;
  if(k.torso==PLATET)U(o,max(ell(p,q.chest+V{0,.02,0},{.233,.278,.173}),fabsf(l.y+.14f+.12f*fabsf(l.x))-.014f),S_TORSO,113);
  else if(k.torso==JERK){U(o,max(d-.007f,max(fabsf(l.x)-.045f,-l.z)),S_TTRIM,113);for(int i=0;i<4;i++){F y=.12f-.085f*i;U(o,max(d-.016f,max(fabsf(fabsf(l.x)*.9f-fabsf(l.y-y))-.007f,max(fabsf(l.x)-.05f,max(fabsf(l.y-y)-.04f,-l.z)))),S_BELT,114);}}
  else if(k.torso==TUNIC){U(o,max(d-.008f,max(max(fabsf(l.x)-.020f-.25f*max(0.f,l.y-.10f),-(l.y-.05f)),-l.z)),S_TTRIM,113);U(o,max(ell(p,q.neck+V{0,-.045,.0},{.115,.040,.105}),-1.f),S_TTRIM,114);}
  else if(k.torso==MAILT){F a=(l.y+2)/.045f;F w=.0045f*sinf((l.x+atan2f(l.x,l.z)*.1f)*95+(((int)floorf(a))%2)*3.14f)*sinf(fr(a)*3.14f);U(o,(d-.010f-w)*.8f,S_TORSO,113);U(o,max(ell(p,q.neck+V{0,-.045,.0},{.130,.050,.118}),-1.f),S_TTRIM,114);}
  else if(k.torso==DISC){U(o,max(d-.007f,max(fabsf(fabsf(l.x)*.8f-.10f-.10f*l.y)-.020f,-1.f)),S_BELT,114);V c=q.chest+V{0,.03,.165};V e=p-c;F r=len(V{e.x,e.y,0});U(o,max(r-.092f,fabsf(e.z)-.020f+.6f*r*r),S_TTRIM,113);U(o,max(fabsf(r-.075f)-.012f,fabsf(e.z)-.026f+.6f*r*r),S_FIT,118);U(o,sph(p,c+V{0,0,.012},.026),S_FIT,118);}
  else if(k.torso==STUD){for(int r=0;r<4;r++){F y=.135f-.095f*r;for(int c=-2;c<=2;c++){F x=c*.082f+(r%2)*.041f;if(fabsf(l.x-x)<.03f&&fabsf(l.y-y)<.03f){V qx={l.x-x,l.y-y,0};U(o,max(d-.014f,len(qx)-.019f),S_TTRIM,113);}}}U(o,max(d-.006f,max(fabsf(fabsf(l.x)-.185f)-.012f,-1.f)),S_BELT,114);}
  else if(k.torso==COATT){U(o,max(d-.010f,max(fabsf(l.x-.03f)-.013f,-l.z)),S_TORSO,113);for(int i=0;i<4;i++)U(o,max(d-.022f,len(V{l.x-.085f,l.y-.12f+.1f*i,0})-.021f),S_TTRIM,114);
   for(int s=-1;s<=1;s+=2)U(o,cap(p,q.neck+V{s*.02f,.0f,-.11f},q.neck+V{s*.085f,-.05f,.10f},.036,.03),S_TTRIM,119);}
  else if(k.torso==APRONT){U(o,max(d-.012f,max(fabsf(l.x)-.13f,max(l.y-.13f,-l.z))),S_EXTRA,113);}
  if(rob){for(int s=-1;s<=1;s+=2)U(o,max(d-.014f,max(fabsf(l.x*s-.03f-.35f*max(0.f,l.y+.02f))-.022f,-l.z)),S_TTRIM,113);}
 }
 if(k.torso==APRONT){V l=p-q.pel;F t=cl1(-(l.y-.1f)/.55f);F R=mix(.18f,.31f,t);F r=sqrtf(l.x*l.x+l.z*l.z*1.35f);U(o,max(fabsf(r-R-.040f)-.012f,max(fabsf(l.x)-.20f,max(max(l.y-.1f,-l.y-.44f),-l.z)))*.7f,S_EXTRA,118);}
 // belt
 U(o,max(fabsf(p.y-q.pel.y-.09f)-.034f,ell(p,q.pel+V{0,.09,0},{.19,.2,.16})),S_BELT,115);U(o,box(p,q.pel+V{0,.09,.155},{.045,.045,.02},.01),S_FIT,116);
 if(!rob)U(o,box(p,q.pel+V{.15,.0,.08},{.05,.065,.045},.02),S_BELT,117);
 else{U(o,cap(p,q.pel+V{.06,.08,.17},q.pel+V{.085f+wind*.1f,-.22,.24},.022,.016),S_BELT,117);}
 if(k.neckl){V a=q.neck+V{.085,-.04,.045},b=q.neck+V{-.085,-.04,.045},c=q.chest+V{0,.085,.200};for(int s=0;s<2;s++)U(o,cap(p,s?a:b,c+V{(s?1:-1)*.03f,.03f,-.004f},.0095f),S_BELT,210);
  if(k.neckl==1)for(int i=0;i<5;i++){V e=c+V{(i-2)*.042f,.012f*(i-2)*(i-2)-.01f,.004f-.006f*fabsf(i-2.f)};U(o,ell(p,e,{.022,.028,.013}),S_NECK,211+i%2);}
  else if(k.neckl==2)U(o,ell(p,c,{.038,.046,.022}),S_NECK,211);
  else if(k.neckl==3){U(o,cap(p,c+V{0,.02,0},c+V{.012,-.06,.012},.020,.004),S_NECK,211);U(o,sph(p,c+V{0,.03,0},.022),S_FIT,212);}
  else if(k.neckl==4){V e=p-c;F r=len(V{e.x,e.y,0});U(o,max(r-.046f,fabsf(e.z)-.012f),S_FIT,212);U(o,sph(p,c+V{0,0,.010},.024),S_NECK,211);}
  else for(int i=0;i<6;i++){F a=i*1.047f;U(o,cap(p,c+V{.026f*sinf(a),.026f*cosf(a),0},c+V{.052f*sinf(a+.5f),.052f*cosf(a+.5f),.01f},.014,.004),S_NECK,211);}}
 // arms
 auto arm=[&](V s,V e,V h,int id){
  if(rob){U(o,cap(p,s,e,.098,.092),S_SLEEVE,id);V w=mix(e,h,.86f);F d=cap(p,e,w,.090,.115);V ax=norm(h-e);d=smax(d,dot(p-w,ax)-.01f,.01f);d=smin(d,cap(p,mix(e,w,.6f),w+V{0,-.10,0},.05,.035),.05);U(o,d,S_SLEEVE,id+1);if(k.trim)U(o,max(cap(p,e,w,.098,.124),fabsf(dot(p-w,ax)+.012f)-.018f),S_TTRIM,id+2);U(o,cap(p,mix(e,h,.7f),h,.045,.04),S_SKIN,id+3);U(o,ell(p,h,{.062,.06,.062}),S_SKIN,id+3);return;}
  U(o,cap(p,s,e,.09f*lf,.076f*lf),S_SLEEVE,id);
  if(k.torso==COATT){U(o,cap(p,e,mix(e,h,.82f),.084,.080),S_SLEEVE,id+1);U(o,cap(p,mix(e,h,.62f),mix(e,h,.80f),.094,.092),S_TTRIM,id+2);}
  else if(k.torso==PLATET){U(o,cap(p,mix(e,h,.1f),mix(e,h,.8f),.088,.07),S_ARM,id+1);U(o,ell(p,e,{.086,.086,.086}),S_ARM,id+2);}
  else if(k.torso==APRONT){U(o,cap(p,e,mix(e,h,.35f),.085,.08),S_SLEEVE,id+1);U(o,cap(p,e,h,.060,.050),S_SKIN,id+2);}
  else{U(o,cap(p,e,mix(e,h,.5f),.076f*lf,.068f*lf),S_SLEEVE,id+1);U(o,cap(p,mix(e,h,.35f),mix(e,h,.82f),.078f*lf,.066f*lf),S_ARM,id+2);}
  if(k.wrist){if(k.wrist==1){V ax=norm(h-e);U(o,cap(p,mix(e,h,.30f),mix(e,h,.80f),.090,.076),S_WRIST,220);for(int i=0;i<2;i++)U(o,max(cap(p,mix(e,h,.2f),mix(e,h,.9f),.099,.084),fabsf(dot(p-mix(e,h,.42f+.24f*i),ax))-.011f),S_BELT,221);}else if(id==130){V ax=norm(h-e),c=mix(e,h,.78f);if(k.wrist==2){for(int i=0;i<7;i++){F a=i*.8976f;V u=norm(cross(ax,V{0,0,1})),w=cross(ax,u);U(o,ell(p,c+u*(.074f*cosf(a))+w*(.074f*sinf(a)),{.020,.022,.020}),S_WRIST,220+i%2);}}else U(o,max(cap(p,mix(e,h,.5f),h,.086,.080),fabsf(dot(p-c,ax))-.020f),S_WRIST,220);}}
  U(o,ell(p,h,V{.08,.076,.08}*(k.torso==PLATET?1.f:.88f*lf)),S_GLOVE,id+3);
  V up=norm(s-V{0,q.shL.y*.9f,0});
  if(k.torso==PLATET){F d=ell(p,s+V{up.x*.03f,.02,0},{.135,.118,.135});V l=p-s;d=max(d,-(l.y+.045f));U(o,d,S_PAUL,id+4);F d2=max(ell(p,s+V{up.x*.05f,-.04,0},{.122,.11,.122}),-(l.y+.115f));U(o,d2,S_PAUL,id+5);U(o,max(fabsf(ell(p,s+V{up.x*.03f,.02,0},{.139,.122,.139}))-.007f,fabsf(l.y+.035f)-.014f),S_HTRIM,id+6);}
  else if(k.torso==STUD){V l=p-s;F d=max(ell(p,s+V{up.x*.03f,.015,0},{.122,.105,.122}),-(l.y+.05f));U(o,d,S_PAUL,id+4);for(int i=0;i<3;i++)U(o,sph(p,s+V{up.x*.115f,.055,(i-1)*.07f},.021),S_TTRIM,id+5);}
  else if(k.torso==JERK||k.torso==DISC){V l=p-s;U(o,max(ell(p,s+V{up.x*.015f,.01,0},{.108,.10,.108}),-(l.y+.04f)),S_PAUL,id+4);}};
 arm(q.shL,q.elL,q.haL,120);arm(q.shR,q.elR,q.haR,130);
 // head
 {V c=q.head;F hk=(k.kind==1?1.38f:1.14f)*k.headk;V l=ry(p-c,-q.headYaw)*(1/hk);
  if(k.head!=HELM)l=rx(l*(1/1.06f),.34f);
  U(o,cap(p,q.neck+V{0,-.06,0},c+V{0,-.06,0},.075f*lf),k.head==HELM?S_HEAD:S_SKIN,140);
  if(k.head!=HELM)face(o,l,k.beard,k.hair,k.head!=BARE,k.mask,k.kind);
  headgear(o,l,k.head,wind,k.trim);}
 // what hangs from the shoulders
 if(k.head==HOODH||k.head==COWLH||k.cloak==3){V c=q.neck;V l=p-c;F t=cl1((.05f-l.y)/.30f);F an=atan2f(l.x,l.z);F R=mix(.12f,.33f,powf(t,.7f));F r=sqrtf(l.x*l.x+l.z*l.z*1.55f);U(o,max(r-R-.010f*t*sinf(an*8),max(l.y-.05f,-l.y-.22f+.03f*sinf(an*6)))*.6f,S_CLOAK,152);if(k.trim)U(o,max(r-R-.010f*t*sinf(an*8)-.008f,max(l.y+.17f,-l.y-.225f+.03f*sinf(an*6)))*.6f,S_TTRIM,153);}
 if(k.cloak==1||k.cloak==2){V off=q.neck-V{0,1.44,0};bool sh=k.cloak==2;F top=1.44,bot=(sh?.72f:.34f)+.30f*gTrail*(sh?.5f:1);F t0=cl1((top+off.y-p.y)/(top-bot));V l=p-off*(1-t0);F t=cl1((top-l.y)/(top-bot));F sw=wind*t*t*1.05f+.07f*t*sinf(gPh+t*2.6f);F X=l.x-sw;F w=mix(.225f,sh?.36f:.46f,powf(t,.8f));F zb=-(.135f+.10f*ss(0,.25,t)+.30f*t*t*(.6f+fabsf(wind))*(sh?.7f:1)+gTrail*(.75f*t*t+.07f*t*sinf(gPh*1.f+t*4.f)));
  F fo=(.010f+.05f*t)*(sinf(X*17+1.2f*t*3)+.45f*sinf(X*31+t*5));zb+=fo;zb+=.55f*X*X*(1-t*.5f)*1.2f;
  F hem=bot+.05f*sinf(X*13)+.02f*sinf(X*29);F d=max(fabsf(l.z-zb)-.016f,max(fabsf(X)-w,max(l.y-top,hem-l.y)));U(o,d*.55f,S_CLOAK,150);
  {V p2=p-off;U(o,cap(p2,{-.2,1.43,-.07},{0,1.47,-.13},.055),S_CLOAK,151);U(o,cap(p2,{.2,1.43,-.07},{0,1.47,-.13},.055),S_CLOAK,151);U(o,sph(p2,{.17,1.41,.1},.032),S_FIT,152);U(o,sph(p2,{-.17,1.41,.1},.032),S_FIT,152);}}
 // the other hand
 if(k.off==ROUND_||k.off==HEATER_||k.off==KITE_||k.off==SCALE_||k.off==SHELL_)shieldAt(o,p,shc,shn,k.off);
 else if(k.off==ORB_){V c=q.haL+V{.02,.135,.03};U(o,sph(p,c,.088),S_GEM,170);U(o,sph(p,c+V{-.03,.035,.055},.022),S_TOOTH,171);U(o,cyl(p,q.haL+V{.02,.055,.03},.045,.014,.006),S_FIT,172);}
 else if(k.off==LANT_){V c=q.haL+V{.0,-.20,.03};U(o,cap(p,q.haL,c+V{0,.10,0},.011),S_FIT,170);U(o,cyl(p,c+V{0,.085,0},.06,.016,.008),S_FIT,171);U(o,cyl(p,c+V{0,-.085,0},.065,.016,.008),S_FIT,171);U(o,cyl(p,c,.046,.075,.01),S_GLOW,172);for(int i=0;i<4;i++){F a=i*1.571f+.6f;V b=c+V{sinf(a)*.056f,0,cosf(a)*.056f};U(o,cap(p,b+V{0,-.08,0},b+V{0,.08,0},.009),S_FIT,173);}U(o,cap(p,c+V{0,.09,0},c+V{0,.13,0},.03,.012),S_FIT,174);}
 if(k.off==SPY_){V a=q.haL+V{.0,-.02,-.10},b=q.haL+V{.02,.04,.17};U(o,cap(p,a,mix(a,b,.5f),.040,.040),S_OFF,170);U(o,cap(p,mix(a,b,.45f),b,.030,.030),S_OFF2,171);V u=norm(b-a);for(F t:{.0f,.48f,1.f})U(o,max(fabsf(dot(p-mix(a,b,t),u))-.014f,cap(p,a,b,.052)),S_OFF3,172);}
 if(k.off==QUIV_){V a=q.chest+V{-.17,.24,-.20},b=q.chest+V{.10,-.22,-.21};U(o,cap(p,a,b,.068,.052),S_OFF,170);U(o,max(fabsf(dot(p-a,norm(b-a)))-.024f,cap(p,a,b,.078,.06)),S_OFF2,171);V u=norm(a-b);for(int i=0;i<4;i++){V r={.026f*(i%2?1:-1),0,.024f*(i<2?1:-1)};V e=a+r+u*(.15f+.02f*i);U(o,cap(p,a+r,e,.0085),S_HAFT,172);V l=p-e;F y=dot(l,u);V c=l-u*y;U(o,max(max(fabsf(c.x)-.024f,fabsf(c.z)-.006f),fabsf(y)-.045f)*.8f,i%2?S_CLOAK:S_TOOTH,173+i);}U(o,max(fabsf(ell(p,q.chest+V{0,.02,0},{.232,.277,.172}))-.008f,fabsf((p.x-q.chest.x)*.72f+(p.y-q.chest.y)*.55f-.03f)-.022f),S_BELT,178);}
 return o;}

// ------------------------------------------------ what is carried in the right hand (a bow in the left)
struct Fr3{V h,x,y,z;V to(V p)const{V q=p-h;return{dot(q,x),dot(q,y),dot(q,z)};}};
static Fr3 frame3(V h,V dir,V nrm){V x=norm(dir),z=norm(nrm-x*dot(nrm,x)),y=cross(z,x);return{h,x,y,z};}
enum Arm{A_SWORD,A_AXE,A_CUTLASS,A_PICK,A_FELL,A_MAUL,A_LEAF,A_HOOK,A_STAFF1,A_STAFF2,A_STAFF3,A_BOW1,A_BOW2,A_KNIFE,A_CLEAVER,A_GAFF,A_LADLE,A_NONE,A_SHORT,A_KNIGHT,A_CLUB,A_ANCHOR,A_HATCHET,A_BOARD,A_BOW3,A_HAMMER,A_ROD,A_SPOON,A_NEEDLE,A_VIAL,A_OAR,A_GRAB};
static H arms(V p,Arm a,const Fr3&f,V str,bool drawn){H o{1e9,0,0};V l=f.to(p);
 auto blade=[&](F L,F w,F curve,F leaf,int m){F t=cl((l.x-.10f)/L,0,1);F y=l.y-curve*t*t;F ww=leaf>0?w*(.62f+.55f*sinf(3.1416f*powf(t,.85f)))*(t>.9f?(1-t)/.1f:1.f):w*(t<.82f?mix(1.f,.85f,t/.82f):.85f*(1-t)/.18f);F d=max(fabsf(y)-ww,max(.10f-l.x,l.x-.10f-L));F th=.022f*(1-.7f*cl1(fabsf(y)/max(ww,.01f)))+.004f;th-=.010f*ss(.012f,.0f,fabsf(y)-.004f)*(t<.7f);U(o,max(d,fabsf(l.z)-th)*.65f,m,160);};
 auto grip=[&](F g){U(o,cap(l,{-.13f,0,0},{.10f,0,0},.024f),S_HAFT,162);U(o,sph(l,{-.155f,0,0},.043f),S_FIT,161);if(g>0){U(o,cap(l,{.10f,-g,0},{.10f,g,0},.026f),S_FIT,161);U(o,sph(l,{.10f,-g,0},.036f),S_FIT,161);U(o,sph(l,{.10f,g,0},.036f),S_FIT,161);}};
 auto haft=[&](F a0,F b0,F r=.024f){U(o,cap(l,{a0,0,0},{b0,0,0},r),S_HAFT,162);U(o,sph(l,{a0,0,0},r+.012f),S_FIT,161);};
 // an axe head: from the haft out along +y, sweeping wider
 auto axe=[&](F x0,F reach,F half,F beard){F t=cl1(l.y/reach);F c=l.x-x0;F up=mix(.05f,half,t*t),dn=mix(.05f,half+beard,t*t);F d=max(max(c-up,-c-dn),max(-l.y-.05f,l.y-reach+.25f*c*c));F th=mix(.036f,.004f,powf(t,.7f));U(o,max(d,fabsf(l.z)-th)*.6f,S_BLADE,160);U(o,max(max(max(c-up,-c-dn),max(-l.y+reach*.80f,l.y-reach+.25f*c*c)),fabsf(l.z)-th-.0035f)*.6f,S_TOOTH,163);};
 switch(a){
 case A_SWORD:blade(.86f,.056f,0,0,S_BLADE);grip(.115f);break;
 case A_LEAF:blade(.92f,.078f,0,1,S_BLADE);grip(.14f);U(o,sph(l,{.10,0,.02},.03),S_GEM,164);U(o,max(max(fabsf(l.y)-.010f,fabsf(l.z)-.020f),max(.12f-l.x,l.x-.80f))*.8f,S_FIT,165);break;
 case A_CUTLASS:blade(.80f,.075f,-.17f,0,S_BLADE);grip(0);U(o,max(fabsf(len(V{l.x+.01f,l.y*.9f,0})-.115f)-.013f,max(fabsf(l.z)-.05f,l.y-.01f))*.8f,S_FIT,161);U(o,cap(l,{.10,-.11,0},{.10,.10,0},.026),S_FIT,161);break;
 case A_AXE:haft(-.22f,.86f);axe(.72f,.26f,.13f,.14f);U(o,cap(l,{.80,0,0},{.93,0,0},.022,.006),S_FIT,161);U(o,box(l,{.70,-.05,0},{.05,.04,.03},.008),S_BLADE,164);break;
 case A_FELL:haft(-.26f,.94f,.027f);axe(.80f,.24f,.16f,.05f);U(o,box(l,{.79,-.09,0},{.055,.06,.034},.008),S_BLADE,164);break;
 case A_PICK:{haft(-.22f,.86f,.026f);for(int s=-1;s<=1;s+=2){V q=l;q.y*=s;F t=cl1(q.y/.38f);F c=q.x-.80f+.17f*t*t;F w=mix(.042f,.006f,t);U(o,max(max(fabsf(c)-w,fabsf(l.z)-mix(.034f,.006f,t)),max(-q.y,q.y-.38f))*.7f,S_BLADE,160+(s>0?3:0));}U(o,box(l,{.80,0,0},{.055,.05,.045},.01),S_FIT,161);break;}
 case A_MAUL:{haft(-.28f,.80f,.028f);U(o,box(l,{.82,0,0},{.095,.20,.095},.018),S_BLADE,160);U(o,max(box(l,{.82,0,0},{.103,.208,.103},.018),-(fabsf(fabsf(l.y)-.15f)-.022f)*-1.f),S_FIT,161);U(o,cap(l,{.80,0,0},{.95,0,0},.03),S_FIT,161);break;}
 case A_HOOK:{haft(-.20f,.40f,.026f);V c={.62,.0,0};V q=l-c;F r=len(V{q.x,q.y,0});F an=atan2f(q.y,-q.x);F t=cl1((an+.25f)/3.6f);F w=.052f*sinf(3.1416f*min(1.f,.16f+t*.84f))+.004f;F d=max(fabsf(r-.26f)-w,fabsf(l.z)-.020f*(1-.6f*cl1((r-.26f)/w*-.5f+.5f)));if(an<-.25f)d=max(d,len(V{q.x+.26f*cosf(-.25f),q.y-.26f*sinf(-.25f),0})-.05f);if(t>=1.f)d=max(d,.2f);U(o,d*.7f,S_BLADE,160);U(o,cap(l,{.32,0,0},{.42,0,0},.036),S_FIT,161);break;}
 case A_KNIFE:blade(.36f,.040f,-.03f,0,S_BLADE);grip(.05f);break;
 case A_CLEAVER:{F t=cl((l.x-.10f)/.66f,0,1);F d=max(max(l.y-.045f,-l.y-.10f-.06f*t),max(.10f-l.x,l.x-.76f-.25f*min(0.f,l.y)));d=max(d,-(len(V{l.x-.68f,l.y+.0f,0})-.022f));F th=.018f*(1-.75f*cl1(-l.y/.16f))+.004f;U(o,max(d,fabsf(l.z)-th)*.65f,S_BLADE,160);U(o,max(max(d,max(l.y+.115f+.055f*t,-1.f)),fabsf(l.z)-th-.003f)*.65f,S_TOOTH,163);grip(.06f);break;}
 case A_GAFF:{U(o,cap(l,{-.95,0,0},{1.05,0,0},.024),S_HAFT,162);V c={1.13,.0,0};V q=l-c;F r=len(V{q.x+.0f,q.y-.10f,0});F an=atan2f(q.y-.10f,q.x);F d=max(fabsf(r-.105f)-.021f,-1.f);if(q.x<-.02f&&q.y>.07f)d=max(d,.05f);(void)an;d=max(d,fabsf(l.z)-.021f);U(o,d*.8f,S_BLADE,160);U(o,cap(l,{1.05,0,0},{1.36,0,0},.026,.004),S_BLADE,163);U(o,cap(l,{.92,0,0},{1.06,0,0},.036),S_FIT,161);break;}
 case A_LADLE:{haft(-.18f,.48f,.022f);V c={.56,.0,.0};V q=l-c;F d=max(fabsf(sph(q,{0,0,0},.115))-.014f,q.y-.02f);U(o,d*.8f,S_BLADE,160);U(o,max(sph(q,{0,0,0},.10),q.y-.0f),FIRE,163);for(int i=0;i<3;i++)U(o,cap(q,{(i-1)*.05f,.02,0},{(i-1)*.06f+.02f,.12f+.04f*(i==1),0},.03,.004),FIRE,163);break;}
 case A_STAFF1:{F w=.018f*sinf(l.x*9)+.012f*sinf(l.x*17);V a={l.x,l.y-w,l.z};U(o,cap(a,{-.95,0,0},{.80,0,0},.030,.034)*.85f,S_HAFT,162);
   // a crook grown round the stone
   V c={.94,.02,0};V q=l-c;F r=len(V{q.x,q.y,0});F an=atan2f(q.y,-q.x);F ta=fr((an+3.1416f)/6.2832f-.08f);F d=sqrtf((r-.13f)*(r-.13f)+l.z*l.z)-mix(.036f,.012f,ta);if(ta>.84f)d=max(d,.06f);U(o,d*.8f,S_HAFT,163);U(o,sph(l,c,.072),S_GEM,164);U(o,cap(l,{.55,.03,.02},{.66,.12,.03},.02,.005),S_HAFT,165);break;}
 case A_STAFF2:{U(o,cap(l,{-.95,0,0},{.78,0,0},.027,.030),S_HAFT,162);U(o,cap(l,{.70,0,0},{.80,0,0},.044),S_FIT,161);U(o,cap(l,{-.95,0,0},{-.86,0,0},.036),S_FIT,161);
   for(int i=0;i<4;i++){F a=i*1.5708f+.78f;V s={.80,.035f*cosf(a),.035f*sinf(a)},m={.90,.105f*cosf(a),.105f*sinf(a)},e={1.03,.075f*cosf(a),.075f*sinf(a)};U(o,min(cap(l,s,m,.017),cap(l,m,e,.017,.006)),S_FIT,163);}
   {V q=l-V{.99,0,0};F d=max((fabsf(q.y)+fabsf(q.z))*.75f+fabsf(q.x)*.42f-.066f,-1.f);U(o,d*.8f,S_GEM,164);}break;}
 case A_STAFF3:{U(o,cap(l,{-.95,0,0},{.80,0,0},.030,.028),S_HAFT,162);for(int i=0;i<3;i++)U(o,cyl(V{l.y,l.x,l.z},{0,.62f-.14f*i,0},.042,.018,.008),S_FIT,161);
   {V q=l-V{1.0,0,0};F r=len(V{q.x,q.y,0});U(o,max(fabsf(r-.15f)-.026f,fabsf(l.z)-.024f),S_FIT,163);for(int i=0;i<5;i++){F a=(i-2)*.62f;U(o,cap(l,V{1.0f+.15f*cosf(a),.15f*sinf(a),0},V{1.0f+.27f*cosf(a),.27f*sinf(a),0},.022,.004),S_FIT,163);}U(o,sph(q,{0,0,0},.085),S_GEM,164);}break;}
 case A_BOW1:case A_BOW2:case A_BOW3:{bool lg=a!=A_BOW1;if(a==A_BOW3)for(int s=-1;s<=1;s+=2)for(int i=0;i<3;i++){F x=s*(.22f+.19f*i);F y=-.20f*powf(fabsf(x)/.78f,1.7f)*(drawn?1.35f:1);U(o,cap(l,{x,y,0},{x+s*.05f,y+.085f,0},.018,.003),S_FIT,165);}F L=lg?.78f:.60f,B=lg?.20f:.22f;// x along the bow, y toward the target
   for(int s=-1;s<=1;s+=2){V q=l;q.x*=s;F t=cl1(q.x/L);F pull=drawn?1.35f:1.f;F y=-B*pull*powf(t,1.7f)+(lg?0:.16f*powf(cl1((t-.72f)/.28f),1.5f));F dx=max(-q.x,q.x-L);F r=mix(.030f,.013f,t);F d=sqrtf((l.y-y)*(l.y-y)+l.z*l.z*1.4f)-r;U(o,max(d,dx)*.62f,S_HAFT,162+(s>0));
    F yt=-B*pull+(lg?0:.16f);U(o,sph(q,{L,yt,0},.024),S_FIT,161);V e=f.h+f.x*(L*s)+f.y*yt;V m=drawn?str:f.h+f.y*yt;U(o,cap(p,e,m,.0065),S_STRING,166);}
   U(o,cap(l,{-.075,0,0},{.075,0,0},.036),S_FIT,164);
   if(drawn){V tip=f.h+f.y*.14f;U(o,cap(p,str,tip,.0095),S_HAFT,167);V d=norm(tip-str);U(o,cap(p,tip,tip+d*.09f,.022,.003),S_TOOTH,168);for(int i=0;i<2;i++)U(o,cap(p,str+d*.03f+V{0,i?.03f:-.03f,0},str+d*.12f,.012,.006),S_CLOAK,169);}
   break;}
 case A_SHORT:blade(.62f,.060f,0,0,S_BLADE);grip(.085f);break;
 case A_KNIGHT:blade(.98f,.056f,0,0,S_BLADE);grip(.15f);U(o,sph(l,{-.155f,0,.02},.028),S_GEM,164);U(o,max(max(fabsf(l.y)-.009f,fabsf(l.z)-.020f),max(.12f-l.x,l.x-.70f))*.8f,S_FIT,165);break;
 case A_CLUB:{F t=cl1((l.x+.18f)/.92f);F r=mix(.026f,.088f,powf(t,1.4f))+.008f*sinf(l.x*22)*t;U(o,cap(l,{-.18f,0,0},{.74f,0,0},r)*.8f,S_HAFT,162);for(int i=0;i<4;i++){F a=i*2.4f;V c={.48f+.07f*i,.08f*cosf(a),.08f*sinf(a)};U(o,sph(l,c,.026f),S_FIT,161);}U(o,cap(l,{-.10,0,0},{.08,0,0},.036),S_BLADE,164);break;}
 case A_ANCHOR:{haft(-.24f,.98f,.030f);V c={.92,0,0};V q=l-c;U(o,cap(l,{.66,0,0},{1.02,0,0},.046),S_BLADE,160);{V z={l.x-.72f,l.y,l.z};F r=len(V{z.x,z.y,0});F d=sqrtf((r-.31f)*(r-.31f)+l.z*l.z)-mix(.052f,.030f,cl1(fabsf(l.y)/.3f));d=max(d,-z.x+.05f);U(o,d*.8f,S_BLADE,160);}for(int s=-1;s<=1;s+=2)U(o,cap(l,{.80f,s*.33f,0},{.68f,s*.25f,0},.066f,.010f),S_BLADE,163);U(o,cap(l,{.44,-.15,0},{.44,.15,0},.030),S_HAFT,165);U(o,tor(V{l.y,l.z,l.x},{0,0,-.30f},.055f,.016f),S_FIT,161);(void)q;break;}
 case A_HATCHET:haft(-.20f,.62f);axe(.52f,.21f,.10f,.10f);U(o,box(l,{.51,-.045,0},{.045,.035,.028},.008),S_BLADE,164);break;
 case A_BOARD:haft(-.22f,.88f);axe(.74f,.23f,.10f,.17f);U(o,cap(l,{.74,-.04,0},{.70,-.25,0},.030,.004),S_BLADE,164);U(o,cap(l,{.84,0,0},{.98,0,0},.022,.005),S_FIT,161);U(o,cap(l,{.50,0,0},{.60,0,0},.036),S_GEM,165);break;
 case A_HAMMER:haft(-.16f,.42f,.022f);U(o,box(l,{.44,.01,0},{.055,.125,.055},.012),S_BLADE,160);break;
 case A_ROD:{V a={-.34,0,0},b={1.0,.02,0},c={1.62,.0,0};F d=min(cap(l,a,b,.021,.012),cap(l,b,c,.012,.005));U(o,d,S_HAFT,162);U(o,cyl(V{l.y-.05f,l.z,l.x+.05f},{0,0,0},.045,.05,.01),S_FIT,161);V tip=f.h+f.x*1.62f;V fl={tip.x+.02f,.02f,tip.z+.30f};U(o,cap(p,tip,fl,.0055f),S_STRING,166);U(o,ell(p,fl+V{0,.03,0},{.035,.055,.035}),S_GEM,164);break;}
 case A_SPOON:haft(-.12f,.46f,.018f);U(o,max(ell(l,{.54,0,0},{.085,.065,.05}),-ell(l,{.54,0,.05},{.065,.045,.05}))*.8f,S_HAFT,160);break;
 case A_NEEDLE:U(o,cap(l,{.02,0,0},{.19,0,0},.010,.004),S_BLADE,160);break;
 case A_VIAL:{U(o,cap(l,{.05,0,0},{.11,0,0},.030),S_TOOTH,160);U(o,sph(l,{.0,0,.0},.075),S_GEM,164);U(o,cyl(V{l.y,l.x,l.z},{0,.14,0},.040,.012,.005),S_FIT,161);break;}
 case A_OAR:for(int s=0;s<2;s++){V h0=s?str:f.h;F sx=s?1:-1;V d=norm(V{fabsf(f.x.x)*sx,f.x.y,f.x.z});V a=h0-d*.12f,b=h0+d*1.05f,c=h0+d*1.40f;U(o,cap(p,a,b,.024),S_HAFT,162);V q=p-mix(b,c,.5f);F al=dot(q,d);V r=q-d*al;U(o,max(max(fabsf(al)-.20f,fabsf(r.y)-.022f),sqrtf(max(0.f,dot(r,r)-r.y*r.y))-.075f)*.8f,S_HAFT,160);}break;
 default:break;}
 return o;}
