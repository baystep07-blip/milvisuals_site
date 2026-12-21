import subprocess,zipfile,json,tempfile,sys
from pathlib import Path
root=Path(__file__).parent
for modern in ([True] if "--modern-only" in sys.argv else [False,True]):
    with tempfile.TemporaryDirectory() as tmp:
        src=Path(tmp)/'Glass.java'
        src.write_text((root/'Glass.java').read_text().replace('TITLE_CLASS','net.minecraft.client.gui.screens.TitleScreen' if modern else 'net.minecraft.class_442').replace('INIT_NAME','init' if modern else 'method_25426'))
        if modern: src.write_text(src.read_text().rstrip()[:-1]+(root/"render.txt").read_text()+"}")
        subprocess.run([sys.argv[1],'-proc:none','--release','17','-cp',sys.argv[2],'-d',tmp,str(src),str(root/'Menu.java'),str(root/'CanvasMenu.java')],check=True)
        if modern:
            # Supply the 26.2 client, JOML and Brigadier on the compilation classpath.
            subprocess.run([sys.argv[1],'-proc:none','-cp',sys.argv[2]+__import__('os').pathsep+sys.argv[3],'-d',tmp,str(root/'Keys.java'),str(root/'OrbitScreen.java'),str(root/'Overlay.java'),str(root/'Effects.java'),str(root/'Modules.java'),str(root/'Ui.java'),str(root/'Hooks.java'),str(root/'Geometry.java'),str(root/'Nebula.java'),str(root/'TypeFactory.java')],check=True)
        with zipfile.ZipFile(root/('modern.jar' if modern else 'legacy.jar'),'w',8) as z:
            for p in Path(tmp).rglob('*.class'):z.write(p,p.relative_to(tmp))
            if modern:
                for f in (root/'art').glob('*.png'):
                    if f.name.startswith('b') and f.name[1].isdigit() and int(f.name[1])>2:continue
                    z.write(f,'assets/milspace/textures/'+f.name)
                    if f.name.startswith(('b','logo','panel','tile','switch','hint','none')):
                        z.writestr('assets/milspace/textures/'+f.name+'.mcmeta','{"texture":{"blur":true,"clamp":true}}')
                for shader in ['nebula.vsh','nebula.fsh','sky.vsh','sky.fsh']:
                    z.write(root/shader,'assets/milspace/shaders/core/'+shader)
                assets=root.parents[2]/'assets'
                z.write(root/'manrope-medium.ttf','assets/milspace/font/manrope.ttf')
                z.write(assets/'manrope-OFL.txt','Manrope-OFL.txt')
                font={'providers':[dict(type='ttf',file='milspace:manrope.ttf',size=10,oversample=3,shift=[0,0]),dict(type='reference',id='minecraft:default')]}
                z.writestr('assets/milspace/font/manrope.json',json.dumps(font))
            z.writestr('fabric.mod.json',json.dumps(dict(schemaVersion=1,id='milspace',version='2.0.0',name='MilVisuals Glass',environment='client',mixins=['milspace.json'])))
            z.writestr('milspace.json',json.dumps(dict(required=True,package='mil.space.mixin',compatibilityLevel='JAVA_17',client=['Glass','Keys','HudHook','Clock','Hearts','ClientHook','Events','Shake','ScreenFx','Rain','Sky','Light','Fog','Aspect','Outline','Crystals','Items','Hands','Glint','TypeFactory'] if modern else ['Glass'],injectors={'defaultRequire':1})))
