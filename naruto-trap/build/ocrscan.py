import json, subprocess, numpy as np, sys
from rapidocr_onnxruntime import RapidOCR
from concurrent.futures import ThreadPoolExecutor
CAT=json.load(open("cat/shots.json"))
CROP={"A":"crop=854:382:0:49","B":"crop=854:382:0:49","C":"crop=1280:574:0:88"}
ocr=RapidOCR()
def frames(k,i):
    a,b=CAT[k]["shots"][i]; out=[]
    for f in (0.15,0.5,0.85):
        t=a+(b-a)*f
        raw=subprocess.run(["ffmpeg","-v","error","-ss",f"{t:.3f}","-i",CAT[k]["file"],"-map","0:v:0","-frames:v","1","-vf",CROP[k]+",scale=960:430","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,stdin=subprocess.DEVNULL).stdout
        if len(raw)==960*430*3: out.append(np.frombuffer(raw,np.uint8).reshape(430,960,3))
    return k,i,out
jobs=[(k,i) for k in CAT for i in range(len(CAT[k]["shots"]))]
res={}
with ThreadPoolExecutor(4) as ex:
    for k,i,fr in ex.map(lambda j: frames(*j), jobs):
        txt=[]; lum=[]
        for im in fr:
            lum.append(float(im.mean()))
            r,_=ocr(im[:,:,::-1])
            for box,t,c in (r or []):
                if float(c)>0.6 and len(t.strip())>=2: txt.append(t)
        res[f"{k}{i}"]={"text":txt,"lum":lum}
json.dump(res,open("cat/ocr.json","w"),ensure_ascii=False)
bad=[s for s,v in res.items() if v["text"]]
print(len(bad),"with text")
print(" ".join(bad))
