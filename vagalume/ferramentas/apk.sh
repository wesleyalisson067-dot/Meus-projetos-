# TRABALHO=pasta bash apk.sh : gera e confere o APK e o artefato/index.html. A chave nunca entra no repositório.
S=${TRABALHO:?pasta com sdk/, chave/ e artefato/}; F=$(realpath "$(dirname "$0")"); cd /home/user/Meus-projetos-; export ANDROID_HOME=$S/sdk SENHA=$(cat $S/chave/senha) CHAVE=$S/chave/vagalume.p12; B=$ANDROID_HOME/build-tools/35.0.0; A=$S/Vagalume-3D.apk
vagalume/android/build.sh $A >/dev/null 2>$S/apk.log || tail -5 $S/apk.log; $B/apksigner verify --min-sdk-version 24 --print-certs $A 2>/dev/null | grep -q 5f0df1304e9ba33a5665e94bd3642f2872550d52eaed29bd97f2644ea91fad80 && echo "assinatura certa"; $B/zipalign -c -P 16 4 $A && echo alinhado; unzip -p $A assets/jogo.html | cmp - vagalume/3d.html && echo "mesmo jogo"; $B/aapt2 dump badging $A | grep -E "^package|VIBRATE" | cut -c1-80; echo "atualizador oks: $(vagalume/android/testar.sh 2>&1 | grep -c '^ok')"
mkdir -p $S/artefato; TRABALHO=$S python3 - <<'P'
import re,os
S=os.environ['TRABALHO'];s=open('/home/user/Meus-projetos-/vagalume/3d.html').read()
meta=open('/home/user/Meus-projetos-/vagalume/ferramentas/artefato-meta.txt').read().strip()
s,n=re.subn(r'<link rel="(icon|apple-touch-icon)"[^>]*>\n?','',s);assert n==2
s=s.replace('<title>Vagalume 3D</title>','<title>Vagalume 3D</title>\n'+meta,1)
s,n=re.subn(r'if\(location\.protocol\.startsWith\("http"\)&&window\.isSecureContext\)\{',"if(!1){",s);assert n==1,n
open(S+'/artefato/index.html','w').write(s)
P
cd $F; ARTEFATO=$S/artefato/index.html timeout 60 node art.cjs
