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
def glass_profile(library,version):
    import requests
    from concurrent.futures import ThreadPoolExecutor
    source=(Path(sys._MEIPASS) if getattr(sys,'frozen',False) else Path(__file__).parent)/'glass'
    profile=json.loads((source/(version+'.json')).read_text())
    def fetch(lib):
        group,name,number=lib['name'].split(':')
        rel=group.replace('.','/')+'/'+name+'/'+number+'/'+name+'-'+number+'.jar'
        target=library/'libraries'/rel
        if target.exists() and hashlib.sha256(target.read_bytes()).hexdigest()==lib['sha256']: return
        response=requests.get('https://maven.fabricmc.net/'+rel,timeout=45)
        response.raise_for_status()
        if hashlib.sha256(response.content).hexdigest()!=lib['sha256']: raise ValueError(name)
        target.parent.mkdir(parents=True,exist_ok=True)
        tmp=target.with_suffix('.download')
        tmp.write_bytes(response.content)
        tmp.replace(target)
    with ThreadPoolExecutor(max_workers=5) as pool:
        list(pool.map(fetch,profile['libraries']))
    file=library/'versions'/profile['id']/(profile['id']+'.json')
    file.parent.mkdir(parents=True,exist_ok=True)
    file.write_text(json.dumps(profile),'utf8')
    mod=source/('modern.jar' if version=='26.2' else 'legacy.jar')
    return profile['id'],str(mod)

def install_menu(folder,version):
    import zipfile,shutil
    assets=Path(sys._MEIPASS) if getattr(sys,'frozen',False) else Path(__file__).parent
    target=folder/'resourcepacks'/('MilVisuals-Space-v5.zip' if version=='26.2' else 'MilVisuals-Space-v2.zip')
    if target.exists() and version!='26.2': return
    target.parent.mkdir(exist_ok=True)
    tmp=target.with_suffix('.tmp')
    if version=='26.2':
        with zipfile.ZipFile(assets/'glass'/'modern.jar') as source,zipfile.ZipFile(tmp,'w',8) as out:
            for item in source.namelist():
                if item.startswith('assets/milspace/textures/'):
                    out.writestr(item,source.read(item))
    else: shutil.copyfile(assets/'menu.zip',tmp)
    fmt={'1.21.4':46,'1.21.11':75,'26.2':88}[version]
    meta={'description':'MilVisuals · Space','pack_format':fmt}
    if fmt>=65: meta.update(min_format=[fmt,0],max_format=[fmt,255])
    with zipfile.ZipFile(tmp,'a') as z:
        z.writestr('pack.mcmeta',json.dumps(dict(pack=meta)))
    options=folder/'options.txt'
    lines=options.read_text('utf8').splitlines() if options.exists() else []
    idx=next((i for i,line in enumerate(lines) if line.startswith('resourcePacks:')),len(lines))
    if idx==len(lines): lines.append('resourcePacks:["vanilla"]')
    packs=json.loads(lines[idx].split(':',1)[1])
    packs=[p for p in packs if p not in ('file/MilVisuals-Space-v1.zip','file/MilVisuals-Space-v2.zip','file/MilVisuals-Space-v3.zip','file/MilVisuals-Space-v4.zip')]
    if 'file/'+target.name not in packs: packs.append('file/'+target.name)
    lines[idx]='resourcePacks:'+json.dumps(packs,ensure_ascii=False,separators=(',',':'))
    temp=folder/'options.mil.tmp'
    temp.write_text('\n'.join(lines)+'\n','utf8')
    tmp.replace(target)
    temp.replace(options)

def shared_directory():
    # Reuse a populated installation from v8, without moving its saves.
    key=ROOT/'shared-version'
    if key.exists():
        current=key.read_text('utf8')
        if current in VERSIONS: return ROOT/current
    current=next((v for v in VERSIONS if (ROOT/v/'.installed').exists()),VERSIONS[0])
    key.write_text(current,'utf8')
    return ROOT/current

class Api:
    def __init__(self):
        self.lock=threading.Lock()
        self.state=dict(status='Готов к запуску',pct=None)
    def minimize(self):
        window.minimize()
    def close_app(self):
        if self.lock.locked():
            window.minimize()
            return
        window.destroy()
    def _request(self,path,body=None,token=None):
        import requests
        headers={'Authorization':'Bearer '+token} if token else {}
        response=requests.request('POST' if body is not None else 'GET',
            'https://milvisuals-support.baystep07.workers.dev/api/'+path,
            json=body,headers=headers,timeout=12,allow_redirects=False)
        return response.status_code,response.json()
    def account(self,mode,name='',password=''):
        import win32crypt
        session=ROOT/'account.bin'

        try:
            if mode in ('restore','logout'):
                token=None
                if session.exists():
                    try: token=win32crypt.CryptUnprotectData(session.read_bytes(),None,None,None,1)[1].decode()
                    except Exception: session.unlink(missing_ok=True)
                if mode=='logout':
                    session.unlink(missing_ok=True)
                    if token: self._request('auth/logout',{},token)
                    return {}
                if not token: return {}
                code,data=self._request('me',token=token)
                if code==200: return {'name':data['user']['name']}
                if code==401: session.unlink(missing_ok=True)
                return {}
            if mode not in ('login','register'): return {}
            code,data=self._request('auth/'+mode,dict(name=name,password=password))
            if code not in (200,201): return {'error':data.get('error','Не удалось войти')}
            session.write_bytes(win32crypt.CryptProtectData(data['token'].encode(),'MilVisuals',None,None,None,1))
            return {'name':data['user']['name']}
        except Exception:
            return {'error':'Не удалось подключить профиль. Проверь подключение к интернету.'}
    def profile(self):
        return read()
    def status(self):
        return dict(self.state,busy=self.lock.locked())
    def folder(self,place='root',version=None):
        if place not in ('root','screenshots','saves'): return False
        v=version or read().get('version') or VERSIONS[0]
        if v not in VERSIONS: return False
        target=ROOT if place=='root' else ROOT/v/place
        target.mkdir(parents=True,exist_ok=True)
        os.startfile(str(target))
        return True
    def configure(self,name,version,ram,minimize_game=False):
        if not self.lock.acquire(False): return False
        try:
            if not re.fullmatch('[A-Za-z0-9_]{3,16}',name) or version not in VERSIONS or ram not in [2,3,4,6,8]: return False
            save(dict(read(),name=name,version=version,ram=ram,minimize_game=bool(minimize_game)))
            return True
        finally: self.lock.release()
    def launch(self):
        if not self.lock.acquire(False): return False
        self.state=dict(status='Проверка аккаунта',pct=None)
        threading.Thread(target=self._run,daemon=True).start()
        return True
    def _run(self):
        try:
            session=self.account('restore')
            if not session.get('name'):
                self.state=dict(status='Войдите в MilVisuals',pct=None,login=True,error=session.get('error'))
                return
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
                if not s.startswith('Download ') or not total: self.state=dict(status=label,pct=None)
            library=shared_directory()
            marker=library/('.ready-'+v)
            jar=library/'versions'/v/(v+'.jar')
            if (not marker.exists() and not (library==folder and (folder/'.installed').exists())) or not jar.exists() or data.get('repair'):
                mc.install.install_minecraft_version(v,library,callback=dict(setMax=maximum,setProgress=progress,setStatus=status))
                if not jar.is_file(): raise FileNotFoundError(jar)
                marker.touch()
            self.state=dict(status='Подготовка Fabric',pct=None)
            game_id,mod=glass_profile(library,v)
            install_menu(folder,v)
            self.state=dict(status='Запуск Minecraft',pct=None)
            cmd=mc.command.get_minecraft_command(game_id,library,dict(gameDirectory=str(folder),username=data['name'],uuid=offline_id(data['name']),token='0',jvmArguments=['-Dfabric.addMods='+mod,'-Xmx%dG'%data['ram']]))
            with (ROOT/'game.log').open('w') as log:
                process=subprocess.Popen(cmd,cwd=folder,stdout=log,stderr=log,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
                self.state=dict(status='Игра запущена',pct=None)
                start=int(time.time()*1000)
                if data.get('minimize_game'):
                    try:
                        import win32gui, win32process
                        def collect(hwnd, found):
                            if win32gui.IsWindowVisible(hwnd) and win32process.GetWindowThreadProcessId(hwnd)[1]==process.pid and win32gui.GetClassName(hwnd).startswith('GLFW'):
                                found.append(hwnd)
                        while process.poll() is None:
                            found=[]
                            win32gui.EnumWindows(collect, found)
                            if found:
                                window.minimize()
                                break
                            time.sleep(.4)
                    except Exception:
                        (ROOT/'window.log').write_text(traceback.format_exc(),'utf8')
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
    window=webview.create_window('MilLauncher',str(Path(sys._MEIPASS)/'millauncher/desktop/index.html' if getattr(sys,'frozen',False) else Path(__file__).resolve().parents[1]/'desktop/index.html'),js_api=api,width=1120,height=680,frameless=True,easy_drag=False,min_size=(790,510),background_color='#070810')
    def round_frame():
        from System import Action
        from System.Drawing import Region
        from System.Drawing.Drawing2D import GraphicsPath
        form=window.native
        def setup():
            form.MaximizeBox=False
            def reshape(*args):
                w,h=form.Width,form.Height
                if w<100 or h<100: return
                d=round(36*form.DeviceDpi/96) if hasattr(form,'DeviceDpi') else 36
                path=GraphicsPath()
                for x,y,start in [(0,0,180),(w-d,0,270),(w-d,h-d,0),(0,h-d,90)]:
                    path.AddArc(float(x),float(y),float(d),float(d),float(start),90.0)
                path.CloseFigure()
                form.Region=Region(path)
                path.Dispose()
            reshape()
            form.SizeChanged += reshape
        form.Invoke(Action(setup))
    window.events.shown += round_frame
    window.events.closing += lambda: not api.lock.locked()
    webview.start(gui='edgechromium',icon=str((Path(sys._MEIPASS)/'millauncher' if getattr(sys,'frozen',False) else Path(__file__).resolve().parents[1])/'desktop/mil.ico'))
