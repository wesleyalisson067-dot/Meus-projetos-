#!/bin/sh
# Monta o APK do Wild's World. Uso: ./montar.sh chave.jks senha
set -e
SDK=${ANDROID_SDK:-/home/user/android-sdk}; BT=$SDK/build-tools/35.0.0; AJ=$SDK/platforms/android-35/android.jar
cd "$(dirname "$0")"
rm -rf out assets && mkdir -p out/classes out/gen assets
# copia o jogo de ../web e troca a fonte do Google pela que vai dentro do app
cp -r ../web assets/www
find assets/www -name '*.py' -delete; rm -rf assets/www/sw.js assets/www/ashen-wild.html assets/www/__pycache__
cp -r fontes assets/www/fonts
sed -i 's#<link[^>]*fonts.googleapis.com/css[^>]*>#<link rel="stylesheet" href="fonts/pixelify.css">#; s#<link[^>]*rel="preconnect"[^>]*>##g' assets/www/index.html
! grep -q 'fonts.googleapis\|fonts.gstatic' assets/www/index.html
$BT/aapt2 compile --dir res -o out/res.zip
$BT/aapt2 link -I $AJ --manifest AndroidManifest.xml -A assets -0 mp3 -o out/base.apk --java out/gen out/res.zip
javac -nowarn -source 11 -target 11 -classpath $AJ -d out/classes $(find src out/gen -name '*.java')
$BT/d8 --release --min-api 24 --lib $AJ --output out $(find out/classes -name '*.class')
(cd out && zip -q base.apk classes.dex)
$BT/zipalign -p -f 4 out/base.apk out/alinhado.apk
$BT/apksigner sign --ks "$1" --ks-pass "pass:$2" --out out/WildsWorld.apk out/alinhado.apk
$BT/apksigner verify --verbose out/WildsWorld.apk | head -5
