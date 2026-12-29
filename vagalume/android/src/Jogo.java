package br.vagalume.passeio;

import android.app.Activity;
import android.content.SharedPreferences;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;
import java.io.InputStream;
import java.net.URL;

/** Abre o jogo mais novo que houver no aparelho e procura atualização em segundo plano. */
public class Jogo extends Activity {
  private static final String DO_APK = "file:///android_asset/jogo.html";
  private WebView web;
  private File baixado;
  private boolean usandoBaixado, fechado;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28)
      getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
    web = new WebView(this);
    web.setBackgroundColor(0xFF1B2150);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setTextZoom(100);
    s.setMediaPlaybackRequiresUserGesture(false); // o som não depende de um toque
    setVolumeControlStream(AudioManager.STREAM_MUSIC); // os botões do aparelho mexem no volume do jogo
    s.setAllowFileAccess(true); // o jogo atualizado fica na pasta privada do aplicativo
    s.setAllowContentAccess(false);
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; } // não sai do jogo
      @Override public void onPageFinished(WebView v, String url) {
        if (usandoBaixado) v.evaluateJavascript("!!window.vagalume", ok -> {
          if (!"true".equals(ok) && usandoBaixado && !fechado) { baixado.delete(); abrir(); } // versão com defeito: volta para a do APK
        });
      }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    });
    setContentView(web);
    baixado = new File(getFilesDir(), "jogo.html");
    abrir();
    procurarAtualizacao();
    hideBars();
  }

  private long versaoDoApk() {
    try (InputStream in = getAssets().open("jogo.html")) { return Atualizador.versao(Atualizador.ler(in)); } catch (Exception e) { return 0; }
  }

  private void abrir() {
    usandoBaixado = Atualizador.versao(baixado) > versaoDoApk();
    web.loadUrl(usandoBaixado ? Uri.fromFile(baixado).toString() : DO_APK);
  }

  private void procurarAtualizacao() {
    SharedPreferences p = getPreferences(MODE_PRIVATE);
    new Thread(() -> {
      long atual = Math.max(versaoDoApk(), Atualizador.versao(baixado));
      for (int i = 0; i < Atualizador.ENDERECOS.length; i++) {
        try {
          String etag = Atualizador.baixar(new URL(Atualizador.ENDERECOS[i]), p.getString("etag" + i, null), atual, baixado);
          if (etag == null) continue;
          p.edit().putString("etag" + i, etag).apply();
          // se a pessoa ainda está na abertura, troca já; senão, vale na próxima vez
          runOnUiThread(() -> { if (!fechado) web.evaluateJavascript("!!(window.vagalume&&vagalume.started)", r -> { if ("false".equals(r) && !fechado) abrir(); }); });
          return;
        } catch (Exception e) { /* sem internet ou fora do ar: tenta o próximo; se nenhum responder, segue com a versão do aparelho */ }
      }
    }).start();
  }

  @SuppressWarnings("deprecation") private void hideBars() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
      | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }

  @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) hideBars(); }
  @Override protected void onPause() { web.evaluateJavascript("window.vagalume&&vagalume.pause()", null); web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); web.evaluateJavascript("window.vagalume&&vagalume.acordaSom&&vagalume.acordaSom()", null); }
  @Override protected void onDestroy() { fechado = true; web.destroy(); super.onDestroy(); }

  /** Voltar pausa o jogo; na pausa, sai do aplicativo. */
  @SuppressWarnings("deprecation") @Override public void onBackPressed() {
    web.evaluateJavascript("(function(){var v=window.vagalume;if(v&&v.back)return v.back();if(v&&v.playing){v.pause();return 1}return 0})()", r -> { if (!"1".equals(r)) finish(); });
  }
}
