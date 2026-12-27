#pragma once
#ifdef SHIP
#include "fig2.h"
#else
#include "fig.h"
#endif
// ---- the hero's poses
struct HP{Pose q;V sd,sn,shn;F wind,trail,ph;F roll=0,lift=0;};
static HP stance(){HP h;Pose&q=h.q;q=stand();q.pel={0,.80,0};q.hipL={.11,.78,0};q.hipR={-.11,.78,0};q.chest={0,1.14,.05};q.shL={.24,1.32,.10};q.shR={-.25,1.30,-.03};q.neck={0,1.38,.05};q.head={.01,1.56,.09};q.footL={.22,.05,.26};q.footR={-.24,.05,-.24};q.haL={.34,1.12,.40};q.haR={-.52,1.0,.16};h.sd={-.18,.42,.88};h.sn={1,.2,.1};h.shn={.35,.12,1};h.wind=-.12f;h.trail=.05f;h.ph=0;return h;}
static void move(Pose&q,V d){q.pel=q.pel+d;q.hipL=q.hipL+d;q.hipR=q.hipR+d;q.chest=q.chest+d;q.shL=q.shL+d;q.shR=q.shR+d;q.neck=q.neck+d;q.head=q.head+d;q.haL=q.haL+d;q.haR=q.haR+d;}
static void lean(Pose&q,F z,F tw){q.chest.z+=z*.6f;q.neck.z+=z;q.head.z+=z*1.1f;q.shL.z+=z+tw;q.shR.z+=z-tw;q.shL.x-=fabsf(tw)*.25f;q.shR.x+=fabsf(tw)*.25f;q.neck.y-=fabsf(z)*.25f;q.head.y-=fabsf(z)*.3f;q.shL.y-=fabsf(z)*.2f;q.shR.y-=fabsf(z)*.2f;}
static void legs(Pose&q,F ph,F stride,F up){auto f=[&](F a,F x){a=fr(a/6.2832f)*6.2832f;F z,y;if(a<3.1416f){z=mix(stride,-stride*1.05f,a/3.1416f);y=.05f;}else{F u=(a-3.1416f)/3.1416f;z=mix(-stride*1.05f,stride,ss(0,1,u));y=.05f+up*sinf(u*3.1416f)*(1.25f-.5f*u);}return V{x,y,z};};q.footL=f(ph,.13f);q.footR=f(ph+3.1416f,-.13f);}
static HP heroPose(const std::string&a,int i,int n){HP h=stance();Pose&q=h.q;F u=(F)i/n,ph=u*6.2832f;
 if(a=="idle"){F b=sinf(ph);move(q,{0,-.010f+.012f*b,0});h.q.haR.y+=.012f*b;h.ph=ph;}
 else if(a=="run"){legs(q,ph,.46f,.34f);move(q,{0,.03f+.045f*cosf(2*ph+.6f),0});lean(q,.13f,-.07f*cosf(ph));q.haL={.36f,1.10f,.36f-.05f*cosf(ph)};q.haR={-.48f,.90f,-.02f+.16f*cosf(ph)};h.sd={-.32f,-.05f+.10f*cosf(ph),-.90f};h.sn={1,.3,0};h.shn={.75,.15,.8};h.trail=.62f;h.wind=.05f*sinf(ph);h.ph=ph*1.f;}
 else if(a=="walk"){legs(q,ph,.27f,.14f);move(q,{0,.045f+.022f*cosf(2*ph+.6f),0});lean(q,.03f,-.05f*cosf(ph));q.haL={.33f,.92f,.06f-.20f*cosf(ph)};q.haR={-.43f,.96f,.12f};h.trail=.20f;h.wind=.05f*sinf(ph);h.ph=ph;}
 else if(a=="stand"){F b=sinf(ph);Pose s=stand();q=s;q.footL={.18,.05,.06};q.footR={-.15,.05,-.02};q.haL={.215f,1.12f+.008f*b,.17f};q.haR={-.47f,.90f+.006f*b,.20f};q.chest.y+=.006f*b;q.headYaw=.10f;h.wind=.08f+.03f*b;h.trail=.03f;h.ph=ph;}
 else if(a=="swing"){static const V HA[4]={{-.62,1.52,-.14},{-.34,1.40,.42},{.12,1.10,.52},{.26,1.00,.30}};static const V SD[4]={{-.55,.62,-.55},{-.35,.42,.84},{.80,-.08,.60},{.92,-.20,-.32}};static const F TW[4]={.13f,.02f,-.12f,-.16f},LZ[4]={.0f,.14f,.18f,.14f};
  q.footL={.20,.05,-.22};q.footR={-.20,.05,.36};if(i==0){q.footR={-.22,.05,.12};}lean(q,LZ[i],TW[i]);move(q,{0,i?-.05f:.0f,i?.08f:0});q.haR=HA[i];h.sd=SD[i];h.sn={.2,1,.1};q.haL={.40f,1.08f,i<2?.34f:.12f};h.shn={.8,.1,.6};h.trail=.22f;h.wind=(i-1.5f)*.18f;h.ph=i*1.4f;}
 else if(a=="crush"){if(i==0){lean(q,-.05f,.0);move(q,{0,.03,0});q.haR={-.24,1.86,-.10};h.sd={.10,.45,-.88};h.sn={1,0,0};q.haL={.36,1.30,.30};h.trail=.1f;}
  else{q.footL={.24,.05,-.30};q.footR={-.22,.05,.44};lean(q,.30f,-.05f);move(q,{0,-.17f,.10f});q.haR={-.10f,i==1?.98f:.80f,.72f};h.sd=i==1?V{.02,.25,.97}:V{.05,-.36,.93};h.sn={1,0,0};q.haL={.42,.98,.34};h.trail=.45f;h.wind=.1f;h.ph=2;}}
 else if(a=="raise"){lean(q,-.03f,.03f);move(q,{0,.03,0});q.haR={-.36,1.74,.12};h.sd={.05,1,.06};h.sn={.2,0,1};q.haL={.40,1.02,.24};h.shn={.6,.1,.9};h.trail=.32f;h.wind=.2f;h.ph=i*1.5f;}
 else if(a=="hurt"){lean(q,-.14f,.06f);move(q,{0,-.05f,-.06f});q.footR={-.22,.05,-.34};q.haL={.22,1.30,.40};h.shn={.1,.2,1};q.haR={-.62,.92,-.10};h.sd={-.5,-.2,.6};h.trail=.05f;h.wind=.25f;}
 else if(a=="dead"){if(i==0){move(q,{0,-.34f,0});q.footL={.20,.05,.24};q.footR={-.20,.07,-.42};lean(q,.24f,0);q.head.y-=.05f;q.haR={-.26,.72,.42};h.sd={.05,-.6,.35};h.sn={1,0,0};q.haL={.40,.62,.18};h.shn={.9,.2,.3};h.trail=.1f;}else{h.roll=-1.42f;h.lift=.17f;q.haL={.62,1.10,.05};h.shn={.1,.0,1};q.haR={-.62,1.05,.04};h.sd={-.9,-.42,.0};h.sn={0,0,1};q.footL={.24,.05,.05};q.footR={-.16,.10,.02};h.trail=.0f;h.wind=0;}}
 V kl={.12,0,1},kr={-.12,0,1},el={.6,-.6,-.4},er={-.7,-.4,-.6};fit(q,kl,kr,el,er);return h;}
