package com.agrotrack.farm;
import android.app.Activity;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.print.*;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.*;

public class MainActivity extends Activity {
  private static final String HOST = "appassets.androidplatform.net";
  private static final int SAVE = 1, PICK = 2;
  private WebView web;
  private byte[] pending;
  private ValueCallback<Uri[]> picker;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    web.setBackgroundColor(Color.WHITE);
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(true); // chosen files arrive as content links
    s.setTextZoom(100);
    web.addJavascriptInterface(new Bridge(this), "Native");
    web.setWebViewClient(new WebViewClient() {
      // Serve the bundled files from a secure origin. The app has no internet permission.
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (!HOST.equals(u.getHost())) return null;
        String p = u.getPath();
        String m = p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "application/javascript" : p.endsWith(".css") ? "text/css"
            : p.endsWith(".wasm") ? "application/wasm" : p.endsWith(".woff2") ? "font/woff2" : p.endsWith(".svg") ? "image/svg+xml" : "application/octet-stream";
        boolean text = m.startsWith("text/") || m.endsWith("javascript");
        try { return new WebResourceResponse(m, text ? "utf-8" : null, getAssets().open("www" + p)); }
        catch (IOException e) {
          return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
        }
      }
      public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if ("tel".equals(u.getScheme())) { try { startActivity(new Intent(Intent.ACTION_DIAL, u)); } catch (ActivityNotFoundException e) { } }
        return !HOST.equals(u.getHost());
      }
      // API 26+: overrides the platform method when the page process dies; restart rather than show a blank screen.
      public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (picker != null) picker.onReceiveValue(null);
        picker = cb;
        try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), PICK); }
        catch (ActivityNotFoundException e) { picker = null; return false; }
        return true;
      }
    });
    web.loadUrl("https://" + HOST + "/index.html");
  }

  void saveAs(String name, byte[] data) {
    pending = data;
    try {
      startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
          .setType(ShareProvider.mime(name)).putExtra(Intent.EXTRA_TITLE, name), SAVE);
    } catch (ActivityNotFoundException e) { js("App.onSaved(false)"); }
  }
  @Override protected void onActivityResult(int req, int res, Intent d) {
    Uri u = res == RESULT_OK && d != null ? d.getData() : null;
    if (req == PICK && picker != null) { picker.onReceiveValue(u == null ? null : new Uri[]{u}); picker = null; }
    if (req == SAVE) {
      boolean ok = false;
      if (u != null && pending != null) {
        try { OutputStream o = getContentResolver().openOutputStream(u, "w"); try { o.write(pending); ok = true; } finally { o.close(); } }
        catch (Exception e) { Toast.makeText(this, "Could not save the file", Toast.LENGTH_LONG).show(); }
      }
      pending = null;
      js("App.onSaved(" + ok + ")");
    }
  }

  void print(final String name, final byte[] data) {
    ((PrintManager) getSystemService(PRINT_SERVICE)).print(name, new PrintDocumentAdapter() {
      @Override public void onLayout(PrintAttributes a, PrintAttributes n, CancellationSignal c, LayoutResultCallback cb, Bundle x) {
        if (c.isCanceled()) cb.onLayoutCancelled();
        else cb.onLayoutFinished(new PrintDocumentInfo.Builder(name).setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).build(), false);
      }
      @Override public void onWrite(PageRange[] p, ParcelFileDescriptor fd, CancellationSignal c, WriteResultCallback cb) {
        try { FileOutputStream o = new FileOutputStream(fd.getFileDescriptor()); o.write(data); o.flush(); cb.onWriteFinished(new PageRange[]{PageRange.ALL_PAGES}); }
        catch (IOException e) { cb.onWriteFailed(e.getMessage()); }
      }
    }, null);
  }

  private void js(String code) { web.evaluateJavascript(code, null); }
  @Override public void onBackPressed() {
    web.evaluateJavascript("window.App&&App.back()", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
    });
  }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
