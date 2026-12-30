"""Render and review an assembled 3-D pose from the editable NLA stage."""
from pathlib import Path
import bpy,json,sys
root=Path(__file__).resolve().parents[1]
out=root/'预览';out.mkdir(exist_ok=True)
sc=bpy.context.scene
beg=json.loads(sc['片段表'])
sc.render.resolution_percentage=100;sc.render.resolution_x=1250;sc.render.resolution_y=750
sc.render.image_settings.file_format='PNG';sc.render.use_overwrite=True
sc.cycles.samples=5;sc.cycles.use_denoising=True
sc.cycles.max_bounces=3;sc.cycles.diffuse_bounces=1
for word,delay in [('碰个爪',80),('招手与受惊',157),('各显神通',47),('山芽破壳',53)]:
    sc.frame_set(beg[word]+delay)
    sc.render.filepath=str(out/('动作室-'+word+'.png'))
    bpy.ops.render.render(write_still=True)
