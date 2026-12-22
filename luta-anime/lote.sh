cd /tmp/claude-0/s/365565264877/scratchpad/luta; mkdir -p v
seq 0 62 989 | xargs -P 3 -I{} sh -c 'a={}; b=$((a+62)); ../py filme.py render $a $b v/p$(printf %04d $a).mp4'
echo FIM
