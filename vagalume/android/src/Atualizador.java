package br.vagalume.passeio;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Baixa o jogo publicado. Sem classes do Android, para poder ser testado no computador. */
final class Atualizador {
  /** Primeiro o arquivo do ramo principal; se falhar, o site. */
  static final String[] ENDERECOS = {
    "https://raw.githubusercontent.com/wesleyalisson067-dot/Meus-projetos-/main/vagalume/3d.html",
    "https://wesleyalisson067-dot.github.io/Meus-projetos-/vagalume/3d.html" };
  private static final int MAXIMO = 8 << 20;
  private static final Pattern VERSAO = Pattern.compile("<meta name=\"vagalume-versao\" content=\"(\\d{12})\">");

  static byte[] ler(InputStream in) throws IOException {
    ByteArrayOutputStream o = new ByteArrayOutputStream();
    byte[] b = new byte[16384];
    for (int n; (n = in.read(b)) > 0; ) { o.write(b, 0, n); if (o.size() > MAXIMO) throw new IOException("grande demais"); }
    return o.toByteArray();
  }

  /** Versão do jogo, ou 0 se o arquivo não for um Vagalume 3D completo. */
  static long versao(byte[] d) {
    String s = new String(d, StandardCharsets.UTF_8);
    if (!s.contains("<title>Vagalume 3D</title>") || !s.trim().endsWith("</html>")) return 0;
    Matcher m = VERSAO.matcher(s);
    return m.find() ? Long.parseLong(m.group(1)) : 0;
  }

  static long versao(File f) {
    if (!f.isFile()) return 0;
    try (InputStream in = new FileInputStream(f)) { return versao(ler(in)); } catch (IOException e) { return 0; }
  }

  /** Guarda em destino se houver versão mais nova que a atual. Devolve a etiqueta do servidor, ou null se nada mudou. */
  static String baixar(URL u, String etag, long atual, File destino) throws IOException {
    HttpURLConnection c = (HttpURLConnection) u.openConnection();
    try {
      c.setInstanceFollowRedirects(false);
      c.setConnectTimeout(8000);
      c.setReadTimeout(15000);
      c.setRequestProperty("User-Agent", "Vagalume3D");
      if (etag != null) c.setRequestProperty("If-None-Match", etag);
      if (c.getResponseCode() != 200) return null;
      byte[] d;
      try (InputStream in = c.getInputStream()) { d = ler(in); }
      long esperado = c.getHeaderFieldLong("Content-Length", -1);
      if (esperado >= 0 && c.getContentEncoding() == null && esperado != d.length) throw new IOException("download incompleto");
      if (versao(d) <= atual) return null;
      File t = new File(destino.getPath() + ".novo");
      try (FileOutputStream o = new FileOutputStream(t)) { o.write(d); o.getFD().sync(); }
      if (!t.renameTo(destino)) { t.delete(); throw new IOException("não consegui guardar"); }
      String e = c.getHeaderField("ETag");
      return e == null ? "" : e;
    } finally { c.disconnect(); }
  }
}
