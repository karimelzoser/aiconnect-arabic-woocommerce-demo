#!/usr/bin/env python3
"""Tight demo video: action from frame 1, word-by-word reveal, no dead seconds.
Answers fetched live from demo server /api/ask. Labelled demo frames, not browser capture."""
import json, urllib.request, os, subprocess, shutil
from PIL import Image, ImageDraw, ImageFont
F="/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf"; FB="/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf"
EN="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"; ENB="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
def font(s,b=False): return ImageFont.truetype(FB if b else F,s)
def en(s,b=False): return ImageFont.truetype(ENB if b else EN,s)
def ask(q):
    req=urllib.request.Request("http://localhost:7108/api/ask",data=json.dumps({"q":q}).encode(),headers={"content-type":"application/json"})
    return json.load(urllib.request.urlopen(req))
QS=["عندكم زيت أرغان؟ بكام؟","فيه دفع عند الاستلام؟ الشحن كام للقاهرة؟","حالة الطلب 1042؟","سيروم فيتامين سي متوفر؟"]
DATA=[(q,ask(q)) for q in QS]
W,H,FPS=1280,720,12
OUT="/tmp/tpframes"; shutil.rmtree(OUT,ignore_errors=True); os.makedirs(OUT)
frames=[]
def wrap(d,text,f,width):
    lines=[]
    for para in text.split("\n"):
        cur=""
        for w in para.split():
            t=(cur+" "+w).strip()
            if d.textlength(t,font=f)>width and cur: lines.append(cur);cur=w
            else: cur=t
        if cur: lines.append(cur)
    return lines
def bubble(d,y,text,dark,frac=1.0):
    words=text.split(); n=max(1,int(len(words)*frac)) if frac<1 else len(words)
    shown=" ".join(words[:n]); f=font(27); lines=wrap(d,shown,f,760)
    bh=30+42*len(lines); bw=min(820,max(260,int(max(d.textlength(ln,font=f) for ln in lines))+64)); x0=W-48-bw if dark else 48
    d.rounded_rectangle([x0,y,x0+bw,y+bh],18,fill=(23,25,28) if dark else (238,242,245))
    for i,ln in enumerate(lines):
        d.text((x0+bw-32,y+15+i*42),ln,font=f,fill=(255,255,255) if dark else (23,25,28),anchor="ra",direction="rtl",language="ar")
    return y+bh
def render(history,cur=None,phase="",frac=0,step=0,total_frac=0):
    img=Image.new("RGB",(W,H),(250,251,252)); d=ImageDraw.Draw(img)
    d.rectangle([0,0,W,84],fill=(23,25,28))
    d.text((W-40,20),"متجر نورا بالعربي",font=font(30,True),fill=(255,255,255),anchor="ra",direction="rtl",language="ar")
    d.text((40,28),f"AI Connect · MCP tools  {step}/4",font=en(20,True),fill=(255,107,26))
    y=108
    for q,r in history[-1:]:
        y=bubble(d,y,q,True)+10
        d.text((48,y),"real model + MCP store tools",font=en(17),fill=(176,61,0)); y+=30
        y=bubble(d,y,r["answer"],False)+18
    if cur:
        q,r=cur
        if phase=="q": y=bubble(d,y,q,True,frac)+14
        elif phase=="tool":
            y=bubble(d,y,q,True)+12
            dots="."*(1+int(frac*3)%3)
            d.rounded_rectangle([48,y,470,y+44],22,fill=(255,107,26))
            d.text((70,y+9),f"model calling store tools{dots}",font=en(19,True),fill=(255,255,255)); y+=60
        elif phase=="a":
            y=bubble(d,y,q,True)+10
            d.text((48,y),"real model + MCP store tools",font=en(17),fill=(176,61,0)); y+=30
            y=bubble(d,y,r["answer"],False,frac)+14
    d.rectangle([0,H-10,W,H],fill=(220,225,230)); d.rectangle([0,H-10,int(W*total_frac),H],fill=(255,107,26))
    d.text((W-40,H-42),"إطارات ديمو من إجابات الخادم الحية - ليست لقطة متصفح",font=font(16),fill=(130,140,150),anchor="ra",direction="rtl",language="ar")
    p=f"{OUT}/f{len(frames):04d}.png"; img.save(p); frames.append(p)
total_steps=sum(2.2+0.9+3.4 for _ in DATA)+1.2; elapsed=0
history=[]
for i,(q,r) in enumerate(DATA,1):
    for phase,dur in [("q",2.2),("tool",0.9),("a",3.4)]:
        n=int(dur*FPS)
        for k in range(n):
            render(history,(q,r),phase,(k+1)/n,i,(elapsed+(k+1)/FPS)/total_steps)
        elapsed+=dur
    history.append((q,r))
# closing 1.2s with progress completing (history full, bar moves)
for k in range(int(1.2*FPS)):
    render(history,None,"",0,4,(elapsed+(k+1)/FPS)/total_steps)
subprocess.run(["ffmpeg","-y","-framerate",str(FPS),"-i",f"{OUT}/f%04d.png","-c:v","libx264","-pix_fmt","yuv420p","-r","24","recording/tensorpass-demo.mp4"],check=True,capture_output=True)
print("frames",len(frames),"duration_s",round(len(frames)/FPS,1))
for q,r in DATA: print(q,"->",r["tool"],r["answer"][:70])
