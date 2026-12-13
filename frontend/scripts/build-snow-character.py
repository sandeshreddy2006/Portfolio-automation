"""Convert official Blender Studio Snow v4.2 to a web portrait. Requires bpy 4.5 + numpy.
Source archive and license are recorded in docs/snow-character-source.md.
Run texture preparation first, then: python build-snow-character.py SOURCE.blend TEXTURES OUTPUT.glb
No embedded source-file Python scripts are executed.
"""
import sys, os, json, math
from pathlib import Path
import bpy
import numpy as np
from mathutils import Matrix, Vector
source, texture_dir, destination = map(Path, sys.argv[1:4])
bpy.ops.wm.open_mainfile(filepath=str(source.resolve()), use_scripts=False)
if bpy.context.object and bpy.context.object.mode!='OBJECT':bpy.ops.object.mode_set(mode='OBJECT')
rig=bpy.data.objects['RIG-Snow']
if rig.animation_data:
    rig.animation_data.action=None
    rig.animation_data.use_nla=False
sources=[bpy.data.objects[n] for n in ['GEO-snow-head','GEO-snow-eyebrows','GEO-snow-eyes','GEO-snow-hair_base','GEO-snow-gums_lower','GEO-snow-gums_upper','GEO-snow-teeth_lower','GEO-snow-teeth_upper','GEO-snow-tongue','GEO-snow-shirt']]
# Head uses two subdivision steps; secondary surfaces use one. Original corrective stack stays intact.
for obj in sources:
    for mod in obj.modifiers:
        if mod.type=='SUBSURF':mod.levels=2 if obj.name=='GEO-snow-head' else 1;mod.render_levels=mod.levels
        if mod.type=='NODES':mod.show_viewport=False
# Store the exact source neutral rig and each pose-library channel's default value.
bases={b.name:b.matrix_basis.copy() for b in rig.pose.bones}
channels={}
def curves(action):
    for layer in action.layers:
        for strip in layer.strips:
            for slot in action.slots:
                bag=strip.channelbag(slot)
                if bag:
                    yield from bag.fcurves
for action in bpy.data.actions:
    if action.asset_data:
        for f in curves(action):
            try:
                prop=rig.path_resolve(f.data_path)
                channels[(f.data_path,f.array_index)]=prop[f.array_index] if hasattr(prop,'__len__') else prop
            except (ValueError,KeyError,AttributeError,IndexError):pass
def set_channel(path,index,value):
    try:
        prop=rig.path_resolve(path)
        if hasattr(prop,'__len__'):prop[index]=value
        else:
            owner,attr=path.rsplit('.',1);setattr(rig.path_resolve(owner),attr,value)
    except (ValueError,KeyError,AttributeError,IndexError):pass
def apply_pose(name,strength=1):
    for f in curves(bpy.data.actions[name]):
        baseline=channels.get((f.data_path,f.array_index),0)
        set_channel(f.data_path,f.array_index,baseline+(f.keyframe_points[0].co.y-baseline)*strength)
def pose(eye='Eyemask Default',mouth='Mouth Default',strength=1):
    for name,matrix in bases.items():rig.pose.bones[name].matrix_basis=matrix
    for (path,index),value in channels.items():set_channel(path,index,value)
    apply_pose(eye,strength);apply_pose(mouth,strength)
    rig.update_tag();bpy.context.view_layer.update()

def evaluated(obj):
    deps=bpy.context.evaluated_depsgraph_get();ob=obj.evaluated_get(deps)
    return bpy.data.meshes.new_from_object(ob,preserve_all_data_layers=True,depsgraph=deps)
def positions(mesh):
    v=np.empty(len(mesh.vertices)*3,dtype=np.float32);mesh.vertices.foreach_get('co',v);return v.reshape(-1,3)
pose();base_meshes={o.name:evaluated(o) for o in sources}
base_positions={n:positions(m) for n,m in base_meshes.items()}
# Snapshot the studio rig's real facial poses, not hand-written geometric approximations.
recipes={'Happy':('Eyemask Relaxed','Mouth Opensmile',.72),'Surprised':('Eyemask Scared','Mouth Oo',.85),'Annoyed':('Eyemask Angry','Mouth Teethfrown',.72),'Sleepy':('Eyemask Relaxed','Mouth Default',.85),'Playful':('Eyemask Cocky','Mouth Teethsmile',.75),'Blink':('Eyemask Closed','Mouth Default',1)}
snapshots={}
for label,(eye,mouth,strength) in recipes.items():
    pose(eye,mouth,strength);snapshots[label]={}
    for obj in sources:
        if obj.name in ['GEO-snow-hair_base','GEO-snow-shirt']:continue
        mesh=evaluated(obj);p=positions(mesh)
        if p.shape!=base_positions[obj.name].shape:raise RuntimeError(f'Topology changed: {label}/{obj.name}')
        delta=np.max(np.abs(p-base_positions[obj.name]))
        if delta>1e-7:snapshots[label][obj.name]=p
        bpy.data.meshes.remove(mesh)
    print('POSE',label,{n:round(float(np.max(np.abs(p-base_positions[n]))),5) for n,p in snapshots[label].items()},flush=True)
pose()
# Rebuild PBR materials with local packed texture atlases. Blender's UDIM/node groups are not web shaders.
cache={}
def material(name):
    if name in cache:return cache[name]
    m=bpy.data.materials.new('Web_'+name);m.use_nodes=True;n=m.node_tree.nodes;links=m.node_tree.links;bs=n.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=.65
    bs.inputs['Specular IOR Level'].default_value=.3
    def texture(filename,socket,noncolor=False):
        tex=n.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(texture_dir/filename),check_existing=True)
        if noncolor:tex.image.colorspace_settings.name='Non-Color'
        links.new(tex.outputs['Color'],bs.inputs[socket]);return tex
    if name.startswith('snow.skin'):
        texture('skin_diffuse.jpg','Base Color');texture('skin_roughness.jpg','Roughness',True)
        # Source lip slots use the same painted skin atlas. Slight tints retain readable contour.
        tint={'snow.skin_upper_lip':(.66,.43,.34,1),'snow.skin_lower_lip':(.90,.62,.52,1),'snow.skin_darker':(.76,.60,.48,1)}.get(name)
        if tint:
            link=next(l for l in list(links) if l.to_socket==bs.inputs['Base Color']);tex=link.from_socket;links.remove(link)
            mix=n.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.24;mix.inputs[2].default_value=tint;links.new(tex,mix.inputs[1]);links.new(mix.outputs[0],bs.inputs['Base Color'])
    elif name=='snow.hair':texture('hair_diffuse.jpg','Base Color');texture('hair_roughness.jpg','Roughness',True)
    elif name=='snow.shirt':
        texture('shirt_diffuse.jpg','Base Color');texture('shirt_roughness.jpg','Roughness',True)
        bs.inputs['Sheen Weight'].default_value=.18
    elif name=='snow.eyes':
        texture('eyes_diffuse.jpg','Base Color');bs.inputs['Roughness'].default_value=.24;bs.inputs['Coat Weight'].default_value=.3
    else:
        old=bpy.data.materials.get(name);principled=next((x for x in old.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None) if old and old.use_nodes else None
        bs.inputs['Base Color'].default_value=principled.inputs['Base Color'].default_value if principled else (.5,.2,.16,1)
        if name=='snow.teeth':bs.inputs['Base Color'].default_value=(.83,.80,.72,1)
    normal_file='shirt_normal.jpg' if name=='snow.shirt' else 'eyes_normal.jpg' if name=='snow.eyes' else None
    if normal_file:
        tex=n.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(texture_dir/normal_file),check_existing=True);tex.image.colorspace_settings.name='Non-Color'
        normal=n.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.35 if name=='snow.shirt' else .18;links.new(tex.outputs['Color'],normal.inputs['Color']);links.new(normal.outputs['Normal'],bs.inputs['Normal'])
    cache[name]=m;return m
# Normalized head-local Blender coordinates; glTF exporter converts its Z-up to browser Y-up.
normalization=Matrix.Scale(6,4)@Matrix.Translation((0,.03,-1.57))
collection=bpy.data.collections.new('Snow_Web_Export');bpy.context.scene.collection.children.link(collection)
root=bpy.data.objects.new('Snow_Portrait',None);collection.objects.link(root)
root['source']='Snow Rig (CC) Blender Foundation | studio.blender.org';root['license']='CC-BY-4.0';root['sourceUrl']='https://studio.blender.org/characters/snow/v4/'
head=bpy.data.objects.new('Head',None);collection.objects.link(head);head.parent=root
export_objects=[root,head]
for obj in sources:
    mesh=base_meshes[obj.name]
    # Blender retains object-linked material slots separately from the mesh's material array.
    slots=[s.material.name if s.material else 'snow.skin' for s in obj.material_slots]
    indices=np.empty(len(mesh.polygons),dtype=np.int32);mesh.polygons.foreach_get('material_index',indices)
    mesh.materials.clear()
    for name in slots:mesh.materials.append(material(name))
    mesh.polygons.foreach_set('material_index',indices)
    for layer in list(mesh.uv_layers)[1:]:mesh.uv_layers.remove(layer)
    # UDIM tiles 1001–1003 are laid side by side in one ordinary 3072x1024 texture.
    if obj.name in ['GEO-snow-head','GEO-snow-body']:
        for uv in mesh.uv_layers[0].data:uv.uv.x/=3
    dest=bpy.data.objects.new(obj.name.replace('GEO-snow-','Snow_'),mesh);collection.objects.link(dest)
    facial=obj.name not in ['GEO-snow-shirt','GEO-snow-body']
    dest.parent=head if facial else root
    dest['deform']=facial;dest['skin']=obj.name=='GEO-snow-head';dest['gaze']=False
    dest['material']='hoodie' if obj.name=='GEO-snow-shirt' else ''
    # Expose a tint for the textured eyes without replacing the source atlas.
    if obj.name=='GEO-snow-eyes':dest['material']='iris';dest['eyeSurface']=True
    dest.shape_key_add(name='Basis')
    for label in recipes:
        if obj.name not in snapshots[label]:continue
        key=dest.shape_key_add(name=label);key.data.foreach_set('co',snapshots[label][obj.name].ravel())
    mesh.transform(normalization@obj.matrix_world,shape_keys=True)
    if obj.name=='GEO-snow-shirt':
        # Remove the outstretched sleeves and cap both cut surfaces for a clean bust.
        import bmesh
        dest.shape_key_clear()
        bm=bmesh.new();bm.from_mesh(mesh)
        for side in [-1,1]:
            result=bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.0001,plane_co=(side*1.05,0,0),plane_no=(side,0,0),clear_outer=True,clear_inner=False)
            boundary=[edge for edge in result['geom_cut'] if isinstance(edge,bmesh.types.BMEdge) and edge.is_boundary]
            if boundary:bmesh.ops.holes_fill(bm,edges=boundary,sides=0)
        bm.to_mesh(mesh);bm.free();mesh.update()
    for p in mesh.polygons:p.use_smooth=True
    export_objects.append(dest)
# Export only the baked portrait, never the Blender Python UI or heavyweight control rig.
bpy.ops.object.select_all(action='DESELECT')
for o in export_objects:o.select_set(True)
bpy.context.view_layer.objects.active=head
destination.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(destination.resolve()),export_format='GLB',use_selection=True,export_apply=False,export_extras=True,export_morph=True,export_morph_normal=True,export_animations=False,export_yup=True,export_image_format='AUTO',export_jpeg_quality=90)
print('EXPORTED',destination,destination.stat().st_size,flush=True)
