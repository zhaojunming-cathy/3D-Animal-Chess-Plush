"""Keep personal paths out of packed releases. No scene or animation edits."""
import bpy
from pathlib import Path
def prepare_scene():
    # Blender's fixed-width path fields can keep data after the C-string
    # terminator. Fill old bytes before assigning a shorter portable path.
    for screen in bpy.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type=='FILE_BROWSER' and space.params and hasattr(space.params,'directory'):
                    space.params.directory=b'//'+b' '*1024
                    space.params.directory=b'//'
    for image in bpy.data.images:
        for part in image.packed_files:
            if part.filepath.startswith('//'):continue
            if Path(part.filepath).is_absolute():
                name=Path(part.filepath).name
                part.filepath='//'+' '*1016
                part.filepath='//textures/'+name
    for scene in bpy.data.scenes:
        scene.render.use_stamp_filename=False
if __name__=='__main__':
    # Running this script in background mode writes separate copies only.
    root=Path(__file__).resolve().parents[1]
    target=root/'检查'/'去路径'
    target.mkdir(parents=True,exist_ok=True)
    bpy.context.preferences.filepaths.save_version=0
    for src in sorted((root/'美术').glob('*.blend')):
        if src.stem not in {'青岚溪谷','八兽表情工坊','八兽动作室','狮虎初遇'}:continue
        bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=True,use_scripts=False)
        prepare_scene()
        for image in bpy.data.images:
            if image.source=='FILE':assert image.packed_file
        bpy.ops.wm.save_as_mainfile(filepath=str(target/src.name),compress=True,relative_remap=False,copy=True)
