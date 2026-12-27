#!/usr/bin/env bash
# Gera o APK. Uso: ANDROID_HOME=... CHAVE=arquivo.p12 SENHA=... ./build.sh saida.apk
# A chave de assinatura não fica no repositório: sem a mesma chave, o Android não aceita atualizar por cima.
set -euo pipefail
OUT=$(realpath -m "${1:?informe o arquivo de saída}"); CHAVE=$(realpath "$CHAVE"); export SENHA; cd "$(dirname "$0")"
BT=$ANDROID_HOME/build-tools/35.0.0; JAR=$ANDROID_HOME/platforms/android-35/android.jar; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/assets" "$T/classes" "$T/dex"; cp ../3d.html "$T/assets/jogo.html"
"$BT/aapt2" compile --dir res -o "$T/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml -A "$T/assets" -o "$T/base.apk" "$T/res.zip"
javac -encoding UTF-8 -Xlint:-options -source 11 -target 11 -classpath "$JAR" -d "$T/classes" src/*.java
"$BT/d8" --release --min-api 24 --lib "$JAR" --output "$T/dex" $(find "$T/classes" -name '*.class')
(cd "$T/dex" && zip -q "$T/base.apk" classes.dex)
"$BT/zipalign" -f -P 16 4 "$T/base.apk" "$T/alinhado.apk"
"$BT/apksigner" sign --ks "$CHAVE" --ks-pass env:SENHA --out "$OUT" "$T/alinhado.apk"
rm -f "$OUT.idsig"; ls -lh "$OUT"
