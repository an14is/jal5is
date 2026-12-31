package io.jal5is.app;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;

import java.net.URI;

public final class PushActivity extends ReaderActivity {
    @Override
    protected void onCreate(Bundle savedState) {
        super.onCreate(savedState);
        try {
            ReaderMessagingService.createChannel(this);
        } catch (RuntimeException error) {
            Log.w("Reader", "Notification channel unavailable", error);
        }
        ReaderMessagingService.subscribe();
        try {
            if (Build.VERSION.SDK_INT >= 33
                    && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                    && !getPreferences(MODE_PRIVATE).getBoolean("askedNotifications", false)) {
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 44);
                getPreferences(MODE_PRIVATE).edit().putBoolean("askedNotifications", true).apply();
            }
        } catch (RuntimeException error) {
            Log.w("Reader", "Notification permission prompt unavailable", error);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (Intent.ACTION_MAIN.equals(intent.getAction())) return;
        setIntent(intent);
        loadStartPage();
    }

    // Never load third-party notification destinations in the bridge-enabled WebView.
    static boolean isReaderLink(URI target) {
        return "https".equalsIgnoreCase(target.getScheme())
                && "jalisalkulayni-maker.github.io".equalsIgnoreCase(target.getRawAuthority())
                && ("/jal5is/".equals(target.getRawPath()) || "/jal5is/index.html".equals(target.getRawPath()));
    }

    @Override
    protected String startUrl() {
        String link = getIntent().getStringExtra("url");
        if (link != null) {
            try {
                if (isReaderLink(URI.create(link))) return link;
            } catch (IllegalArgumentException ignored) {
                // Fall through to the library.
            }
        }
        return super.startUrl();
    }
}
