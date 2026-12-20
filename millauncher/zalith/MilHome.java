package com.movtery.zalithlauncher;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.content.Intent;
import android.net.Uri;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import java.io.*;

public final class MilHome extends Activity {
    private WebView home;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        home = new WebView(this);
        home.setBackgroundColor(0xff09090a);
        setContentView(home);
        home.getSettings().setJavaScriptEnabled(true);
        home.getSettings().setDomStorageEnabled(true);
        home.getSettings().setAllowFileAccess(false);
        home.getSettings().setAllowContentAccess(false);
        home.getSettings().setBlockNetworkLoads(true);
        home.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri link = request.getUrl();
                if (request.isForMainFrame() && "mil".equals(link.getScheme())) {
                    if ("open".equals(link.getHost()) || "offline".equals(link.getHost())) {
                        startActivity(new Intent().setClassName(MilHome.this,
                            "com.movtery.zalithlauncher.ui.activities.SplashActivity")
                            .putExtra("mil.offline", "offline".equals(link.getHost())));
                    } else if ("send".equals(link.getHost())) send(link.getLastPathSegment());
                }
                return true;
            }
        });
        home.loadUrl("file:///android_asset/mil/index.html");
    }
    private void send(String name) {
        if (name == null || !name.matches("Android-[LR]\\.json|Mil-(1\\.21\\.4|1\\.21\\.11|26\\.3)\\.mrpack")) return;
        File file = new File(getCacheDir(), name);
        try (InputStream in = getAssets().open("mil/" + name);
             OutputStream out = new FileOutputStream(file)) {
            byte[] bytes = new byte[8192];
            int count;
            while ((count = in.read(bytes)) != -1) out.write(bytes, 0, count);
        } catch (IOException error) {
            Toast.makeText(this,"Не удалось подготовить файл",Toast.LENGTH_LONG).show();
            return;
        }
        boolean controls = name.endsWith(".json");
        Uri uri = FileProvider.getUriForFile(this, getPackageName()+".provider", file);
        startActivity(new Intent(Intent.ACTION_VIEW)
            .setClassName(this, "com.movtery.activity.Import"+(controls?"Controls":"Modpack")+"Activity")
            .setDataAndType(uri,controls?"application/json":"application/zip")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
    }
    @Override protected void onDestroy() {
        home.destroy();
        super.onDestroy();
    }
}
