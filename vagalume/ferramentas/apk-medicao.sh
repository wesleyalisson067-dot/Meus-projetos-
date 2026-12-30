# TRABALHO=pasta bash apk-medicao.sh : APK de teste com a medição de desempenho. Instala ao lado do jogo (outro pacote) e não se atualiza sozinho.
set -euo pipefail
S=${TRABALHO:?pasta com sdk/ e chave/}; V=$(cd "$(dirname "$0")/.." && pwd); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
(cd $V/3d-src && MEDIR=1 SAIDA=$S/medicao.html node build.mjs)
cp -r $V/android $T/android; cp $S/medicao.html $T/3d.html
sed -i 's/package="br.vagalume.passeio"/package="br.vagalume.teste"/; s/android:label="Vagalume 3D"/android:label="Vagalume Teste"/; s/android:name="\.Jogo"/android:name="br.vagalume.passeio.Jogo"/' $T/android/AndroidManifest.xml
sed -i 's/^    procurarAtualizacao();$/    \/\/ o teste não se atualiza/' $T/android/src/Jogo.java
export ANDROID_HOME=$S/sdk SENHA=$(cat $S/chave/senha) CHAVE=$S/chave/vagalume.p12; A=$S/Vagalume-Teste.apk
bash $T/android/build.sh $A >/dev/null 2>$S/apk-medicao.log || { tail -5 $S/apk-medicao.log; exit 1; }
B=$ANDROID_HOME/build-tools/35.0.0; $B/apksigner verify --min-sdk-version 24 $A && echo "assinado"; $B/zipalign -c -P 16 4 $A && echo alinhado; unzip -p $A assets/jogo.html | cmp - $S/medicao.html && echo "tem a medição"; $B/aapt2 dump badging $A | grep -E "^package|application-label:|launchable" | cut -c1-90
