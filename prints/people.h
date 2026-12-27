#pragma once
#include "lib.h"
static F gTrail=0,gPh=0;
// All figures are built in a local frame: +z is the way they face, y up, feet at y=0. Heights in metres.
struct Pose{V hipL,hipR,kneeL,kneeR,footL,footR,pel,chest,neck,head,shL,shR,elL,elR,haL,haR;F yaw,headYaw;};
// L is the figure's own left (+x when facing +z ... viewer's right when facing viewer)
static Pose stand(){Pose q;q.pel={0,.86,0};q.chest={0,1.2,0};q.neck={0,1.44,0};q.head={0,1.62,.02};q.hipL={.11,.84,0};q.hipR={-.11,.84,0};q.footL={.17,.05,.03};q.footR={-.17,.05,.03};q.shL={.25,1.37,0};q.shR={-.25,1.37,0};q.haL={.36,.82,.1};q.haR={-.36,.82,.1};q.yaw=0;q.headYaw=0;return q;}
static F gLeg=.42f;
static void fit(Pose&q,V kl={.1,0,1},V kr={-.1,0,1},V el={.5,-.3,-1},V er={-.5,-.3,-1}){q.kneeL=elbow(q.hipL,q.footL+V{0,.07,-.02},gLeg,gLeg,kl);q.kneeR=elbow(q.hipR,q.footR+V{0,.07,-.02},gLeg,gLeg,kr);q.elL=elbow(q.shL,q.haL,.3,.29,el);q.elR=elbow(q.shR,q.haR,.3,.29,er);}
static void boot(H&o,V p,V knee,V foot,F yaw,int m,int id){V an=foot+V{0,.08,-.03};V dir=ry(V{0,0,1},yaw);
 F d=cap(p,mix(knee,an,.25f),an,.085,.07);d=smin(d,cap(p,foot+V{0,.01,-.03},foot+dir*.15f+V{0,-.005,0},.066,.056),.04);U(o,d,m,id);
 V t=mix(knee,an,.22f);U(o,ell(p,t,{.104,.035,.104}),m,id+1);}

// ------------------------------------------------ the hero: steel, a red cloak, sword and shield
static H hero(V p,const Pose&q,bool helm,F wind,V sdir,V snrm,V shc,V shn,bool shieldBack){H o{1e9,0,0};
 // legs
 U(o,cap(p,q.hipL,q.kneeL,.115,.085),TROUS,101);U(o,cap(p,q.hipR,q.kneeR,.115,.085),TROUS,102);
 boot(o,p,q.kneeL,q.footL,.25,BOOT,103);boot(o,p,q.kneeR,q.footR,-.25,BOOT,105);
 U(o,ell(p,q.kneeL+V{0,0,.045},{.075,.09,.06}),STEEL,107);U(o,ell(p,q.kneeR+V{0,0,.045},{.075,.09,.06}),STEEL,108);
 U(o,ell(p,mix(q.hipL,q.kneeL,.62f)+V{.01f,0,.035f},{.10,.15,.09}),STEEL,109);U(o,ell(p,mix(q.hipR,q.kneeR,.62f)+V{-.01f,0,.035f},{.10,.15,.09}),STEEL,108+91);
 // tunic skirt
 {V a=q.pel;V l=p-a;F t=cl1(-(l.y-.1f)/.42f);F R=mix(.175f,.31f,t);F an=atan2f(l.x,l.z);F fold=.014f*t*sinf(an*9);F d=max(sqrtf(l.x*l.x+l.z*l.z*1.35f)-R-fold,max(l.y-.12f,-l.y-.33f-.02f*sinf(an*5)));U(o,d*.75f,BLUE,110);
  F d2=max(sqrtf(l.x*l.x+l.z*l.z*1.35f)-R-fold-.008f,max(l.y+.29f,-l.y-.345f-.02f*sinf(an*5)));U(o,d2*.75f,GOLD,111);}
 // cuirass
 {F d=ell(p,q.chest+V{0,.02,0},{.225,.27,.165});d=smin(d,ell(p,q.pel+V{0,.12,0},{.165,.16,.135}),.09);d=smin(d,cap(p,q.shL,q.shR,.095),.06);U(o,d,STEEL,112);
  // centre ridge and plates
  V l=p-q.chest;U(o,max(ell(p,q.chest+V{0,.02,0},{.233,.278,.173}),fabsf(l.y+.14f+.12f*fabsf(l.x))-.014f),STEEL,113);
}
 // belt
 U(o,max(fabsf(p.y-q.pel.y-.09f)-.034f,ell(p,q.pel+V{0,.09,0},{.19,.2,.16})),LEATHER,115);U(o,box(p,q.pel+V{0,.09,.155},{.045,.045,.02},.01),GOLD,116);
 U(o,box(p,q.pel+V{.15,.0,.08},{.05,.065,.045},.02),LEATHER,117);
 // arms
 auto arm=[&](V s,V e,V h,int id){U(o,cap(p,s,e,.09,.076),BLUE,id);U(o,cap(p,mix(e,h,.1f),mix(e,h,.8f),.088,.07),STEEL,id+1);U(o,ell(p,e,{.086,.086,.086}),STEEL,id+2);U(o,ell(p,h,{.08,.076,.08}),LEATHER,id+3);
  // pauldron: three lames
  V up=norm(s-V{0,1.25,0});F d=ell(p,s+V{up.x*.03f,.02,0},{.135,.118,.135});V l=p-s;F cut=-(l.y+.045f);d=max(d,cut);U(o,d,STEEL,id+4);
  F d2=max(ell(p,s+V{up.x*.05f,-.04,0},{.122,.11,.122}),-(l.y+.115f));U(o,d2,STEEL,id+5);
  U(o,max(fabsf(ell(p,s+V{up.x*.03f,.02,0},{.139,.122,.139}))-.007f,fabsf(l.y+.035f)-.014f),GOLD,id+6);};
 arm(q.shL,q.elL,q.haL,120);arm(q.shR,q.elR,q.haR,130);
 // head
 {V c=q.head;V l=ry(p-c,-q.headYaw)*(1/1.14f);if(!helm)l=rx(l*(1/1.06f),.34f);
  U(o,cap(p,q.neck+V{0,-.06,0},c+V{0,-.06,0},.075),helm?STEEL:SKIN,140);
  if(helm){F d=ell(l,{0,.03,0},{.145,.165,.158});d=smin(d,ell(l,{0,-.05,.015},{.13,.115,.14}),.05);U(o,d,STEEL,141);
   U(o,max(ell(l,{0,.03,0},{.156,.177,.17}),fabsf(l.y+.0f)-.016f),GOLD,142);
   U(o,max(ell(l,{0,.035,0},{.158,.19,.176}),fabsf(l.x)-.013f),GOLD,143);
   // plume swept back
   for(int i=0;i<5;i++){F t=i/4.f;V a=V{0,.2f-.02f*t,-.02f-.1f*t},b=V{wind*.18f*(1+t)+.03f*sinf(gPh+i),.23f-.10f*t-.05f*i,-.18f-.09f*i};U(o,cap(l,a,b,.036f-.004f*i,.013f),RED,144);}
   // eye slot (seen from the front)
   F sl=max(box(l,{0,-.01,.15},{.10,.016,.06}),-1.f);if(-sl>o.d&&o.p==141){}U(o,box(l,{0,-.012,.142},{.095,.013,.016},.006),DARK,145);
  }else{
   F d=ell(l,{0,.02,0},{.118,.142,.125});d=smin(d,ell(l,{0,-.075,.035},{.082,.07,.078}),.05);U(o,d,SKIN,141);
   U(o,cap(l,{0,.0,.118},{0,-.035,.142},.012,.021),SKIN,142);U(o,ell(l,{.118,-.01,-.005},{.022,.035,.026}),SKIN,143);U(o,ell(l,{-.118,-.01,-.005},{.022,.035,.026}),SKIN,143);
   U(o,ell(l,{.047,-.002,.112},{.0165,.022,.014}),DARK,144);U(o,ell(l,{-.047,-.002,.112},{.0165,.022,.014}),DARK,144);
   U(o,cap(l,{.022,.050,.124},{.082,.066,.100},.015,.008),HAIR,145);U(o,cap(l,{-.022,.050,.124},{-.082,.066,.100},.015,.008),HAIR,145);
   
   // hair: a back mass, then locks laid over one another
   F hr=ell(l,{0,.06,-.045},{.140,.135,.135});hr=smin(hr,ell(l,{0,-.03,-.075},{.115,.13,.085}),.04);
   U(o,max(hr,l.z-.035f-.5f*max(0.f,l.y-.06f)),HAIR,147);
   {static const F K[8][6]={{-.02f,.165f,.05f,.075f,.095f,.135f},{-.03f,.165f,.05f,-.005f,.088f,.150f},{-.05f,.160f,.04f,-.075f,.090f,.125f},{-.07f,.150f,.02f,-.128f,.060f,.065f},{.03f,.165f,.04f,.122f,.075f,.075f},{.06f,.150f,.0f,.142f,.01f,.02f},{-.08f,.140f,.0f,-.142f,.0f,.015f},{.0f,.175f,.02f,.11f,.13f,.05f}};
    for(int i=0;i<8;i++){V s={K[i][0],K[i][1],K[i][2]},e={K[i][3],K[i][4],K[i][5]};V m=(s+e)*.5f+V{0,.022f,.02f};U(o,smin(cap(l,s,m,.034,.034),cap(l,m,e,.034,.009),.01),HAIR,180+i);}}
   // a short beard
   {F bd=ell(l,{0,-.105,.05},{.075,.058,.072});bd=smin(bd,cap(l,{.082,-.05,.03},{.05,-.115,.06},.026),.02);bd=smin(bd,cap(l,{-.082,-.05,.03},{-.05,-.115,.06},.026),.02);bd=max(bd,-ell(l,{0,-.072,.125},{.034,.010,.03}));U(o,bd,HAIR,190);U(o,cap(l,{.004,-.052,.130},{.044,-.066,.112},.012,.007),HAIR,191);U(o,cap(l,{-.004,-.052,.130},{-.044,-.066,.112},.012,.007),HAIR,191);}
  }}
 // cloak
 {V off=q.neck-V{0,1.44,0};F top=1.44,bot=(shieldBack?.16f:.34f)+.30f*gTrail;F t0=cl1((top+off.y-p.y)/(top-bot));V l=p-off*(1-t0);F t=cl1((top-l.y)/(top-bot));F sw=wind*t*t*(shieldBack?.75f:1.05f)+.07f*t*sinf(gPh+t*2.6f);F X=l.x-sw;F w=mix(.225f,.46f,powf(t,.8f));F zb=-(.135f+.10f*ss(0,.25,t)+.30f*t*t*(.6f+fabsf(wind))+gTrail*(.75f*t*t+.07f*t*sinf(gPh*1.f+t*4.f)));
  F fold=(.010f+.05f*t)*(sinf(X*17+1.2f*t*3)+.45f*sinf(X*31+t*5));zb+=fold-.0f;zb+=.55f*X*X*(1-t*.5f)*1.2f;
  F hem=bot+.05f*sinf(X*13)+.02f*sinf(X*29);F d=max(fabsf(l.z-zb)-.016f,max(fabsf(X)-w,max(l.y-top,hem-l.y)));U(o,d*.55f,RED,150);
  // collar roll
  {V p2=p-off;U(o,cap(p2,{-.2,1.43,-.07},{0,1.47,-.13},.055),RED,151);U(o,cap(p2,{.2,1.43,-.07},{0,1.47,-.13},.055),RED,151);
  U(o,sph(p2,{.17,1.41,.1},.032),GOLD,152);U(o,sph(p2,{-.17,1.41,.1},.032),GOLD,152);}}
 // sword
 if(!shieldBack)sword(o,p,q.haR,sdir,snrm,1.02,.062,STEEL,160);
 else{ // sheathed at the hip
  U(o,cap(p,{.2,.93,.04},{.33,.28,-.28},.032,.02),LEATHER,160);U(o,cap(p,{.2,.93,.04},{.175,1.08,.1},.022),LEATHER,161);U(o,cap(p,{.12,.94,.02},{.28,.92,.08},.02),GOLD,162);U(o,sph(p,{.17,1.1,.107},.036),GOLD,162);}
 if(shieldBack){V l=ry(p-V{-.43,1.02,.10},.35f);l=rx(l,-.25f);l=l*(1/1.1f);F d=ell(l,{0,.03,0},{.145,.165,.158});d=smin(d,ell(l,{0,-.05,.015},{.13,.115,.14}),.05);U(o,d,STEEL,192);U(o,max(ell(l,{0,.03,0},{.156,.177,.17}),fabsf(l.y)-.018f),GOLD,193);U(o,max(ell(l,{0,.035,0},{.158,.19,.176}),fabsf(l.x)-.015f),GOLD,194);U(o,box(l,{0,-.014,.142},{.098,.016,.018},.006),DARK,195);for(int i=0;i<4;i++){F t=i/3.f;V a=V{0,.2f-.02f*t,-.02f-.1f*t},b=V{-.06f-.03f*i,.22f-.11f*t-.05f*i,-.16f-.07f*i};U(o,cap(l,a,b,.036f-.004f*i,.013f),RED,196);}}
 // shield
 {V z=norm(shn),x=norm(cross({0,1,0},z)),y=cross(z,x);V r=p-shc;V l={dot(r,x),dot(r,y),dot(r,z)};
  F bow=.16f*(l.x*l.x)+.08f*l.y*l.y;F ww=.25f*(l.y>-.05f?1.f:sqrtf(max(0.f,1-powf((-.05f-l.y)/.36f,2.f))));F out=max(fabsf(l.x)-ww,max(l.y-.27f,-l.y-.41f));
  U(o,max(out,fabsf(l.z+bow)-.018f)*.8f,BLUE,170);U(o,max(max(out,-(out+.032f)),fabsf(l.z+bow)-.03f)*.8f,STEEL,171);
  F cr=min(max(fabsf(l.x)-.026f,out+.03f),max(fabsf(l.y-.05f)-.026f,out+.03f));U(o,max(cr,fabsf(l.z+bow-.012f)-.014f)*.8f,GOLD,172);U(o,sph(l,{0,.05,.012},.05),GOLD,173);}
 return o;}

// ------------------------------------------------ the king under the hill
struct KP{V haR,haL,sd,sn;F lean,sway,trail,head,sink;};
static H king(V p0,const KP&K){H o{1e9,0,0};const F S=1.62f;p0=p0*(1/S);F sk=1-.80f*K.sink,wd=1+.35f*K.sink;p0={p0.x/wd,p0.y/sk,p0.z/wd};V piv={0,.95,0};V p=p0;
 // robe
 {V p=p0;{F t=cl1((1.0f-p.y)/1.0f);p.x-=K.sway*t;p.z+=K.trail*t*t*.55f;}F t=cl1((1.0f-p.y)/1.0f);F an=atan2f(p.x,p.z);F R=mix(.19f,.46f,powf(t,.9f));F f=(.012f+.035f*t)*(sinf(an*11)+.5f*sinf(an*19+2));F hem=.03f+.09f*vn(an*5+9,1)+.05f*vn(an*13,4);F r=sqrtf(p.x*p.x+p.z*p.z*1.25f);
  U(o,max(r-R-f,max(p.y-1.02f,hem-p.y))*.6f,KCLOTH,201);
  // front panel, tattered
  F w=.115f+.02f*t;F zf=R/1.118f+.02f+.01f*sinf(p.x*40);U(o,max(fabsf(p.x)-w,max(fabsf(p.z-zf)-.018f,max(p.y-.98f,.16f+.1f*vn(p.x*22+3,2)-p.y)))*.55f,KARM,202);
  U(o,max(fabsf(fabsf(p.x)-w+.012f)-.011f,max(fabsf(p.z-zf)-.024f,max(p.y-.98f,.2f+.1f*vn(p.x*22+3,2)-p.y)))*.55f,GOLD,203);}
 p=rx(p0-piv,-K.lean)+piv;
 // torso
 {F d=ell(p,{0,1.24,0},{.245,.28,.17});d=smin(d,ell(p,{0,1.0,0},{.18,.14,.15}),.07);U(o,d,KARM,205);
  for(int i=0;i<4;i++){F y=1.06f+.085f*i;U(o,max(fabsf(ell(p,{0,1.24,0},{.25,.285,.176}))-.008f,fabsf(p.y-y-.10f*p.x*p.x*8*.3f+.07f*fabsf(p.x))-.011f),KARM,206+i);}
  U(o,max(fabsf(p.y-1.0f)-.035f,ell(p,{0,1.0,0},{.205,.2,.18})),LEATHER,211);U(o,cyl(rx(p-V{0,1.0,.18},1.5708f),{0,0,0},.06,.018,.008),GOLD,212);
  U(o,ell(p,{0,1.27,.165},{.045,.06,.03}),COLD,213);U(o,tor(rx(p-V{0,1.27,.168},1.5708f),{0,0,0},.06,.014),GOLD,214);}
 V shL={.31,1.42,0},shR={-.31,1.42,0};V haR=K.haR,haL=K.haL;V elR=elbow(shR,haR,.36,.36,{-.7,-.5,-.6}),elL=elbow(shL,haL,.36,.36,{.7,-.5,-.6});
 auto arm=[&](V s,V e,V h,int id){U(o,cap(p,s,e,.07,.055),KCLOTH,id);U(o,cap(p,mix(e,h,.05f),mix(e,h,.8f),.062,.047),KARM,id+1);U(o,ell(p,e,{.07,.07,.07}),KARM,id+2);U(o,cap(p,mix(e,h,.78f),h,.034,.032),BONE,id+3);U(o,ell(p,h,{.05,.05,.05}),BONE,id+3);
  for(int i=0;i<3;i++){V c=s+V{(s.x>0?1:-1)*(.02f+.055f*i),.055f-.075f*i,0};F d=ell(p,c,{.17f-.02f*i,.105f-.006f*i,.17f-.02f*i});d=max(d,-(p.y-(c.y-.035f)));U(o,d,KARM,id+4+i);U(o,max(fabsf(ell(p,c,{.173f-.02f*i,.108f-.006f*i,.173f-.02f*i}))-.007f,fabsf(p.y-(c.y-.027f))-.011f),GOLD,id+7);}
  V dir={(s.x>0?1.f:-1.f),1.1f,0};dir=norm(dir);U(o,cap(p,s+dir*.1f,s+dir*.27f,.03,.004),GOLD,id+8);U(o,cap(p,s+dir*.09f+V{0,0,.07},s+dir*.21f+V{0,0,.13},.024,.004),GOLD,id+8);};
 arm(shL,elL,haL,220);arm(shR,elR,haR,230);
 // reaching fingers
 {V f=norm(haL-elL);V sd=norm(cross(f,{0,1,0}));for(int i=0;i<4;i++){V a=haL+sd*((i-1.5f)*.028f)+f*.03f;V b=a+f*.075f+sd*((i-1.5f)*.02f)+V{0,.028,0};V c=b+f*.05f+V{0,-.045,0};U(o,cap(p,a,b,.0145),BONE,240);U(o,cap(p,b,c,.0135,.006),BONE,241);}V a=haL+sd*-.05f;U(o,cap(p,a,a+f*.05f+sd*-.05f+V{0,.02,0},.0145,.007),BONE,241);}
 // sword raised and leaning over
 sword(o,p,haR,norm(K.sd),K.sn,1.12,.075,RUST,250);
 for(int i=0;i<4;i++){V a=haR+V{.02f*(i-1.5f)*.8f,.02f*(i-1.5f),.04};U(o,cap(p,a+V{-.02,.02,0},a+V{.02,-.01,.025},.0155),BONE,254);}
 // head: skull, crown, beard
 {V l=(p-V{0,1.71,.06})*(1/1.12f);l=rx(l,.42f+K.head);U(o,cap(p,{0,1.45,0},{0,1.62,.02},.06),BONE,260);
  F d=ell(l,{0,.03,0},{.118,.135,.132});d=smin(d,ell(l,{0,-.075,.045},{.075,.075,.07}),.035);d=smin(d,ell(l,{.062,-.02,.085},{.036,.022,.03}),.02);d=smin(d,ell(l,{-.062,-.02,.085},{.036,.022,.03}),.02);
  d=smax(d,-ell(l,{.046,.012,.125},{.034,.031,.045}),.012);d=smax(d,-ell(l,{-.046,.012,.125},{.034,.031,.045}),.012);d=smax(d,-ell(l,{0,-.04,.135},{.013,.024,.03}),.006);U(o,d,BONE,261);
  U(o,sph(l,{.046,.012,.098},.0205),COLD,262);U(o,sph(l,{-.046,.012,.098},.0205),COLD,262);
  // brow
  U(o,cap(l,{.012,.045,.13},{.09,.066,.1},.014),BONE,263);U(o,cap(l,{-.012,.045,.13},{-.09,.066,.1},.014),BONE,263);
  // beard in locks
  for(int i=0;i<7;i++){F x=(i-3)*.026f;V a={x,-.085f+.01f*fabsf(i-3.f)*1.f,.085f-.006f*fabsf(i-3.f)},b={x*1.5f+.018f*sinf(i*2.3f),-.27f-.06f*(3-fabsf(i-3.f))*.6f,.12f},c=b+V{.02f*sinf(i*1.7f),-.07,.0};U(o,smin(cap(l,a,b,.024,.017),cap(l,b,c,.017,.003),.01),WHITE,264+i);}
  for(int s=-1;s<=1;s+=2)for(int i=0;i<4;i++){V a={s*.11f,.02f-.02f*i,.0f-.04f*i},b={s*(.15f+.015f*i),-.2f-.03f*i,.02f-.05f*i};U(o,cap(l,a,b,.03,.006),WHITE,272+i);}
  // crown
  V c={0,.125,-.02};F R=.132;U(o,max(fabsf(sqrtf(powf(l.x-c.x,2)+powf(l.z-c.z,2))-R)-.012f,fabsf(l.y-c.y)-.034f),GOLD,280);
  U(o,tor(l,c+V{0,-.032,0},R+.003f,.013),GOLD,281);
  for(int i=0;i<9;i++){F a=i*6.2832f/9+.0f;V b=c+V{sinf(a)*R,.02,cosf(a)*R};F hh=(i%2==0?.17f:.10f);if(i==7)hh=.04f;V e=b+V{sinf(a)*.028f,hh,cosf(a)*.028f};U(o,cap(l,b,e,.021,.005),GOLD,282);if(i%2==0)U(o,sph(l,b+V{sinf(a)*.012f,-.012,cosf(a)*.012f},.019),COLD,283);}}
 // cloak: wide, torn
 {F top=1.5,bot=.03f+.25f*K.trail;V p=p0;{F t=cl1((top-p.y)/(top-bot));p.z-=sinf(K.lean)*.55f*(1-t);p.y+=(1-cosf(K.lean))*.55f*(1-t);}F t=cl1((top-p.y)/(top-bot));F sw=.10f*t*t+K.sway*1.2f*t*t;F X=p.x-sw;F w=mix(.30f,.80f,powf(t,.75f));F zb=-(.13f+.12f*ss(0,.2,t)+.22f*t*t+K.trail*.85f*t*t);zb+=(.012f+.05f*t)*(sinf(X*12+t*2)+.5f*sinf(X*23+1));zb+=.28f*X*X*(1-.4f*t);
  F hem=bot+.05f+.30f*powf(vn(X*6+2,7),1.5f)+.10f*vn(X*19,3);F side=w-.12f*vn(p.y*6,(X>0?3:8))-.05f*vn(p.y*17,1);
  F d=max(fabsf(p.z-zb)-.017f,max(fabsf(X)-side,max(p.y-top,hem-p.y)));F hole=.055f-len(V{X-.42f,(p.y-.55f)*.6f,0});F hole2=.045f-len(V{X+.36f,(p.y-.42f)*.5f,0});d=max(d,max(hole,hole2));U(o,d*.5f,KCLOAK,290);
  p=rx(p0-piv,-K.lean)+piv;// fur mantle
  for(int i=0;i<13;i++){F a=(i-6)*.27f;V b={sinf(a)*.29f,1.475f-.03f*fabsf(sinf(a)),-cosf(a)*.17f+.03f},e=b+V{sinf(a)*.075f,-.09f-.025f*(i%2),-cosf(a)*.07f};U(o,cap(p,b,e,.062,.018),SHROUD,291+(i%2));}}
 o.d*=S*min(sk,1.f)*(K.sink>0?.8f:1.f);return o;}

// ------------------------------------------------ a barrow guard: shroud, bones, an old blade
struct WP{V haR,haL,sd;F lean,sway,trail,sink;};
static H wight(V p0,int s,const WP&K){H o{1e9,0,0};F sk=1-.84f*K.sink,wd=1+.4f*K.sink;p0={p0.x/wd,p0.y/sk,p0.z/wd};V piv={0,.95,0};V p=p0;int I=300+s*50;
 {V p=p0;{F t=cl1((1.1f-p.y)/1.05f);p.x-=K.sway*t;p.z+=K.trail*t*t*.6f;p.z-=sinf(K.lean)*.15f*(1-t);}F t=cl1((1.1f-p.y)/1.05f);F an=atan2f(p.x,p.z);F lean=.18f*t;V l=p-V{0,0,-.12f*t};F r=sqrtf(l.x*l.x+l.z*l.z*1.15f);F R=mix(.155f,.33f,t);F f=(.01f+.03f*t)*(sinf(an*8+s)+.5f*sinf(an*17));F hem=.06f+.16f*vn(an*4+s*3,1)+.08f*vn(an*11,s);(void)lean;U(o,max(r-R-f,max(p.y-1.12f,hem-p.y))*.6f,SHROUD,I);}
 p=rx(p0-piv,-K.lean)+piv;U(o,ell(p,{0,1.14,.03},{.2,.23,.15}),SHROUD,I+1);
 for(int i=0;i<4;i++)U(o,max(fabsf(ell(p,{0,1.15,.03},{.206,.235,.156}))-.007f,fabsf(p.y-(.98f+.075f*i)+.25f*fabsf(p.x)*.5f)-.010f),ROPE,I+2);
 V shL={.21,1.3,.03},shR={-.21,1.3,.03};V haR=K.haR,haL=K.haL;V eR=elbow(shR,haR,.28,.27,{-.6,-.5,-1}),eL=elbow(shL,haL,.28,.27,{.6,-.7,-.6});
 auto arm=[&](V a,V e,V h,int id){U(o,cap(p,a,e,.066,.048),SHROUD,id);U(o,cap(p,e,h,.036,.028),BONE,id+1);U(o,ell(p,h,{.042,.042,.042}),BONE,id+2);
  F hang=max(cap(p,a+V{0,-.05,0},e+V{0,-.09,0},.045,.075),-1.f);U(o,hang,SHROUD,id+3);};
 arm(shL,eL,haL,I+5);arm(shR,eR,haR,I+10);
 {V f=norm(haL-eL),sd=norm(cross(f,{0,1,0}));for(int i=0;i<4;i++){V a=haL+sd*((i-1.5f)*.024f)+f*.02f,b=a+f*.07f+V{0,.02,0},c=b+f*.04f+V{0,-.04,0};U(o,cap(p,a,b,.012),BONE,I+15);U(o,cap(p,b,c,.011,.005),BONE,I+15);}}
 sword(o,p,haR,norm(K.sd),{.2,.1,1},.78,.048,RUST,I+20,RUST);
 {V l=(p-V{0,1.48,.1})*(1/1.15f);l=rx(l,.30f);U(o,cap(p,{0,1.3,.02},{0,1.42,.07},.05),BONE,I+25);
  F d=ell(l,{0,.03,0},{.108,.125,.12});d=smin(d,ell(l,{0,-.07,.04},{.066,.062,.062}),.03);d=smax(d,-ell(l,{.042,.01,.112},{.031,.030,.045}),.01);d=smax(d,-ell(l,{-.042,.01,.112},{.031,.030,.045}),.01);d=smax(d,-ell(l,{0,-.04,.12},{.011,.021,.03}),.006);U(o,d,BONE,I+26);
  U(o,sph(l,{.042,.01,.09},.0165),COLD,I+27);U(o,sph(l,{-.042,.01,.09},.0165),COLD,I+27);
  U(o,max(fabsf(l.y+.078f)-.004f,box(l,{0,-.078,.1},{.04,.01,.02})),DARK,I+28);
  // hood or an iron cap
  if(s==0){F h=max(fabsf(ell(l,{0,.035,-.02},{.146,.165,.158}))-.012f,l.z-.085f+.2f*max(0.f,.02f-l.y));U(o,h*.8f,SHROUD,I+30);U(o,cap(p,{-.17,1.33,-.03},{.17,1.33,-.03},.07),SHROUD,I+31);}
  else{U(o,max(ell(l,{0,.045,0},{.125,.14,.135}),-(l.y-.055f)),IRON,I+30);U(o,tor(l,{0,.06,0},.128,.014),RUST,I+31);U(o,cap(l,{0,.06,.128},{0,-.03,.132},.012),IRON,I+32);U(o,cap(l,{0,.17,0},{0,.23,0},.018,.004),IRON,I+33);}}
 o.d*=min(sk,1.f)*(K.sink>0?.8f:1.f);return o;}

// ------------------------------------------------ the ferryman: yellow oilskins and an oar
static F fNod=0,fTurn=0,cTail=0,cBlink=0,cTurn=0;
static H ferryman(V p){H o{1e9,0,0};Pose q=stand();q.footL={.13,.05,.05};q.footR={-.13,.05,0};q.hipL={.08,.84,0};q.hipR={-.08,.84,0};q.shL={.25,1.3,0};q.shR={-.25,1.3,0};q.haR={-.40,1.08,.27};q.haL={.27,.93,.16};fit(q,{.1,0,1},{-.1,0,1},{1,-.2,-.3},{-1,-.5,-.4});
 boot(o,p,q.kneeL,q.footL,.3,BOOT,403);boot(o,p,q.kneeR,q.footR,-.3,BOOT,405);U(o,cap(p,q.hipL+V{0,-.2,0},q.kneeL+V{0,-.1,0},.08,.085),TROUS,401);U(o,cap(p,q.hipR+V{0,-.2,0},q.kneeR+V{0,-.1,0},.08,.085),TROUS,402);
 {F t=cl1((1.15f-p.y)/.8f);F an=atan2f(p.x,p.z);F r=sqrtf(p.x*p.x+p.z*p.z*1.25f);F R=mix(.25f,.365f,t);F f=.014f*t*sinf(an*7+.6f);F d=max(r-R-f,max(p.y-1.2f,.40f+.015f*sinf(an*4)-p.y));d=smin(d,ell(p,{0,1.17,0},{.265,.25,.215}),.08);U(o,d*.75f,OIL,410);
  F seam=max(d-.012f,max(fabsf(p.x-.03f)-.016f,-p.z));U(o,seam*.75f,OIL,411);for(int i=0;i<4;i++){F y=1.2f-.19f*i;F tt=cl1((1.15f-y)/.8f);U(o,sph(p,{.085,y,(mix(.25f,.335f,tt)/1.118f)+.012f+(i==0?-.012f:0)},.02),LEATHER,412);}
  U(o,max(d-.014f,max(fabsf(p.y-.75f)-.012f,max(fabsf(fabsf(p.x)-.17f)-.075f,-p.z)))*.75f,OIL,413);}
 auto arm=[&](V s,V e,V h,int id){U(o,cap(p,s,e,.098,.085),OIL,id);U(o,cap(p,e,mix(e,h,.85f),.085,.08),OIL,id+1);U(o,max(cap(p,mix(e,h,.7f),mix(e,h,.88f),.09),-1.f),OIL,id+2);U(o,ell(p,h,{.062,.06,.062}),SKIN,id+3);};
 arm(q.shL,q.elL,q.haL,420);arm(q.shR,q.elR,q.haR,430);
 // oar
 {V a={-.46,.02,.33},b={-.36,2.12,.23};U(o,cap(p,a,b,.026),WOOD,440);V u=norm(b-a);V l=p-(b-u*.0f);F yy=dot(l,u);V r=l-u*yy;F w=.085f*ss(-.62f,-.42f,yy)*(1-.35f*ss(-.12f,.0f,yy));U(o,max(max(fabsf(r.x)-w,fabsf(r.z)-.017f),max(yy-.02f,-yy-.62f))*.7f,WOOD,441);U(o,max(max(fabsf(r.x)-w-.003f,fabsf(r.z)-.021f),max(yy+.07f,-yy-.17f))*.7f,RED,442);
  for(int i=0;i<4;i++)U(o,cap(p,q.haR+V{-.02,-.035f+.024f*i,.055},q.haR+V{-.075,-.03f+.024f*i,.03},.0165),SKIN,443);}
 // head
 {V l=rx(ry(p-V{0,1.60f+fNod*.012f,.06},-.12f-fTurn),.46f+fNod*.05f)*(1/1.3f);U(o,cap(p,{0,1.35,0},{0,1.5,.02},.08),SKIN,450);F d=ell(l,{0,.0,0},{.12,.135,.125});U(o,d,SKIN,451);U(o,ell(l,{0,-.012,.135},{.03,.028,.03}),SKIN,452);
  U(o,ell(l,{.048,.020,.112},{.019,.022,.014}),DARK,453);U(o,cap(l,{-.063,.027,.112},{-.03,.03,.12},.0062),DARK,453);U(o,cap(l,{.022,.06,.122},{.08,.057,.1},.014),WHITE,454);U(o,cap(l,{-.022,.055,.122},{-.08,.05,.1},.014),WHITE,454);
  F b=ell(l,{0,-.11,.05},{.115,.12,.095});b=smin(b,ell(l,{0,-.2,.075},{.065,.075,.05}),.04);b+=.006f*sinf(l.x*70)*cl1(-l.y*8);U(o,b*.8f,WHITE,455);U(o,cap(l,{.01,-.052,.13},{.075,-.075,.105},.021,.009),WHITE,456);U(o,cap(l,{-.01,-.052,.13},{-.075,-.075,.105},.021,.009),WHITE,456);
  // sou'wester: crown and a long back brim
  U(o,max(ell(l,{0,.075,-.02},{.148,.15,.152}),-(l.y-.085f)),OIL,460);V m=rx(l-V{0,.105,-.035},-.22f);F r=sqrtf(m.x*m.x+m.z*m.z*.72f);F yb=-.32f*max(0.f,r-.14f)-(m.z<0?.25f*max(0.f,-m.z-.1f):0)+(m.z>0?.75f*max(0.f,m.z-.08f):0);U(o,max(r-.235f,fabsf(m.y-yb)-.013f)*.7f,OIL,461);U(o,max(fabsf(m.y-.026f)-.018f,ell(l,{0,.075,-.02},{.154,.156,.158})),LEATHER,462);
  U(o,cap(l,{.05,-.07,.135},{.12,-.095,.21},.0085),WOOD,463);U(o,cyl(l,{.125,-.08,.215},.024,.028,.006),WOOD,464);}
 return o;}
static H cat(V p){H o{1e9,0,0};F d=ell(p,{0,.13,-.02},{.085,.13,.105});d=smin(d,ell(p,{0,.2,.04},{.062,.085,.06}),.03);U(o,d,CAT,480);V l=ry(p-V{0,.315,.06},-cTurn);F hd=ell(l,{0,0,0},{.075,.064,.066});U(o,hd,CAT,481);
 for(int s=-1;s<=1;s+=2){U(o,cap(l,{s*.042f,.042,0},{s*.055f,.092,-.005},.024,.004),CAT,482);U(o,ell(l,{s*.028f,.006,.058},{.0125,.014f*(1-.85f*cBlink),.01}),cBlink>.5f?CAT:GLASS,483);U(o,cap(p,{s*.035f,.16,.07},{s*.035f,.02,.105},.026,.024),CAT,484);}
 V a={.06,.03,-.08};for(int i=0;i<6;i++){F t=i/5.f;V b={.12f+.06f*sinf(t*3)+cTail*.10f*t*t,.02f-.20f*t+fabsf(cTail)*.07f*t*t,.0f+.05f*t};U(o,cap(p,a,b,.021),CAT,485);a=b;}
 return o;}
