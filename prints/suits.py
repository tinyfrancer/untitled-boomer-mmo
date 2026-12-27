# What each slot is made of, for everything that is drawn. Materials below 60 are fixed.
FIX={2:'floor',3:'steel',4:'red',5:'leather',6:'skin',7:'hair',8:'blue',9:'gold',10:'bone',14:'rust',18:'wood',21:'oil',22:'white',28:'leather',29:'iron',31:'trous',33:'violet',34:'dark'}
G0={15:'fire',16:'cold',23:'glass',88:'fire'}
H,HT,T,TT,SL,AR,LG,KN,SK,CK,O1,O2,O3,HR,BT,BL,GV,PL,SN,PM,BD,FT,HF,GM,ST,BE,EX,EX2,GL,EY,TO,BY=range(60,92)
BASE={HT:'leather',TT:'leather',SL:'linen',AR:'leather',LG:'trous',KN:'steel',CK:'red',O1:'brown',O2:'iron',O3:'gold',HR:'hair',BE:'hair',BT:'leather',BL:'leather',GV:'leather',PL:'leather',SN:'skin',PM:'red',FT:'gold',HF:'wood',GM:'arcane',ST:'string',EX:'red',EX2:'red',EY:'gemyellow',TO:'bone',BY:'linen'}
def s(**k):
    m=dict(BASE);n=dict(H=H,HT=HT,T=T,TT=TT,SL=SL,AR=AR,LG=LG,KN=KN,SK=SK,CK=CK,O1=O1,O2=O2,O3=O3,HR=HR,BT=BT,BL=BL,GV=GV,PL=PL,SN=SN,PM=PM,BD=BD,FT=FT,HF=HF,GM=GM,ST=ST,BE=BE,EX=EX,EY=EY,TO=TO,BY=BY)
    for a,b in k.items():
        if a!='glow':m[n[a]]=b
    return m,{**G0,88:k.get('glow','fire')}
def cloth(a,**k):return s(**{**dict(H=a,T=a,SK=a,SL=a,PL=a),**k})
def plate(a,sk,ck,tr='gold',**k):return s(**{**dict(H=a,T=a,AR=a,KN=a,PL=a,HT=tr,TT=tr,SL=sk,SK=sk,CK=ck,GV='leather',PM=ck),**k})
Z=dict(HR='grey',BE='grey',GV='skin');R=dict(HR='redhair',BE='redhair',SN='deepskin',GV='leather',CK='forest')
SUITS={ # geometry -> the suits inked from it
'w-road':{'road-leathers':cloth('brown',SL='linen',SK='brown',TT='linen',O1='brown')},
'w-stud':{'studded-set':cloth('studded',SL='blue',TT='steel',HT='steel',O1='brown')},
'w-plate':{'steel-plate':plate('steel','blue','red',O1='blue',O2='steel'),'iron-plate':plate('iron','brown','crimson','rust',O1='iron',O2='iron',O3='rust'),'watchmans-plate':plate('blue','linen','blue','gold',O1='gold',O2='gold',O3='blue',PM='gold')},
'w-militia':{'militia-plate':plate('brown','linen','crimson','steel',H='crimson',O1='red',O2='iron')},
'w-rags':{'red-rags':cloth('leather',H='crimson',SL='linen',TT='iron',CK='crimson',O1='brown')},
'w-oil':{'dockers-oilskins':cloth('oil',HT='leather',TT='leather',O1='brown',LG='linen')},
'w-grave':{'grave-plate':plate('grave','violet','violet','gold',O1='grave',O2='rust',PM='violet')},
'w-drover':{'drovers-coat':cloth('ochre',HT='leather',TT='leather',CK='brown',O1='red',O2='iron',PM='bone')},
'z-plain':{'plain-robe':cloth('brown',TT='linen',**Z)},
'z-hat':{'hedge-robe':cloth('violet',HT='gold',TT='violet',CK='violet',**Z),'nettle-robe':cloth('forest',HT='thatch',TT='thatch',CK='forest',GM='gemgreen',**Z),'millers-whites':cloth('linen',HT='ochre',TT='linen',CK='linen',GM='gemyellow',**Z)},
'z-hood':{'fenweave-robe':cloth('fenweave',HT='gold',TT='gold',CK='fenweave',GM='gemteal',**Z)},
'z-wool':{'wool-robe':cloth('crimson',HT='white',TT='white',CK='crimson',**Z)},
'z-lamp':{'grave-shroud':cloth('grave',HT='violet',TT='violet',CK='grave',FT='rust',glow='grave',**Z),'watchmans-robe':cloth('blue',HT='gold',TT='gold',CK='blue',glow='glass',**Z)},
'z-cowl':{'fenhide-coat':cloth('fenhide',HT='leather',TT='leather',CK='fenhide',GM='gemgreen',**{**Z,'GV':'leather'})},
'z-oil':{'ferrymans-oilskins':cloth('oil',HT='leather',TT='leather',LG='linen',**Z)},
'r-hide':{'hide-jerkin':cloth('leather',SL='linen',TT='linen',O1='leather',O2='gold',**R)},
'r-hood':{'poachers-greens':cloth('forest',HT='leather',TT='leather',O1='leather',**R),'fenweave-wraps':cloth('fenweave',HT='linen',TT='linen',O1='leather',**{**R,'CK':'fenweave'})},
'r-stud':{'studded-hide':cloth('studded',SL='linen',TT='steel',HT='steel',O1='studded',O2='steel',**{**R,'CK':'crimson'}),'boiled-leather':cloth('fenhide',SL='brown',TT='gold',HT='gold',O1='studded',O2='gold',**{**R,'CK':'brown'})},
'r-scarf':{'red-scarf':cloth('brown',H='crimson',SL='linen',TT='linen',O1='leather',**{**R,'CK':'crimson'})},
'r-oil':{'fishers-oilskins':cloth('oil',HT='leather',TT='leather',LG='linen',O1='leather',**R)},
'r-grave':{'grave-wraps':cloth('grave',SL='violet',TT='gold',HT='violet',O1='grave',O2='gold',**{**R,'CK':'violet'})},
'r-carter':{'carters-coat':cloth('ochre',HT='leather',TT='leather',O1='leather',PM='bone',**{**R,'CK':'brown'})},
'r-watch':{'watchmans-cloak':cloth('blue',HT='gold',TT='gold',O1='studded',O2='gold',**{**R,'CK':'blue'})},
}
def a(b,f='gold',h='wood',g='gemred',**k):return s(BD=b,FT=f,HF=h,GM=g,**k)
ARMS={
'a-sword':{'rusty-sword':a('rust','iron','leather'),'salt-iron-sword':a('spray','steel','leather')},
'a-axe':{'carters-axe':a('brown','iron',TO='steel'),'boarding-axe':a('spray','gold',TO='spray')},'a-fell':{'felling-axe':a('steel','iron',TO='white')},
'a-cutlass':{'smugglers-cutlass':a('iron','gold','leather'),'cutthroats-blade':a('crimson','gold','black')},
'a-pick':{'cut-pick':a('steel','iron')},'a-maul':{'goblin-maul':a('masonry','rust'),'blasting-maul':a('fire','char','char')},
'a-leaf':{'barrow-blade':a('grave','gold','violet'),'greyford-sword':a('gold','crimson','crimson','arcane')},
'a-hook':{'reaping-hook':a('steel','gold','crimson')},
'a-staff1':{'apprentice-staff':a('steel','gold','wood','arcane'),'driftwood-staff':a('steel','bone','bone','spray'),'reed-staff':a('steel','oil','oil','gemgreen'),'hedge-staff':a('steel','gold','leather','gemyellow'),'millers-staff':a('steel','linen','linen','blood')},
'a-staff2':{'ember-staff':a('steel','gold','wood','fire'),'sea-glass-staff':a('steel','steel','iron','gemteal'),'stolen-staff':a('steel','gold','black','gempurple'),'blasting-rod':a('steel','iron','char','gemred')},
'a-staff3':{'barrow-staff':a('steel','gold','grave','gempurple'),'greyford-staff':a('steel','gold','ochre','gemred'),'coral-staff':a('steel','bone','crab','gemteal')},
'a-bow1':{'shortbow':a('steel','leather','wood'),'hunting-bow':a('steel','bone','brown'),'willow-bow':a('steel','forest','thatch'),'ash-bow':a('steel','char','crimson'),'salt-horn-bow':a('steel','bone','spray'),'poachers-bow':a('steel','forest','leather'),'drovers-bow':a('steel','red','ochre')},
'a-bow2':{'harpooners-bow':a('steel','rust','steel'),'fen-longbow':a('steel','leather','oil'),'barrow-longbow':a('steel','violet','bone'),'blasting-bow':a('steel','char','fire'),'greyford-bow':a('steel','crimson','gold'),'whalebone-bow':a('steel','spray','bone')},
}
FOES={
'rag':cloth('brown',H='red',SL='linen',TT='linen',LG='leather',BE='hair',HR='hair',BD='steel',FT='iron',HF='leather'),
'raider':cloth('fenhide',H='fenweave',HT='leather',TT='leather',CK='fenweave',LG='forest',HR='grey',BE='grey',SN='deepskin',BD='iron',FT='iron'),
'goblin':cloth('ochre',SL='brown',TT='leather',LG='brown',SN='goblin',HR='black',BE='goblin',GV='goblin',BD='iron',FT='iron',O1='brown',EY='gemyellow'),
'miner':cloth('studded',H='brown',HT='iron',SL='iron',TT='leather',LG='studded',SN='goblin',HR='black',BE='goblin',GV='goblin',BD='steel',FT='iron',EY='gemyellow'),
'big-rag':cloth('leather',H='red',SL='crimson',TT='iron',CK='red',LG='studded',SN='deepskin',BE='black',HR='black',BD='steel',FT='gold',HF='leather'),
'big-goblin':cloth('gold',HT='gold',SL='crimson',TT='crimson',SK='gold',CK='violet',LG='brown',SN='goblin',HR='black',BE='goblin',GV='goblin',BD='gold',FT='gold',EY='gemred'),
'hollis':cloth('studded',H='char',HT='red',SL='ochre',TT='steel',PL='crimson',CK='crimson',LG='studded',BE='black',HR='black',BD='steel',FT='gold',HF='leather',PM='red'),
'deckhand':cloth('linen',H='red',HT='red',TT='red',LG='blue',AR='leather',SN='brownskin',GV='brownskin',HR='black',BE='black',BD='steel',FT='gold'),
'monkey':cloth('blue',TT='red',LG='linen',SN='golden',GV='golden',HR='brown',BE='brown',HF='red',BD='iron',FT='iron',ST='linen'),
'brinebeard':cloth('violet',H='char',HT='gold',PM='plum',TT='gold',LG='black',SN='fair',GV='fair',HR='grey',BE='grey',BD='iron',FT='rust',HF='wood',EX='weed'),
'innkeeper':cloth('blue',TT='linen',HR='redhair',BE='redhair',EX='leather',SK='blue',LG='brown',GV='skin'),
'outfitter':cloth('leather',SL='linen',TT='brown',HR='black',BE='black',SN='deepskin',GV='deepskin'),
'fettler':cloth('masonry',HR='black',BE='black',EX='leather',SK='masonry',GV='skin',BD='iron',FT='iron'),
'crow':s(),'rat':s(T='rat',BY='brown',SN='ratskin',EY='gemred'),'big-rat':s(T='king-rat',BY='brown',SN='ratskin',EY='gemred',CK='crimson'),
'crab':s(T='crab',TT='crabbelly',BY='crabbelly',EY='white'),'big-crab':s(T='crab',TT='crabbelly',BY='crabbelly',EY='gemyellow'),
'crawler':s(T='cave',TT='cavespine',BY='cavespine',EY='gemred'),'big-crawler':s(T='cave',TT='violet',BY='cavespine',EY='gemred'),
'lurker':s(T='toad',BY='toadbelly',SN='mouth',EX='weed',EY='gemyellow'),'big-lurker':s(T='toad',BY='toadbelly',SN='mouth',EX='weed',EY='gemred'),
'wick':(s()[0],{**G0,15:'wick'}),'calling':(s()[0],{**G0,15:'wickcold'}),'wisp':(s()[0],{**G0,15:'green'}),
}
GEO={**SUITS,**ARMS,**{k:{k:v} for k,v in FOES.items()}}
