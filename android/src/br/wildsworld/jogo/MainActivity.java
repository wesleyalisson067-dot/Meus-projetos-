package br.wildsworld.jogo;

import android.app.Activity;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.Toast;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** Mostra o jogo, que vai inteiro dentro do app (assets/www) e funciona sem internet. */
public class MainActivity extends Activity {
    // endereço interno: o jogo é servido dos arquivos do app, como se fosse um site
    private static final String BASE = "https://appassets.androidplatform.net/";
    private WebView web;
    private long ultimoVoltar;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0C1410);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);              // os saves ficam guardados no aparelho
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setTextZoom(100);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                String url = r.getUrl().toString();
                if (!url.startsWith(BASE)) return null;
                String path = r.getUrl().getPath().substring(1);
                if (path.isEmpty()) path = "index.html";
                try {
                    InputStream in = getAssets().open("www/" + path);
                    Map<String, String> h = new HashMap<>();
                    h.put("Access-Control-Allow-Origin", "*");
                    return new WebResourceResponse(mime(path), null, 200, "OK", h, in);
                } catch (Exception e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Nao encontrado", new HashMap<String, String>(), null);
                }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !r.getUrl().toString().startsWith(BASE);
            }
        });
        // margem para a câmera furada/entalhe não cobrir os botões
        final android.widget.FrameLayout raiz = new android.widget.FrameLayout(this);
        raiz.setBackgroundColor(0xFF0C1410);
        raiz.addView(web);
        if (android.os.Build.VERSION.SDK_INT >= 28) raiz.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public android.view.WindowInsets onApplyWindowInsets(View v, android.view.WindowInsets in) {
                android.view.DisplayCutout c = in.getDisplayCutout();
                if (c == null) v.setPadding(0, 0, 0, 0);
                else v.setPadding(c.getSafeInsetLeft(), c.getSafeInsetTop(), c.getSafeInsetRight(), c.getSafeInsetBottom());
                return in;
            }
        });
        setContentView(raiz);
        web.loadUrl(BASE + "index.html");
    }

    private static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json") || p.endsWith(".webmanifest")) return "application/json";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg")) return "image/jpeg";
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    // tela cheia, escondendo as barras do Android
    @Override public void onWindowFocusChanged(boolean foco) {
        super.onWindowFocusChanged(foco);
        if (foco) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    // botão voltar: fecha painel/pausa (como o Esc); apertar duas vezes seguidas sai do jogo
    private void voltar() {
        long agora = System.currentTimeMillis();
        if (agora - ultimoVoltar < 1500) { finish(); return; }
        ultimoVoltar = agora;
        web.evaluateJavascript("['keydown','keyup'].forEach(function(t){window.dispatchEvent(new KeyboardEvent(t,{key:'Escape',code:'Escape',bubbles:true}))})", null);
        Toast.makeText(this, "Aperte voltar de novo para sair", Toast.LENGTH_SHORT).show();
    }
    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        if (e.getKeyCode() == KeyEvent.KEYCODE_BACK) { if (e.getAction() == KeyEvent.ACTION_UP) voltar(); return true; }
        return super.dispatchKeyEvent(e);
    }
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { voltar(); }

    @Override protected void onPause() { super.onPause(); web.onPause(); web.pauseTimers(); }
    @Override protected void onResume() { super.onResume(); web.resumeTimers(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
