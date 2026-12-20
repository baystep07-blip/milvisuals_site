import subprocess,zipfile,json,tempfile,sys
from pathlib import Path
root=Path(__file__).parent
for modern in [False,True]:
    with tempfile.TemporaryDirectory() as tmp:
        src=Path(tmp)/'Glass.java'
        src.write_text((root/'Glass.java').read_text().replace('TITLE_CLASS','net.minecraft.client.gui.screens.TitleScreen' if modern else 'net.minecraft.class_442').replace('INIT_NAME','init' if modern else 'method_25426'))
        subprocess.run([sys.argv[1],'-proc:none','--release','17','-cp',sys.argv[2],'-d',tmp,str(src),str(root/'Menu.java')],check=True)
        with zipfile.ZipFile(root/('modern.jar' if modern else 'legacy.jar'),'w',8) as z:
            for p in Path(tmp).rglob('*.class'):z.write(p,p.relative_to(tmp))
            z.writestr('fabric.mod.json',json.dumps(dict(schemaVersion=1,id='milspace',version='2.0.0',name='MilVisuals Glass',environment='client',mixins=['milspace.json'])))
            z.writestr('milspace.json',json.dumps(dict(required=True,package='mil.space.mixin',compatibilityLevel='JAVA_17',client=['Glass'],injectors={'defaultRequire':1})))
