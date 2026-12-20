import os, sys, json, time, threading, subprocess, re, hashlib, uuid, traceback
from pathlib import Path
import minecraft_launcher_lib as mc
import nbtlib

ROOT = Path(os.getenv('APPDATA',str(Path.home()))) / 'MilLauncherSpace'
ROOT.mkdir(parents=True,exist_ok=True)
CONFIG = ROOT/'profile.json'
VERSIONS = ('26.2','1.21.11','1.21.4')
def read():
    try: return json.loads(CONFIG.read_text('utf8'))
    except (ValueError,OSError): return {}
def save(data):
    tmp=CONFIG.with_suffix('.tmp')
    tmp.write_text(json.dumps(data),'utf8')
    tmp.replace(CONFIG)
def offline_id(name):
    return uuid.UUID(bytes=hashlib.md5(('OfflinePlayer:'+name).encode()).digest(),version=3).hex
def last_world(folder):
    latest=(0,'')
    for f in folder.glob('saves/*/level.dat'):
        try:
            world=nbtlib.load(f)['Data']
            latest=max(latest,(int(world['LastPlayed']),str(world['LevelName'])))
        except Exception: continue
    return latest
class Api:
    def __init__(self):
        self.lock=threading.Lock()
        self.state=dict(status='Готов к запуску',pct=None)
    def profile(self):
        return read()
    def status(self):
        return dict(self.state,busy=self.lock.locked())
    def folder(self):
        os.startfile(str(ROOT))
    def configure(self,name,version,ram):
        if not self.lock.acquire(False): return False
        try:
            if not re.fullmatch('[A-Za-z0-9_]{3,16}',name) or version not in VERSIONS or ram not in [2,3,4,6,8]: return False
            save(dict(read(),name=name,version=version,ram=ram))
            return True
        finally: self.lock.release()
    def launch(self):
        if not self.lock.acquire(False): return False
        self.state=dict(status='Подготовка игры',pct=None)
        threading.Thread(target=self._run,daemon=True).start()
        return True
    def _run(self):
        try:
            data=read()
            v=data['version']
            if v not in VERSIONS: raise ValueError()
            folder=ROOT/v
            folder.mkdir(exist_ok=True)
            total=0
            def maximum(n):
                nonlocal total
                total=n
                self.state=dict(status='Подготовка файлов',pct=None)
            def progress(n):
                if total>0: self.state=dict(status='Файлы игры',pct=min(100,round(100*n/total)))
            def status(s):
                label='Установка Java' if 'java runtime' in s.lower() else 'Загрузка файлов'
                self.state=dict(status=label,pct=None)
            marker=folder/'.installed'
            if not marker.exists() or data.get('repair'):
                mc.install.install_minecraft_version(v,folder,callback=dict(setMax=maximum,setProgress=progress,setStatus=status))
                marker.touch()
            self.state=dict(status='Запуск Minecraft',pct=None)
            cmd=mc.command.get_minecraft_command(v,folder,dict(username=data['name'],uuid=offline_id(data['name']),token='0',jvmArguments=['-Xmx%dG'%data['ram']]))
            with (ROOT/'game.log').open('w') as log:
                process=subprocess.Popen(cmd,cwd=folder,stdout=log,stderr=log,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
                self.state=dict(status='Игра запущена',pct=None)
                start=int(time.time()*1000)
                code=process.wait()
            if code: raise RuntimeError('Minecraft exit '+str(code))
            stamp,world=last_world(folder)
            save(dict(data,last=start,played=v,world=world if stamp>=start-2000 else ''))
            self.state=dict(status='Игра закрыта',pct=None)
        except Exception:
            (ROOT/'error.log').write_text(traceback.format_exc(),'utf8')
            self.state=dict(status='Ошибка · см. error.log в папке лаунчера',pct=None)
        finally: self.lock.release()
if __name__=='__main__':
    import webview
    api=Api()
    window=webview.create_window('MilLauncher',str(Path(sys._MEIPASS)/'millauncher/desktop/index.html' if getattr(sys,'frozen',False) else Path(__file__).resolve().parents[1]/'desktop/index.html'),js_api=api,width=1210,height=735,min_size=(790,510),background_color='#090909')
    window.events.closing += lambda: not api.lock.locked()
    webview.start(gui='edgechromium')
