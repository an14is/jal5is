package io.jal5is.app;

import android.app.Application;
import android.util.Log;

import com.google.firebase.FirebaseApp;

public final class ReaderApplication extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        // The default provider runs before Application.onCreate, outside any Activity guard.
        try {
            if (FirebaseApp.initializeApp(this) == null) {
                Log.w("Reader", "Firebase configuration unavailable");
            }
        } catch (RuntimeException | LinkageError error) {
            Log.w("Reader", "Firebase initialization failed", error);
        }
    }
}
