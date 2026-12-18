"""Rebuild Mini Strategy sprites from the repository root.
blender -b -t 6 --python-exit-code 1 -P assets/source/render.py
Optional: append -- hq soldier ... to select models. Blender 4.3, ImageMagick 7.
"""
import bpy
import math
import random
import sys
import subprocess
import tempfile
from math import pi, sin, cos, radians
from mathutils import Vector, Euler
from pathlib import Path

root = Path(__file__).resolve().parents[1]
targets = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 12
scene.cycles.max_bounces = 3
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'Standard'
scene.world = bpy.data.worlds.new("Overcast")
scene.world.color = (.42,.51,.70)
camera = bpy.data.cameras.new("Ortho")
cam = bpy.data.objects.new("Camera",camera)
scene.collection.objects.link(cam)
scene.camera = cam
camera.type = 'ORTHO'
V = Vector
rng = random.Random()
pick, rand = rng.choice, rng.uniform
stone = ['afa58f','D4C6A8','beb49f','998e7e','c2b7a4']
wood = ['7f4624','9b5a2e','bf783d','90502a']
slate = ['175760','267881','24616a','32818a']
clay = ['ac4027','c65830','9b3a26','a0391d']
dark = '201a18'
iron = '363846'
gold = 'ecaa38'
teal = '12818a'
steel = 'aec4d2'
red = 'ba2821'
mats = {}

def sun(pos, energy, rgb):
    light = bpy.data.lights.new("Light",'SUN')
    light.energy, light.color, light.angle = energy,rgb,.18
    ob = bpy.data.objects.new("Sun",light)
    scene.collection.objects.link(ob)
    ob.rotation_euler = (-V(pos)).to_track_quat('-Z','Y').to_euler()

sun((-4,-4,6),3.1,(1,.88,.69))
sun((1,4,3),2.25,(1,.86,.62))

def mat(col):
    if col in mats:
        return mats[col]
    m = mats[col] = bpy.data.materials.new(col)
    m.use_nodes = True
    nt = m.node_tree
    bs = nt.nodes['Principled BSDF']
    color = tuple((v/255)**2.2 for v in bytes.fromhex(col))+(1,)
    bs.inputs['Base Color'].default_value = color
    bs.inputs['Roughness'].default_value = .62
    if col in [iron,gold,steel]:
        bs.inputs['Metallic'].default_value = .48
        bs.inputs['Roughness'].default_value = .32
    if col in ['ffad31','a1ffff']:
        bs.inputs['Emission Color'].default_value = color
        bs.inputs['Emission Strength'].default_value = 1.5
    if col in stone + wood + slate + clay:
        def node(t): return nt.nodes.new('ShaderNode'+t)
        tex, scale, noise, ramp, bump = [node(t) for t in ('TexCoord','VectorMath','TexNoise','ValToRGB','Bump')]
        scale.operation = 'MULTIPLY'
        scale.inputs[1].default_value = (2,15,21) if col in wood else (6,6,6)
        noise.inputs['Scale'].default_value = 1
        noise.inputs['Detail'].default_value = 4
        for e, p, k in zip(ramp.color_ramp.elements,(.25,.72),(.28,1.3)):
            e.position = p
            e.color = tuple(v*k for v in color[:3])+(1,)
        bump.inputs['Strength'].default_value = .62
        bump.inputs['Distance'].default_value = .045
        for a,i,b,j in [(tex,'Object',scale,0),(scale,0,noise,'Vector'),(noise,0,ramp,0),
                        (ramp,0,bs,0),(noise,0,bump,'Height'),(bump,0,bs,'Normal')]:
            nt.links.new(a.outputs[i],b.inputs[j])
    return m

def mesh(v,f,col,bevel=0):
    start = len(verts)
    verts.extend(v)
    group = faces.setdefault(bevel,[])
    group.extend((tuple(start+i for i in face),col) for face in f)

def box(p,d,c,rot=(0,0,0),b=.024):
    basis = Euler(rot).to_matrix() if isinstance(rot,tuple) else rot
    mesh([V(p)+basis@V((a*d[0]/2,h*d[1]/2,z*d[2]/2)) for z in (-1,1)
          for a,h in ((-1,-1),(1,-1),(1,1),(-1,1))],
         [(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],c,b)

def cyl(p,r,h,c,n=16,top=None,rot=(0,0,0),b=.012):
    basis = Euler(rot).to_matrix() if isinstance(rot,tuple) else rot
    v = [V(p)+basis@V((R*cos(i*2*pi/n),R*sin(i*2*pi/n),z)) for R,z in
         ((r,-h/2),(r if top is None else max(.002,top),h/2)) for i in range(n)]
    mesh(v,[tuple(reversed(range(n))),tuple(range(n,n*2))]+
        [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],c,b)

def rod(p,q,r,c,end=None,square=False):
    a = V(q)-V(p)
    rot = a.to_track_quat('Z','Y').to_matrix()
    if square: box((V(q)+V(p))/2,(2*r,2*r,a.length),c,rot)
    else: cyl((V(q)+V(p))/2,r,a.length,c,12,end,rot)

def lump(p,s,c,jitter=0,n=12):
    v = []
    for j in range(7):
        t = -pi*.495+j*pi*.99/6
        for i in range(n):
            a = i*2*pi/n+j*.21
            v.append(V(p)+V((s[0]*cos(t)*cos(a),s[1]*cos(t)*sin(a),s[2]*sin(t)))*rand(1-jitter,1+jitter))
    mesh(v,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for i in range(n) for j in range(6)],c)

def build_geometry():
    obs = []
    for bevel, group in faces.items():
        data = bpy.data.meshes.new("Model")
        data.from_pydata(verts,[],[f for f,c in group])
        colors = list(dict.fromkeys(c for f,c in group))
        for c in colors: data.materials.append(mat(c))
        for poly,(_,c) in zip(data.polygons,group): poly.material_index = colors.index(c)
        ob = bpy.data.objects.new("Model",data)
        scene.collection.objects.link(ob)
        if bevel:
            m = ob.modifiers.new("Worn edges",'BEVEL')
            m.width, m.segments, m.use_clamp_overlap = bevel,2,False
            m.harden_normals = True
        obs.append(ob)
    return obs

def export(key,size,fn):
    global verts, faces
    name = key.split('/')[-1]
    if targets and name not in targets: return
    rng.seed(key)
    verts, faces = [],{}
    fn()
    for v in verts: v.z = max(v.z,0)
    obs = build_geometry()
    unit = size in (96,192)
    az, elev = (0,28) if name=='wall' else (24,18) if unit else (26,29)
    cam.rotation_euler = (radians(90-elev),0,radians(az))
    rot = cam.rotation_euler.to_matrix()
    dots = [rot.transposed()@p for p in verts]
    x,y,_ = [(min(k),max(k)) for k in zip(*dots)]
    scale = max((x[1]-x[0])/.93,(y[1]-y[0])/(.84 if unit else .88))
    if name=='wall': scale = x[1]-x[0]
    camera.ortho_scale = scale
    cam.location = rot@V((sum(x)/2,y[0]+scale*(.375 if unit else .424),20))
    scene.render.resolution_x = scene.render.resolution_y = size*3
    with tempfile.TemporaryDirectory() as tmp:
        scene.render.filepath = tmp+'/object.png'
        bpy.ops.render.render(write_still=True)
        # Silhouette stroke, soft contact shadow, then downsample to the in-game atlas size.
        args = ['magick','-size',f'{size*3}x{size*3}','xc:none','-fill','#10121980',
                '-draw',f'ellipse {size*1.55},{size*(2.51 if unit else 2.57)} {size*(.91 if unit else 1.24)},{size*.22} 0,360',
                '-blur','0x6', '(',scene.render.filepath,'-channel','A','-morphology','Dilate',
                'Disk:4' if unit else 'Disk:3','+channel','-fill','#161a1b','-colorize','100',')',
                scene.render.filepath,'-background','none','-layers','merge','+repage','-resize',str(size),
                '-unsharp','0x0.75+0.7+0.01','-strip',str(root/(key+'.png'))]
        subprocess.run(args,check=True)
    for ob in obs: bpy.data.meshes.remove(ob.data,do_unlink=True)

def flag(x,y,z,h=1):
    rod((x,y,z),(x,y,z+h),.035,wood[1])
    lump((x,y,z+h),(.075,)*3,gold)
    for i in range(7):
        p = (x+.055+i*.105,y+.055*sin(i),z+h-.21-i*.012)
        box(p,(.123,.06,.33),teal,(0,.1,.43*cos(i)),.008)
        box((p[0],p[1],p[2]-.14),(.128,.07,.055),gold,b=.005)

def arch(x,y,z,r):
    box((x,y,z+r*.6),(2*r,.1,r*1.2),dark)
    cyl((x,y,z+1.2*r),r,.1,dark,rot=(pi/2,0,0))
    for i in range(9):
        a = (i+.5)*pi/9
        box((x+r*1.15*cos(a),y-.03,z+1.2*r+r*1.15*sin(a)),(r*.4,.18,r*.34),pick(stone),(0,-a,0))
    for d in (-1,1):
        for i in range(3):
            box((x+d*r*1.15,y-.03,z+(.2+i*.4)*r),(.32*r,.18,r*.4),pick(stone))

def turret(x,y,r,h):
    cyl((x,y,h/2),r,h,stone[2])
    for z in [.14,h-.24,h-.10]:
        cyl((x,y,z),r*1.13,.13,stone[3])
    for i in range(9):
        a = i*2*pi/9
        box((x+sin(a)*r,y-cos(a)*r,h-.59),(.10,.05,.32),dark,(0,0,a),.008)
    for i in range(5):
        t = r*(1.42-i*.27)
        cyl((x,y,h+r*(.19+i*.37)),t,r*.42,pick(slate),12,t-.33*r)
    lump((x,y,h+1.9*r),(.07,)*3,gold)

def hq():
    box((0,.3,1.24),(2.25,1.6,2.48),stone[0])
    box((0,.3,2.39),(2.49,1.83,.19),stone[1])
    for i in range(5):
        box((0,.3,2.57+i*.15),(2.7-i*.38,2.1-i*.39,.19),slate[i%4])
    for i in range(-2,3):
        box((i*.42,-.515,2.02),(.16,.07,.38),dark)
    flag(0,.3,3.18,1.11)
    for x in [-1.45,1.45]:
        turret(x,.72,.46,2.28)
        turret(x,-.82,.51,1.84)
    box((0,-.86,.72),(2.45,.94,1.44),stone[3])
    for j in range(5):
        for i in range(6):
            box(((i-2.5)*.4,-1.34,.15+j*.285),(.393,.12,.278),pick(stone))
    for i in range(-2,3):
        box((i*.41,-1.2,1.56),(.23,.36,.3),stone[1])
    arch(0,-1.45,0,.46)
    for x in [-.78,.78]:
        box((x,-1.47,1.04),(.31,.1,.86),teal)
        box((x,-1.54,1.13),(.18,.05,.18),gold,(0,.785,0))
        box((x,-1.53,.65),(.32,.06,.08),gold)
    box((0,-1.47,1.42),(.31,.13,.31),gold,(0,.785,0))

def shield(x,y,z,r,c):
    for a,k in [(0,gold),(-.045,c)]:
        t = r+a*2
        box((x,y+a,z),(t*1.7,.1,t*1.53),k)
        box((x,y+a,z-t*.69),(t*1.2,.1,t*1.2),k,(0,pi/4,0))
    box((x,y-.13,z),(.65*r,.09,.65*r),gold,(0,pi/4,0))

def warrior(k):
    foe = k in ['grunt','brute','boss','shaman']
    heavy = k in ['boss','brute','knight']
    cloth = dict(archer='367238',gunner='203459',shaman='75337d').get(k,red if foe else teal)
    armor = iron if foe else steel
    for d in [-1,1]:
        rod((.24*d,0,.83),(.38*d,0,.23),.19,armor if heavy else '543929')
        box((.38*d+.07,-.03,.145),(.54,.46,.28),dark,b=.07)
    if k=='boss': box((-.60,.19,1.03),(1.1,.77,1.72),red,(0,.42,0))
    cyl((0,0,1.09),.69 if heavy else .54,1.12,armor if heavy else cloth,12,.62 if heavy else .43)
    cyl((0,0,.62),.72 if heavy else .56,.115,cloth if heavy else gold)
    cyl((0,0,1.03),.68 if heavy else .53,.17,dark)
    cyl((0,0,1.65),.65,.25,cloth)
    lump((.06,0,2.09),(.525,.54,.55),dark if heavy or foe else 'e6a363')
    for y in [-.45,.45]:
        lump((.39,y*.78,2.08),(.085,.077,.112),'ffad31' if foe else dark)
        lump((.03,y,1.48),(.39,.32,.36) if heavy else (.26,)*3,armor if heavy else cloth)
        rod((.05,y,1.45),(.63,y,1.18),.16,cloth)
        lump((.65,y,1.2),(.19,)*3,wood[0])
    hood = k in ['archer','shaman','gunner']
    hat = cloth if hood else armor
    lump((-.075,0,2.37),(.64,.625,.59),hat)
    box((-.29,0,2.10),(.58,1.12,.7),hat,b=.13)
    cyl((0,0,2.34),.94 if k=='gunner' else .658,.105,gold if k=='boss' else hat)
    if k=='knight':
        lump((-.23,0,3.08),(.53,.13,.23),red)
        rod((-.46,0,3.12),(-.86,0,2.72),.2,red,.06)
        cyl((.02,0,1.94),.56,.24,steel)
    if k=='boss':
        cyl((0,0,2.77),.68,.28,gold)
        for i in range(7):
            cyl((.51*sin(i*.898),.51*cos(i*.898),3.04),.18,.57,gold,6,.01)
    if k in ['grunt','brute']:
        for d in [-1,1]:
            rod((0,d*.43,2.55),(-.18,d*.84,3.03),.19,'efddba',.01)
    if k=='soldier':
        for r,y,c in [(.56,-.67,gold),(.44,-.74,'b8681b'),(.28,-.82,gold)]:
            cyl((.0,y,1.17),r,.14,c,20,rot=(pi/2,0,0))
    if k=='knight': shield(0,-.81,1.24,.61,teal)
    if k in ['archer','shaman']:
        path = [(.86,-.32,.53),(1.23,-.32,.89),(1.37,-.32,1.36),(1.3,-.32,1.92),(.96,-.32,2.38)]
        for a,b in zip(path,path[1:]): rod(a,b,.077,wood[2])
        rod(path[0],path[-1],.029,stone[1])
        rod((.44,-.35,1.33),(1.68,-.35,1.64),.042,gold)
    elif k=='gunner':
        rod((.26,-.67,.95),(1.36,-.5,1.61),.16,wood[1])
        rod((.81,-.59,1.37),(2,-.47,2.06),.108,iron)
        lump((1.83,-.47,1.96),(.122,)*3,gold)
    elif k=='brute':
        rod((.64,-.4,.76),(1.31,-.4,2.53),.107,wood[0])
        box((1.28,-.4,2.4),(.94,.61,.58),iron,(0,.36,0))
        box((1.28,-.4,2.4),(.21,.64,.61),gold,(0,.36,0))
    else:
        rod((.68,-.38,1.14),(1.24,-.38,1.46),.095,wood[0])
        rod((.73,-.38,1.56),(1.32,-.38,1.23),.077,gold)
        rod((1.02,-.38,1.42),(1.71,-.38,2.75 if heavy else 2.42),.21 if heavy else .143,steel,.05)

export('units/soldier',96,lambda:warrior('soldier'))
export('buildings/hq',128,hq)

def roof(w,y,z,colors):
    for d in [-1,1]:
        for j in range(5):
            for i in range(6):
                box(((i-2.5)*w/6,y+d*(1.05-j*.245),z+.14+j*.212),(w/6+.018,.38,.115),pick(colors),(-d*.67,0,0),.018)
    rod((-w/2-.03,y,z+1.12),(w/2+.03,y,z+1.12),.095,pick(colors))

def cottage(k):
    barr = k=='barracks'
    logs = k=='lumber'
    w = 3.9 if barr else 2.64
    box((0,0,.84),(w,1.91,1.67),stone[2] if barr else 'f1d5a0')
    box((0,0,.15),(w+.12,2.04,.28),stone[3])
    for d in [-1,1]:
        for x in [d*w*.46,d*.51]:
            box((x,-.98,.89),(.13,.14,1.61),wood[0])
        for y in [-.86,0,.86]:
            box((d*w/2,y,.87),(.14,.14,1.63),wood[0])
        x = d*w*.333
        box((x,-.98,.94),(.52,.1,.67),dark)
        for j in [-1,1]:
            box((x+j*.108,-1.04,.94),(.15,.045,.49),'ffad31')
    for i in range(4):
        box((0,0,1.8+i*.2),(w,1.6-.46*i,.24),pick(wood))
    box((0,-1,.65),(.83,.13,1.32),dark)
    for j in range(4):
        box(((j-1.5)*.17,-1.09,.61),(.16,.09,1.21),pick(wood))
    box((0,-1.04,1.48),(w+.14,.16,.16),wood[1])
    roof(w+.4,0,1.57,clay if not logs else ['38623e','49805a','375c3a'])
    if barr:
        flag(-1.19,0,2.52,1.36)
        for x in (-1.24,1.24): shield(x,-1.2,.89,.52,teal)
    else:
        box((.78,.31,2.52),(.46,.47,1.22),stone[3])
        box((.78,.31,3.14),(.56,.54,.19),stone[1])
    if logs:
        for j in range(3):
            for i in range(3-j):
                x,z = -1.5+(i+.5*j)*.57,.29+j*.49
                rod((x,-1.96,z),(x,-.52,z),.28,pick(wood))
                rod((x,-2,z),(x,-1.94,z),.217,'e5b372')
                rod((x,-2.02,z),(x,-2,z),.087,wood[1])

def crystal(p,h,c,lean):
    x,y,z = p
    mid = (x+h*lean,y,z+h*.7)
    rod(p,mid,h*.29,c,h*.21)
    rod(mid,(x+h*lean*1.38,y,z+h),h*.21,c,.002)

def mine():
    for x,y,h in [(-.65,.19,2.32),(.51,.21,2.77),(-1.26,-.49,1.21),(1.16,-.5,1.44)]:
        lump((x,y,.17),(1.02,1.11,h),pick(['676359','544f49','827260']),.16,8)
    box((0,-1.14,.84),(1.42,.32,1.69),dark)
    for d in [-1,1]:
        box((d*.73,-1.38,.81),(.23,.28,1.65),pick(wood),(0,-d*.12,0))
        rod((d*.7,-1.56,1.09),(d*.32,-1.56,1.64),.094,wood[2],square=True)
        box((d*.39,-1.52,.08),(.074,1.28,.15),iron)
        for i in range(3):
            crystal((d*(1.1+.24*i),-1.33,.13),rand(.68,1.18),gold,d*(i-1)*.26)
    box((0,-1.4,1.74),(2.07,.38,.29),wood[2])
    for i in range(3):
        crystal((.22*i-.35,-.52,2.22),rand(.73,1.07),gold,(i-1)*.39)

def quarry():
    for j in range(3):
        for i in range(3-j):
            box((1.41-i*1.1,.66,j*.63+.32),(1.07,1.2,.62),pick(stone),b=.06)
    for i in range(3):
        box((-1.24+i*.99,-.61,.31),(.93,1,.59),pick(stone),b=.055)
    for a,b in [((.96,-.58,.4),(.96,-.58,3.34)),((1.52,-.58,2.66),(-1.64,-.58,3.24)),
                ((.94,-.58,1.63),(-.42,-.58,3.02))]:
        rod(a,b,.144,pick(wood),square=True)
    rod((-1.35,-.58,3.25),(-1.35,-.58,1.96),.043,dark)
    box((-1.35,-.58,1.7),(1.01,.87,.67),stone[1],b=.05)
    box((-1.35,-.58,1.7),(.107,.91,.72),wood[0])
    for x,z in [(-1.35,3.2),(.93,1.57)]:
        cyl((x,-.77,z),.25,.18,iron,rot=(pi/2,0,0))
        cyl((x,-.9,z),.12,.1,gold,rot=(pi/2,0,0))

def barrel(x,y,z):
    rod((x-.84,y,z-.19),(x+1.26,y,z+.36),.423,iron,.33)
    for t in [-.58,.62,1.21]:
        rod((x+t-.13,y,z+t*.26),(x+t,y,z+t*.26+.04),.455 if t<0 else .39,gold if t<1 else iron)
    rod((x+1.22,y,z+.34),(x+1.33,y,z+.37),.25,'0c0b0f')

def tower(k):
    frost = k=='frost'
    cyl((0,0,1.04),.98,2.08,'8f9ea9' if frost else stone[0],12,.8)
    for h,r in [(.15,1.07),(.36,.99),(1.92,.98),(2.11,1.14)]:
        cyl((0,0,h),r,.21,stone[1] if k=='tower' else '7f8996',12)
    for i in range(12):
        a = i*pi/6
        box((.98*sin(a),-.98*cos(a),2.31),(.33,.32,.39),pick(stone) if not frost else 'b6d6e9',(0,0,a))
        if i%2==0: box((.91*sin(a),-.91*cos(a),1.15),(.15,.13,.46),dark,(0,0,a))
    shield(.42,-.87,1.22,.366,teal if not frost else '449cde')
    if frost:
        for d in [-1,1]: crystal((.3*d,0,2.31),1.08,'49bbeb',d*.47)
        crystal((0,0,2.35),1.85,'a1ffff',0)
    elif k=='cannon': barrel(.04,-.08,2.78)
    else:
        cyl((0,0,2.52),.39,.77,wood[0])
        rod((-.97,0,2.81),(1.24,0,3.04),.137,wood[2],square=True)
        for d in [-1,1]:
            rod((.82,0,2.92),(.02,1.2*d,2.79),.12,wood[1],.055)
            rod((.02,1.2*d,2.79),(-.68,0,2.81),.034,stone[1])
        rod((1.02,0,3.03),(1.74,0,3.15),.26,steel,.01)

def wall():
    for j in range(4):
        x = -1.51
        for w in ([1.,1.,1.] if j%2 else [.5,1.,1.,.5]):
            box((x+w/2,0,.234+j*.468),(w-.024,1.77,.46),pick(stone))
            x += w
    for x in [-1.13,0,1.13]:
        box((x,0,2.02),(.72,1.74,.42),stone[1])

def wagon(ram):
    for d in (-1,1):
        for x in ([-.93,.88] if ram else [.17]):
            cyl((x,d*.64,.53),.547,.22,wood[0],12,rot=(pi/2,0,0))
            cyl((x,d*.77,.53),.41,.095,iron,12,rot=(pi/2,0,0))
            cyl((x,d*.84,.53),.16,.12,gold,12,rot=(pi/2,0,0))
    if ram:
        roof(3.23,0,1.57,clay)
        for x in [-1.12,1.12]:
            box((x,-.63,1.24),(.16,.18,1.2),wood[2])
        rod((-1.69,0,1.12),(1.63,0,1.12),.3,wood[0])
        rod((1.42,0,1.12),(2.12,0,1.12),.42,iron,.08)
    else:
        barrel(.47,0,1.1)
        cyl((-.91,.04,.72),.42,1.21,teal)
        lump((-.91,0,1.51),(.39,)*3,'e6a363')
        cyl((-.91,0,1.81),.52,.39,iron,12,.29)

def hound():
    for x in [-.68,.72]:
        for d in [-1,1]:
            p = (x,d*.19,.82)
            q = (x+d*.49,d*.24,.13)
            rod(p,q,.17,'81321d',.08)
            lump(q,(.23,.14,.13),dark)
    lump((0,0,1.01),(1.07,.41,.47),'934022')
    lump((.83,0,1.24),(.56,.46,.55),'622416')
    lump((1.23,0,1.56),(.52,.42,.44),'aa4224')
    lump((1.65,0,1.42),(.4,.27,.19),dark)
    for d in [-1,1]:
        lump((1.53,d*.29,1.67),(.096,.072,.077),'ffad31')
        rod((1.04,.27*d,1.74),(.79,.4*d,2.17),.195,'742514',.01)
    rod((-.71,0,1.06),(-1.77,0,1.67),.22,'762111',.02)

for k in ['barracks','house','lumber']:
    export('buildings/'+k,128,lambda:cottage(k))
for k in ['tower','cannon','frost']:
    export('buildings/'+k,128,lambda:tower(k))
export('buildings/mine',128,mine)
export('buildings/quarry',128,quarry)
export('buildings/wall',64,wall)
for k in ['knight','archer','gunner','boss','brute','grunt','shaman']:
    export(('units/' if k in ['knight','archer','gunner'] else 'enemies/')+k,192 if k=='boss' else 96,lambda:warrior(k))
export('units/cannon',96,lambda:wagon(False))
export('enemies/ram',96,lambda:wagon(True))
export('enemies/runner',96,hound)

def pine():
    cyl((0,0,1.36),.122,2.72,wood[0],8)
    for j in range(8):
        r = 1-j*.11
        z = .55+j*.33
        col = ['153826','174431','22533a','2c5f3a','356847','436f38','567f46','718c4b'][j]
        cyl((0,0,z+.45),r*.82,.91,col,9,.02)
        for i in range(11):
            a = 2*pi*i/11+j
            R = rand(.84,1.17)*r
            rod((0,0,z+.42),(R*sin(a),R*cos(a),z+rand(-.22,.09)),r*.32,col,.023)

def rocks(ore):
    for x,y,s in [(-.44,.14,.69),(.4,.16,.71),(-.07,-.42,.48),(-.92,-.46,.23),(.85,-.51,.32)]:
        lump((x,y,.11),(s,s*.82,s*rand(.64,1.31)),pick(['544339','594e3d','76604a'] if ore else stone),.17,6)
    if ore:
        for x,y,h,d in [(-.53,-.11,.97,-.33),(.05,-.19,1.27,.18),(.46,-.3,.88,.52)]:
            crystal((x,y,.34),h,gold,d)

def resource(k):
    if k=='gold':
        for x,y,z in [(-.47,0,.22),(.47,0,.22),(0,0,.68)]:
            box((x,y,z),(.89,1.31,.44),gold,b=.065)
    elif k=='wood':
        for x,z in [(-.39,.39),(.39,.39),(0,1.05)]:
            rod((x,-.89,z),(x,.89,z),.39,wood[1])
            rod((x,-.94,z),(x,-.89,z),.31,'f3be7a')
            rod((x,-.95,z),(x,-.94,z),.16,wood[2])
    elif k=='stone':
        for x,z in [(-.47,.32),(.47,.32),(0,.97)]:
            box((x,0,z),(.91,1.33,.63),pick(stone),b=.09)
    else:
        cyl((0,0,.44),.82,.74,teal,16,.52)
        lump((.0,0,1.18),(.58,)*3,'ffd198')
        cyl((0,0,1.32),.68,.13,gold)
        lump((0,0,1.42),(.65,.65,.54),steel)

for name in ('gold','wood','stone','pop'):
    export('ui/'+name,64,lambda:resource(name))
export('detail/pine',80,pine)
export('detail/rock',80,lambda:rocks(False))
export('detail/vein',80,lambda:rocks(True))

# Map both texture axes around circles in 4D noise space for seamless repetition.
def soil(k,colors,regional=False):
    if targets and k not in targets: return
    bpy.ops.mesh.primitive_plane_add(size=2)
    plane = bpy.context.object
    m = bpy.data.materials.new(k)
    plane.data.materials.append(m)
    m.use_nodes = True
    nt = m.node_tree
    def node(t): return nt.nodes.new('ShaderNode'+t)
    def link(a,b,i): nt.links.new(a,b.inputs[i])
    split = node('SeparateXYZ')
    link(node('TexCoord').outputs['UV'],split,0)
    vec = node('CombineXYZ')
    noise = node('TexNoise')
    noise.noise_dimensions = '4D'
    for i in range(4):
        mul = node('Math')
        mul.operation = 'MULTIPLY'
        link(split.outputs[i//2],mul,0)
        mul.inputs[1].default_value = 2*pi
        op = node('Math')
        op.operation = 'COSINE' if i%2 else 'SINE'
        link(mul.outputs[0],op,0)
        if i<3: link(op.outputs[0],vec,i)
        else: link(op.outputs[0],noise,'W')
    link(vec.outputs[0],noise,'Vector')
    noise.inputs['Scale'].default_value = 2.9 if k!='water' else 1.3
    noise.inputs['Detail'].default_value = 5
    noise.inputs['Roughness'].default_value = .72
    ramp = node('ValToRGB')
    link(noise.outputs[0],ramp,0)
    for e,p,c in zip(ramp.color_ramp.elements,(.31,.69),colors):
        e.position = p
        e.color = tuple((v/255)**2.2 for v in bytes.fromhex(c))+(1,)
    emission = node('Emission')
    link(ramp.outputs[0],emission,0)
    link(emission.outputs[0],nt.nodes['Material Output'],0)
    cam.location = (0,0,5)
    cam.rotation_euler = (0,0,0)
    camera.ortho_scale = 2
    scene.render.resolution_x = scene.render.resolution_y = 64
    scene.cycles.samples = 4
    obj = {'forest':'pine','hill':'rock','ore':'vein'}.get(k)
    out = root/('empire/tile' if regional else 'tiles')/(k+'.png')
    base = root/'detail'/(k+'.png') if obj and not regional else out
    scene.render.filepath = str(base)
    bpy.ops.render.render(write_still=True)
    bpy.data.meshes.remove(plane.data,do_unlink=True)
    cmd = ['magick',str(base),'-alpha','off','-fill','none']
    if regional:
        scenes = {
            'forest': [('pine',38,2,1), ('oak',40,24,6), ('pine',39,10,25)],
            'hill': [('rock',30,5,11), ('rock',23,26,28)],
            'rock': [('ridge',59,1,0), ('rock',23,36,37)],
            'dep': [('vein',48,6,8)],
        }
        for name,size,x,y in scenes.get(k,[]):
            cmd += ['(',str(root/'detail'/(name+'.png')),'-resize',str(size),')','-geometry',f'+{x}+{y}','-composite']
        if k=='mud':
            for x,y in [(13,24),(36,42),(54,17)]:
                cmd += ['-fill','#416869','-draw',f'ellipse {x},{y} 10,4 0,360']
                for dx in [-3,0,4]:
                    cmd += ['-stroke','#b7b56b','-draw',f'line {x+dx},{y} {x+dx*2},{y-10}']
        if k=='water':
            cmd += ['-stroke','#95cdc7','-draw','line 14,16 29,15 line 24,19 32,19 line 45,42 56,41']
        if k=='sand':
            cmd += ['-fill','#917450','-draw','ellipse 24,35 3,2 0,360 ellipse 30,34 2,1 0,360']
    elif obj:
        for s,x,y in [(31,5,3),(26,35,9),(32,19,29)]:
            cmd += ['(',str(root/'detail'/(obj+'.png')),'-resize',str(s),')','-geometry',f'+{x}+{y}','-composite']
    else:
        rng.seed(k)
        for i in range(7):
            x,y = rng.randint(6,50),rng.randint(7,58)
            if k=='plain':
                cmd += ['-stroke','#526627','-draw',f'line {x},{y} {x-1},{y-3} line {x+1},{y} {x+3},{y-4}']
            else:
                cmd += ['-stroke','#6f9fa4' if k=='water' else '#674733','-draw',f'line {x},{y} {x+6},{y-1}']
    subprocess.run(cmd+['-alpha','off','-strip',str(out)],check=True)

for k,colors in dict(plain=('667640','9eac64'),forest=('203d2f','628240'),hill=('796b51','d2b78a'),
                     ore=('594d42','a28356'),mud=('604437','9b7955'),water=('175069','528e91')).items():
    soil(k,colors)
