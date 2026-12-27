#pragma once
#include "people.h"
// Slots: what a part is made of is decided when it is inked, so one drawing serves several suits.
enum{S_HEAD=60,S_HTRIM,S_TORSO,S_TTRIM,S_SLEEVE,S_ARM,S_LEGS,S_KNEE,S_SKIRT,S_CLOAK,S_OFF,S_OFF2,S_OFF3,S_HAIR,S_BOOT,S_BELT,S_GLOVE,S_PAUL,S_SKIN,S_PLUME,S_BLADE,S_FIT,S_HAFT,S_GEM,S_STRING,S_BEARD,S_EXTRA,S_EXTRA2,S_GLOW,S_EYE,S_TOOTH,S_BELLY};
enum Head{BARE,HELM,CAPP,BANDANA,HOODH,COWLH,HATH,SOU,BROAD,GOBCAP,CROWNH};
enum Torso{JERK,STUD,COATT,PLATET,ROBET,APRONT};
enum Off{NONE_,ROUND_,HEATER_,ORB_,LANT_,QUIV_};
struct Look{Head head=BARE;Torso torso=JERK;bool greaves=false;int cloak=1;Off off=NONE_;int beard=1;int hair=0;bool mask=false;bool trim=false;int kind=0;/*0 human 1 goblin*/F big=1,headk=1;};
static F fold(F an,F t,F k){return (.010f+.030f*t)*(sinf(an*k)+.5f*sinf(an*(k*1.9f)+2));}

static void shieldAt(H&o,V p,V c,V n,Off kind){V z=norm(n),x=norm(cross({0,1,0},z)),y=cross(z,x);V r=p-c;V l={dot(r,x),dot(r,y),dot(r,z)};
 if(kind==HEATER_){F bow=.16f*(l.x*l.x)+.08f*l.y*l.y;F ww=.25f*(l.y>-.05f?1.f:sqrtf(max(0.f,1-powf((-.05f-l.y)/.36f,2.f))));F out=max(fabsf(l.x)-ww,max(l.y-.27f,-l.y-.41f));
  U(o,max(out,fabsf(l.z+bow)-.018f)*.8f,S_OFF,170);U(o,max(max(out,-(out+.032f)),fabsf(l.z+bow)-.03f)*.8f,S_OFF2,171);
  F cr=min(max(fabsf(l.x)-.026f,out+.03f),max(fabsf(l.y-.05f)-.026f,out+.03f));U(o,max(cr,fabsf(l.z+bow-.012f)-.014f)*.8f,S_OFF3,172);U(o,sph(l,{0,.05,.012},.05),S_OFF3,173);}
 else{F rr=sqrtf(l.x*l.x+l.y*l.y),bow=.30f*rr*rr;F gr=.006f*(1-ss(0,.012f,fabsf(fr(l.x/.12f+.5f)-.5f)*.12f));U(o,max(rr-.30f,fabsf(l.z+bow)-.018f+gr)*.8f,S_OFF,170);U(o,max(fabsf(rr-.285f)-.028f,fabsf(l.z+bow)-.032f)*.8f,S_OFF2,171);U(o,ell(l,{0,0,.012},{.085,.085,.06}),S_OFF2,172);
  for(int i=0;i<6;i++){F a=i*1.0472f;U(o,sph(l,{.285f*cosf(a),.285f*sinf(a),-.30f*.081f+.03f},.022),S_OFF3,173);}}}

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
 F d=ell(l,{0,.02,0},{.118,.142,.125});d=smin(d,ell(l,{0,-.075,.035},{.082,.07,.078}),.05);U(o,d,S_SKIN,141);
 U(o,cap(l,{0,.0,.118},{0,-.035,.142},.012,.021),S_SKIN,142);U(o,ell(l,{.118,-.01,-.005},{.022,.035,.026}),S_SKIN,143);U(o,ell(l,{-.118,-.01,-.005},{.022,.035,.026}),S_SKIN,143);
 U(o,ell(l,{.047,-.002,.112},{.0165,.022,.014}),DARK,141);U(o,ell(l,{-.047,-.002,.112},{.0165,.022,.014}),DARK,141);
 U(o,cap(l,{.022,.050,.124},{.082,.066,.100},.015,.008),S_BEARD,145);U(o,cap(l,{-.022,.050,.124},{-.082,.066,.100},.015,.008),S_BEARD,145);
 if(hair==0||hair==3){ // cropped: a back mass, then locks laid over one another
  F hr=ell(l,{0,.06,-.045},{.140,.135,.135});hr=smin(hr,ell(l,{0,-.03,-.075},{.115,.13,.085}),.04);if(hatted)hr=max(hr,l.y-.05f);U(o,max(hr,l.z-.035f-.5f*max(0.f,l.y-.06f)),S_HAIR,147);
  if(!hatted){static const F K[8][6]={{-.02f,.165f,.05f,.075f,.095f,.135f},{-.03f,.165f,.05f,-.005f,.088f,.150f},{-.05f,.160f,.04f,-.075f,.090f,.125f},{-.07f,.150f,.02f,-.128f,.060f,.065f},{.03f,.165f,.04f,.122f,.075f,.075f},{.06f,.150f,.0f,.142f,.01f,.02f},{-.08f,.140f,.0f,-.142f,.0f,.015f},{.0f,.175f,.02f,.11f,.13f,.05f}};
   for(int i=0;i<8;i++){V s={K[i][0],K[i][1],K[i][2]},e={K[i][3],K[i][4],K[i][5]};V m=(s+e)*.5f+V{0,.022f,.02f};U(o,smin(cap(l,s,m,.034,.034),cap(l,m,e,.034,.009),.01),S_HAIR,180+i);}}
  else for(int s=-1;s<=1;s+=2)U(o,cap(l,{s*.115f,.06,.02},{s*.13f,-.05,.03},.028,.012),S_HAIR,180+s);
  if(hair==3){U(o,smin(sph(l,{0,.06,-.18},.05),cap(l,{0,.05,-.20},{.02,-.12,-.24},.035,.01),.03),S_HAIR,189);}}
 else{ // long, past the shoulders
  F hr=ell(l,{0,.055,-.04},{.146,.140,.142});hr=smin(hr,ell(l,{0,-.10,-.085},{.135,.17,.09}),.06);if(hatted)hr=max(hr,l.y-.055f);U(o,max(hr,l.z-.035f-.45f*max(0.f,l.y-.05f)),S_HAIR,147);
  for(int s=-1;s<=1;s+=2)for(int i=0;i<3;i++){V a={s*(.105f+.012f*i),.07f-.02f*i,.055f-.055f*i},m={s*(.145f+.008f*i),-.08f,.045f-.055f*i},e={s*(.135f+.02f*i),-.25f-.03f*i,.055f-.06f*i};U(o,smin(cap(l,a,m,.03,.034),cap(l,m,e,.034,.010),.012),S_HAIR,180+i+(s>0?4:0));}
  if(!hatted)for(int s=-1;s<=1;s+=2){V a={s*.01f,.172,.035},m={s*.075f,.135,.115},e={s*.13f,.03,.075};U(o,smin(cap(l,a,m,.032,.034),cap(l,m,e,.034,.012),.012),S_HAIR,188+(s>0));}}
 if(beard==1){F bd=ell(l,{0,-.105,.05},{.075,.058,.072});bd=smin(bd,cap(l,{.082,-.05,.03},{.05,-.115,.06},.026),.02);bd=smin(bd,cap(l,{-.082,-.05,.03},{-.05,-.115,.06},.026),.02);bd=max(bd,-ell(l,{0,-.072,.125},{.034,.010,.03}));U(o,bd,S_BEARD,190);U(o,cap(l,{.004,-.052,.130},{.044,-.066,.112},.012,.007),S_BEARD,191);U(o,cap(l,{-.004,-.052,.130},{-.044,-.066,.112},.012,.007),S_BEARD,191);}
 else if(beard==2){for(int i=0;i<5;i++){F x=(i-2)*.034f;V a={x,-.07f+.008f*fabsf(i-2.f),.088f-.010f*fabsf(i-2.f)},b={x*1.1f+.01f*sinf(i*2.f),-.27f+.045f*fabsf(i-2.f),.125f};U(o,cap(l,a,b,.034,.008),S_BEARD,190+i);}U(o,cap(l,{.006,-.052,.132},{.075,-.105,.115},.015,.006),S_BEARD,196);U(o,cap(l,{-.006,-.052,.132},{-.075,-.105,.115},.015,.006),S_BEARD,196);}
 else if(!mask)U(o,cap(l,{-.026,-.082,.112},{.026,-.082,.112},.0065),DARK,192);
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
 else if(h==CROWNH){F R=.128;V c={0,.095,-.01};U(o,max(fabsf(sqrtf(powf(l.x-c.x,2)+powf(l.z-c.z,2))-R)-.012f,fabsf(l.y-c.y)-.030f),S_HTRIM,200);for(int i=0;i<7;i++){F a=i*6.2832f/7;V b=c+V{sinf(a)*R,.02,cosf(a)*R},e=b+V{sinf(a)*.03f,.085f+.02f*(i%2),cosf(a)*.03f};U(o,cap(l,b,e,.024,.006),S_HTRIM,201);U(o,sph(l,e,.014),S_HTRIM,201);}}
}

// ------------------------------------------------ anybody on two legs
static H person(V p,const Pose&q,const Look&k,F wind,V shc,V shn){H o{1e9,0,0};bool rob=k.torso==ROBET;
 F lf=k.kind==1?.8f:1.f;
 // legs
 if(!rob){U(o,cap(p,q.hipL,q.kneeL,.115f*lf,.085f*lf),S_LEGS,101);U(o,cap(p,q.hipR,q.kneeR,.115f*lf,.085f*lf),S_LEGS,102);}
 if(!rob){boot(o,p,q.kneeL,q.footL,.25,S_BOOT,103);boot(o,p,q.kneeR,q.footR,-.25,S_BOOT,105);}
 else for(int s=-1;s<=1;s+=2){V f=s>0?q.footL:q.footR;V dir=ry(V{0,0,1},s*.25f);U(o,cap(p,f+V{0,.01,-.03},f+dir*.17f+V{0,-.005,0},.068,.058),S_BOOT,103+s);U(o,cap(p,f+V{0,.02,-.02},f+V{0,.16,-.04},.06),S_BOOT,103+s);}
 if(k.greaves){U(o,ell(p,q.kneeL+V{0,0,.045},{.075,.09,.06}),S_KNEE,107);U(o,ell(p,q.kneeR+V{0,0,.045},{.075,.09,.06}),S_KNEE,108);U(o,ell(p,mix(q.hipL,q.kneeL,.62f)+V{.01f,0,.035f},{.10,.15,.09}),S_KNEE,109);U(o,ell(p,mix(q.hipR,q.kneeR,.62f)+V{-.01f,0,.035f},{.10,.15,.09}),S_KNEE,199);}
 // skirt of whatever is worn
 if(rob){F top=q.pel.y+.16f;V l=p;F t=cl1((top-l.y)/(top-.04f));V c={q.pel.x*(1-t)+(q.footL.x+q.footR.x)*.5f*t,0,q.pel.z*(1-t)+(q.footL.z+q.footR.z)*.5f*t-gTrail*.55f*t*t};l.x-=c.x+wind*.4f*t*t;l.z-=c.z;F sp=fabsf(q.footL.z-q.footR.z);F an=atan2f(l.x,l.z);F R=mix(.17f,.36f,powf(t,.85f));F zz=1.2f-.62f*t*cl1(sp*1.1f);F r=sqrtf(l.x*l.x+l.z*l.z*zz);F hem=.055f+.02f*sinf(an*5+gPh)+.12f*gTrail*cl1(-cosf(an))*0+.03f*gTrail;
  U(o,max(r-R-fold(an,t,8),max(p.y-top,hem-p.y))*.6f,S_TORSO,110);if(k.trim)U(o,max(r-R-fold(an,t,8)-.010f,max(p.y-hem-.075f,hem-.01f-p.y))*.6f,S_TTRIM,111);
  if(k.trim){F zf=(R+fold(0,t,8))/sqrtf(zz)+.006f;U(o,max(fabsf(l.x)-.035f-.02f*t,max(fabsf(l.z-zf)-.012f,max(p.y-top,hem-p.y)))*.6f,S_TTRIM,112);}}
 else{V a=q.pel;V l=p-a;F lenS=k.torso==COATT?.52f:k.torso==PLATET?.33f:.24f;F t=cl1(-(l.y-.1f)/(lenS+.09f));l.z+=gTrail*.35f*t*t*(k.torso==COATT);l.x-=wind*.3f*t*t;F R=mix(.175f,k.torso==COATT?.37f:.30f,t);F an=atan2f(l.x,l.z);F fo=.014f*t*sinf(an*9);F r=sqrtf(l.x*l.x+l.z*l.z*1.35f);F d=max(r-R-fo,max(l.y-.12f,-l.y-lenS-.02f*sinf(an*5)));if(k.torso==COATT)d=max(d,-max(fabsf(l.x)-.03f-.16f*t,-l.z));U(o,d*.72f,S_SKIRT,110);
  if(k.torso==PLATET||k.torso==COATT){F d2=max(r-R-fo-.008f,max(l.y+lenS-.04f,-l.y-lenS-.015f-.02f*sinf(an*5)));if(k.torso==COATT)d2=max(d2,-max(fabsf(l.x)-.03f-.16f*t,-l.z));U(o,d2*.72f,S_TTRIM,111);}}
 // trunk
 {F d=ell(p,q.chest+V{0,.02,0},{.225,.27,.165});d=smin(d,ell(p,q.pel+V{0,.12,0},{.165,.16,.135}),.09);d=smin(d,cap(p,q.shL,q.shR,.095),.06);U(o,d,S_TORSO,112);V l=p-q.chest;
  if(k.torso==PLATET)U(o,max(ell(p,q.chest+V{0,.02,0},{.233,.278,.173}),fabsf(l.y+.14f+.12f*fabsf(l.x))-.014f),S_TORSO,113);
  else if(k.torso==JERK){U(o,max(d-.007f,max(fabsf(l.x)-.045f,-l.z)),S_TTRIM,113);for(int i=0;i<4;i++){F y=.12f-.085f*i;U(o,max(d-.016f,max(fabsf(fabsf(l.x)*.9f-fabsf(l.y-y))-.007f,max(fabsf(l.x)-.05f,max(fabsf(l.y-y)-.04f,-l.z)))),S_BELT,114);}}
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
 // arms
 auto arm=[&](V s,V e,V h,int id){
  if(rob){U(o,cap(p,s,e,.098,.092),S_SLEEVE,id);V w=mix(e,h,.86f);F d=cap(p,e,w,.090,.115);V ax=norm(h-e);d=smax(d,dot(p-w,ax)-.01f,.01f);d=smin(d,cap(p,mix(e,w,.6f),w+V{0,-.10,0},.05,.035),.05);U(o,d,S_SLEEVE,id+1);if(k.trim)U(o,max(cap(p,e,w,.098,.124),fabsf(dot(p-w,ax)+.012f)-.018f),S_TTRIM,id+2);U(o,cap(p,mix(e,h,.7f),h,.045,.04),S_SKIN,id+3);U(o,ell(p,h,{.062,.06,.062}),S_SKIN,id+3);return;}
  U(o,cap(p,s,e,.09f*lf,.076f*lf),S_SLEEVE,id);
  if(k.torso==COATT){U(o,cap(p,e,mix(e,h,.82f),.084,.080),S_SLEEVE,id+1);U(o,cap(p,mix(e,h,.62f),mix(e,h,.80f),.094,.092),S_TTRIM,id+2);}
  else if(k.torso==PLATET){U(o,cap(p,mix(e,h,.1f),mix(e,h,.8f),.088,.07),S_ARM,id+1);U(o,ell(p,e,{.086,.086,.086}),S_ARM,id+2);}
  else if(k.torso==APRONT){U(o,cap(p,e,mix(e,h,.35f),.085,.08),S_SLEEVE,id+1);U(o,cap(p,e,h,.060,.050),S_SKIN,id+2);}
  else{U(o,cap(p,e,mix(e,h,.5f),.076f*lf,.068f*lf),S_SLEEVE,id+1);U(o,cap(p,mix(e,h,.35f),mix(e,h,.82f),.078f*lf,.066f*lf),S_ARM,id+2);}
  U(o,ell(p,h,V{.08,.076,.08}*(k.torso==PLATET?1.f:.88f*lf)),S_GLOVE,id+3);
  V up=norm(s-V{0,q.shL.y*.9f,0});
  if(k.torso==PLATET){F d=ell(p,s+V{up.x*.03f,.02,0},{.135,.118,.135});V l=p-s;d=max(d,-(l.y+.045f));U(o,d,S_PAUL,id+4);F d2=max(ell(p,s+V{up.x*.05f,-.04,0},{.122,.11,.122}),-(l.y+.115f));U(o,d2,S_PAUL,id+5);U(o,max(fabsf(ell(p,s+V{up.x*.03f,.02,0},{.139,.122,.139}))-.007f,fabsf(l.y+.035f)-.014f),S_HTRIM,id+6);}
  else if(k.torso==STUD){V l=p-s;F d=max(ell(p,s+V{up.x*.03f,.015,0},{.122,.105,.122}),-(l.y+.05f));U(o,d,S_PAUL,id+4);for(int i=0;i<3;i++)U(o,sph(p,s+V{up.x*.115f,.055,(i-1)*.07f},.021),S_TTRIM,id+5);}
  else if(k.torso==JERK){V l=p-s;U(o,max(ell(p,s+V{up.x*.015f,.01,0},{.108,.10,.108}),-(l.y+.04f)),S_PAUL,id+4);}};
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
 if(k.off==ROUND_||k.off==HEATER_)shieldAt(o,p,shc,shn,k.off);
 else if(k.off==ORB_){V c=q.haL+V{.02,.135,.03};U(o,sph(p,c,.088),S_GEM,170);U(o,sph(p,c+V{-.03,.035,.055},.022),S_TOOTH,171);U(o,cyl(p,q.haL+V{.02,.055,.03},.045,.014,.006),S_FIT,172);}
 else if(k.off==LANT_){V c=q.haL+V{.0,-.20,.03};U(o,cap(p,q.haL,c+V{0,.10,0},.011),S_FIT,170);U(o,cyl(p,c+V{0,.085,0},.06,.016,.008),S_FIT,171);U(o,cyl(p,c+V{0,-.085,0},.065,.016,.008),S_FIT,171);U(o,cyl(p,c,.046,.075,.01),S_GLOW,172);for(int i=0;i<4;i++){F a=i*1.571f+.6f;V b=c+V{sinf(a)*.056f,0,cosf(a)*.056f};U(o,cap(p,b+V{0,-.08,0},b+V{0,.08,0},.009),S_FIT,173);}U(o,cap(p,c+V{0,.09,0},c+V{0,.13,0},.03,.012),S_FIT,174);}
 if(k.off==QUIV_){V a=q.chest+V{-.17,.24,-.20},b=q.chest+V{.10,-.22,-.21};U(o,cap(p,a,b,.068,.052),S_OFF,170);U(o,max(fabsf(dot(p-a,norm(b-a)))-.024f,cap(p,a,b,.078,.06)),S_OFF2,171);V u=norm(a-b);for(int i=0;i<4;i++){V r={.026f*(i%2?1:-1),0,.024f*(i<2?1:-1)};V e=a+r+u*(.15f+.02f*i);U(o,cap(p,a+r,e,.0085),S_HAFT,172);V l=p-e;F y=dot(l,u);V c=l-u*y;U(o,max(max(fabsf(c.x)-.024f,fabsf(c.z)-.006f),fabsf(y)-.045f)*.8f,i%2?S_CLOAK:S_TOOTH,173+i);}U(o,max(fabsf(ell(p,q.chest+V{0,.02,0},{.232,.277,.172}))-.008f,fabsf((p.x-q.chest.x)*.72f+(p.y-q.chest.y)*.55f-.03f)-.022f),S_BELT,178);}
 return o;}

// ------------------------------------------------ what is carried in the right hand (a bow in the left)
struct Fr3{V h,x,y,z;V to(V p)const{V q=p-h;return{dot(q,x),dot(q,y),dot(q,z)};}};
static Fr3 frame3(V h,V dir,V nrm){V x=norm(dir),z=norm(nrm-x*dot(nrm,x)),y=cross(z,x);return{h,x,y,z};}
enum Arm{A_SWORD,A_AXE,A_CUTLASS,A_PICK,A_FELL,A_MAUL,A_LEAF,A_HOOK,A_STAFF1,A_STAFF2,A_STAFF3,A_BOW1,A_BOW2,A_KNIFE,A_CLEAVER,A_GAFF,A_LADLE,A_NONE};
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
 case A_BOW1:case A_BOW2:{bool lg=a==A_BOW2;F L=lg?.78f:.60f,B=lg?.20f:.22f;// x along the bow, y toward the target
   for(int s=-1;s<=1;s+=2){V q=l;q.x*=s;F t=cl1(q.x/L);F pull=drawn?1.35f:1.f;F y=-B*pull*powf(t,1.7f)+(lg?0:.16f*powf(cl1((t-.72f)/.28f),1.5f));F dx=max(-q.x,q.x-L);F r=mix(.030f,.013f,t);F d=sqrtf((l.y-y)*(l.y-y)+l.z*l.z*1.4f)-r;U(o,max(d,dx)*.62f,S_HAFT,162+(s>0));
    F yt=-B*pull+(lg?0:.16f);U(o,sph(q,{L,yt,0},.024),S_FIT,161);V e=f.h+f.x*(L*s)+f.y*yt;V m=drawn?str:f.h+f.y*yt;U(o,cap(p,e,m,.0065),S_STRING,166);}
   U(o,cap(l,{-.075,0,0},{.075,0,0},.036),S_FIT,164);
   if(drawn){V tip=f.h+f.y*.14f;U(o,cap(p,str,tip,.0095),S_HAFT,167);V d=norm(tip-str);U(o,cap(p,tip,tip+d*.09f,.022,.003),S_TOOTH,168);for(int i=0;i<2;i++)U(o,cap(p,str+d*.03f+V{0,i?.03f:-.03f,0},str+d*.12f,.012,.006),S_CLOAK,169);}
   break;}
 default:break;}
 return o;}
