"""Upshift concept: studio renders of a brand-free car.

Car model: "Car Concept", Khronos glTF Sample Assets, CC BY 4.0 (from a CC0 original by Unity Fan).
Everything else here (hall, chevron lights, paint, carbon, exhaust) is built in this script.

python scene.py --glb CarConcept.glb --look protect --view front34 --w 1600 --h 900 --samples 96 --out x.png
"""
import argparse, json, math, sys
import bpy, numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

ap = argparse.ArgumentParser()
ap.add_argument('--glb', required=True); ap.add_argument('--look', default='protect')
ap.add_argument('--view', default='front34'); ap.add_argument('--w', type=int, default=1600)
ap.add_argument('--h', type=int, default=900); ap.add_argument('--samples', type=int, default=64)
ap.add_argument('--out', required=True); ap.add_argument('--frames', type=int, default=0)
ap.add_argument('--start', type=int, default=0); ap.add_argument('--step', type=int, default=1); ap.add_argument('--end', type=int, default=-1)
ap.add_argument('--portrait', action='store_true'); ap.add_argument('--anchors')
a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])

LOOKS = {  # paint rgb, metallic, roughness, coat, hall colour, key light colour
    'protect': dict(paint=(.42, .006, .022), metal=.55, rough=.28, coat=1, hall=(.050, .010, .024), key=(1, .80, .62), rim=(1, .42, .12)),
    'restyle': dict(paint=(.60, .25, .10), metal=.85, rough=.36, coat=.0, hall=(.004, .040, .044), key=(1, .90, .78), rim=(.2, .9, .85)),
    'newpaint': dict(paint=(.86, .27, .012), metal=.25, rough=.25, coat=1, hall=(.075, .026, .008), key=(1, .86, .66), rim=(1, .62, .2)),
    'drive': dict(paint=(.018, .045, .26), metal=.6, rough=.25, coat=1, hall=(.012, .012, .055), key=(.78, .84, 1), rim=(1, .16, .07)),
}
L = LOOKS[a.look]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a.glb)
S = bpy.context.scene
O = bpy.data.objects

def mat(name, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    for k, v in kw.items():
        b.inputs[k].default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 else v
    return m, m.node_tree, b

def emit(name, col, s):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = s
    o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], o.inputs[0]); return m

def paint(name, col, metal, rough, coat):
    m, t, b = mat(name, **{'Base Color': col, 'Metallic': metal, 'Roughness': rough, 'Coat Weight': float(coat), 'Coat Roughness': .025})
    if metal > .3:  # fine flake
        n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 900
        c = t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'], n.inputs['Vector'])
        bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .035; bu.inputs['Distance'].default_value = .002
        t.links.new(n.outputs[0], bu.inputs['Height']); t.links.new(bu.outputs[0], b.inputs['Normal'])
    return m

def carbon():
    n = 128; c = n // 8; img = np.zeros((n, n, 4), np.float32); img[..., 3] = 1
    y, x = np.mgrid[0:n, 0:n]; cx, cy = x // c, y // c
    warp = ((cx + cy) % 4) < 2
    u = (x % c) / c; v = (y % c) / c
    sh = np.where(warp, .085 * (1 - abs(2 * u - 1) ** 2) + .02, .022 * (1 - abs(2 * v - 1) ** 2) + .006)
    img[..., :3] = sh[..., None]
    im = bpy.data.images.new('twill', n, n, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(img.ravel()); im.update()
    m, t, b = mat('Carbon', **{'Metallic': .55, 'Roughness': .34, 'Coat Weight': 1.0, 'Coat Roughness': .02})
    tx = t.nodes.new('ShaderNodeTexImage'); tx.image = im; tx.projection = 'BOX'; tx.projection_blend = .15
    mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (9, 9, 9)
    g = t.nodes.new('ShaderNodeNewGeometry')
    t.links.new(g.outputs['Position'], mp.inputs[0]); t.links.new(mp.outputs[0], tx.inputs[0]); t.links.new(tx.outputs[0], b.inputs['Base Color'])
    return m

body = paint('Body', L['paint'], L['metal'], L['rough'], L['coat'])
dark = paint('Lower', (.012, .012, .013), 0, .22, 1)
if a.look == 'newpaint':  # primer at the tail, finished colour at the nose, hard masking edge between
    t = body.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL')
    pr, pt, pb = mat('tmp')
    p = t.nodes.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value = (.36, .35, .33, 1); p.inputs['Roughness'].default_value = .62
    g = t.nodes.new('ShaderNodeNewGeometry'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(g.outputs['Position'], sp.inputs[0])
    ma = t.nodes.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = .55; t.links.new(sp.outputs['Z'], ma.inputs[0]); t.links.new(sp.outputs['Y'], ma.inputs[2])
    gt = t.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .02; t.links.new(ma.outputs[0], gt.inputs[0])
    mx = t.nodes.new('ShaderNodeMixShader'); t.links.new(gt.outputs[0], mx.inputs[0]); t.links.new(b.outputs[0], mx.inputs[1]); t.links.new(p.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], out.inputs[0])
cf = carbon()
lamp = emit('Lamp', (1, .93, .82), 26); tail = emit('Tail', (1, .03, .015), 22 if a.look == 'drive' else 5)
plain, _, _ = mat('Plain', **{'Base Color': (.01, .01, .01), 'Roughness': .5})
rim, _, _ = mat('Rim', **{'Base Color': (.05, .05, .055), 'Metallic': 1.0, 'Roughness': .28})
rimlip, _, _ = mat('RimLip', **{'Base Color': (.55, .5, .45), 'Metallic': 1.0, 'Roughness': .2})
rubber, _, _ = mat('Rubber', **{'Base Color': (.012, .012, .012), 'Roughness': .6})
cal, _, _ = mat('Caliper', **{'Base Color': (.9, .30, .01), 'Roughness': .3, 'Coat Weight': 1.0})
trim, _, _ = mat('SeatTrim', **{'Base Color': (.16, .05, .03), 'Roughness': .5})
swap = {'Paint 1 Carmine': body, 'Paint 2 Carmine': dark, 'Headlight': lamp, 'Brakelight': tail, 'License': plain,
        'Tireside': rubber, 'Rim1': rim, 'Rim2': rim, 'Brake': cal, 'Interior 3 Carmine': trim}
for o in list(O):
    if o.type != 'MESH': continue
    for s in o.material_slots:
        if s.material and s.material.name in swap: s.material = swap[s.material.name]
    if o.name == 'License Plate': o.hide_render = True
if a.look == 'restyle':
    # The nose is one moulding, so the carbon bonnet is masked by position; bumper and wings stay painted.
    t = cf.node_tree; cb = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
    hood = cf.copy(); hood.name = 'Bonnet'; t = hood.node_tree; cb = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
    out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'); g = t.nodes.new('ShaderNodeNewGeometry'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(g.outputs['Position'], sp.inputs[0])
    pb = t.nodes.new('ShaderNodeBsdfPrincipled')
    for k, v in {'Base Color': (*L['paint'], 1), 'Metallic': L['metal'], 'Roughness': L['rough']}.items(): pb.inputs[k].default_value = v
    def m2(op, x, y):
        n = t.nodes.new('ShaderNodeMath'); n.operation = op
        for i, q in enumerate((x, y)):
            if isinstance(q, (int, float)): n.inputs[i].default_value = q
            elif q is not None: t.links.new(q, n.inputs[i])
        return n.outputs[0]
    ax = m2('ABSOLUTE', sp.outputs['X'], None)
    edge = m2('ADD', .44, m2('MULTIPLY', m2('ADD', sp.outputs['Y'], 2.30), .36))
    mask = m2('MULTIPLY', m2('LESS_THAN', ax, edge), m2('GREATER_THAN', sp.outputs['Y'], -2.27))
    mx = t.nodes.new('ShaderNodeMixShader'); t.links.new(mask, mx.inputs[0]); t.links.new(pb.outputs[0], mx.inputs[1]); t.links.new(cb.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], out.inputs[0])
    for s in O['BodyHood'].material_slots: s.material = hood
    for n in ('BodyHoodTopgrill', 'BodyPanelsColor2', 'BodyRoofPanel', 'BodyDoorLColor2', 'BodyDoorRColor2', 'BodyDoorLMirrorColor1', 'BodyDoorRMirrorColor1', 'BodyDoorLMirrorColor2', 'BodyDoorRMirrorColor2'):
        if n in O:
            for s in O[n].material_slots: s.material = cf

def straight():
    for n in ('WheelFrontL', 'WheelFrontR'):
        O[n].rotation_mode = 'XYZ'; O[n].rotation_euler = O['WheelRear' + n[-1]].matrix_local.to_euler()
bpy.context.view_layer.update()
bottom = min((o.matrix_world @ v.co).z for o in O if o.type == 'MESH' and o.name.startswith('Mesh_') for v in o.data.vertices)

def box(name, loc, size, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object
    o.name = name; o.scale = size; o.data.materials.append(m); return o

side = a.view == 'side'
if not side:
    h = L['hall']
    fl, t, b = mat('Floor', **{'Base Color': tuple(c * 1.5 for c in h), 'Roughness': .2, 'Specular IOR Level': .6})
    n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 9
    r = t.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = .10; r.inputs['To Max'].default_value = .36
    g = t.nodes.new('ShaderNodeNewGeometry'); t.links.new(g.outputs['Position'], n.inputs['Vector']); t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Roughness'])
    bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, bottom)); bpy.context.object.data.materials.append(fl)
    wall, _, _ = mat('Wall', **{'Base Color': tuple(c * 1.6 for c in h), 'Roughness': .75})
    for loc, sz in (((0, 17, 5), (60, .2, 14)), ((0, -22, 5), (60, .2, 14)), ((-15, 0, 5), (.2, 60, 14)), ((15, 0, 5), (.2, 60, 14))): box('Wall', loc, sz, wall)
    # The hall: rows of chevron strip lights overhead, pointing where the car points.
    strip = emit('Strip', L['key'], 15)
    rear = a.view == 'rear34'  # no strips behind the camera: they only glare on the floor under the text
    for i in range(9):
        y = (-17.5 if rear else -4.5) + i * 2.6
        for sx in (-1, 1): box('Chev', (sx * 1.35, y + .42, 4.3), (2.95, .075, .05), strip, (0, 0, sx * .30))

def area(loc, target, size, power, col):
    d = bpy.data.lights.new('A', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = size; d.energy = power; d.color = col
    o = bpy.data.objects.new('A', d); S.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
area((-6.5, -4, 3.2), (0, -1, .6), (.35, 5), 230, L['key']); area((6.5, 1.5, 2.4), (0, 0, .6), (.5, 6), 420, L['rim'])
area((0, 7, 3.2), (0, 1, .8), (6, .4), 300, L['rim'])
if side: area((-7, 0, 5), (0, 0, .4), (7, 1), 700, (1, .9, .8)); area((-5, 0, .4), (0, 0, .4), (8, .3), 120, (1, .6, .3))
S.world = bpy.data.worlds.new('W'); S.world.use_nodes = True
bg = S.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (*[c * 2 for c in L['hall']], 1); bg.inputs[1].default_value = .9
if not side:
    for w in ((-9, 13, 1), (9, 13, 1), (9, -18, 1), (-9, -18, 1)): area(w, (w[0] * 1.2, math.copysign(17 if w[1] > 0 else 22, w[1]), 4), (7, 1), 620, tuple(min(1, c * 9 + .10) for c in L['hall']))

if a.look == 'drive':  # twin tips either side of the plate recess
    ti, _, _ = mat('Titanium', **{'Base Color': (.50, .36, .40), 'Metallic': 1.0, 'Roughness': .2}); hot = emit('Hot', (1, .20, .03), 3)
    for x in (-.40, -.27, .27, .40):
        bpy.ops.mesh.primitive_cylinder_add(radius=.062, depth=.30, location=(x, 1.96, .29), rotation=(math.pi / 2, 0, 0), vertices=64, end_fill_type='NOTHING')
        o = bpy.context.object; o.data.materials.append(ti); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .008
        bpy.ops.mesh.primitive_circle_add(radius=.056, location=(x, 1.88, .29), rotation=(math.pi / 2, 0, 0), fill_type='NGON'); bpy.context.object.data.materials.append(hot)

cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); S.collection.objects.link(cam); S.camera = cam
def look(az, dist, z, tgt, lens, sx=0, sy=0):
    """az 0 = head-on; positive walks round to the car's right-hand side (screen left)."""
    r = math.radians(az); cam.location = (tgt[0] - math.sin(r) * dist, tgt[1] - math.cos(r) * dist, z)
    cam.rotation_euler = (Vector(tgt) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = lens; cam.data.shift_x = sx; cam.data.shift_y = sy
def view(v, k=1.0):
    P = a.portrait
    if v == 'front34':
        view('orbit', 1)
    elif v == 'orbit':
        e = k * k * (3 - 2 * k)
        look(40 * e, (10.4 - .2 * e) if P else 9.6, .62 + .83 * e, (0, -.1 - .9 * (1 - e), .55 - .1 * e), 50, 0 if P else -.15 * e, -.10 if P else .04 + .06 * e)
    elif v == 'rear34':
        look(180 + 34, 10.2 if P else 9.4, 1.2, (0, .1, .5), 50, 0 if P else -.15, -.10 if P else .10)
    elif v == 'macro':
        look(24, 3.4, 1.12, (-.42, -1.75, .66), 60, 0, 0); cam.data.dof.use_dof = True; cam.data.dof.focus_distance = 2.75; cam.data.dof.aperture_fstop = 1.6
    elif v == 'side':
        straight()  # calipers hidden: the page spins the wheels, and calipers do not spin
        for o in O:
            if 'BrakePad' in o.name: o.hide_render = True
        cam.data.type = 'ORTHO'; cam.data.ortho_scale = 5.0; look(90, 12, .5, (0, -.25, .5), 50); 
view(a.view, 1)
S.render.engine = 'CYCLES'; c = S.cycles; c.samples = a.samples; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
c.max_bounces = 7; c.adaptive_threshold = .03; c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False
S.render.resolution_x, S.render.resolution_y = a.w, a.h; S.render.film_transparent = side
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA' if side else 'RGB'
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.render.use_persistent_data = True

if a.anchors:  # screen positions of each hotspot, so the labels sit on the real panels
    bpy.context.view_layer.update(); r = {}
    for k, p in dict(bonnet=(-.35, -1.95, .80), bumper=(-.55, -2.33, .33), door=(-1.08, -.15, .62), wheel=(-1.10, -1.48, .40), rear=(-1.05, 1.55, .72)).items():
        v = world_to_camera_view(S, cam, Vector(p)); r[k] = [round(v.x * 100, 2), round((1 - v.y) * 100, 2)]
    json.dump(r, open(a.anchors, 'w')); print(r); sys.exit()
if a.frames:
    for i in range(a.start, (a.end if a.end >= 0 else a.frames - 1) + 1, a.step):
        view('orbit', i / (a.frames - 1)); S.render.filepath = f'{a.out}{i:03d}.png'; bpy.ops.render.render(write_still=True)
else:
    S.render.filepath = a.out; bpy.ops.render.render(write_still=True)
