package io.jal5is.app;

import android.Manifest;
import android.app.Application;
import android.app.Notification;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.net.ConnectivityManager;
import android.os.ResultReceiver;
import android.service.notification.StatusBarNotification;
import android.view.ViewGroup;
import android.webkit.WebSettings;
import android.webkit.WebView;

import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.RemoteMessage;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = {31, 35}, application = Application.class)
public class ReaderStartupTest {
    public static class BrokenMediaActivity extends ReaderActivity {
        @Override
        protected void configurePlayback(WebView view) {
            throw new UnsupportedOperationException("WebView provider rejected the bridge");
        }
    }

    private static WebView reader(MainActivity activity) {
        ViewGroup content = activity.findViewById(android.R.id.content);
        return (WebView) content.getChildAt(0);
    }

    @Test
    public void unavailableMediaBridgeDoesNotBlockFirstNavigation() {
        try (var controller = Robolectric.buildActivity(BrokenMediaActivity.class).setup()) {
            WebView view = reader(controller.get());
            assertEquals(BuildConfig.START_URL, shadowOf(view).getLastLoadedUrl());
            assertFalse(view.getSettings().getMediaPlaybackRequiresUserGesture());
        }
    }

    @Test
    public void coldStartWithoutDefaultFirebaseAppStillLoadsReader() {
        // The plain Application above deliberately skips Firebase initialization.
        Application app = RuntimeEnvironment.getApplication();
        shadowOf(app.getSystemService(ConnectivityManager.class)).setActiveNetworkInfo(null);
        try (var controller = Robolectric.buildActivity(PushActivity.class).setup()) {
            WebView view = reader(controller.get());
            assertEquals(BuildConfig.START_URL, shadowOf(view).getLastLoadedUrl());
            assertEquals(WebSettings.LOAD_CACHE_ELSE_NETWORK, view.getSettings().getCacheMode());
            assertNull(shadowOf(app).getNextStartedService());
        }
    }

    @Test
    public void rendererLossReplacesTheViewAndBoundsAutomaticRetries() {
        try (var controller = Robolectric.buildActivity(ReaderActivity.class).setup()) {
            ReaderActivity activity = controller.get();
            WebView first = reader(activity);
            assertTrue(shadowOf(first).getWebViewClient().onRenderProcessGone(first, null));
            assertNull(first.getParent());
            WebView next = reader(activity);
            assertNotSame(first, next);
            assertEquals(BuildConfig.START_URL, shadowOf(next).getLastLoadedUrl());
            assertTrue(shadowOf(next).getWebViewClient().onRenderProcessGone(next, null));
            assertNull(next.getParent());
            ViewGroup content = activity.findViewById(android.R.id.content);
            assertFalse(content.getChildAt(0) instanceof WebView);
        }
    }

    @Test
    public void playbackPromotesWithMediaControlsWithoutRequestingPushPermission() {
        var controller = Robolectric.buildService(PlaybackService.class).create();
        PlaybackService service = controller.get();
        try {
            Intent play = new Intent().putExtra("commands", new ResultReceiver(null))
                    .putExtra("playback", "{\"state\":\"playing\",\"title\":\"الصوتيات\"}");
            service.onStartCommand(play, 0, 1);
            assertEquals(ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK, service.getForegroundServiceType());
            Notification notification = shadowOf(service).getLastForegroundNotification();
            assertNotNull(notification.extras.get(Notification.EXTRA_MEDIA_SESSION));
            assertEquals(2, notification.actions.length);
        } finally {
            controller.destroy();
        }
    }

    @Test
    @Config(application = ReaderApplication.class)
    public void successivePushesKeepDistinctNotificationsAndTapIntents() {
        // A push can start the process before any Activity has been opened.
        FirebaseApp firebase = FirebaseApp.getInstance();
        shadowOf(RuntimeEnvironment.getApplication()).grantPermissions(Manifest.permission.POST_NOTIFICATIONS);
        var controller = Robolectric.buildService(ReaderMessagingService.class).create();
        ReaderMessagingService service = controller.get();
        try {
            RemoteMessage message = new RemoteMessage.Builder("reader").addData("body", "خبر").build();
            service.onMessageReceived(message);
            service.onMessageReceived(message);
            StatusBarNotification[] posts = service.getSystemService(NotificationManager.class).getActiveNotifications();
            assertEquals(2, posts.length);
            assertNotEquals(posts[0].getId(), posts[1].getId());
            assertNotEquals(posts[0].getNotification().contentIntent, posts[1].getNotification().contentIntent);
        } finally {
            controller.destroy();
            firebase.delete();
        }
    }
}
