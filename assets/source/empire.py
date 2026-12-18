"""blender -b -t 6 --python-exit-code 1 -P assets/source/empire.py [-- cav2 era0 ...]
Use the same camera, wood grain, lighting and export pipeline as the defense art.
"""
from pathlib import Path
import sys
import importlib.util
from math import sin,cos,pi

spec = importlib.util.spec_from_file_location('studio',Path(__file__).with_name('render.py'))
s = importlib.util.module_from_spec(spec)
args = sys.argv
sys.argv = ['blender','--','skip-defence']
spec.loader.exec_module(s)
sys.argv = args
s.targets = args[args.index('--')+1:] if '--' in args else []
s.root = s.root/'empire'
box,cyl,rod,lump = s.box,s.cyl,s.rod,s.lump
wood,stone,dark,gold,teal = s.wood,s.stone,s.dark,s.gold,s.teal
steel,iron,bronze,skin = 'bbb9af','4e4a44','c58139','dc985e'
def part(fn,p=(0,0,0),scale=1):
    start=len(s.verts)
    fn()
    for v in s.verts[start:]:
        v *= scale
        v += s.V(p)

def wheel(x,y,z,r,metal=False):
    for off,k,c in [(0,1,dark),(-.035,.85,iron if metal else wood[2]),(-.064,.62,wood[0] if not metal else '787676'),(-.09,.26,gold)]:
        cyl((x,y+off,z),r*k,.18,c,16,rot=(pi/2,0,0))

def person(era,role):
    ride=role=='cav'
    bow=role=='rng'
    low=bow and era>=3
    z=.76 if low else 1.07
    armor = [wood[1],bronze,steel,teal,iron][era]
    for d in [-1,1]:
        if ride:
            rod((0,d*.35,z),(.26,d*.87,.33),.17,iron)
            box((.32,d*.88,.28),(.51,.29,.26),dark)
        else:
            x=d*(.57 if low else .31)
            rod((d*.22,0,z-.24),(x,0,.16),.17,'5c422e')
            box((x+.064,0,.13),(.51,.43,.24),dark,b=.05)
    cyl((0,0,z),.57,1.1,teal,12,.46)
    cyl((0,0,z+.29),.543,.62,teal if bow or era>2 else armor,12,.57)
    cyl((0,0,z-.04),.57,.12,gold if era<3 else dark)
    cyl((0,0,z+.61),.52,.16,teal)
    if ride or (not bow and era==1):
        box((-.53,.04,z+.03),(.2,1.27,1.42),teal,(0,.34,0))
    if era==0:
        for i in range(11):
            a=i*2*pi/11
            lump((.48*cos(a),.48*sin(a),z+.51),(.18,.18,.22),s.pick(wood),.12,7)
    lump((.04,0,z+1.08),(.52,.54,.548),skin)
    for d in [-1,1]:
        lump((.4,d*.35,z+1.07),(.078,.085,.12),dark)
        rod((.02,d*.48,z+.41),(.56,.5*d,z+.13),.194,teal if era else skin)
        lump((.56,.5*d,z+.13),(.18,)*3,skin)
    hat=[wood[0],bronze,steel,iron,iron][era]
    lump((-.03,0,z+1.35),(.626,.61,.496),hat,.12 if not era else 0)
    box((-.31,0,z+1.11),(.47,1.08,.65),hat,b=.12)
    if era:
        cyl((0,0,z+1.34),.93 if era==3 else .68,.12,hat)
        cyl((0,0,z+1.49),.6,.13,teal if era!=2 else gold)
    if not bow and era in (1,2):
        lump((-.22,0,z+1.94),(.55,.14,.26),teal if era==2 else 'bf3927')
        if era==2: cyl((.06,0,z+.92),.54,.21,steel)
    if not ride and not bow and era<3:
        if era==2: s.shield(0,-.72,z+.08,.6,teal)
        else:
            for j,c in enumerate([wood[0] if not era else gold,wood[2] if not era else teal,armor]):
                cyl((.06,-.67-.065*j,z),[.596,.487,.212][j],.13,c,14,rot=(pi/2,0,0))
    if ride and era==3:
        rod((.56,-.56,z+.19),(1.41,-.55,z+.68),.13,iron)
        rod((.56,-.56,z+.19),(.47,-.56,z-.1),.11,wood[1])
    elif era>=3:
        if era==4 and bow:
            box((1,-.63,.97),(1.17,.42,.38),iron)
            rod((1.3,-.63,1),(2.57,-.63,1),.147,dark)
            for p in [(1.7,-1,.04),(1.44,.24,.04),(.66,-.62,.04)]:
                rod((1.26,-.64,.94),p,.079,iron)
            box((1.29,-.86,.8),(.45,.14,.53),teal)
        else:
            end=1.61 if bow else 2.26
            rod((.04,-.56,z-.1),(end*.72,-.49,z+.43),.164,wood[1])
            rod((.75,-.54,z+.225),(end,-.49,z+.78),.108,iron)
            if era==4: rod((2.06,-.49,z+.7),(2.67,-.49,z+.96),.09,steel,.01)
    elif ride or (era==2 and not bow):
        h=3.32 if era==2 else 2.78
        rod((.44,-.56,.6),(1.44,-.56,h-.32),.076,wood[2])
        rod((1.39,-.56,h-.44),(1.67,-.56,h+.23),.184,steel,.003)
        if ride: box((1.02,-.54,h-.71),(.72,.06,.32),teal)
    elif bow:
        if not era:
            for x in [.69,.99]: rod((.6,-.51,1.2),(x,-.51,2.38),.046,wood[0])
            lump((.85,-.51,2.43),(.23,)*3,stone[2],.13)
        elif era==1:
            for h in [.47,2.49]: rod((.86,-.56,h),(1.31,-.56,1.48),.082,wood[2])
            rod((.86,-.56,.47),(.86,-.56,2.49),.024,stone[1])
            rod((.53,-.56,1.37),(1.79,-.56,1.58),.05,gold)
        else:
            rod((.29,-.58,1.07),(1.72,-.57,1.65),.115,wood[1],square=True)
            for y in [-1.41,.27]: rod((.92,y,1.36),(1.43,-.57,1.58),.085,iron)
            rod((1.58,-.57,1.65),(1.98,-.57,1.84),.12,steel,.01)
    elif not era:
        rod((.58,-.4,1.05),(1.32,-.4,2.43),.089,wood[0])
        box((1.28,-.4,2.27),(.79,.28,.49),stone[3],(0,.47,0),.085)
        box((1.26,-.4,2.26),(.14,.32,.52),wood[1],(0,.47,0))
    else:
        rod((.67,-.46,1.18),(1.58,-.46,2.68),.16,steel,.034)
        rod((.56,-.46,1.58),(1.14,-.46,1.28),.073,gold)

def horsehead(c):
    rod((0,0,.34),(.43,0,1.31),.445,c,.315)
    rod((-.33,0,.35),(.22,0,1.49),.21,dark,.12)
    lump((.57,0,1.39),(.428,.36,.36),c)
    rod((.67,0,1.41),(1.16,0,1.03),.298,c,.19)
    lump((1.14,0,1.06),(.222,.21,.185),dark)
    for d in [-1,1]:
        rod((.41,d*.18,1.56),(.32,d*.24,1.95),.132,c,.008)
        lump((.754,.29*d,1.47),(.087,)*3,dark)
        rod((.419,d*.34,1.4),(.96,d*.237,1.07),.047,wood[0])
        lump((.48,d*.368,1.38),(.084,)*3,gold)

def rider(era):
    c = '37291f' if era==3 else 'a35c32'
    for x in [-.86,.85]:
        for d in [-1,1]:
            foot=x+.21*d
            rod((x,d*.32,1.2),(foot,d*.32,.22),.163,c,.107)
            box((foot,d*.32,.159),(.32,.23,.235),dark)
    lump((0,0,1.25),(1.32,.56,.59),c)
    rod((-1.06,0,1.55),(-1.6,0,.52),.223,dark,.066)
    part(lambda:horsehead(c),(.91,0,.94))
    box((-.18,0,1.34),(1.29,1.18,.84),teal,b=.109)
    box((-.18,0,.98),(1.31,1.19,.099),gold)
    if era==2:
        lump((.85,0,1.41),(.54,.63,.52),steel)
        s.shield(.81,-.61,1.36,.38,teal)
    part(lambda:person(era,'cav'),(-.28,0,1.47),.843)

def camp():
    for x,y,r in [(-1,.22,.95),(.81,.57,1.09),(1.44,-.63,.65)]:
        cyl((x,y,r),r,2*r,'d3a366',10,.08)
        cyl((x,y,1.14*r),r*.58,r*.48,teal,10,r*.365)
        for d in [-1,1]:
            rod((x-r*.78*d,y-r*.56,0),(x+.13*d,y+.05,2.37*r),.052,wood[0])
        rod((x,y-.93*r,.06),(x,y-.55*r,.97*r),r*.34,dark,.02)
    for d in [-1,1]:
        rod((-.84,-1+d*.4,.09),(.42,-1-d*.4,.12),.119,wood[0])
        cyl((-.22+d*.14,-1,.5),.26,.88,'ff6e17',8,.018)
    cyl((-.22,-1.2,.4),.237,.7,'ffad31',8,.01)

def unit(k):
    e=int(k[-1])
    if k=='cav4':
        for d in [-1,1]:
            box((0,d*.75,.51),(3.53,.49,.95),dark,b=.22)
            for i in range(-2,3): wheel(i*.673,d*.91,.49,.356,True)
        box((0,0,1.19),(3.33,1.97,.63),iron,b=.135)
        box((.76,0,1.21),(.54,2,.66),teal)
        cyl((0,0,1.85),1,.83,teal,8,.8)
        cyl((0,0,2.33),.63,.2,iron)
        rod((.53,0,1.92),(2.43,0,2.01),.197,iron,.131)
        box((0,-.934,1.8),(.325,.09,.33),gold,(0,.78,0))
    elif k.startswith('cav'): rider(e)
    elif k=='sie1':
        original_clay = s.clay
        s.clay = s.slate
        s.wagon(True)
        s.clay = original_clay
    elif k=='sie2':
        box((0,0,.67),(3.3,1.54,.4),wood[1])
        for x in [-1.12,1.12]:
            wheel(x,-.76,.51,.52)
            rod((x,-.46,.77),(0,-.46,1.93),.14,wood[2],square=True)
        rod((-1.53,-.47,1.04),(1.34,-.47,2.96),.146,wood[0],square=True)
        lump((1.27,-.47,3),(.463,)*3,stone[3],.1)
        box((-1.17,-.5,1.51),(.76,.56,.72),teal)
        s.flag(-1.28,.46,.89,1.83)
    elif k=='sie3':
        s.barrel(.15,0,1.13)
        box((-.48,0,.75),(2.08,1.03,.37),wood[2])
        rod((.02,0,1.1),(.37,0,1.21),.47,teal)
        wheel(-.23,-.58,.612,.62)
    elif k=='sie4':
        rod((-1.68,0,.08),(.24,0,.96),.154,iron)
        box((.61,0,1.37),(.2,2,1.67),teal,(0,-.19,0))
        rod((-.49,0,1.27),(2.58,0,1.88),.221,iron,.128)
        for d in [-1,1]: wheel(0,d*.875,.754,.76,True)
    else: person(e,k[:3])

s.export('units/cav2',96,lambda:rider(2))
s.export('city/era0',128,camp)
for role in ['inf','rng','cav','sie']:
    for era in range(int(role in ['cav','sie']),5):
        k=role+str(era)
        if k!='cav2': s.export('units/'+k,96,lambda:unit(k))

def pillars():
    for j in range(3): box((0,0,.09+j*.16),(3.8-j*.4,2.82-j*.33,.17),stone[1])
    box((0,.27,1.2),(2.6,1.36,1.61),stone[0])
    for x in [-1.23,-.43,.43,1.23]:
        for z,r,h in [(1.27,.19,1.6),(.54,.27,.18),(1.94,.27,.18)]:
            cyl((x,-.91,z),r,h,'f4e3bb',12)
    box((0,0,2.14),(3.46,2.46,.31),stone[1])
    for d in [-1,1]:
        box((d*.88,0,2.63),(2.07,2.72,.19),teal,(0,d*.39,0))
    for j in range(4): box((0,0,2.34+j*.14),(2.81-j*.66,2.4,.16),stone[1])
    box((0,-1.25,2.52),(.31,.13,.31),gold,(0,.785,0))

def ancient():
    part(pillars,(0,.41,.4))
    for x in [-1.68,-.65,.55,1.66]:
        h=s.rand(.72,1.25)
        box((x,-1.37,h/2),(1.03,.98,h),'d49759')
        box((x,-1.37,h),(1.07,1,.16),'f7daaa')
        box((x,-1.88,.33),(.32,.12,.64),dark)
    s.flag(0,.44,3.37,1.11)

def palace():
    for i in range(8):
        a=i*pi/4
        box((2.05*sin(a),-2.05*cos(a),.37),(1.71,.41,.74),stone[3],(0,0,a))
        box((2.05*sin(a),-2.05*cos(a),.77),(1.75,.45,.12),stone[1],(0,0,a))
        box((2.24*sin(a+.393),-2.24*cos(a+.393),.42),(.76,.76,.84),stone[0],(0,0,a+1.18))
    for x in [-1.36,0,1.36]:
        h=2.04 if x else 2.67
        box((x,0,h/2),(1.34,1.87,h),stone[1])
        for d in [-1,1]:
            for j in range(2):
                box((x+d*.31,-.96,1.01+j*.65),(.235,.06,.42),dark)
                box((x+d*.31,-1,1.01+j*.65),(.151,.056,.29),'ffad31')
        box((x,0,h),(1.46,2,.19),stone[0])
        if x:
            for i in range(3): box((x,0,h+.17+i*.21),(1.52-i*.29,2.05-i*.3,.24),s.slate[i])
        else:
            lump((0,0,h),(.95,1.02,.97),teal)
            cyl((0,0,h+1.02),.17,.48,gold)
            s.flag(0,0,h+1.14,1.06)
    s.arch(0,-2.32,.03,.42)

def factory():
    for i,x in enumerate([-1.52,-.44,.68]):
        h=3.85-i*.62
        cyl((x,.48,h/2),.38,h,'934128',12,.255)
        for z,col in [(h-.37,stone[1]),(h-.07,iron)]: cyl((x,.48,z),.302,.17,col)
    box((-.6,.05,.94),(2.86,2,1.88),'b05634')
    for j in range(2):
        for i in range(6):
            box((-1.73+.43*i,-.99,.52+j*.82),(.26,.14,.49),dark)
            box((-1.73+.43*i,-1.07,.52+j*.82),(.15,.08,.37),'ffad31')
    box((-.64,0,1.87),(3,2.12,.22),teal)
    box((1.21,-.48,.67),(1.95,2.8,1.34),stone[3])
    cyl((1.21,-.48,1.29),1,2.88,'77afb1',16,rot=(pi/2,0,0))
    for j in range(6): cyl((1.21,-1.93+j*.56,1.29),1.043,.084,iron,16,rot=(pi/2,0,0))
    s.arch(1.21,-2.06,0,.66)
    s.flag(1.21,-1.03,2.21,1.08)

def wheat():
    for i in [-1,0,1]:
        rod((.09*i,0,0),(.59*i,0,1.73),.091,gold)
        for j in range(4):
            for d in [-1,1]:
                x=i*(.33+.08*j)+.1*d
                lump((x,-.09,1.05+.23*j),(.129,.152,.183),'f5c34d' if j%2 else 'ffa526')
    cyl((0,0,.54),.36,.27,'b03823')

def goods(k):
    if k=='food': wheat()
    if k=='horse': horsehead('ae5b2b')
    if k in ['iron','copper']:
        for x,z in [(-.49,.29),(.49,.29),(0,.84)]:
            box((x,0,z),(.95,1.43,.54),'c66a3c' if k=='copper' else '8ca2ba',b=.084)
            box((x,0,z+.266),(.39,.46,.04),'ed965e' if k=='copper' else 'dce3e6')
    if k=='coal':
        for x,y,z in [(-.54,0,.42),(.53,.1,.46),(0,-.44,.31),(-.12,.23,.87)]:
            lump((x,y,z),(.66,.53,.53),'292830',.25,6)
    if k=='spice':
        lump((0,0,.73),(.9,.9,.77),'ae5227')
        cyl((0,0,.79),.934,.23,gold)
        cyl((0,0,1.39),.78,.22,'e99042')
        cyl((0,0,1.77),.704,.62,'ed3017',15,.13)
    if k=='know':
        for d in [-1,1]:
            box((.59*d,0,.28),(1.22,1.79,.25),wood[0],(0,-d*.19,0))
            box((.57*d,0,.51),(1.12,1.68,.25),'ffedbd',(0,-d*.19,0))
            for j in range(4): box((.58*d,j*.31-.44,.66),(.73,.067,.05),wood[1],(0,-d*.19,0),.008)
        box((.22,-.65,.651),(.155,1,.052),'b92d1b')
    if k=='army':
        for d in [-1,1]:
            rod((d*1.3,0,.1),(-d*.96,0,2.36),.154,steel)
            rod((-d*.88,0,2.28),(-d*1.46,0,2.86),.184,steel,.01)
            rod((d*.47,-.1,.19),(d*1.23,-.1,.93),.13,gold)

def building(k):
    if k=='farm':
        part(lambda:s.cottage('house'),(.43,.31,0),.76)
        for i in range(3):
            for j in range(3): part(wheat,(-1.53+i*.64,-1.49+j*.45,0),.48)
    if k=='school':
        pillars()
        part(lambda:goods('know'),(1,-1.37,.09),.8)
        rod((-.19,-1.46,.31),(-1.43,-1.46,.31),.215,'ffe5a0')
    if k=='market':
        for d in [-1,1]: box((d*1.28,0,1.1),(.17,.19,2.19),wood[0])
        box((0,-.45,.48),(2.8,1.28,.96),wood[2])
        for i in range(7):
            x=(i-3)*.48
            color=teal if i%2==0 else 'f7dfac'
            box((x,0,2.04),(.485,2.53,.17),color,(.28,0,0))
            cyl((x,-1.19,1.67),.244,.143,color,12,rot=(pi/2,0,0))
            lump((x*.82,-.67,1.09),(.218,)*3,'de4017' if i%2 else gold)
        for z,r,c in [(.49,.494,wood[1]),(.21,.523,iron),(.81,.523,iron)]:
            cyl((1.56,-1.21,z),r,.12 if c==iron else .98,c)
        box((-1,-1.43,.33),(.87,.75,.66),wood[2])
    if k=='work':
        s.rocks(False)
        box((.7,-.83,.75),(2.05,.99,.71),wood[2])
        for x in [0,1.32]: wheel(x,-1.34,.435,.46)
        for i in range(3): box((.22+i*.48,-.84,1.21),(.48,.65,.32),gold)
        rod((-.45,-.65,.31),(-1.13,-.6,2.43),.116,wood[2])
        rod((-1.87,-.62,2.09),(-.33,-.62,2.62),.156,iron,.078)

for i,fn in enumerate([ancient,s.hq,palace,factory],1):
    s.export('city/era'+str(i),128,fn)
for k in ('food','copper','iron','spice','horse','coal','know','army'):
    s.export('goods/'+k,64,lambda:goods(k))
for k in ('farm','school','market','work'):
    s.export('bld/'+k,128,lambda:building(k))

# Regional crafts and small landscape elements
def cask(x,y,z,r):
    for height,width,col in [(.95,1,wood[2]),(.32,1.04,iron),(1.55,1.04,iron)]:
        cyl((x,y,z+r*height),r*width,r*(1.9 if col==wood[2] else .15),col,14)

def facility(k):
    if k=='fort':
        part(s.wall,(0,0,0),.88)
        for d in [-1,1]: s.turret(1.39*d,0,.63,2.23)
        s.flag(-1.37,0,2.37)
    elif k=='camp':
        part(lambda:s.cottage('barracks'),(0,.47,0),.75)
        for i in range(14):
            if i in (6,7): continue
            cyl(((i-6.5)*.26,-1.38,.36),.125,.72,wood[i%3],7)
        s.flag(1.45,-.87,0,2.7)
    elif k=='spec':
        part(s.mine,(0,.3,0),.88)
        box((.89,-1.85,.44),(1.23,.85,.54),wood[2])
        for x in [.5,1.28]: wheel(x,-2.3,.24,.25)
    elif k=='quarry': s.quarry()
    else:
        part(lambda:s.cottage('lumber' if k=='lumber' else 'house'),(-.42,.32,0),.86)
        if k=='lumber':
            for i in range(3):
                cyl((1.29,-.88,.29+i*.033),.41-i*.04,.58+i*.09,wood[i])
            cyl((1.29,-.88,.68),.31,.04,'edbe80')
        if k=='brewery':
            for i in range(2): cask(-1.15+i*.76,-1.08,0,.39)
            lump((1.16,-.86,.69),(.75,.75,.72),'bf6430')
            cyl((1.16,-.86,1.18),.59,.15,gold)
            cyl((1.16,-.86,1.32),.55,.23,bronze,18,.18)
            rod((1.16,-.86,1.4),(1.16,-.86,2.2),.126,bronze)
        if k=='store':
            for i in range(7): box((-.97+i*.187,-.57,.64),(.18,.09,1.29),wood[i%3])
            for z in [.27,1.02]: box((-.42,-.66,z),(1.42,.1,.095),iron)
            for x,z in [(.66,.37),(1.42,.37),(1.02,1.12)]:
                box((x,-1,z),(.74,.74,.74),wood[2])
                box((x,-1.39,z),(.91,.05,.085),wood[0],(0,.79,0))
            for i in range(2): lump((-1.36+i*.5,-1.1,.31),(.29,.33,.4),'d8bd90',.13)

def luxury(k):
    if k=='ale':
        cask(0,0,0,.83)
        for a,b in [((.6,0,1.34),(1.42,0,1.34)),((1.42,0,1.34),(1.39,0,.33)),((1.39,0,.33),(.7,0,.33))]: rod(a,b,.115,gold)
        for i in range(16): lump((sin(i*2)*.65,cos(i*2)*.65,1.61+s.rand(-.16,.13)),(.32,.32,.27),'ffefbd')
        lump((0,0,1.69),(.58,.56,.42),'fff8dc')
    if k=='sugar':
        lump((-.25,.33,.77),(.88,.86,.96),'af814f',.12)
        cyl((-.25,.33,1.44),.74,.46,'d7b47b',16,.62)
        for x,y,z,r in [(-.25,.33,1.86,.68),(.59,-.69,.51,.98)]:
            cyl((x,y,z),r,.87,'fff6ea',15,.08)
            for i in range(27):
                a=i*2.4
                box((x+r*.8*cos(a),y+r*.8*sin(a),z-.28),(.21,.24,.2),'fafafa',(a,a,0))
    if k=='tea':
        lump((0,.24,.83),(.96,.92,.88),'2e6060')
        for h,r,c in [(1.47,.65,gold),(1.6,.52,'164333'),(1.77,.16,gold)]: cyl((0,.24,h),r,.18,c)
        for i in range(13):
            a=i*.58
            rod((-.23,-.85,.14),(-.23+1.36*cos(a),-.85+.61*sin(a),s.rand(.13,.39)),.21,s.pick(['365d26','64832d','9eb638']),.012)

def oak():
    cyl((0,0,.75),.16,1.5,wood[0],9,.09)
    for i in range(18):
        a=i*2.4
        h=1.24+i*.08
        r=1.13-i*.053
        p=(cos(a)*r,sin(a)*r,h)
        rod((0,0,.58),p,.085,wood[1],.04)
        lump(p,(.63,.64,.59),s.pick(['284924','496e2f','385826','62833e','537538']),.28)

def ridge():
    for x,y,h in [(-.87,.32,2.26),(.5,.38,3.28),(1.56,0,1.94),(-.17,-.43,1.84)]:
        for j in range(7):
            a=j*2.4
            v=h*(1-j*.093)
            p=(x+.106*j*cos(a),y+.106*j*sin(a))
            cyl((*p,v/2),.77,v,s.pick(stone),6,.06,rot=(.11*sin(a),.14*cos(a),a))
            if v>2.03: cyl((*p,v*.893),.255,v*.255,'e3e7df',6,.035,rot=(.11*sin(a),.14*cos(a),a))

(s.root/'fac').mkdir(exist_ok=True)
for k in ('lumber','quarry','camp','fort','store','brewery','spec'):
    s.export('fac/'+k,128,lambda:facility(k))
for k in ('ale','sugar','tea'):
    s.export('goods/'+k,64,lambda:luxury(k))
s.root=s.root.parent
s.export('detail/oak',128,oak)
s.export('detail/ridge',160,ridge)

(s.root/'empire/tile').mkdir(exist_ok=True)
for k,colors in dict(plain=('748349','b1b96d'),forest=('304929','658a48'),hill=('86724c','dfbf85'),
                     rock=('4f4949','998975'),mud=('4a6051','8c9559'),water=('146377','58a6a6'),
                     sand=('b28c55','f9d593'),dep=('a86b20','ffd25e')).items():
    s.soil(k,colors,regional=True)
