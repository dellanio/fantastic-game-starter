# blender -b --factory-startup --python-exit-code 1 -P views.py -- model.glb folder
# Renders front, left side, back and top of a .glb, straight on, in the order of the reference sheet. Also writes its numbers.
import json, math, os, sys
import bpy
from mathutils import Vector

source, folder = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(source))
bpy.context.view_layer.update()
scene, depsgraph = bpy.context.scene, bpy.context.evaluated_depsgraph_get()
points, triangles, seen = [], 0, [o for o in scene.objects if o.type == 'MESH' and not o.hide_render]
for o in seen:
    e = o.evaluated_get(depsgraph); mesh = e.to_mesh(); mesh.calc_loop_triangles()
    triangles += len(mesh.loop_triangles); points += [e.matrix_world @ v.co for v in mesh.vertices]; e.to_mesh_clear()
if not points: raise SystemExit('The file has no visible mesh')
low, high = (Vector(f(p[i] for p in points) for i in range(3)) for f in (min, max))
middle, size = (low + high) / 2, high - low
reach = size.length + 1

world = bpy.data.worlds.new('grey'); scene.world = world; world.use_nodes = True
back = world.node_tree.nodes.get('Background') or world.node_tree.nodes.new('ShaderNodeBackground')
back.inputs[0].default_value, back.inputs[1].default_value = (1, 1, 1, 1), 0.8
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 1.5; sun.data.angle = 0.5; scene.collection.objects.link(sun)
camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera')); scene.collection.objects.link(camera); scene.camera = camera
camera.data.type, camera.data.ortho_scale, camera.data.clip_end = 'ORTHO', max(size) * 1.15, reach * 4
camera.data.clip_start = reach * 0.001
r = scene.render; r.engine = 'CYCLES'; scene.cycles.device = 'CPU'; scene.cycles.samples = 24; scene.cycles.use_denoising = False
r.resolution_x = r.resolution_y = 560; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Standard'
# The front of a glTF model is +Z, which Blender imports as -Y.
quarter = math.pi / 2
for name, way, turn in (('front', (0, -1, 0), (quarter, 0, 0)), ('left', (1, 0, 0), (quarter, 0, quarter)), ('back', (0, 1, 0), (quarter, 0, math.pi)), ('top', (0, 0, 1), (0, 0, 0))):
    camera.location, camera.rotation_euler = middle + Vector(way) * reach, turn
    sun.rotation_euler = (turn[0] - 0.6, turn[1], turn[2] - 0.5)
    r.filepath = os.path.join(os.path.abspath(folder), name + '.png'); bpy.ops.render.render(write_still=True)
with open(os.path.join(folder, 'numbers.json'), 'w') as f:
    json.dump({'triangles': triangles, 'width': size.x, 'depth': size.y, 'height': size.z, 'bottom': low.z, 'objects': sorted(o.name for o in seen)}, f)
