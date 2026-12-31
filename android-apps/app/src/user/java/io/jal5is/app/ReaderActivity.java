package io.jal5is.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.ResultReceiver;
import android.util.Log;
import android.webkit.WebView;

import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebMessageCompat;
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
            if (controls == null || data == null) return;
            try {
                if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
                    controls.postMessage(data.getString("command"));
                }
            } catch (RuntimeException | LinkageError error) {
                Log.w("Reader", "Playback command unavailable", error);
                onPageLeaving();
            }
        }
    };

    @Override
    protected void configurePlayback(WebView view) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return;
        String origin = "https://" + Uri.parse(BuildConfig.START_URL).getAuthority();
        WebViewCompat.addWebMessageListener(view, "ReaderPlayback", Collections.singleton(origin),
                (web, message, source, mainFrame, reply) -> {
                    try {
                        if (!mainFrame || message.getType() != WebMessageCompat.TYPE_STRING) return;
                        String url = web.getUrl();
                        if (url == null) return;
                        String path = Uri.parse(url).getEncodedPath();
                        if (!"/jal5is/".equals(path) && !"/jal5is/index.html".equals(path)) return;
                        String body = message.getData();
                        if (body == null || body.length() > 8192) return;
                        String state = new JSONObject(body).optString("state");
                        if ("none".equals(state)) {
                            onPageLeaving();
                            return;
                        }
                        boolean playing = "playing".equals(state);
                        if (!playing && (!"paused".equals(state) || controls == null)) return;
                        Intent update = new Intent(this, PlaybackService.class)
                                .putExtra("playback", body).putExtra("commands", commands);
                        // Start from the visible player or update its existing service. An
                        // unconditional foreground start can kill the app if setup fails
                        // before the service can publish a valid media notification.
                        startService(update);
                        controls = reply;
                    } catch (JSONException | RuntimeException | LinkageError error) {
                        // Background-start restrictions must not stop the WebView player.
                        Log.w("Reader", "Media notification unavailable", error);
                    }
                });
    }

    @Override
    protected void onPageLeaving() {
        if (controls == null) return;
        controls = null;
        try {
            stopService(new Intent(this, PlaybackService.class));
        } catch (RuntimeException error) {
            Log.w("Reader", "Could not stop playback controls", error);
        }
    }
}
