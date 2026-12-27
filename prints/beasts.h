#pragma once
#include "fig.h"
struct BP{F ph=0,run=0,crouch=0,leap=0,gape=0,limp=0,claw=0,flip=0,ball=0,tongue=0;};
static V bez(V a,V b,V c,F t){return mix(mix(a,b,t),mix(b,c,t),t);}
// a rat, long and low, all shoulders and teeth
static H rat(V p,const BP&b,bool lord){H o{1e9,0,0};if(b.flip>0){p=p-V{0,.19,0};p=rz(p,2.7f*b.flip);p=p+V{0,.24,0};}
 F bob=.02f*sinf(b.ph*2)*b.run;p.y-=b.leap*.16f+bob;F st=b.leap*.10f+.05f*b.run*sinf(b.ph);p.y+=b.limp*.05f;
 V ru={0,.235f+.05f*b.crouch,-.20f-st},ch={0,.215f-.055f*b.crouch,.13f+st*.6f},hd={.02f*b.limp,.275f-.10f*b.crouch-.12f*b.limp+.05f*b.leap,.385f+st};
 F d=ell(p,ru,{.175,.175,.225});d=smin(d,ell(p,ch,{.135,.145,.19}),.10);F bod=d;d+=.007f*sinf(p.z*52+p.x*20)*cl1((p.y-.12f)*8);U(o,d,S_TORSO,101);
 U(o,max(bod-.004f,p.y-.135f),S_BELLY,102);
 // the fur stands up along the back
 for(int i=0;i<8;i++){F t=i/7.f;V a=mix(ru+V{0,.16,-.12},ch+V{0,.12,.10},t);V e=a+V{.025f*((i%2)*2-1),.075f+.02f*(i%3),-.085f};U(o,cap(p,a,e,.045,.004),S_TORSO,103+i%2);}
 // head
 V q=rx(p-hd,.10f+.22f*b.crouch-.35f*b.leap-.3f*b.limp);F h=ell(q,{0,0,0},{.108,.10,.13});h=smin(h,cap(q,{0,-.015,.08},{0,-.035,.205},.066,.034),.05);U(o,h,S_TORSO,110);U(o,sph(q,{0,-.02,.24},.024),S_SKIN,111);
 for(int s=-1;s<=1;s+=2){V a={s*.095f,.095,-.045};V r=ry(q-a,s*.45f);U(o,max(ell(r,{0,.03,0},{.075,.085,.030}),-1.f),S_TORSO,112);U(o,ell(r,{0,.03,.022},{.050,.060,.016}),S_SKIN,113);U(o,sph(q,{s*.058f,.035,.098},.021),b.limp>0?DARK:S_EYE,114);U(o,cap(q,{s*.012f,-.055,.205},{s*.012f,-.115f-.02f*b.gape,.200},.012,.007),S_TOOTH,115);
  for(int i=0;i<2;i++)U(o,cap(q,{s*.03f,-.02,.19},{s*.17f,.03f-.05f*i,.20f-.03f*i},.0045,.002),S_TOOTH,116);}
 if(b.gape>0)U(o,cap(q,{0,-.075f-.03f*b.gape,.06},{0,-.085f-.05f*b.gape,.165},.034,.022),S_SKIN,117);
 if(lord){F R=.080;V c={0,.115,.015};U(o,max(fabsf(sqrtf(powf(q.x-c.x,2)+powf(q.z-c.z,2))-R)-.008f,fabsf(q.y-c.y)-.018f),GOLD,118);for(int i=0;i<6;i++){F a=i*1.0472f;V e=c+V{sinf(a)*R,.01,cosf(a)*R};U(o,cap(q,e,e+V{sinf(a)*.015f,.055,cosf(a)*.015f},.015,.004),GOLD,118);}
  // a rag of a cloak at the neck
  {V l=p-ch;F t=cl1((.08f-l.z)/.48f);F X=l.x;F y=.155f+.05f*(1-t)+.02f*sinf(X*30+t*6);U(o,max(fabsf(l.y-y+1.3f*X*X)-.013f,max(fabsf(X)-.11f-.10f*t,max(l.z-.08f,-l.z-.36f+.06f*sinf(X*26))))*.6f,S_CLOAK,119);}}
 // legs
 auto leg=[&](V hip,F ph,F side,int id,bool hind){F s=sinf(ph)*b.run,c=max(0.f,cosf(ph))*b.run;V f={hip.x+side*.055f,.02f+.07f*c-(b.leap*.16f+bob)*(1-b.leap),hip.z+.13f*s+(hind?-.02f:.05f)+(b.leap>0?(hind?-.24f:.24f):0)};if(b.leap>0)f.y=hip.y-.13f;V k=mix(hip,f,.5f)+V{side*.05f,.045,hind?.09f:-.03f};U(o,smin(cap(p,hip,k,hind?.082f:.05f,.045),cap(p,k,f,.04,.024),.03),S_TORSO,id);for(int i=0;i<3;i++)U(o,cap(p,f,f+V{(i-1)*.032f,-.006,.055},.015,.008),S_SKIN,id+1);};
 leg(ru+V{.12,-.06,.04},b.ph,1,120,true);leg(ru+V{-.12,-.06,.04},b.ph+3.14f,-1,122,true);leg(ch+V{.09,-.08,.05},b.ph+3.6f,1,124,false);leg(ch+V{-.09,-.08,.05},b.ph+.5f,-1,126,false);
 // tail
 {V a=ru+V{0,-.04,-.20};V m={.16f*sinf(b.ph)+.10f,.10f+.18f*b.leap+.10f*b.run,ru.z-.48f},e={-.10f+.22f*cosf(b.ph),.05f+.30f*b.leap+.12f*b.run,ru.z-.76f};V l=a;for(int i=1;i<=6;i++){F t=i/6.f;V n=bez(a,m,e,t);U(o,cap(p,l,n,mix(.036f,.009f,t-.16f),mix(.036f,.009f,t)),S_SKIN,130+i%2);l=n;}}
 return o;}
// a crab: a plate, two shears, and no manners. `cave`: the pale one, all spines, that rolls
static H crab(V p,const BP&b,bool cave){H o{1e9,0,0};
 if(b.ball>0){V q=rx(p-V{0,.40,0},b.ph);F r=len(q);F an=atan2f(q.y,q.z);F g=fr(an*7/6.2832f);F w=.030f*ss(0,.25f,g)*(1-.5f*cl1(fabsf(q.x)*3));U(o,(ell(q,{0,0,0},{.44,.39,.39})-w)*.8f,S_TORSO,101+(int)floorf(an*7/6.2832f+8));for(int i=0;i<14;i++){F a=i*.4488f;for(int s=-1;s<=1;s++){V d=norm(V{s*.55f,sinf(a+s*.2f),cosf(a+s*.2f)});if(i%2==(s&1))U(o,cap(q,d*.36f,d*.53f,.050,.006),S_TTRIM,120);}}(void)r;return o;}
 if(b.flip>0){p=p-V{0,.24,0};p=rx(p,2.6f*b.flip);p=p+V{0,.26,0};}
 F br=.012f*sinf(b.ph);F H0=(cave?.30f:.27f)+br-.09f*b.limp-.05f*b.crouch;V c={0,H0,0};V q=rx(p-c,-.16f*b.claw+.20f*b.limp);
 F d=ell(q,{0,.02,-.02},{.44f,cave?.27f:.20f,.33f});d=smax(d,-(q.y+.06f),.05f);F bump=0;if(cave){F a=fr((q.z+.4f)/.135f);bump=.028f*ss(0,.35f,a);}else bump=.014f*(vn(q.x*13+3,q.z*13)-.5f);U(o,(d-bump)*.8f,S_TORSO,101+(cave?(int)floorf((q.z+.4f)/.135f):0));
 U(o,max(ell(q,{0,-.02,.0},{.43,.12,.31}),q.y+.02f),S_BELLY,109);
 // the front edge, toothed
 for(int i=0;i<7;i++){F a=(i-3)*.27f;V e={.44f*sinf(a),-.01,.33f*cosf(a)-.02f};U(o,cap(q,e*.9f,e*1.10f+V{0,.015,0},.036,.006),S_TTRIM,110);}
 if(cave)for(int i=0;i<9;i++){F z=.18f-.17f*(i/3),x=(i%3-1)*.20f;V a={x,.27f*sqrtf(max(0.f,1-x*x/.19f-z*z/.11f))+.0f,z};U(o,cap(q,a,a+V{x*.35f,.13,-.05},.038,.005),S_TTRIM,111);}
 else for(int i=0;i<5;i++){F a=i*1.3f+.4f;U(o,ell(q,{.21f*sinf(a),.175,.15f*cosf(a)-.03f},{.050,.022,.042}),S_TTRIM,112);}
 // eyes on stalks, a mouth like a drain
 for(int s=-1;s<=1;s+=2){V a={s*.10f,.05,.28},e={s*(.125f+.03f*b.limp),.20f-.10f*b.limp,.345};U(o,cap(q,a,e,.028,.022),S_TORSO,113);U(o,sph(q,e,.041),S_EYE,114);U(o,cap(q,e+V{s*.010f,-.018,.034},e+V{s*.004f,.020,.036},.011),DARK,115);}
 for(int i=0;i<3;i++)U(o,cap(q,{(i-1)*.035f,-.03,.325},{(i-1)*.03f,-.085,.335},.013,.008),DARK,116);
 // walking legs
 for(int s=-1;s<=1;s+=2)for(int i=0;i<3;i++){F ph=b.ph*1.f+i*2.1f+(s>0?0:3.1f);F u=b.run*max(0.f,sinf(ph))*.10f,w=b.run*cosf(ph)*.09f;F cu=b.flip*.0f;V a={s*(.33f-.03f*i),H0-.03f,.12f-.15f*i},k={s*(.60f-.05f*i-.18f*b.flip),H0+.13f+u-cu,.17f-.20f*i+w*.5f},f={s*(.74f-.04f*i-.45f*b.flip),.02f+u*.8f+.30f*b.flip,.20f-.27f*i+w};U(o,cap(p,a,k,.052,.042),S_TORSO,120+i+(s>0?4:0));U(o,cap(p,k,f,.042,.009),S_TORSO,124+i+(s>0?4:0));}
 // shears
 for(int s=-1;s<=1;s+=2){F R=s<0?1.18f:1.f;F up=b.claw,lo=b.limp;V sh={s*.36f,H0+.0f,.20},el={s*(.62f+.04f*up),H0+.03f+.20f*up-.12f*lo,.32f-.02f*up},w={s*(.52f-.12f*up+.10f*lo+.14f*b.gape),H0+.02f+.42f*up-.20f*lo,.56f+.06f*up+.10f*b.gape};U(o,cap(p,sh,el,.062,.058),S_TORSO,130+s);U(o,cap(p,el,w,.060,.052),S_TORSO,132+s);
  V dir=norm(V{-s*(.50f-.4f*b.gape),.25f*up+.05f,1});V xx=norm(cross({0,1,0},dir)),yy=cross(dir,xx);V r=p-w;V l=V{dot(r,xx),dot(r,yy),dot(r,dir)}*(1/R);F op=.30f+.25f*up;U(o,ell(l,{0,0,.10},{.105,.085,.135}),S_TORSO,134+s);
  {V a=ry(l-V{s*.040f,.012,.17},-s*op*.45f);U(o,smin(cap(a,{0,0,0},{s*.060f,.0,.13},.070,.052),cap(a,{s*.060f,.0,.13},{-s*.02f,.0,.265},.052,.008),.03),S_TORSO,136+s);}
  {V a=ry(l-V{-s*.045f,-.006,.17},s*op);U(o,smin(cap(a,{0,0,0},{-s*.045f,.0,.10},.050,.038),cap(a,{-s*.045f,.0,.10},{s*.012f,.0,.205},.038,.007),.03),S_BELLY,138+s);}}
 return o;}
// something with a mouth that lives in the black water
static H toad(V p,const BP&b,bool lord){H o{1e9,0,0};if(b.flip>0){p=p-V{0,.34,0};p=rz(p,2.75f*b.flip);p=p+V{0,.40,0};}
 F br=.018f*sinf(b.ph);F sq=b.crouch*.12f+b.limp*.10f;V q0=p;q0.z-=b.leap*.12f;V q=rx(p-V{0,.2,0},.46f+.14f*b.leap-.16f*b.crouch-.22f*b.limp)+V{0,.17,0};q.z-=b.leap*.12f;
 F d=ell(q,{0,.40f-sq,-.10},{.47f+br+sq*.5f,.37f-sq*.7f+br,.47f});d=smin(d,ell(q,{0,.43f-sq,.20},{.43f+sq*.4f,.27f-sq*.4f,.33f}),.14f);
 F mo=b.gape;F jaw=.35f-sq-.02f;V m=q-V{0,jaw,.30};F slit=max(fabsf(m.y-.35f*m.x*m.x+.0f)-.012f-.085f*mo*cl1((m.z+.25f)*3),-(m.z+.16f));F e=smax(d,-slit,.02f);
 for(int i=0;i<16;i++){F a=i*2.4f,r=.13f+.022f*i;V w={r*1.15f*sinf(a),.0,-.12f+r*cosf(a)};F hh=.40f-sq+.36f*sqrtf(max(0.f,1-w.x*w.x/.23f-(w.z+.1f)*(w.z+.1f)/.24f));e=smin(e,ell(q,{w.x,hh,w.z},V{.060,.050,.060}*(.7f+.7f*h1(i))),.02f);}
 bool belly=q.y<jaw+.35f*m.x*m.x-.012f&&q.z>-.12f;U(o,e*.8f,belly?S_BELLY:S_TORSO,belly?102:101);
 if(mo>.2f){U(o,ell(q,{0,jaw-.02f,.28},{.30,.055f,.20}),S_SKIN,103);U(o,ell(q,{0,jaw+.03f,.15},{.33,.09,.24}),DARK,104);}
 if(b.tongue>0){V a={0,jaw-.01f,.40},z={0,jaw+.05f,.55f+.85f*b.tongue};U(o,cap(q,a,z,.055,.050),S_SKIN,105);U(o,sph(q,z,.095),S_SKIN,105);}
 for(int s=-1;s<=1;s+=2){V c={s*.235f,.655f-sq*1.3f,.225};U(o,sph(q,c,.105),S_TORSO,106+s);U(o,sph(q,c+V{s*.018f,.012,.045},.076),b.limp>.5f?S_TORSO:S_EYE,108+s);U(o,ell(q,c+V{s*.026f,.012,.108},{.040,.014,.020}),DARK,110);U(o,max(sph(q,c,.114),-(q.y-c.y-.052f+.10f*(q.z-c.z))),S_TORSO,111+s);U(o,sph(q,{s*.05f,jaw+.115f,.515},.012),DARK,113);}
 // arms and folded legs
 for(int s=-1;s<=1;s+=2){V sh={s*.36f,.26f-sq*.5f,.20},f={s*(.47f+.05f*b.crouch),.03,.40f+.10f*b.leap};if(b.leap>0)f=f+V{s*.06f,.22,.22};V k=mix(sh,f,.5f)+V{s*.13f,.05,-.03};U(o,smin(cap(q0,sh,k,.10,.075),cap(q0,k,f,.075,.052),.05),S_TORSO,120+s);for(int i=0;i<3;i++)U(o,cap(q0,f,f+V{(i-1)*.085f+s*.02f,-.012,.105},.032,.021),S_TORSO,122+s);
  V h={s*.36f,.24,-.26},g={s*.62f,.08,-.10f-.34f*b.leap};V kn={s*.63f,.36f-sq,-.24f-.08f*b.leap};U(o,smin(cap(q0,h,kn,.15,.095),cap(q0,kn,g,.095,.055),.06),S_TORSO,124+s);for(int i=0;i<3;i++)U(o,cap(q0,g,g+V{(i-1)*.08f+s*.05f,-.05,.13},.034,.021),S_TORSO,126+s);}
 // weed, and for the old one a cap of it
 for(int i=0;i<(lord?9:4);i++){F a=i*(lord?.7f:1.6f)+.4f;V s={.20f*sinf(a)*(lord?1.f:1.4f),.72f-sq-.10f*(!lord),-.16f+.17f*cosf(a)},z=s+V{.10f*sinf(a)+.02f*sinf(b.ph+i),-.20,.10f*cosf(a)-.04f};U(o,cap(q,s+V{0,.03,0},z,.035,.010),S_EXTRA,130+i%3);}
 if(lord){F R=.115;V c={.02,.80f-sq,-.06};V l=rz(q-c,.18f);U(o,max(fabsf(sqrtf(l.x*l.x+l.z*l.z)-R)-.011f,fabsf(l.y)-.026f),GOLD,135);for(int i=0;i<6;i++){F a=i*1.0472f;V e={sinf(a)*R,.01,cosf(a)*R};U(o,cap(l,e,e+V{sinf(a)*.02f,.085,cosf(a)*.02f},.021,.005),GOLD,135);}}
 return o;}
// a small light that has opinions
static H spirit(V p,F u,int mood){F T=6.2832f*u;V q=p;F t=cl1((q.y-.05f)/.55f);q.x-=.09f*t*t*sinf(T+t*3);q.z-=.03f*t*t*cosf(T);F d=ell(q,{0,.15,0},{.125,.125,.115});d=smin(d,cap(q,{0,.20,0},{.02f*sinf(T),.38f+.02f*sinf(2*T),0},.085,.034),.05);d=smin(d,cap(q,{.02f*sinf(T),.38f+.02f*sinf(2*T),0},{.05f*sinf(T+1),.53f+.03f*sinf(2*T+1),0},.034,.004),.03);
 for(int s=-1;s<=1;s+=2)d=smin(d,cap(q,{s*.09f,.13,0},{s*(.145f+.012f*sinf(T*2+s)),.24f+.02f*sinf(T*2+s*2),0},.045,.005),.04);
 H o{d*.8f,FIRE,1};for(int s=-1;s<=1;s+=2)U(o,ell(q,{s*.044f,.185f+.004f*sinf(T),.108},mood?V{.026,.030,.012}:V{.019,.031,.012}),DARK,2);if(mood)U(o,ell(q,{0,.112,.112},{.022,.022,.012}),DARK,3);
 for(int i=0;i<2;i++){F y=fr(u+i*.5f);V c={.10f*sinf(T+i*3.1f),.48f+.25f*y,.0f};U(o,ell(p,c,{.024f*(1-y)+.002f,.040f*(1-y)+.003f,.024f*(1-y)+.002f}),FIRE,4+i);}return o;}
static H crowOnPost(V p,F u){H o{1e9,0,0};F T=6.2832f*u;U(o,max(cap(p,{0,0,0},{0,.95,0},.085)+.008f*sinf(atan2f(p.x,p.z)*6),p.y-.95f+.03f*sinf(p.x*30)),WOOD,101);U(o,box(p,{.0,.62,.0},{.30,.035,.03},.01),WOOD,102);
 V q=ry(p-V{0,1.13,0},-.35f);U(o,ell(rx(q,.5f),{0,.02,-.02},{.105,.115,.19}),DARK,103);V h=ry(q-V{0,.165,.13},.5f*sinf(T*.5f*2));F d=ell(h,{0,0,0},{.078,.075,.085});U(o,smin(d,ell(q,{0,.08,.08},{.08,.09,.08}),.05),DARK,104);U(o,cap(h,{0,-.008,.07},{0,-.035,.21},.030,.006),IRON,105);for(int s=-1;s<=1;s+=2){U(o,sph(h,{s*.047f,.022,.055},.0155),GLASS,106);V w=rx(q-V{s*.09f,.03,-.05},.55f);U(o,ell(w,{0,0,-.05},{.035,.095,.21}),DARK,107+s);U(o,cap(q,{s*.04f,-.09,.02},{s*.045f,-.17,.05},.012),IRON,109);}
 for(int i=0;i<3;i++)U(o,cap(q,{(i-1)*.02f,-.08,-.16},{(i-1)*.05f,-.20,-.33},.034,.018),DARK,110+i);return o;}
