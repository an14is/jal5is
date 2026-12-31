package io.jal5is.app;

import android.Manifest;
import android.app.DownloadManager;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Message;
import android.provider.MediaStore;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.URLUtil;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.Locale;

public class MainActivity extends Activity {
    private static final int WRITE_PERMISSION_REQUEST = 42;
    private static final int FILE_CHOOSER_REQUEST = 43;
    private static final String SITE_HOST = "jalisalkulayni-maker.github.io";
    private static final String SAVE_SCRIPT =
            "(function(){if(window.__khizanatSaveHook)return;window.__khizanatSaveHook=true;" +
            "document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest(" +
            "'a[download],a[href^=\"blob:\"],a[href^=\"data:image/\"]');" +
            "if(!a||!a.href||(!a.href.startsWith('blob:')&&!a.href.startsWith('data:image/')))return;" +
            "e.preventDefault();fetch(a.href).then(function(r){return r.blob()}).then(function(b){" +
            "if(!b.type.startsWith('image/'))throw new Error('Not an image');" +
            "var fr=new FileReader();fr.onloadend=function(){AndroidImageBridge.saveImage(fr.result,a.download||'hadith-card.png')};" +
            "fr.readAsDataURL(b)}).catch(function(){AndroidImageBridge.saveFailed()})},true)})();";

    private WebView webView;
    private boolean retriedRenderer;
    private PendingImage pendingImage;
    private ValueCallback<Uri[]> fileCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(9, 11, 14));
        getWindow().setNavigationBarColor(Color.rgb(9, 11, 14));
        getWindow().getDecorView().setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        loadStartPage();
    }

    private void createWebView() {
        webView = new WebView(this);
        if ("user".equals(BuildConfig.FLAVOR)) {
            webView.setBackgroundColor(Color.rgb(247, 249, 252));
        }
        setContentView(webView);
        configureWebView();
        try {
            // Install before navigation so the first document can use the bridge.
            configurePlayback(webView);
        } catch (RuntimeException | LinkageError error) {
            Log.w("Reader", "WebView media controls unavailable", error);
        }
    }

    // The reader keeps its WebView running while backgrounded. Calling onPause()
    // or pauseTimers() here would interrupt audio and notification commands.
    protected void configurePlayback(WebView view) {}
    protected void onPageLeaving() {}

    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        if ("user".equals(BuildConfig.FLAVOR)) settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        CookieManager.getInstance().setAcceptCookie(true);
        webView.addJavascriptInterface(new ImageBridge(), "AndroidImageBridge");
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView view, ValueCallback<Uri[]> callback, FileChooserParams params
            ) {
                if (!"admin".equals(BuildConfig.FLAVOR)) return false;
                finishFileChooser(null);
                fileCallback = callback;
                try {
                    startActivityForResult(filePickerIntent(params), FILE_CHOOSER_REQUEST);
                } catch (ActivityNotFoundException | SecurityException error) {
                    finishFileChooser(null);
                    Toast.makeText(MainActivity.this, "تعذر فتح منتقي الملفات", Toast.LENGTH_SHORT).show();
                }
                return true;
            }

            @Override
            public boolean onCreateWindow(
                    WebView view,
                    boolean isDialog,
                    boolean isUserGesture,
                    Message resultMsg
            ) {
                WebView popup = new WebView(MainActivity.this);
                popup.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView popupView, WebResourceRequest request) {
                        Uri uri = request.getUrl();
                        if (isLibraryPage(uri) && webView != null) {
                            webView.loadUrl(uri.toString());
                        } else {
                            openExternal(uri);
                        }
                        popupView.destroy();
                        return true;
                    }

                    @Override
                    public boolean onRenderProcessGone(WebView popupView, RenderProcessGoneDetail detail) {
                        popupView.destroy();
                        return true;
                    }
                });
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(popup);
                resultMsg.sendToTarget();
                return true;
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (view != webView) return true;
                Log.w("Reader", "WebView renderer exited");
                // A dead renderer cannot accept file picker results or playback commands.
                fileCallback = null;
                discardWebView();
                if (isFinishing() || isDestroyed()) return true;
                if (retriedRenderer) {
                    showWebViewRetry();
                } else {
                    retriedRenderer = true;
                    loadStartPage();
                }
                return true;
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                if (view == webView) onPageLeaving();
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (isLibraryPage(uri)) {
                    view.getSettings().setCacheMode(isOnline()
                            ? WebSettings.LOAD_DEFAULT
                            : WebSettings.LOAD_CACHE_ELSE_NETWORK);
                    return false;
                }
                openExternal(uri);
                return true;
            }

            @Override
            public void onReceivedError(
                    WebView view,
                    WebResourceRequest request,
                    WebResourceError error
            ) {
                if (view == webView && request.isForMainFrame()) {
                    showOfflinePage();
                }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (view == webView) view.evaluateJavascript(SAVE_SCRIPT, null);
            }
        });
        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
            try {
                enqueueDownload(url, userAgent, contentDisposition, mimeType);
            } catch (IllegalArgumentException | IllegalStateException | SecurityException error) {
                Toast.makeText(this, "تعذر بدء التنزيل", Toast.LENGTH_SHORT).show();
            }
        });
    }

    private static Intent filePickerIntent(WebChromeClient.FileChooserParams params) {
        Intent picker = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
        LinkedHashSet<String> types = new LinkedHashSet<>();
        for (String accept : params.getAcceptTypes()) {
            for (String token : accept.split(",")) {
                String type = token.trim().toLowerCase(Locale.ROOT);
                if (type.equals(".json") || type.equals("application/json")) {
                    // Document providers sometimes expose JSON as text or generic data.
                    types.add("application/json");
                    types.add("text/plain");
                    types.add("application/octet-stream");
                } else if (type.startsWith(".")) {
                    String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(type.substring(1));
                    if (mime != null) types.add(mime);
                } else if (type.contains("/")) {
                    types.add(type);
                }
            }
        }
        picker.setType(types.size() == 1 ? types.iterator().next() : "*/*");
        if (types.size() > 1) picker.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
        picker.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,
                params.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE);
        return picker;
    }

    private void finishFileChooser(Uri[] files) {
        ValueCallback<Uri[]> callback = fileCallback;
        fileCallback = null;
        if (callback != null) callback.onReceiveValue(files);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != FILE_CHOOSER_REQUEST || fileCallback == null) return;
        ArrayList<Uri> files = new ArrayList<>();
        if (resultCode == RESULT_OK && data != null) {
            ClipData clip = data.getClipData();
            int count = clip == null ? 1 : clip.getItemCount();
            for (int i = 0; i < count; i++) {
                Uri uri = clip == null ? data.getData() : clip.getItemAt(i).getUri();
                if (uri != null && "content".equals(uri.getScheme())) files.add(uri);
            }
        }
        finishFileChooser(files.isEmpty() ? null : files.toArray(new Uri[0]));
    }

    protected String startUrl() {
        return BuildConfig.START_URL;
    }

    protected void loadStartPage() {
        if (isFinishing() || isDestroyed()) return;
        try {
            if (webView == null) createWebView();
            webView.getSettings().setCacheMode(isOnline()
                    ? WebSettings.LOAD_DEFAULT
                    : WebSettings.LOAD_CACHE_ELSE_NETWORK);
            webView.loadUrl(startUrl());
        } catch (RuntimeException | LinkageError error) {
            Log.e("Reader", "Cannot open the start page", error);
            discardWebView();
            showWebViewRetry();
        }
    }

    // A native retry works even if Android cannot create a WebView or a page crashes repeatedly.
    private void showWebViewRetry() {
        FrameLayout screen = new FrameLayout(this);
        Button retry = new Button(this);
        retry.setText(R.string.retry_webview);
        retry.setOnClickListener(v -> {
            retriedRenderer = false;
            loadStartPage();
        });
        screen.addView(retry, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
        setContentView(screen);
    }

    private boolean isOnline() {
        try {
            ConnectivityManager manager = getSystemService(ConnectivityManager.class);
            Network network = manager == null ? null : manager.getActiveNetwork();
            NetworkCapabilities capabilities = network == null
                    ? null
                    : manager.getNetworkCapabilities(network);
            return capabilities != null
                    && capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                    && capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
        } catch (SecurityException error) {
            Log.w("Reader", "Cannot check connectivity, using cached content", error);
            return false;
        }
    }

    private void showOfflinePage() {
        String html = "<!doctype html><html lang='ar' dir='rtl'><meta charset='utf-8'>" +
                "<meta name='viewport' content='width=device-width,initial-scale=1'>" +
                "<style>body{margin:0;min-height:100vh;display:grid;place-items:center;" +
                "background:#090B0E;color:#f3f0e8;font:18px sans-serif;text-align:center}" +
                "main{padding:32px}button{border:0;border-radius:8px;padding:12px 24px;" +
                "background:#b89b68;color:#090B0E;font:inherit}</style>" +
                "<main><h1>لا يوجد اتصال بالإنترنت</h1><p>تحقق من اتصالك ثم أعد المحاولة.</p>" +
                "<button onclick='AndroidImageBridge.retry()'>إعادة المحاولة</button></main></html>";
        webView.loadDataWithBaseURL(
                "https://" + SITE_HOST + "/",
                html,
                "text/html",
                "UTF-8",
                null
        );
    }

    private static boolean isLibraryPage(Uri uri) {
        return "https".equalsIgnoreCase(uri.getScheme())
                && SITE_HOST.equalsIgnoreCase(uri.getEncodedAuthority())
                && uri.getEncodedPath() != null && uri.getEncodedPath().startsWith("/jal5is/");
    }

    private void openExternal(Uri uri) {
        if (!"https".equalsIgnoreCase(uri.getScheme()) && !"http".equalsIgnoreCase(uri.getScheme())
                && !"mailto".equalsIgnoreCase(uri.getScheme()) && !"tel".equalsIgnoreCase(uri.getScheme())) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException | SecurityException exception) {
            Toast.makeText(this, "لا يوجد تطبيق لفتح هذا الرابط", Toast.LENGTH_SHORT).show();
        }
    }

    private void enqueueDownload(String url, String userAgent, String contentDisposition, String mimeType) {
        Uri uri = Uri.parse(url);
        if (!"http".equalsIgnoreCase(uri.getScheme()) && !"https".equalsIgnoreCase(uri.getScheme())) {
            return;
        }
        DownloadManager.Request request = new DownloadManager.Request(uri);
        request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
        request.setDestinationInExternalPublicDir(
                Environment.DIRECTORY_DOWNLOADS,
                URLUtil.guessFileName(uri.toString(), contentDisposition, mimeType)
        );
        if (mimeType != null) {
            request.setMimeType(mimeType);
        }
        if (userAgent != null) {
            request.addRequestHeader("User-Agent", userAgent);
        }
        DownloadManager manager = getSystemService(DownloadManager.class);
        if (manager != null) {
            manager.enqueue(request);
        } else {
            Toast.makeText(this, "تعذر بدء التنزيل", Toast.LENGTH_SHORT).show();
        }
    }

    private void saveImage(String dataUrl, String suggestedName) {
        try {
            int comma = dataUrl.indexOf(',');
            if (comma < 0 || !dataUrl.substring(0, comma).contains(";base64")) {
                throw new IllegalArgumentException("Invalid image data");
            }
            String header = dataUrl.substring(0, comma).toLowerCase(Locale.ROOT);
            if (!header.startsWith("data:image/")) {
                throw new IllegalArgumentException("Invalid image type");
            }
            String mimeType = header.contains("image/jpeg") ? "image/jpeg"
                    : header.contains("image/webp") ? "image/webp"
                    : header.contains("image/png") ? "image/png" : null;
            if (mimeType == null) {
                throw new IllegalArgumentException("Unsupported image type");
            }
            byte[] bytes = android.util.Base64.decode(dataUrl.substring(comma + 1), android.util.Base64.DEFAULT);
            if (bytes.length == 0 || bytes.length > 15 * 1024 * 1024) {
                throw new IllegalArgumentException("Invalid image size");
            }
            String fileName = safeImageName(suggestedName, mimeType);
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q
                    && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE)
                    != PackageManager.PERMISSION_GRANTED) {
                pendingImage = new PendingImage(bytes, fileName, mimeType);
                requestPermissions(
                        new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE},
                        WRITE_PERMISSION_REQUEST
                );
                return;
            }
            persistImage(bytes, fileName, mimeType);
            runOnUiThread(() -> Toast.makeText(this, "تم حفظ الصورة في المعرض", Toast.LENGTH_SHORT).show());
        } catch (IOException | IllegalArgumentException | IllegalStateException | SecurityException exception) {
            runOnUiThread(() -> Toast.makeText(this, "تعذر حفظ الصورة", Toast.LENGTH_SHORT).show());
        }
    }

    private void persistImage(byte[] bytes, String fileName, String mimeType) throws IOException {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContentValues values = new ContentValues();
            values.put(MediaStore.Images.Media.DISPLAY_NAME, fileName);
            values.put(MediaStore.Images.Media.MIME_TYPE, mimeType);
            values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Khizanat");
            values.put(MediaStore.Images.Media.IS_PENDING, 1);
            Uri imageUri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
            if (imageUri == null) {
                throw new IOException("Could not create image entry");
            }
            try (OutputStream output = getContentResolver().openOutputStream(imageUri)) {
                if (output == null) {
                    throw new IOException("Could not open image entry");
                }
                output.write(bytes);
            } catch (IOException exception) {
                getContentResolver().delete(imageUri, null, null);
                throw exception;
            }
            ContentValues published = new ContentValues();
            published.put(MediaStore.Images.Media.IS_PENDING, 0);
            getContentResolver().update(imageUri, published, null, null);
            return;
        }

        File pictures = new File(
                Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES),
                "Khizanat"
        );
        if (!pictures.exists() && !pictures.mkdirs()) {
            throw new IOException("Could not create pictures directory");
        }
        File image = new File(pictures, fileName);
        try (FileOutputStream output = new FileOutputStream(image)) {
            output.write(bytes);
        }
        android.media.MediaScannerConnection.scanFile(
                this,
                new String[]{image.getAbsolutePath()},
                new String[]{mimeType},
                null
        );
    }

    private String safeImageName(String suggestedName, String mimeType) {
        String name = suggestedName == null ? "hadith-card" : suggestedName;
        name = name.replaceAll("[^A-Za-z0-9._-]", "_");
        if (name.isEmpty()) {
            name = "hadith-card";
        }
        String extension = mimeType.equals("image/jpeg") ? ".jpg"
                : mimeType.equals("image/webp") ? ".webp" : ".png";
        if (!name.toLowerCase(Locale.ROOT).endsWith(extension)) {
            name += extension;
        }
        return name;
    }

    @Override
    public void onRequestPermissionsResult(
            int requestCode,
            String[] permissions,
            int[] grantResults
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != WRITE_PERMISSION_REQUEST || pendingImage == null) {
            return;
        }
        PendingImage image = pendingImage;
        pendingImage = null;
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            try {
                persistImage(image.bytes, image.fileName, image.mimeType);
                Toast.makeText(this, "تم حفظ الصورة في المعرض", Toast.LENGTH_SHORT).show();
            } catch (IOException | IllegalStateException | SecurityException exception) {
                Toast.makeText(this, "تعذر حفظ الصورة", Toast.LENGTH_SHORT).show();
            }
        } else {
            Toast.makeText(this, "يلزم السماح بحفظ الصور", Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    public void onBackPressed() {
        if (fileCallback != null) {
            finishFileChooser(null);
        } else if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else if (webView != null && "admin".equals(BuildConfig.FLAVOR)) {
            // Closing a WebView activity does not fire the browser's beforeunload event.
            webView.evaluateJavascript("window.confirmAdminExit ? window.confirmAdminExit() : true",
                    result -> { if (!"false".equals(result)) finish(); });
        } else {
            super.onBackPressed();
        }
    }

    private void discardWebView() {
        if (webView == null) return;
        onPageLeaving();
        WebView old = webView;
        webView = null;
        if (old.getParent() instanceof ViewGroup parent) parent.removeView(old);
        old.destroy();
    }

    @Override
    protected void onDestroy() {
        finishFileChooser(null);
        discardWebView();
        super.onDestroy();
    }

    private final class ImageBridge {
        @JavascriptInterface
        public void saveImage(String dataUrl, String fileName) {
            MainActivity.this.saveImage(dataUrl, fileName);
        }

        @JavascriptInterface
        public void saveFailed() {
            runOnUiThread(() -> Toast.makeText(
                    MainActivity.this,
                    "تعذر حفظ الصورة",
                    Toast.LENGTH_SHORT
            ).show());
        }

        @JavascriptInterface
        public void retry() {
            runOnUiThread(MainActivity.this::loadStartPage);
        }
    }

    private static final class PendingImage {
        final byte[] bytes;
        final String fileName;
        final String mimeType;

        PendingImage(byte[] bytes, String fileName, String mimeType) {
            this.bytes = bytes;
            this.fileName = fileName;
            this.mimeType = mimeType;
        }
    }
}
