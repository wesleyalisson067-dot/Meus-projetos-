"""Real-ESRGAN realesr-animevideov3 (SRVGGNetCompact) upscaler, CPU.
usage: upscale.py in.mp4 out.mp4 [out_w out_h]
Reads frames via ffmpeg pipe, upscales x4, downsizes to target with lanczos, writes via ffmpeg.
Identical consecutive frames (anime holds) are reused instead of recomputed."""
import sys, subprocess, numpy as np, torch, torch.nn as nn, torch.nn.functional as F, json

class SRVGGNetCompact(nn.Module):
    def __init__(self, num_in_ch=3, num_out_ch=3, num_feat=64, num_conv=16, upscale=4):
        super().__init__()
        self.upscale = upscale
        self.body = nn.ModuleList()
        self.body.append(nn.Conv2d(num_in_ch, num_feat, 3, 1, 1))
        self.body.append(nn.PReLU(num_parameters=num_feat))
        for _ in range(num_conv):
            self.body.append(nn.Conv2d(num_feat, num_feat, 3, 1, 1))
            self.body.append(nn.PReLU(num_parameters=num_feat))
        self.body.append(nn.Conv2d(num_feat, num_out_ch * upscale * upscale, 3, 1, 1))
        self.upsampler = nn.PixelShuffle(upscale)

    def forward(self, x):
        out = x
        for m in self.body:
            out = m(out)
        out = self.upsampler(out)
        return out + F.interpolate(x, scale_factor=self.upscale, mode="nearest")

W = sys.argv[0].rsplit("/", 2)[0]
net = SRVGGNetCompact()
sd = torch.load(sys.argv[5] if len(sys.argv) > 5 else "esr/realesr-animevideov3.pth", map_location="cpu")
net.load_state_dict(sd.get("params", sd))
net.eval()
net = net.to(memory_format=torch.channels_last)
torch.set_num_threads(int(sys.argv[6]) if len(sys.argv) > 6 else 4)

src, dst = sys.argv[1], sys.argv[2]
ow, oh = int(sys.argv[3]), int(sys.argv[4])
info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                                           "stream=width,height,r_frame_rate", "-of", "json", src]))["streams"][0]
w, h, fr = info["width"], info["height"], info["r_frame_rate"]
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{ow}x{oh}", "-r", fr,
                        "-i", "-", "-vf", "format=yuv420p", "-c:v", "libx264", "-preset",
                        "medium", "-crf", "16", dst], stdin=subprocess.PIPE)
prev, prev_out, n, reused = None, None, 0, 0
with torch.inference_mode():
    while True:
        buf = dec.stdout.read(w * h * 3)
        if len(buf) < w * h * 3:
            break
        fr_np = np.frombuffer(buf, np.uint8).reshape(h, w, 3)
        if prev is not None and np.abs(fr_np.astype(np.int16) - prev).mean() < 0.6:
            out = prev_out; reused += 1
        else:
            x = (torch.from_numpy(fr_np.copy()).permute(2, 0, 1).float().unsqueeze(0) / 255.0).contiguous(memory_format=torch.channels_last)
            with torch.autocast("cpu", dtype=torch.bfloat16):
                y = net(x)
            y = F.interpolate(y.float(), size=(oh, ow), mode="bicubic", antialias=True, align_corners=False).clamp(0, 1)
            out = (y[0].permute(1, 2, 0).numpy() * 255.0 + 0.5).astype(np.uint8).tobytes()
            prev, prev_out = fr_np.astype(np.int16), out
        enc.stdin.write(out)
        n += 1
enc.stdin.close(); enc.wait()
print(f"{src}: {n} frames, {reused} reused", flush=True)
