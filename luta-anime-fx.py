import numpy as np, subprocess, os
from PIL import Image
W,H=540,960
y,x=np.mgrid[0:H,0:W]; dx=x-W/2; dy=y-H/2
ang=np.arctan2(dy,dx); r=np.hypot(dx,dy)/np.hypot(W/2,H/2)
for i in range(6):
    rng=np.random.default_rng(i+3); bins=170
    v=rng.random(bins); idx=((ang+np.pi)/(2*np.pi)*bins).astype(int)%bins
    m=(v[idx]>0.66).astype(float)
    a=m*np.clip((r-0.38)/0.3,0,1)*0.95
    img=np.zeros((H,W,4),np.uint8); img[...,:3]=255; img[...,3]=(a*255).astype(np.uint8)
    Image.fromarray(img).resize((1080,1920),Image.LANCZOS).save(f"sl_{i}.png")
subprocess.run("ffmpeg -v error -y -framerate 12 -i sl_%d.png -c:v qtrle -pix_fmt argb sl.mov",shell=True,check=True)
# sons
def sh(c): subprocess.run(c,shell=True,check=True)
sh("""ffmpeg -v error -y -f lavfi -i "aevalsrc='0.9*sin(2*PI*(55*t+95*(1-exp(-t*16))/16))*exp(-t*6.5)':d=0.7:s=48000" -f lavfi -i "anoisesrc=d=0.7:c=white:r=48000:a=0.6,lowpass=f=2500,afade=t=out:st=0:d=0.22" -filter_complex "[0][1]amix=inputs=2:normalize=0,volume=1.6,stereotools=mlev=1" hit.wav""")
sh("""ffmpeg -v error -y -f lavfi -i "anoisesrc=d=0.6:c=pink:r=48000:a=0.9" -af "highpass=f=700,lowpass=f=7000,afade=t=in:st=0:d=0.3,afade=t=out:st=0.3:d=0.3,volume=0.5,aformat=channel_layouts=stereo" whoosh.wav""")
