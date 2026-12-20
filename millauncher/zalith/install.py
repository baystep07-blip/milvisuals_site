import sys, shutil, re
from pathlib import Path
here=Path(__file__).resolve().parent
app=Path(sys.argv[1])/'ZalithLauncher'
main=app/'src/main'
def edit(path,old,new):
    text=path.read_text()
    assert old in text,old
    path.write_text(text.replace(old,new,1))
for key,value in [('launcher_name','MilLauncher'),('launcher_app_name','MilLauncher'),('launcher_short_name','Mil'),('launcher_version_name','2.9.3-mil1'),('url_home','https://milvisuals.xyz/millauncher/')]:
    p=app/'gradle.properties'
    p.write_text(re.sub('^'+key+'=.*$',key+'='+value,p.read_text(),flags=re.M))
build=app/'build.gradle.kts'
edit(build,'applicationId = zalithPackageName','applicationId = "xyz.milvisuals.milgame"')
edit(build,'signingConfig = signingConfigs.getByName("debugBuild")','signingConfig = signingConfigs.getByName("debug")')
manifest=main/'AndroidManifest.xml'
edit(manifest,'<intent-filter>', '''</activity>
        <activity android:name="com.movtery.zalithlauncher.MilHome"
            android:exported="true" android:theme="@android:style/Theme.Material.NoActionBar"
            android:screenOrientation="portrait">
            <intent-filter>''')
for icon in ['ic_launcher_round','ic_launcher']:
    edit(manifest,'@mipmap/'+icon,'@drawable/mil_icon')
(main/'res/drawable-nodpi').mkdir(exist_ok=True)
shutil.copy(here.parent/'app/icon.png',main/'res/drawable-nodpi/mil_icon.png')
shutil.copy(here/'MilHome.java',main/'java/com/movtery/zalithlauncher/')
assets=main/'assets/mil'
assets.mkdir(parents=True,exist_ok=True)
shutil.copy(here/'index.html',assets)
for f in ['mark.svg','Android-L.json','Android-R.json','Mil-1.21.4.mrpack','Mil-1.21.11.mrpack','Mil-26.3.mrpack']:
    shutil.copy(here.parent/'app'/f,assets)
