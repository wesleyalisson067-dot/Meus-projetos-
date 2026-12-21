import subprocess, os, shutil
F="/root/.claude/uploads/39acaf6e-9d03-564f-9c21-644898f9465b/411a6466-1000062591.mp4"
OUT="/home/user/Meus-projetos-/luta-anime-v5.mp4"
def run(a): subprocess.run(a,check=True)
def atempo(s):
    f=[]
    while s>2.0: f.append("atempo=2.0"); s/=2.0
    f.append(f"atempo={s:.4f}"); return ",".join(f)
# (a, b, velocidade, zoom=(z,cx,cy), opções)  -> cada trecho do original aparece UMA vez, em ordem
S=[
 (0.0, 1.0,1.0,None,dict(whip=0)),
 (1.0, 2.0,1.25,(1.12,.5,.5),{}),
 (2.0, 4.0,1.4,None,{}),
 (4.0, 6.0,2.0,None,dict(whip=1)),
 (6.0, 9.0,1.6,(1.08,.5,.5),{}),
 (9.0,10.9,1.5,(1.1,.5,.55),dict(whip=1)),
 (10.9,11.0,1.0,None,dict(negate=1,shake=40,hit=1,whip=0)),
 (11.0,11.8,1.0,(1.15,.55,.5),dict(lines=1,shake=26)),
 (11.8,12.7,1.5,None,{}),
 (12.75,13.3,1.0,(1.6,.5,.6),dict(flash=1,hit=1,shake=28)),
 (13.3,13.9,1.0,(1.0,.5,.5),dict(trail=1,whip=1)),
 (13.9,14.6,1.0,(1.5,.4,.55),dict(shake=24,lines=1)),
 (14.6,15.1,1.0,(1.2,.5,.5),dict(trail=1,flash=1,hit=1,shake=24)),
 (15.1,16.0,1.8,None,dict(whip=1)),
 (16.0,17.0,1.5,(1.2,.45,.55),{}),
 (17.0,18.0,1.6,None,dict(whip=1)),
 (18.0,19.0,1.2,(1.3,.5,.6),{}),
 (19.0,19.9,1.0,None,dict(trail=1,whip=1)),
 (19.9,20.5,1.0,(1.5,.45,.6),dict(flash=1,hit=1,shake=26)),
 (20.5,21.1,1.0,(1.2,.55,.5),dict(trail=1,lines=1,whip=1)),
 (21.1,21.7,1.0,(1.7,.5,.55),dict(shake=28,hit=1)),
 (21.7,22.2,1.0,None,dict(flash=1,whip=1)),
 (22.2,23.0,1.0,(1.2,.5,.5),dict(hit=1,shake=20,whip=1)),
 (23.0,23.6,1.0,(1.5,.5,.5),dict(lines=1,flash=1)),
 (23.6,24.6,1.0,None,dict(push=0.1,whip=1)),
]
shutil.rmtree("seg5",ignore_errors=True); os.makedirs("seg5")
t0=0; hits=[]; cuts=[]; lst=[]
for i,(a,b,sp,z,o) in enumerate(S):
    dur=(b-a)/sp; ch=[]
    if z and z[0]>1.001:
        zz,cx,cy=z; ch.append(f"crop=iw/{zz}:ih/{zz}:(iw-iw/{zz})*{cx}:(ih-ih/{zz})*{cy}")
    ch.append("fps=24")
    if o.get("negate"): ch.append("negate,eq=contrast=1.9:saturation=0.15")
    ch.append("hqdn3d=2:2:3:3")
    if o.get("trail"): ch.append("tmix=frames=3:weights='1 2 4'")
    ch.append("scale=1166:2074:flags=lanczos,unsharp=5:5:1.0:5:5:0.0")
    # zoom "soco" no início de cada corte (energia em todo corte)
    ch.append("scale=w='1166*(1+0.14*max(0,1-t/0.16))':h=-2:eval=frame,crop=1166:2074")
    if "push" in o: ch.append(f"scale=w='1166*(1+{o['push']}*t/{dur})':h=-2:eval=frame,crop=1166:2074")
    ch.append("eq=contrast=1.14:saturation=1.35:gamma=0.97,curves=all='0/0 0.25/0.2 0.75/0.82 1/1'")
    if o.get("whip",1) and i>0:
        ch.append("dblur=angle=0:radius=38:enable='lt(t,0.09)'")
    A=o.get("shake",0)
    if A: ch.append(f"crop=1080:1920:x='(iw-1080)/2+{A}*exp(-3.5*t)*sin(t*90)':y='(ih-1920)/2+{A}*exp(-3.5*t)*cos(t*110)'")
    else: ch.append("crop=1080:1920")
    ch.append("vignette=PI/5")
    if o.get("flash"):
        ch.append("drawbox=x=0:y=0:w=iw:h=ih:color=white@0.7:t=fill:enable='between(t,0,0.06)',drawbox=x=0:y=0:w=iw:h=ih:color=white@0.25:t=fill:enable='between(t,0.06,0.16)'")
    chain=",".join(ch)
    cmd=["ffmpeg","-v","error","-y","-ss",f"{a}","-t",f"{b-a}","-i",F]
    if o.get("lines"):
        cmd+=["-stream_loop","-1","-i","sl.mov"]
        fc=f"[0:v]setpts=PTS/{sp},{chain}[v];[1:v]format=argb,colorchannelmixer=aa=0.3[sl];[v][sl]overlay=format=auto:shortest=1,format=yuv420p[vo]"
    else:
        fc=f"[0:v]setpts=PTS/{sp},{chain},format=yuv420p[vo]"
    af=f"[0:a]{atempo(sp) if sp!=1 else 'anull'},aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur={dur},atrim=0:{dur}[ao]"
    cmd+=["-filter_complex",fc+";"+af,"-map","[vo]","-map","[ao]","-t",f"{dur}","-r","24",
          "-c:v","libx264","-crf","21","-preset","fast","-c:a","aac","-b:a","160k","-ar","48000",f"seg5/s{i}.mp4"]
    run(cmd); lst.append(f"file 'seg5/s{i}.mp4'")
    if o.get("hit"): hits.append(t0)
    elif i>0 and o.get("whip",1): cuts.append(t0)
    t0+=dur
open("list5.txt","w").write("\n".join(lst))
run(["ffmpeg","-v","error","-y","-f","concat","-safe","0","-i","list5.txt","-c","copy","cat5.mp4"])
ins=["-i","cat5.mp4"]; fl=["[0:a]volume=0.9[m]"]; labs=["[m]"]; n=1
for t in hits:
    ins+=["-i","hit.wav"]; fl.append(f"[{n}:a]adelay={int(t*1000)}|{int(t*1000)}[h{n}]"); labs.append(f"[h{n}]"); n+=1
for t in cuts:
    ins+=["-i","whoosh.wav"]; fl.append(f"[{n}:a]volume=0.55,adelay={int(max(t-0.05,0)*1000)}|{int(max(t-0.05,0)*1000)}[h{n}]"); labs.append(f"[h{n}]"); n+=1
fl.append("".join(labs)+f"amix=inputs={len(labs)}:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]")
run(["ffmpeg","-v","error","-y"]+ins+["-filter_complex",";".join(fl),"-map","0:v","-map","[a]","-c:v","copy","-c:a","aac","-b:a","192k","-movflags","+faststart",OUT])
print("dur",round(t0,1),"planos",len(S),"plano médio",round(t0/len(S),2))
