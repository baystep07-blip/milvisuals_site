import sys, shutil, re
from pathlib import Path
here=Path(__file__).resolve().parent
app=Path(sys.argv[1])/'ZalithLauncher'
main=app/'src/main'
def edit(path,old,new):
    text=path.read_text()
    assert old in text,old
    path.write_text(text.replace(old,new,1))
for key,value in [('launcher_name','MilLauncher'),('launcher_app_name','MilLauncher'),('launcher_short_name','Mil'),('launcher_version_name','2.9.3-mil2'),('url_home','https://milvisuals.xyz/millauncher/')]:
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
ui=main/'java/com/movtery/zalithlauncher/ui'
edit(ui/'activities/SplashActivity.kt','val forward = Intent(this, MainActivity::class.java).apply {',
    '''val offline = intent.getBooleanExtra("mil.offline", false)
        val forward = Intent(this, MainActivity::class.java).apply {
            putExtra("mil.offline", offline)''')
activity=ui/'activities/MainActivity.kt'
edit(activity,'override fun onNewIntent(intent: Intent) {','''private fun openMilAccount(request: Intent) {
        if (!request.getBooleanExtra("mil.offline", false)) return
        request.removeExtra("mil.offline")
        screenBackStackModel.mainScreen.navigateTo(
            screenKey = NormalNavKey.AccountManager(com.movtery.zalithlauncher.ui.screens.content.FirstLoginMenu.MIL_LOCAL)
        )
    }

    override fun onNewIntent(intent: Intent) {''')
edit(activity,'super.onNewIntent(intent)','super.onNewIntent(intent)\n        openMilAccount(intent)')
edit(activity,'val isImporting = handleImportIfNeeded(intent)','''val isImporting = handleImportIfNeeded(intent)
        if (savedInstanceState == null) openMilAccount(intent)''')
accounts=ui/'screens/content/AccountManageScreen.kt'
edit(accounts,'enum class FirstLoginMenu {','enum class FirstLoginMenu {\n    MIL_LOCAL,')
edit(accounts,'FirstLoginMenu.NONE -> {}','''FirstLoginMenu.MIL_LOCAL -> {
                actions.onIntent(AccountManageIntent.UpdateLocalLoginOp(LocalLoginOperation.Edit))
            }
            FirstLoginMenu.NONE -> {}''')

for asset in ['cosmic-sky.webp','manrope.ttf','manrope-OFL.txt']:
    shutil.copy(here/asset,assets)
shutil.copy(here/'cosmic-sky.webp',main/'res/drawable-nodpi/mil_orbit.webp')
for screen in ['EmptyLoadingScreen.kt','splash/WelcomeScreen.kt']:
    edit(ui/'screens'/screen,'R.drawable.img_launcher','R.drawable.mil_icon')
edit(ui/'screens/EmptyLoadingScreen.kt','        Column(','''        Image(
            painter = painterResource(R.drawable.mil_orbit),
            contentDescription = null,
            contentScale = androidx.compose.ui.layout.ContentScale.Crop,
            modifier = Modifier.fillMaxSize()
        )
        Column(''')
edit(ui/'screens/EmptyLoadingScreen.kt','Modifier.size(58.dp)','Modifier.size(84.dp)')
settings=ui.parent/'setting/LauncherSettings.kt'
edit(settings,'''if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) ColorThemeType.DYNAMIC
        else ColorThemeType.EMBERMIRE''','ColorThemeType.CUSTOM')
edit(settings,'Color.Blue.toArgb()','Color(0xFF9982FF).toArgb()')
edit(settings,'DarkMode.FollowSystem','DarkMode.Enable')
