"""Sample every shot at 4 fps; record clean (text-free, not blank) sub-intervals."""
import json, subprocess, numpy as np, re
from rapidocr_onnxruntime import RapidOCR
from concurrent.futures import ThreadPoolExecutor
CAT=json.load(open("cat/shots.json"))
CROP={"A":"crop=854:382:0:49","B":"crop=854:382:0:49","C":"crop=1280:574:0:88"}
ocr=RapidOCR()
CJK=re.compile(r"^[　-鿿＀-￯\s]+$")
STEP=0.25
def scan(job):
    k,i=job; a,b=CAT[k]["shots"][i]
    n=max(2,int((b-a)/STEP)+1)
    raw=subprocess.run(["ffmpeg","-v","error","-ss",f"{a:.3f}","-t",f"{b-a:.3f}","-i",CAT[k]["file"],"-map","0:v:0","-vf",f"{CROP[k]},fps={1/STEP},scale=640:286","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,stdin=subprocess.DEVNULL).stdout
    fs=len(raw)//(640*286*3)
    samples=[]
    for j in range(fs):
        im=np.frombuffer(raw[j*640*286*3:(j+1)*640*286*3],np.uint8).reshape(286,640,3)
        r,_=ocr(im[:,:,::-1])
        txt=[t for box,t,c in (r or []) if float(c)>0.6 and len(t.strip())>=2 and not CJK.match(t)]
        samples.append({"t":a+j*STEP,"text":bool(txt),"lum":float(im.mean())})
    return f"{k}{i}",samples
jobs=[(k,i) for k in CAT for i in range(len(CAT[k]["shots"]))]
with ThreadPoolExecutor(4) as ex: res=dict(ex.map(scan,jobs))
json.dump(res,open("cat/ocrfine.json","w"))
print("done",sum(len(v) for v in res.values()))
