package br.vagalume.passeio;

import com.sun.net.httpserver.HttpServer;
import java.io.File;
import java.net.InetSocketAddress;
import java.net.URL;
import java.nio.file.Files;

/** Testa o Atualizador num servidor local. Uso: ./testar.sh */
public class Teste {
  static byte[] corpo; static int codigo = 200; static boolean corta;
  static void ok(boolean b, String n) { if (!b) throw new AssertionError(n); System.out.println("ok - " + n); }
  static byte[] jogo(String v) { return ("<html><title>Vagalume 3D</title>\n<meta name=\"vagalume-versao\" content=\"" + v + "\">" + v + "</html>\n").getBytes(); }
  public static void main(String[] a) throws Exception {
    HttpServer s = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    s.createContext("/", x -> {
      if ("e1".equals(x.getRequestHeaders().getFirst("If-None-Match"))) { x.sendResponseHeaders(304, -1); x.close(); return; }
      x.getResponseHeaders().set("ETag", "e1");
      x.sendResponseHeaders(codigo, corpo.length + (corta ? 500 : 0)); x.getResponseBody().write(corpo); x.close(); });
    s.start();
    URL u = new URL("http://127.0.0.1:" + s.getAddress().getPort() + "/");
    File f = new File(Files.createTempDirectory("v").toFile(), "jogo.html");
    try {
      ok(Atualizador.versao(Files.readAllBytes(new File(a[0]).toPath())) > 202600000000L, "reconhece o jogo de verdade");
      corpo = jogo("202701010000");
      ok("e1".equals(Atualizador.baixar(u, null, 202612270000L, f)) && Atualizador.versao(f) == 202701010000L, "baixa a versão mais nova");
      ok(Atualizador.baixar(u, "e1", 202612270000L, f) == null, "não baixa de novo o que já tem");
      corpo = jogo("202601010000");
      ok(Atualizador.baixar(u, null, 202701010000L, f) == null && Atualizador.versao(f) == 202701010000L, "ignora versão mais antiga");
      corpo = "<html>pagina qualquer</html>".getBytes();
      ok(Atualizador.baixar(u, null, 0, f) == null && Atualizador.versao(f) == 202701010000L, "ignora página que não é o jogo");
      corpo = jogo("202801010000"); codigo = 404;
      ok(Atualizador.baixar(u, null, 0, f) == null, "ignora página fora do ar");
      codigo = 200; corta = true; boolean falhou = false;
      try { falhou = Atualizador.baixar(u, null, 0, f) == null; } catch (java.io.IOException e) { falhou = true; }
      ok(falhou && Atualizador.versao(f) == 202701010000L, "download interrompido não estraga o jogo");
      corta = false; corpo = java.util.Arrays.copyOf(corpo, corpo.length - 9);
      ok(Atualizador.baixar(u, null, 0, f) == null && Atualizador.versao(f) == 202701010000L, "ignora arquivo cortado");
    } finally { s.stop(0); }
    try { Atualizador.baixar(u, null, 0, f); ok(false, "sem internet"); } catch (java.io.IOException e) { ok(Atualizador.versao(f) == 202701010000L, "sem internet mantém a versão guardada"); }
  }
}
