package io.jal5is.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.ResultReceiver;
import android.util.Log;
import android.webkit.WebView;

import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.Collections;

public class ReaderActivity extends MainActivity {
    private JavaScriptReplyProxy controls;
    private final ResultReceiver commands = new ResultReceiver(new Handler(Looper.getMainLooper())) {
        @Override
        protected void onReceiveResult(int code, Bundle data) {
            if (controls != null && WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
                controls.postMessage(data.getString("command"));
            }
        }
    };

    @Override
    protected void configurePlayback(WebView view) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return;
        String origin = "https://" + Uri.parse(BuildConfig.START_URL).getAuthority();
        WebViewCompat.addWebMessageListener(view, "ReaderPlayback", Collections.singleton(origin),
                (web, message, source, mainFrame, reply) -> {
                    if (!mainFrame || web.getUrl() == null) return;
                    String path = Uri.parse(web.getUrl()).getEncodedPath();
                    if (!"/jal5is/".equals(path) && !"/jal5is/index.html".equals(path)) return;
                    String body = message.getData();
                    if (body == null || body.length() > 8192) return;
                    try {
                        String state = new JSONObject(body).optString("state");
                        if ("none".equals(state)) {
                            onPageLeaving();
                            return;
                        }
                        boolean playing = "playing".equals(state);
                        if (!playing && (!"paused".equals(state) || controls == null)) return;
                        controls = reply;
                        Intent update = new Intent(this, PlaybackService.class)
                                .putExtra("playback", body).putExtra("commands", commands);
                        if (playing && Build.VERSION.SDK_INT >= 26) startForegroundService(update);
                        else startService(update);
                    } catch (JSONException | IllegalStateException | SecurityException error) {
                        // Background-start restrictions must not stop the WebView player.
                        Log.w("Reader", "Media notification unavailable", error);
                    }
                });
    }

    @Override
    protected void onPageLeaving() {
        if (controls == null) return;
        controls = null;
        stopService(new Intent(this, PlaybackService.class));
    }

    @Override
    protected void onDestroy() {
        onPageLeaving();
        super.onDestroy();
    }
}
