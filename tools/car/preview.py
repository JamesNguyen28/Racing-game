import bpy,math,sys,numpy as np
from mathutils import Vector
MATS={'Paint1':((.55,.02,.015),.3,.35,1),'Paint2':((.02,.022,.026),.2,.35,1),'Carbon':((.018,.019,.021),.2,.38,.6),'Black':((.008,.008,.009),0,.7,0),'Gap':((.002,.002,.002),0,.9,0),'MeshDark':((.012,.012,.013),.3,.6,0),'Glass':((.01,.014,.016),0,.02,1),'Frit':((.005,.005,.006),0,.12,1),'LightBed':((.03,.032,.035),.7,.3,0),'Steel':((.6,.6,.62),1,.25,0),'Rubber':((.012,.012,.013),0,.85,0),'Rim':((.05,.052,.055),.9,.3,.5),'Head':((1,1,1),0,.3,0),'Tail':((.5,.005,.003),0,.2,1),'Interior':((.03,.03,.032),0,.85,0),'Suede':((.018,.018,.02),0,.95,0),'White':((.8,.8,.78),0,.4,0),'Disc':((.25,.24,.23),.9,.4,0),'Caliper':((.6,.35,.01),0,.35,1)}
def to_bpy(M,name='m'):
    names=sorted(set(M.m));me=bpy.data.meshes.new(name);V=M.V[:,[0,2,1]]*[1,-1,1];me.from_pydata(V.tolist(),[],M.F.tolist());
    for n in names:me.materials.append(mat(n))
    ix={n:i for i,n in enumerate(names)};me.polygons.foreach_set('material_index',[ix[k] for k in M.m]);me.polygons.foreach_set('use_smooth',[True]*len(M.F));N=M.N[:,[0,2,1]]*[1,-1,1];me.normals_split_custom_set_from_vertices(N.tolist());o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);return o
def mat(n):
    if n in bpy.data.materials:return bpy.data.materials[n]
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];c,mt,r,cc=MATS.get(n,((1,0,1),0,.5,0));b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=mt;b.inputs['Roughness'].default_value=r;b.inputs['Coat Weight'].default_value=cc;b.inputs['Coat Roughness'].default_value=.03
    if n in('Head','Tail'):b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=6 if n=='Head' else 2
    if n=='Glass':b.inputs['Alpha'].default_value=.55
    return m
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=True;s.cycles.max_bounces=5;s.view_settings.view_transform='AgX' if 'AgX' in [v.name for v in bpy.types.ColorManagedViewSettings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];bg.inputs[0].default_value=(.32,.38,.46,1);bg.inputs[1].default_value=.55
    def area(loc,sz,e,rot):
        l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size,l.size_y=sz;l.energy=e;o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=rot;bpy.context.collection.objects.link(o)
    area((0,1.2,4.2),(1.2,6),420,(0,0,0));area((-5,1,2.5),(5,1),200,(0,math.radians(-65),0));area((5,1,2.5),(5,1),200,(0,math.radians(65),0));area((0,-6,2.5),(5,1),160,(math.radians(65),0,0))
    bpy.ops.mesh.primitive_plane_add(size=60);g=bpy.context.object;m=bpy.data.materials.new('floor');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.10,.105,.11,1);b.inputs['Roughness'].default_value=.45;g.data.materials.append(m);return s
VIEWS={'tcock':((.36,.95,-1.17),(.33,.87,.4),82),'tint':((-.3,.97,-.78),(.4,.45,-1.2),75),'hcock':((.36,1.06,-1.89),(.33,.98,-.4),82),'hint':((-.3,1.06,-1.5),(.4,.56,-1.9),75),'wide':((4.6,1.7,5.0),(0,.45,-1.3),40),'pcock':((0,.86,-1.12),(0,.76,.3),80),'f34':((3.6,1.5,3.9),(0,.5,-.9),40),'r34':((3.5,1.75,-6.2),(0,.55,-1.9),40),'side':((8.2,.95,-1.3),(0,.55,-1.3),34),'front':((0,.75,6.6),(0,.5,0),30),'rear':((0,1.0,-9.0),(0,.55,-2),30),'top':((.01,8.5,-1.3),(0,0,-1.3),36),'fen':((1.3,1.9,1.0),(.62,.72,-.25),24),'low':((2.2,.45,2.6),(.3,.4,0),44),'chase':((0,1.75,-8.2),(0,.7,-2),44),'cock':((.36,1.0,-1.50),(.33,.92,0),82),'cockl':((.36,1.0,-1.45),(-.3,.7,-.7),80),'int':((-.3,1.0,-1.1),(.4,.5,-1.5),75)}
def shoot(names,out,w=960,h=540):
    s=bpy.context.scene;s.render.resolution_x=w;s.render.resolution_y=h;c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);s.camera=o;fs=[];c.clip_start=.02
    for n in names:
        p,t,f=VIEWS[n];q=lambda v:Vector((v[0],-v[2],v[1]));o.location=q(p);o.rotation_euler=(q(t)-q(p)).to_track_quat('-Z','Y').to_euler();c.angle=math.radians(f);s.render.filepath=f'{out}_{n}.png';bpy.ops.render.render(write_still=True);fs.append(s.render.filepath)
    return fs
