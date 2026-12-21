import json,subprocess
W="./"
ev=json.load(open("events.json"))
ins=["-f","lavfi","-t","70","-i",
 "aevalsrc='0.22*sin(2*PI*55*t)*(0.7+0.3*sin(2*PI*0.5*t))+0.10*sin(2*PI*82.4*t)+0.07*sin(2*PI*110*t+sin(2*PI*0.25*t))+0.28*exp(-12*mod(t,0.5))*sin(2*PI*(48+40*exp(-30*mod(t,0.5)))*mod(t,0.5)):s=48000:c=stereo'"]
ins=["-f","lavfi","-t","70","-i","aevalsrc=0.20*sin(2*PI*55*t)*(0.7+0.3*sin(2*PI*0.5*t))+0.09*sin(2*PI*82.4*t)+0.06*sin(2*PI*110*t+sin(2*PI*0.25*t))+0.30*exp(-12*mod(t\\,0.5))*sin(2*PI*(48+40*exp(-30*mod(t\\,0.5)))*mod(t\\,0.5)):s=48000:c=stereo"]
fl=["[0:a]volume=1.0[m]"];labs=["[m]"];n=1
for kind,t in ev:
    f={"hit":W+"hit.wav","wh":W+"whoosh.wav","cut":W+"whoosh.wav"}[kind]
    vol={"hit":1.0,"wh":0.7,"cut":0.35}[kind]
    ins+=["-i",f];ms=int(max(t-(0.04 if kind!="hit" else 0),0)*1000)
    fl.append(f"[{n}:a]volume={vol},adelay={ms}|{ms}[e{n}]");labs.append(f"[e{n}]");n+=1
fl.append("".join(labs)+f"amix=inputs={len(labs)}:normalize=0:duration=first,alimiter=limit=0.9,loudnorm=I=-14:TP=-1.5:LRA=11[a]")
subprocess.run(["ffmpeg","-v","error","-y"]+ins+["-filter_complex",";".join(fl),"-map","[a]","-t","70","-c:a","aac","-b:a","192k","/tmp/claude-0/s/606887859580/scratchpad/anim_audio.m4a"],check=True)
print("audio ok",len(ev),"eventos")
