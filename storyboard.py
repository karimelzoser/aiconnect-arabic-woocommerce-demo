#!/usr/bin/env python3
"""Render labelled demo frames from LIVE /api/ask answers (not browser screenshots).
Used because this VM has no usable Chromium; capture.mjs does the real browser recording
where Chromium is available. Answers below are fetched from the running demo server."""
import json, urllib.request, textwrap
from PIL import Image, ImageDraw, ImageFont
F = "/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf"
FB = "/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf"
def font(s, bold=False):
    try: return ImageFont.truetype(FB if bold else F, s)
    except Exception: return ImageFont.truetype(F, s)
def ask(q):
    req = urllib.request.Request("http://localhost:7108/api/ask", data=json.dumps({"q": q}).encode(), headers={"content-type": "application/json"})
    return json.load(urllib.request.urlopen(req))
QUESTIONS = ["عندكم زيت أرغان؟ بكام؟", "فيه دفع عند الاستلام؟ الشحن كام للقاهرة؟", "حالة الطلب 1042؟", "سيروم فيتامين سي متوفر؟"]
W, H = 1280, 900
def wrap(draw, text, f, width):
    lines = []
    for para in text.split("\n"):
        cur = ""
        for word in para.split():
            t = (cur + " " + word).strip()
            if draw.textlength(t, font=f) > width and cur:
                lines.append(cur); cur = word
            else: cur = t
        if cur: lines.append(cur)
    return lines
def frame(idx, history):
    img = Image.new("RGB", (W, H), (250, 251, 252)); d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 110], fill=(23, 25, 28))
    d.text((W - 40, 30), "متجر نورا - بالعربي", font=font(34, True), fill=(255, 255, 255), anchor="ra", direction="rtl", language="ar")
    d.text((40, 42), "MCP store tools", font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",20), fill=(190, 198, 205))
    y = 140
    for q, a, tool in history:
        for text, fill, fg, anchor_x in [(q, (23, 25, 28), (255, 255, 255), W - 40), (a, (241, 244, 246), (23, 25, 28), 40)]:
            f = font(26); lines = wrap(d, text, f, 820)
            bh = 28 + 40 * len(lines)
            x0 = W - 40 - 880 if anchor_x == W - 40 else 40
            d.rounded_rectangle([x0, y, x0 + 880, y + bh], 16, fill=fill)
            for i, ln in enumerate(lines):
                d.text((x0 + 840, y + 14 + i * 40), ln, font=f, fill=fg, anchor="ra", direction="rtl", language="ar")
            y += bh + 12
        d.text((40, y), f"MCP tool: {tool}", font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",18), fill=(120, 130, 140)); y += 34
    d.text((W - 40, H - 44), "إطارات ديمو من إجابات الخادم الحية - ليست لقطة متصفح", font=font(18), fill=(120, 130, 140), anchor="ra", direction="rtl", language="ar")
    img.save(f"screenshots/frame-{idx:02d}.png")
history = []
frame(0, history)
for i, q in enumerate(QUESTIONS, 1):
    r = ask(q); history.append((q, r["answer"], r["tool"])); frame(i, history)
    print(q, "->", r["tool"], ":", r["answer"][:80])
print("frames done")
