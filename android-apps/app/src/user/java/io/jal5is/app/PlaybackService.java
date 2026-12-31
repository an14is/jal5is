package io.jal5is.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.drawable.Icon;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.ResultReceiver;
import android.util.Log;

import org.json.JSONException;
import org.json.JSONObject;

/** WebView owns playback and audio focus. This service exposes its controls to Android. */
public final class PlaybackService extends Service {
    private static final String CHANNEL = "reader_playback";
    private static final int ID = 1001;
    private static final int FLAGS = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable expire = this::stopSelf;
    private MediaSession session;
    private ResultReceiver commands;

    private void createSession() {
        if (Build.VERSION.SDK_INT >= 26) {
            getSystemService(NotificationManager.class).createNotificationChannel(
                    new NotificationChannel(CHANNEL, "الصوتيات", NotificationManager.IMPORTANCE_LOW));
        }
        session = new MediaSession(this, CHANNEL);
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { send("play"); }
            @Override public void onPause() { send("pause"); }
            @Override public void onStop() { send("stop"); }
            @Override public void onSeekTo(long ms) {
                deliver("{\"action\":\"seekto\",\"seekTime\":" + ms / 1000.0 + "}");
            }
        });
    }

    private void send(String action) {
        deliver("{\"action\":\"" + action + "\"}");
    }

    private void deliver(String command) {
        if (commands == null) return;
        Bundle data = new Bundle();
        data.putString("command", command);
        commands.send(0, data);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) return START_NOT_STICKY;
        String action = intent.getAction();
        if (action != null) {
            if (commands == null) stopSelf();
            else if (action.equals("play") || action.equals("pause") || action.equals("stop")) send(action);
            return START_NOT_STICKY;
        }

        try {
            commands = intent.getParcelableExtra("commands");
            String playback = intent.getStringExtra("playback");
            if (commands == null || playback == null) {
                stopSelf(startId);
                return START_NOT_STICKY;
            }
            JSONObject track = new JSONObject(playback);
            if (session == null) createSession();
            update(track);
        } catch (JSONException | RuntimeException error) {
            // Includes SecurityException and foreground-start restrictions on Android 12+.
            Log.w("Reader", "Media controls unavailable", error);
            stopSelf(startId);
        }
        return START_NOT_STICKY;
    }

    private void update(JSONObject track) {
        boolean playing = "playing".equals(track.optString("state"));
        String title = track.optString("title");
        String artist = track.optString("artist");
        long duration = Math.round(track.optDouble("duration", 0) * 1000);
        long position = Math.round(track.optDouble("position", 0) * 1000);
        session.setMetadata(new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, title)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, artist)
                .putLong(MediaMetadata.METADATA_KEY_DURATION, duration).build());
        session.setPlaybackState(new PlaybackState.Builder()
                .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE
                        | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_STOP
                        | (duration > 0 ? PlaybackState.ACTION_SEEK_TO : 0))
                .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                        position, playing ? (float) track.optDouble("rate", 1) : 0).build());
        session.setActive(true);

        Intent open = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent tap = open == null ? null : PendingIntent.getActivity(this, 0,
                open.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP), FLAGS);
        session.setSessionActivity(tap);
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        Notification notification = builder.setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(title).setContentText(artist).setContentIntent(tap)
                .setOnlyAlertOnce(true).setOngoing(playing).setShowWhen(false)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken())
                        .setShowActionsInCompactView(0, 1))
                .addAction(playing ? button("pause", "إيقاف مؤقت", android.R.drawable.ic_media_pause)
                        : button("play", "تشغيل", android.R.drawable.ic_media_play))
                .addAction(button("stop", "إيقاف", android.R.drawable.ic_menu_close_clear_cancel))
                .build();

        handler.removeCallbacks(expire);
        if (!playing) {
            stopForeground(STOP_FOREGROUND_DETACH);
            getSystemService(NotificationManager.class).notify(ID, notification);
            handler.postDelayed(expire, 60_000);
        } else if (Build.VERSION.SDK_INT >= 29) {
            startForeground(ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(ID, notification);
        }
    }

    private Notification.Action button(String action, String label, int icon) {
        Intent intent = new Intent(this, PlaybackService.class).setAction(action);
        return new Notification.Action.Builder(Icon.createWithResource(this, icon), label,
                PendingIntent.getService(this, 0, intent, FLAGS)).build();
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(expire);
        commands = null;
        try {
            if (session != null) session.release();
        } catch (RuntimeException error) {
            Log.w("Reader", "Could not release media session", error);
        }
        try {
            getSystemService(NotificationManager.class).cancel(ID);
        } catch (RuntimeException error) {
            Log.w("Reader", "Could not clear media notification", error);
        }
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}
