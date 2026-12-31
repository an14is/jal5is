package io.jal5is.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.util.Log;

import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.net.URI;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

public final class ReaderMessagingService extends FirebaseMessagingService {
    private static final String CHANNEL = "library_updates";
    // Separate both notifications and their tap intents, even for same-millisecond deliveries.
    private static final AtomicInteger NEXT_ID = new AtomicInteger((int) System.currentTimeMillis());

    static void subscribe() {
        try {
            FirebaseMessaging.getInstance().subscribeToTopic("all_users")
                    .addOnFailureListener(error -> Log.w("Reader", "Topic registration failed", error));
        } catch (RuntimeException | LinkageError error) {
            // Firebase can fail synchronously before it returns a Task.
            Log.w("Reader", "Topic registration unavailable", error);
        }
    }

    @Override
    public void onNewToken(String token) {
        subscribe();
    }

    static void createChannel(Context context) {
        if (Build.VERSION.SDK_INT >= 26) {
            context.getSystemService(NotificationManager.class).createNotificationChannel(
                    new NotificationChannel(CHANNEL, "أخبار المكتبة", NotificationManager.IMPORTANCE_DEFAULT));
        }
    }

    private Intent destination(String link) {
        Intent open = new Intent(this, PushActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (link == null || link.isEmpty()) return open;
        try {
            URI target = URI.create(link);
            if (PushActivity.isReaderLink(target)) return open.putExtra("url", link);
            if ("https".equalsIgnoreCase(target.getScheme()) && target.getHost() != null
                    && target.getUserInfo() == null) {
                return new Intent(Intent.ACTION_VIEW, Uri.parse(link));
            }
        } catch (IllegalArgumentException ignored) {
            // Malformed or unsafe links simply open the library.
        }
        return open;
    }

    @Override
    public void onMessageReceived(RemoteMessage message) {
        try {
            postNotification(message);
        } catch (RuntimeException error) {
            Log.w("Reader", "Could not post library notification", error);
        }
    }

    private void postNotification(RemoteMessage message) {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
        Map<String, String> data = message.getData();
        String title = data.get("title");
        String body = data.get("body");
        if (message.getNotification() != null) {
            if (title == null) title = message.getNotification().getTitle();
            if (body == null) body = message.getNotification().getBody();
        }
        if (body == null || body.trim().isEmpty()) return;
        createChannel(this);
        int id = NEXT_ID.getAndIncrement();
        PendingIntent tap = PendingIntent.getActivity(this, id, destination(data.get("url")),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder notification = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        getSystemService(NotificationManager.class).notify(CHANNEL, id, notification
                .setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(title == null ? getString(R.string.app_name) : title)
                .setContentText(body).setStyle(new Notification.BigTextStyle().bigText(body))
                .setContentIntent(tap).setAutoCancel(true).build());
    }
}
