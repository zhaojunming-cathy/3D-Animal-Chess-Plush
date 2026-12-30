"""Run in background on the saved performance. Frames can be resumed independently."""
import bpy,sys,os
from pathlib import Path
base=Path(__file__).resolve().parent.parent
s=bpy.context.scene
s.render.engine='CYCLES';s.render.use_persistent_data=True
s.render.resolution_x=1280;s.render.resolution_y=720;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGB';s.render.image_settings.compression=15
s.render.use_overwrite=False
s.cycles.samples=4;s.cycles.use_denoising=True;s.cycles.max_bounces=3;s.cycles.diffuse_bounces=1
folder=base/'检查'/'小虎实渲';folder.mkdir(parents=True,exist_ok=True)
s.render.filepath=str(folder/'shot_')
s.render.fps=30
assert bpy.data.objects['TigerExpression'].data.shape_keys.key_blocks['Fear']
assert bpy.data.objects['LionExpression'].data.shape_keys.key_blocks['Roar']
assert len([im for im in bpy.data.images if im.source=='FILE' and not im.packed_file and im.filepath])==0
s.render.use_motion_blur=False
bpy.ops.render.render(animation=True)
