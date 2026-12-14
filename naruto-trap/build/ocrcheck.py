import subprocess, numpy as np, re, json, sys
from rapidocr_onnxruntime import RapidOCR
ocr=RapidOCR(); CJK=re.compile(r"^[　-鿿＀-￯\s]+$")
raw=subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-vf","fps=4,scale=640:286","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True).stdout
n=len(raw)//(640*286*3); hits=[]
for j in range(n):
    im=np.frombuffer(raw[j*640*286*3:(j+1)*640*286*3],np.uint8).reshape(286,640,3)
    r,_=ocr(im[:,:,::-1])
    t=[x[1] for x in (r or []) if float(x[2])>0.6 and len(x[1].strip())>=2 and not CJK.match(x[1])]
    if t: hits.append((j/4,t))
print(n,"frames checked;",len(hits),"with text")
p=json.load(open("plan2.json"))
for t,txt in hits:
    seg=[x["src"]+str(x["shot"]) for x in p if x["t"]<=t<x["t"]+x["d"]+0.01]
    print(t,txt,seg)
