import subprocess, os
F="/root/.claude/uploads/39acaf6e-9d03-564f-9c21-644898f9465b/411a6466-1000062591.mp4"
OUT="/home/user/Meus-projetos-/luta-anime-v3.mp4"
def run(a): subprocess.run(a,check=True)
def atempo(s):
    f=[]
    while s<0.5: f.append("atempo=0.5"); s/=0.5
    f.append(f"atempo={s:.4f}"); return ",".join(f)
S=[ # a,b,speed,opts
 (0.0,4.2,1,dict(push=0.07)),
 (4.2,10.9,1,{}),
 (10.9,11.03,1,dict(negate=1,shake=40,hit=1)),
 (11.03,12.7,0.5,dict(lines=1,shake=30)),
 (12.75,14.6,1,dict(trail=1,lines=1,shake=22,flash=1,hit=1)),
 (12.75,14.2,0.45,dict(zoom=(1.55,0.5,0.62),trail=1,flash=1,whoosh=1)),
 (14.6,16.0,0.4,dict(trail=1,lines=1,shake=26,flash=1,hit=1)),
 (16.0,19.9,1,{}),
 (19.9,22.2,1,dict(trail=1,lines=1,shake=24,flash=1,hit=1)),
 (19.9,21.4,0.5,dict(zoom=(1.45,0.5,0.6),trail=1,flash=1,whoosh=1)),
 (22.2,24.6,1,dict(shake=18,flash=1,hit=1)),
 ("freeze",1.1,1,dict(push=0.14)),
]
os.makedirs("seg",exist_ok=True)
t0=0; hits=[]; whooshes=[]; lst=[]
for i,(a,b,sp,o) in enumerate(S):
    freeze = a=="freeze"
    dur = b if freeze else (b-a)/sp
    ch=[]
    if not freeze and "zoom" in o:
        z,cx,cy=o["zoom"]; ch.append(f"crop=iw/{z}:ih/{z}:(iw-iw/{z})*{cx}:(ih-ih/{z})*{cy}")
    if not freeze:
        if sp<1: ch += [f"setpts=PTS/{sp}","minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:vsbmc=1"]
        else: ch += ["fps=12","fps=24"]
    if o.get("negate"): ch.append("negate,eq=contrast=1.9:saturation=0.15")
    ch.append("hqdn3d=2:2:3:3")
    if o.get("trail"): ch.append("tmix=frames=4:weights='1 2 3 5'")
    ch.append("scale=1166:2074:flags=lanczos,unsharp=5:5:1.0:5:5:0.0")
    if "push" in o: ch.append(f"scale=w='1166*(1+{o['push']}*t/{dur})':h=-2:eval=frame,crop=1166:2074")
    ch.append("eq=contrast=1.14:saturation=1.35:gamma=0.97,curves=all='0/0 0.25/0.2 0.75/0.82 1/1'")
    A=o.get("shake",0)
    if A:
        ch.append(f"crop=1080:1920:x='(iw-1080)/2+{A}*exp(-3.5*t)*sin(t*90)':y='(ih-1920)/2+{A}*exp(-3.5*t)*cos(t*110)'")
    else: ch.append("crop=1080:1920")
    ch.append("vignette=PI/5")
    if o.get("flash"):
        ch.append("drawbox=x=0:y=0:w=iw:h=ih:color=white@0.75:t=fill:enable='between(t,0,0.083)',drawbox=x=0:y=0:w=iw:h=ih:color=white@0.3:t=fill:enable='between(t,0.083,0.2)'")
    chain=",".join(ch)
    cmd=["ffmpeg","-v","error","-y"]
    if freeze:
        subprocess.run(["ffmpeg","-v","error","-y","-ss","24.55","-i",F,"-frames:v","1","last.png"],check=True)
        cmd+=["-loop","1","-framerate","24","-t",f"{dur}","-i","last.png","-f","lavfi","-t",f"{dur}","-i","anullsrc=r=48000:cl=stereo"]
        ai=1
    else:
        cmd+=["-ss",f"{a}","-t",f"{b-a}","-i",F]; ai=0
    li=None
    if o.get("lines"):
        cmd+=["-stream_loop","-1","-i","sl.mov"]; li=2 if freeze else 1
    if o.get("lines"):
        fc=f"[0:v]{chain}[v];[{li}:v]format=argb,colorchannelmixer=aa=0.55[sl];[v][sl]overlay=format=auto:shortest=1,format=yuv420p[vo]"
    else:
        fc=f"[0:v]{chain},format=yuv420p[vo]"
    if freeze: af=f"[{ai}:a]atrim=0:{dur}[ao]"
    else:
        af=f"[0:a]{atempo(sp) if sp<1 else 'anull'},aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur={dur},atrim=0:{dur}[ao]"
    cmd+=["-filter_complex",fc+";"+af,"-map","[vo]","-map","[ao]","-t",f"{dur}","-r","24",
          "-c:v","libx264","-crf","21","-preset","fast","-c:a","aac","-b:a","160k","-ar","48000",f"seg/s{i}.mp4"]
    run(cmd); lst.append(f"file 'seg/s{i}.mp4'")
    if o.get("hit"): hits.append(t0)
    if o.get("whoosh"): whooshes.append(t0)
    t0+=dur
open("list.txt","w").write("\n".join(lst))
run(["ffmpeg","-v","error","-y","-f","concat","-safe","0","-i","list.txt","-c","copy","cat.mp4"])
ins=["-i","cat.mp4"]; fl=["[0:a]volume=0.9[m]"]; labs=["[m]"]; n=1
for t in hits:
    ins+=["-i","hit.wav"]; fl.append(f"[{n}:a]adelay={int(t*1000)}|{int(t*1000)}[h{n}]"); labs.append(f"[h{n}]"); n+=1
for t in whooshes:
    ins+=["-i","whoosh.wav"]; fl.append(f"[{n}:a]adelay={int(t*1000)}|{int(t*1000)}[h{n}]"); labs.append(f"[h{n}]"); n+=1
fl.append("".join(labs)+f"amix=inputs={len(labs)}:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]")
run(["ffmpeg","-v","error","-y"]+ins+["-filter_complex",";".join(fl),"-map","0:v","-map","[a]","-c:v","copy","-c:a","aac","-b:a","192k","-movflags","+faststart",OUT])
print("dur",t0)
