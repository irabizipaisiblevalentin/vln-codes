#!/usr/bin/env python3
"""
VLN.CODES__ — Original asset generator & central asset manifest builder (Phase 2).

Reads the active restricted-asset list (scripts/vln-active-assets.json), generates
original, neutral replacement artwork/media at the EXACT dimensions and format of
the originals under public/assets/vln/, and writes the single central mapping:
  - scripts/vln-asset-map.json  (human-readable manifest)
  - src/config/asset-manifest.js (imported by src/config/assets.js)

Restricted original files in public/ are NEVER modified or deleted.

Personal images supplied by the author (pic/):
  - pic/vln.codes__.png  -> VLN.CODES__ branding (entrance wall sign, beam, favicon, OG)
  - pic/icode.jpg        -> "iCode" project card
  - pic/i lang.webp      -> "I" programming language project card
  - pic/la port dor.png  -> "La Porte d'Or" project card

Owner-supplied certificates in certificates/:
  - *.webp               -> dark/color pairs for the About awards 3D cards
  - *.pdf                -> served from public/certificates/ plus A4 cover image pairs
"""

import json
import math
import os
import random
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
OUT = PUBLIC / "assets" / "vln"
PIC = ROOT / "pic"
ACTIVE_LIST = ROOT / "scripts" / "vln-active-assets.json"
MAP_JSON = ROOT / "scripts" / "vln-asset-map.json"
MAP_JS = ROOT / "src" / "config" / "asset-manifest.js"
CERT_SRC = ROOT / "certificates"
PUBLIC_CERTS = PUBLIC / "certificates"
CERT_OUT = OUT / "certificates"

# Owner-earned certificates/badges — single source of truth for asset generation.
# PDF titles and dates come verbatim from the certificate pages.
CERTIFICATE_DEFS = [
    {"id": "htb-logo", "kind": "image", "source": "htb logo.webp",
     "label": "Hack The Box", "date": "", "issuer": "Hack The Box"},
    {"id": "htb-2", "kind": "image", "source": "htb2.webp",
     "label": "Hack The Box — 2", "date": "", "issuer": "Hack The Box"},
    {"id": "htb-3", "kind": "image", "source": "htb3.webp",
     "label": "Hack The Box — 3", "date": "", "issuer": "Hack The Box"},
    {"id": "ai-fundamentals", "kind": "pdf", "source": "3.pdf",
     "publicFile": "artificial-intelligence-fundamentals.pdf",
     "label": "Artificial Intelligence Fundamentals", "date": "February 15, 2025", "issuer": "Udacity"},
    {"id": "android-fundamentals", "kind": "pdf", "source": "4.pdf",
     "publicFile": "android-developer-fundamentals.pdf",
     "label": "Android Developer Fundamentals", "date": "February 3, 2025", "issuer": "Udacity"},
    {"id": "data-analysis-fundamentals", "kind": "pdf", "source": "Data Analysis.pdf",
     "publicFile": "data-analysis-fundamentals.pdf",
     "label": "Data Analysis Fundamentals", "date": "February 18, 2025", "issuer": "Udacity"},
    {"id": "programming-fundamentals", "kind": "pdf", "source": "Learn the Latest Tech Skills; Advance Your Career _ Udacity.pdf",
     "publicFile": "programming-fundamentals.pdf",
     "label": "Programming Fundamentals", "date": "February 3, 2025", "issuer": "Udacity"},
    # Training certificates listed on the owner's professional CV (no separate
    # certificate files were supplied, so cards link to the CV as evidence).
    {"id": "stp26-training", "kind": "cv", "source": None,
     "label": "STP'26 Training", "date": "", "issuer": "Professional CV"},
    {"id": "ejolabs-training", "kind": "cv", "source": None,
     "label": "EjoLabs Training", "date": "", "issuer": "Professional CV"},
]

CV_PDF = CERT_SRC / "Irabizi_Paisible_Valentin_Professional_CV.pdf"
CV_PUBLIC_NAME = "Irabizi_Paisible_Valentin_Professional_CV.pdf"
CV_PUBLIC_PATH = f"/{CV_PUBLIC_NAME}"

PAPER = (246, 241, 231)
PAPER_DARK = (232, 224, 209)
INK = (31, 45, 52)
PENCIL = (92, 108, 114)
TEAL = (42, 143, 139)
GOLD = (212, 162, 76)
CORAL = (201, 111, 83)
SLATE = (131, 154, 163)
CLOUD = (250, 249, 246)

PALETTE = [TEAL, GOLD, CORAL, SLATE, (98, 132, 156), (168, 128, 146)]

FONT_BOLD = PUBLIC / "fonts" / "CabinSketch-Bold.ttf"
FONT_REG = PUBLIC / "fonts" / "CabinSketch-Regular.ttf"


def font(size, bold=False):
    p = FONT_BOLD if bold else FONT_REG
    try:
        return ImageFont.truetype(str(p), size)
    except Exception:
        return ImageFont.load_default()


def seeded(name):
    seed = 0
    for ch in name:
        seed = (seed * 131 + ord(ch)) & 0xFFFFFFFF
    return random.Random(seed)


def paper_canvas(w, h, rng, dark=False, rgb=False):
    if rgb:
        base = PAPER_DARK if dark else PAPER
        im = Image.new("RGB", (w, h), base)
        d = ImageDraw.Draw(im)
        # Fine procedural paper grain (deterministic, low density)
        for _ in range(min(1800, max(120, (w * h) // 900))):
            x, y = rng.randrange(w), rng.randrange(h)
            delta = rng.randint(-12, 8)
            c = tuple(max(0, min(255, v + delta)) for v in base)
            d.point((x, y), fill=c)
        return im
    return Image.new("RGBA", (w, h), (0, 0, 0, 0))


def jitter_line(draw, pts, color, width=2, rng=None, jitter=1.0):
    rng = rng or random.Random(1)
    out = []
    for x, y in pts:
        out.append((x + rng.uniform(-jitter, jitter), y + rng.uniform(-jitter, jitter)))
    draw.line(out, fill=color, width=max(1, int(width)), joint="curve")


def ink_border(draw, w, h, rng, color=INK, pad=None, width=2):
    pad = pad or max(8, min(w, h) // 18)
    jitter_line(draw, [(pad, pad), (w - pad, pad), (w - pad, h - pad),
                       (pad, h - pad), (pad, pad)], color, width, rng, 1.4)


def draw_motif(draw, box, kind, color, accent, rng, painted=False, width=3):
    x0, y0, x1, y1 = box
    w, h = max(8, x1 - x0), max(8, y1 - y0)
    fill = accent if painted else None
    if kind == "circle":
        r = min(w, h) // 2
        cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
        if fill:
            draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=fill)
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), outline=color, width=width)
    elif kind == "arch":
        r = min(w, h) // 2
        if fill:
            draw.rectangle((x0, y0 + r, x1, y1), fill=fill)
            draw.ellipse((x0, y0, x1, y0 + 2 * r), fill=fill)
        draw.arc((x0, y0, x1, y0 + 2 * r), 180, 360, fill=color, width=width)
        jitter_line(draw, [(x0, y0 + r), (x0, y1), (x1, y1), (x1, y0 + r)], color, width, rng)
    elif kind == "window":
        if fill:
            draw.rectangle(box, fill=fill)
        draw.rectangle(box, outline=color, width=width)
        draw.line((x0, (y0 + y1) // 2, x1, (y0 + y1) // 2), fill=color, width=max(1, width - 1))
        draw.line(((x0 + x1) // 2, y0, (x0 + x1) // 2, y1), fill=color, width=max(1, width - 1))
    elif kind == "brackets":
        s = min(w, h) // 5
        jitter_line(draw, [(x0 + s, y0), (x0, y0), (x0, y1), (x0 + s, y1)], color, width + 1, rng)
        jitter_line(draw, [(x1 - s, y0), (x1, y0), (x1, y1), (x1 - s, y1)], color, width + 1, rng)
        for i in range(3):
            yy = y0 + h * (0.3 + 0.2 * i)
            jitter_line(draw, [(x0 + s + 6, yy), (x1 - s - 6 - i * 8, yy)], PENCIL, max(1, width - 1), rng)
    elif kind == "waves":
        for row in range(3):
            yy = y0 + h * (0.25 + 0.25 * row)
            pts = [(x0 + (w * i / 18), yy + math.sin(i * 0.8 + row) * h * 0.06) for i in range(19)]
            jitter_line(draw, pts, color if row == 0 else PENCIL, width, rng)
    elif kind == "cloud":
        for i in range(4):
            cx = x0 + w * (0.2 + 0.2 * i)
            cy = y0 + h * (0.55 + rng.uniform(-0.1, 0.1))
            r = int(min(w, h) * (0.18 + rng.uniform(0, 0.08)))
            if fill:
                draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=fill)
            draw.ellipse((cx - r, cy - r, cx + r, cy + r), outline=color, width=max(1, width - 1))
        jitter_line(draw, [(x0 + w * 0.1, y0 + h * 0.68), (x0 + w * 0.9, y0 + h * 0.68)], color, width, rng)
    elif kind == "balloon":
        cx, cy = (x0 + x1) // 2, y0 + int(h * 0.36)
        r = int(min(w, h * 0.6) / 2)
        if fill:
            draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=fill)
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), outline=color, width=width)
        jitter_line(draw, [(cx - r // 3, cy + r), (cx, cy + r + 8), (cx + r // 3, cy + r)], color, width, rng)
        jitter_line(draw, [(cx, cy + r + 8), (cx + rng.randint(-8, 8), y1)], PENCIL, max(1, width - 1), rng)
    elif kind == "stairs":
        steps = 5
        pts = []
        for i in range(steps + 1):
            sx = x0 + w * i / steps
            sy = y1 - h * i / steps
            pts.append((sx, y1))
            pts.append((sx, sy))
        jitter_line(draw, pts, color, width, rng)
        if fill:
            draw.polygon(pts + [(x1, y1)], fill=fill)
    elif kind == "door":
        if fill:
            draw.rectangle(box, fill=fill)
        draw.rectangle(box, outline=color, width=width)
        draw.rectangle((x0 + w // 8, y0 + h // 10, x1 - w // 8, y1 - h // 10), outline=PENCIL, width=max(1, width - 1))
        draw.ellipse((x1 - w // 5, (y0 + y1) // 2 - max(3, w // 24),
                      x1 - w // 8, (y0 + y1) // 2 + max(3, w // 24)), fill=color)
    else:  # frame / abstract grid
        if fill:
            draw.rectangle(box, fill=fill)
        draw.rectangle(box, outline=color, width=width)
        for i in range(1, 3):
            draw.line((x0 + w * i / 3, y0, x0 + w * i / 3, y1), fill=PENCIL, width=1)
            draw.line((x0, y0 + h * i / 3, x1, y0 + h * i / 3), fill=PENCIL, width=1)


def make_abstract_texture(name, size, mode, painted=False):
    """Original, neutral sketch/paper composition at the exact legacy size."""
    w, h = size
    rng = seeded(name)
    accent = rng.choice(PALETTE)
    rgb = mode == "RGB"
    im = paper_canvas(w, h, rng, dark=painted, rgb=rgb)
    d = ImageDraw.Draw(im)
    ink = INK if rgb else (31, 45, 52, 235)
    pencil = PENCIL if rgb else (92, 108, 114, 165)
    fill = tuple(int(a * 0.55 + 245 * 0.45) for a in accent) if (painted and rgb) else \
           (accent[0], accent[1], accent[2], 120) if painted else None

    margin = max(6, min(w, h) // 14)
    ink_border(d, w, h, rng, ink, margin, max(1, min(w, h) // 160))

    low = "/cloud" in name or "balon" in name or "clouds/" in name
    if low:
        motif = "cloud" if ("balon" not in name) else "balloon"
    elif "door" in name or "drzwi" in name or "ramka" in name or "frame" in name:
        motif = "door"
    elif "map" in name:
        motif = "stairs"
    elif "paper" in name or "form" in name or "tylkartki" in name or "przycisk" in name:
        motif = "brackets"
    elif "szum" in name or "fale" in name or "water" in name or "morze" in name:
        motif = "waves"
    elif "about" in name and ("wyspa" in name or "SOT" in name):
        motif = "arch"
    else:
        motif = rng.choice(["circle", "arch", "window", "brackets", "waves", "stairs"])

    bw, bh = w - 2 * margin * 2, h - 2 * margin * 2
    if bw > 24 and bh > 24:
        draw_motif(d, (margin * 2, margin * 2, margin * 2 + bw, margin * 2 + bh),
                   motif, ink, fill, rng, painted=painted, width=max(2, min(w, h) // 120))

    # Light diagonal pencil hatch on one corner for hand-drawn texture
    if min(w, h) > 64:
        step = max(10, min(w, h) // 28)
        for i in range(6):
            x = w - margin - i * step
            if x < margin:
                break
            jitter_line(d, [(x, margin), (x - step * 2, margin + step * 2)], pencil, 1, rng, 0.6)

    # Text label for larger cards/signs (neutral, no personal claims)
    if w >= 300 and h >= 180 and ("painted" in name or "sign" in name or "tylkartki" in name):
        fs = max(16, min(w // 12, h // 8))
        try:
            d.text((margin * 2, h - margin - fs), "VLN.CODES__", font=font(fs, True), fill=ink)
        except Exception:
            pass

    if rgb:
        return im.convert("RGB")
    return im


def make_environment_texture(name, size, mode):
    """Original neutral tiling-friendly surface material (paper, brick, wood, stone, cloud)."""
    w, h = size
    rng = seeded(name)
    rgb = mode == "RGB"
    if "clouds/" in name:
        im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        for _ in range(7):
            cx, cy = rng.randint(w // 5, 4 * w // 5), rng.randint(h // 4, 3 * h // 4)
            r = rng.randint(min(w, h) // 5, min(w, h) // 3)
            d.ellipse((cx - r, cy - r // 2, cx + r, cy + r // 2), fill=(250, 249, 246, rng.randint(120, 210)))
        return im.filter(ImageFilter.GaussianBlur(radius=max(1, min(w, h) // 60)))

    base = PAPER_DARK if ("wall" in name or "floor" in name) else PAPER
    im = paper_canvas(w, h, rng, dark=("ceiling" in name), rgb=True)
    d = ImageDraw.Draw(im)
    line = (185, 177, 162)
    if "brick" in name:
        bh = max(12, h // 10)
        bw = max(24, w // 6)
        for row, y in enumerate(range(0, h, bh)):
            d.line((0, y, w, y), fill=line, width=2)
            off = (bw // 2) if row % 2 else 0
            for x in range(off, w, bw):
                d.line((x, y, x, min(h, y + bh)), fill=line, width=2)
    elif "wood" in name or "drzew" in name or "szafka" in name or "stolika" in name:
        for y in range(0, h, max(8, h // 24)):
            pts = [(x, y + math.sin(x / 40.0 + y) * 2) for x in range(0, w + 16, 16)]
            d.line(pts, fill=(196, 185, 166), width=1)
    elif "stone" in name or "kawalekpodlogi" in name:
        s = max(24, min(w, h) // 5)
        for y in range(0, h, s):
            for x in range(0, w, s):
                d.rectangle((x + 2, y + 2, x + s - 2, y + s - 2), outline=line, width=1)
    else:
        for y in range(0, h, max(14, h // 22)):
            d.line((0, y, w, y), fill=(225, 218, 204), width=1)
    for _ in range(min(2600, max(100, (w * h) // 600))):
        x, y = rng.randrange(w), rng.randrange(h)
        delta = rng.randint(-14, 10)
        d.point((x, y), fill=tuple(max(0, min(255, v + delta)) for v in base))
    if rgb:
        return im

    # Original procedural neutral alpha silhouettes so RGBA cutout surfaces
    # keep their transparent backdrop without reusing any original pixels.
    alpha = Image.new("L", (w, h), 0)
    ad = ImageDraw.Draw(alpha)
    if "drzew" in name:  # potted plant cutout
        ad.polygon([(w * 0.28, h * 0.70), (w * 0.72, h * 0.70),
                    (w * 0.66, h * 0.99), (w * 0.34, h * 0.99)], fill=255)
        for cx, cy, rx, ry in [(0.5, 0.42, 0.30, 0.28), (0.34, 0.52, 0.21, 0.20),
                               (0.66, 0.50, 0.22, 0.21), (0.5, 0.24, 0.22, 0.20)]:
            ad.ellipse((w * (cx - rx), h * (cy - ry), w * (cx + rx), h * (cy + ry)), fill=255)
    elif "stone" in name:  # irregular stone path cutout
        pts = []
        for i in range(14):
            t = i / 13.0
            y = h * t
            spread = w * (0.18 + 0.28 * math.sin(t * math.pi))
            pts.append((w * 0.5 - spread + rng.uniform(-w * 0.05, w * 0.05), y))
        for i in range(13, -1, -1):
            t = i / 13.0
            y = h * t
            spread = w * (0.18 + 0.28 * math.sin(t * math.pi))
            pts.append((w * 0.5 + spread + rng.uniform(-w * 0.05, w * 0.05), y))
        ad.polygon(pts, fill=255)
    elif "brick" in name:  # ragged brick wall patch
        top = int(h * 0.08)
        pts = [(0, h), (w, h)]
        for i in range(20, -1, -1):
            x = w * i / 20
            pts.append((x, top + rng.uniform(-h * 0.04, h * 0.04)))
        ad.polygon(pts, fill=255)
    else:
        margin = max(8, min(w, h) // 12)
        ad.rounded_rectangle((margin, margin, w - margin, h - margin),
                             radius=max(8, min(w, h) // 10), fill=255)
    alpha = alpha.filter(ImageFilter.GaussianBlur(radius=max(1, min(w, h) // 180)))
    out = im.convert("RGBA")
    out.putalpha(alpha)
    return out


def make_avatar_placeholder(name, size, mode):
    """Neutral geometric monogram placeholder — does NOT depict Valentin."""
    w, h = size
    rng = seeded(name)
    rgb = mode == "RGB"
    im = paper_canvas(w, h, rng, dark=False, rgb=rgb)
    d = ImageDraw.Draw(im)
    ink = INK if rgb else (31, 45, 52, 235)
    accent = (TEAL[0], TEAL[1], TEAL[2], 130) if not rgb else TEAL
    pad = max(8, min(w, h) // 10)
    draw_motif(d, (pad, pad, w - pad, h - pad), "window", ink, accent, rng, painted=False, width=max(2, min(w, h) // 100))
    fs = max(12, min(w, h) // 5)
    try:
        bbox = d.textbbox((0, 0), "VLN_", font=font(fs, True))
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        d.text(((w - tw) // 2, (h - th) // 2 - fs // 6), "VLN_", font=font(fs, True), fill=ink)
    except Exception:
        pass
    return im


def make_map_placeholder(name, size, mode):
    """Original simplified 4-room floor plan — no original hand-drawn map reused."""
    w, h = size
    rng = seeded(name)
    im = paper_canvas(w, h, rng, dark=False, rgb=(mode == "RGB"))
    d = ImageDraw.Draw(im)
    ink = INK
    m = max(20, min(w, h) // 10)
    ink_border(d, w, h, rng, ink, m, 3)
    # Corridor spine
    d.rectangle((w // 2 - max(8, w // 24), m * 2, w // 2 + max(8, w // 24), h - m * 2),
                outline=PENCIL, width=2)
    boxes = [
        (m * 2, m * 2, w // 2 - m, h // 2 - m // 2, "GALLERY", TEAL),
        (w // 2 + m, m * 2, w - m * 2, h // 2 - m // 2, "STUDIO", GOLD),
        (m * 2, h // 2 + m // 2, w // 2 - m, h - m * 2, "ABOUT", CORAL),
        (w // 2 + m, h // 2 + m // 2, w - m * 2, h - m * 2, "CONTACT", SLATE),
    ]
    for x0, y0, x1, y1, label, col in boxes:
        painted = "painted" in name
        if painted:
            d.rectangle((x0, y0, x1, y1), fill=tuple(int(c * 0.35 + 245 * 0.65) for c in col))
        d.rectangle((x0, y0, x1, y1), outline=ink, width=3)
        fs = max(12, min((x1 - x0) // 7, (y1 - y0) // 5))
        try:
            bbox = d.textbbox((0, 0), label, font=font(fs, True))
            d.text(((x0 + x1 - (bbox[2] - bbox[0])) // 2, (y0 + y1 - (bbox[3] - bbox[1])) // 2),
                   label, font=font(fs, True), fill=ink)
        except Exception:
            pass
    return im


def make_project_card(name, image_path, title, subtitle, size=(1024, 2048)):
    """Compose an author-supplied / official project image onto a 1024x2048 card."""
    w, h = size
    rng = seeded(name)
    im = paper_canvas(w, h, rng, dark=False, rgb=True)
    d = ImageDraw.Draw(im)
    ink_border(d, w, h, rng, INK, 56, 4)

    src = Image.open(image_path).convert("RGBA")
    # Fit into card image area preserving aspect ratio
    area = (90, 140, w - 90, h - 420)
    aw, ah = area[2] - area[0], area[3] - area[1]
    scale = min(aw / src.width, ah / src.height)
    nw, nh = int(src.width * scale), int(src.height * scale)
    resized = src.resize((nw, nh), Image.Resampling.LANCZOS)
    px = area[0] + (aw - nw) // 2
    py = area[1] + (ah - nh) // 2
    # White mat / frame around prepared image
    d.rectangle((px - 14, py - 14, px + nw + 14, py + nh + 14), fill=(255, 255, 255), outline=INK, width=3)
    im.paste(resized, (px, py), resized)

    # Title & subtitle
    title_fs = 76
    sub_fs = 30
    try:
        bbox = d.textbbox((0, 0), title, font=font(title_fs, True))
        tw = bbox[2] - bbox[0]
        d.text(((w - tw) // 2, h - 340), title, font=font(title_fs, True), fill=INK)
        bbox = d.textbbox((0, 0), subtitle, font=font(sub_fs))
        tw = bbox[2] - bbox[0]
        d.text(((w - tw) // 2, h - 230), subtitle, font=font(sub_fs), fill=PENCIL)
        d.text((90, h - 110), "VLN.CODES__", font=font(28, True), fill=TEAL)
    except Exception:
        pass
    return im.convert("RGB")


BADGES = {
    "python": "Python", "typescript": "TypeScript", "react": "React", "vite": "Vite",
    "bun": "Bun", "sqlite": "SQLite", "electron": "Electron", "nodejs": "Node.js",
    "express": "Express", "tailwind": "Tailwind", "vscode": "VS Code", "kinyarwanda": "Kinyarwanda",
}


def make_badges(out_dir):
    """Original neutral tech badges for project card backs (accurate stacks only)."""
    out_dir.mkdir(parents=True, exist_ok=True)
    for slug, label in BADGES.items():
        w, h = 256, 256
        rng = seeded("badge-" + slug)
        im = paper_canvas(w, h, rng, dark=False, rgb=True)
        d = ImageDraw.Draw(im)
        col = PALETTE[sum(ord(c) for c in slug) % len(PALETTE)]
        d.ellipse((18, 18, w - 18, h - 18), fill=tuple(int(c * 0.2 + 246 * 0.8) for c in col),
                  outline=INK, width=4)
        fs = 34 if len(label) > 9 else 44
        try:
            bbox = d.textbbox((0, 0), label, font=font(fs, True))
            tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
            d.text(((w - tw) // 2, (h - th) // 2 - fs // 10), label, font=font(fs, True), fill=INK)
        except Exception:
            pass
        im.save(out_dir / f"badge-{slug}.webp", "WEBP", quality=86)


def make_favicons(branding_img, out_dir):
    """Generate favicon sizes from the actual VLN.CODES__ image."""
    out_dir.mkdir(parents=True, exist_ok=True)
    src = Image.open(branding_img).convert("RGBA")
    out = {}
    # Square crop centred on the mark, with paper padding for small legibility
    s = min(src.width, src.height)
    crop = src.crop(((src.width - s) // 2, (src.height - s) // 2,
                     (src.width + s) // 2, (src.height + s) // 2))
    for size in (16, 32, 48, 180, 192, 512):
        canvas = Image.new("RGBA", (size, size), (246, 241, 231, 255))
        pad = max(0, size // 16)
        tile = crop.resize((size - 2 * pad, size - 2 * pad), Image.Resampling.LANCZOS)
        canvas.paste(tile, (pad, pad), tile)
        name = f"favicon-{size}.png"
        canvas.save(out_dir / name, "PNG", optimize=True)
        out[f"/assets/vln/branding/{name}"] = out_dir / name
        if size == 32:
            canvas.save(out_dir / "favico.png", "PNG", optimize=True)
            out["/assets/vln/branding/favico.png"] = out_dir / "favico.png"
    # ICO from 16/32/48
    ico = out_dir / "favicon.ico"
    Image.open(out_dir / "favicon-48.png").save(ico, format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    out["/assets/vln/branding/favicon.ico"] = ico
    return out


def make_og_image(branding_img, out_path):
    """1200x630 social preview built from the actual VLN.CODES__ image."""
    w, h = 1200, 630
    rng = seeded("vln-og")
    im = paper_canvas(w, h, rng, dark=False, rgb=True)
    d = ImageDraw.Draw(im)
    ink_border(d, w, h, rng, INK, 34, 3)
    mark = Image.open(branding_img).convert("RGBA")
    nh = 470
    nw = int(mark.width * nh / mark.height)
    mark = mark.resize((nw, nh), Image.Resampling.LANCZOS)
    im.paste(mark, (70, (h - nh) // 2), mark)
    d.line((70 + nw + 50, 90, 70 + nw + 50, h - 90), fill=TEAL, width=4)
    x = 70 + nw + 90
    d.text((x, 170), "VLN.CODES__", font=font(72, True), fill=INK)
    d.text((x, 275), "IRABIZI Paisible Valentin", font=font(34), fill=PENCIL)
    d.text((x, 355), "Building beyond imagination.", font=font(30), fill=TEAL)
    d.text((x, 440), "AI-driven technology creator", font=font(26), fill=PENCIL)
    d.text((x, 480), "and product visionary · Rwanda", font=font(26), fill=PENCIL)
    im.save(out_path, "WEBP", quality=88)


def make_sign_asset(branding_img, size, mode, out_path):
    """Compose the VLN.CODES__ branding image onto the exact entrance sign dimensions."""
    w, h = size
    rng = seeded("vln-sign")
    im = paper_canvas(w, h, rng, dark=False, rgb=(mode == "RGB"))
    d = ImageDraw.Draw(im)
    ink_border(d, w, h, rng, INK, max(12, min(w, h) // 20), max(3, min(w, h) // 180))
    mark = Image.open(branding_img).convert("RGBA")
    # Preserve branding aspect ratio, fit with generous margin
    margin = int(min(w, h) * 0.14)
    scale = min((w - 2 * margin) / mark.width, (h - 2 * margin) / mark.height)
    nw, nh = int(mark.width * scale), int(mark.height * scale)
    mark = mark.resize((nw, nh), Image.Resampling.LANCZOS)
    px, py = (w - nw) // 2, (h - nh) // 2
    im.paste(mark, (px, py), mark)
    if mode == "RGBA":
        # Make paper background opaque inside sign while keeping outer corners transparent
        alpha = Image.new("L", (w, h), 235)
        ImageDraw.Draw(alpha).rounded_rectangle((8, 8, w - 8, h - 8), radius=max(8, min(w, h) // 12), fill=255)
        im.putalpha(alpha)
    im.save(out_path, "WEBP", quality=88)


def make_beam_asset(branding_img, size, mode, out_path):
    """2048x256 entrance beam — subtle VLN.CODES__ wordmark strip."""
    w, h = size
    rng = seeded("vln-beam")
    im = paper_canvas(w, h, rng, dark=False, rgb=(mode == "RGB"))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w - 1, h - 1), outline=INK, width=4)
    fs = int(h * 0.52)
    text = "VLN.CODES__   ·   IRABIZI PAISIBLE VALENTIN   ·   BUILDING BEYOND IMAGINATION"
    try:
        bbox = d.textbbox((0, 0), text, font=font(fs, True))
        tw = bbox[2] - bbox[0]
        d.text(((w - tw) // 2, (h - (bbox[3] - bbox[1])) // 2 - fs // 10), text, font=font(fs, True), fill=INK)
    except Exception:
        pass
    if mode == "RGBA":
        alpha = Image.new("L", (w, h), 235)
        im.putalpha(alpha)
    im.save(out_path, "WEBP", quality=86)


def dark_variant(rgb_img):
    """Dim monochrome version — hovering brush-reveals the original colors."""
    import PIL.ImageOps as IOps

    gray = IOps.autocontrast(IOps.grayscale(rgb_img), cutoff=1)
    gray = gray.point(lambda v: int(6 + v * 0.34))
    return Image.merge("RGB", (
        gray.point(lambda v: int(v * 0.92)),
        gray,
        gray.point(lambda v: int(min(255, v * 1.08))),
    ))


def save_dark_color_pair(rgb_img, dark_out, color_out, quality=90):
    rgb_img.save(color_out, "WEBP", quality=quality)
    dark_variant(rgb_img).save(dark_out, "WEBP", quality=quality)


def make_corridor_picture_pair(branding_img, dark_out, color_out):
    """Dark by default / full-color on hover pair for the 4 corridor wall pictures."""
    save_dark_color_pair(Image.open(branding_img).convert("RGB"), dark_out, color_out)


def render_pdf_cover(pdf_path, definition, out_path):
    """Render the real first PDF page into an A4-portrait certificate cover."""
    import tempfile

    with tempfile.TemporaryDirectory(dir="/tmp/opencode") as tmp:
        prefix = str(Path(tmp) / "page")
        subprocess.run(
            ["pdftoppm", "-png", "-r", "110", "-f", "1", "-l", "1", str(pdf_path), prefix],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        page_file = next(Path(tmp).glob("page-*.png"))
        page = Image.open(page_file).convert("RGB")

    cover = Image.new("RGB", (1000, 1414), PAPER)
    draw = ImageDraw.Draw(cover)
    ink_border(draw, 1000, 1414, None, pad=24, width=3)

    max_w, max_h = 920, 940
    scale = min(max_w / page.width, max_h / page.height)
    page = page.resize((int(page.width * scale), int(page.height * scale)), Image.LANCZOS)
    px = (1000 - page.width) // 2
    py = 100 + (max_h - page.height) // 2
    # Slight paper-shadow frame around the rendered certificate page
    draw.rectangle([px - 6, py - 6, px + page.width + 6, py + page.height + 6],
                   fill=(224, 219, 208), outline=INK, width=2)
    cover.paste(page, (px, py))

    title_font = font(46, bold=True)
    sub_font = font(32)
    title_lines = []
    line = ""
    for word in definition["label"].split():
        candidate = f"{line} {word}".strip()
        if draw.textlength(candidate, font=title_font) > 860 and line:
            title_lines.append(line)
            line = word
        else:
            line = candidate
    if line:
        title_lines.append(line)
    y = 1120
    for text_line in title_lines[:2]:
        bbox = draw.textbbox((0, 0), text_line, font=title_font)
        draw.text(((1000 - (bbox[2] - bbox[0])) // 2, y), text_line, font=title_font, fill=INK)
        y += 58
    sub = f"{definition['issuer']} · {definition['date']}"
    bbox = draw.textbbox((0, 0), sub, font=sub_font)
    draw.text(((1000 - (bbox[2] - bbox[0])) // 2, y + 20), sub, font=sub_font, fill=PENCIL)
    cover.save(out_path, "WEBP", quality=88)
    return cover


def render_cv_cover(definition, out_path):
    """Neutral paper card for a training certificate listed on the owner's CV."""
    cover = Image.new("RGB", (1000, 1414), PAPER)
    draw = ImageDraw.Draw(cover)
    ink_border(draw, 1000, 1414, None, pad=24, width=3)

    kicker_font = font(30, bold=True)
    title_font = font(64, bold=True)
    sub_font = font(34)
    small_font = font(30)
    accent = GOLD if definition["id"] == "stp26-training" else TEAL

    kicker = "TRAINING & CERTIFICATES"
    bbox = draw.textbbox((0, 0), kicker, font=kicker_font)
    draw.text(((1000 - (bbox[2] - bbox[0])) // 2, 210), kicker, font=kicker_font, fill=accent)

    draw.line([(180, 290), (820, 290)], fill=INK, width=3)
    draw.ellipse((482, 278, 518, 302), fill=accent, outline=INK, width=2)

    title_lines = []
    line = ""
    for word in definition["label"].split():
        candidate = f"{line} {word}".strip()
        if draw.textlength(candidate, font=title_font) > 820 and line:
            title_lines.append(line)
            line = word
        else:
            line = candidate
    if line:
        title_lines.append(line)
    y = 520
    for text_line in title_lines[:2]:
        bbox = draw.textbbox((0, 0), text_line, font=title_font)
        draw.text(((1000 - (bbox[2] - bbox[0])) // 2, y), text_line, font=title_font, fill=INK)
        y += 84

    sub = "Certificate listed on Professional CV"
    bbox = draw.textbbox((0, 0), sub, font=sub_font)
    draw.text(((1000 - (bbox[2] - bbox[0])) // 2, y + 60), sub, font=sub_font, fill=PENCIL)

    body = "IRABIZI PAISIBLE VALENTIN"
    bbox = draw.textbbox((0, 0), body, font=font(42, bold=True))
    draw.text(((1000 - (bbox[2] - bbox[0])) // 2, 900), body, font=font(42, bold=True), fill=INK)
    draw.line([(260, 980), (740, 980)], fill=accent, width=4)

    footer = "Building beyond imagination."
    bbox = draw.textbbox((0, 0), footer, font=small_font)
    draw.text(((1000 - (bbox[2] - bbox[0])) // 2, 1150), footer, font=small_font, fill=PENCIL)
    cover.save(out_path, "WEBP", quality=88)
    return cover


def make_certificate_assets():
    """Generate dark/color card pairs and publish PDFs for the About awards."""
    PUBLIC_CERTS.mkdir(parents=True, exist_ok=True)
    CERT_OUT.mkdir(parents=True, exist_ok=True)
    if CV_PDF.exists():
        shutil.copy2(CV_PDF, PUBLIC / CV_PUBLIC_NAME)
    produced = {}
    for definition in CERTIFICATE_DEFS:
        cid = definition["id"]
        dark_rel = f"/assets/vln/certificates/{cid}-dark.webp"
        color_rel = f"/assets/vln/certificates/{cid}-color.webp"
        dark_out = CERT_OUT / f"{cid}-dark.webp"
        color_out = CERT_OUT / f"{cid}-color.webp"
        source_label = definition["source"]
        if definition["kind"] == "image":
            src = CERT_SRC / definition["source"]
            assert src.exists(), f"Missing certificate {src}"
            im = Image.open(src).convert("RGB")
            save_dark_color_pair(im, dark_out, color_out)
        elif definition["kind"] == "cv":
            render_cv_cover(definition, color_out)
            dark_variant(Image.open(color_out).convert("RGB")).save(dark_out, "WEBP", quality=88)
            definition["pdf"] = CV_PUBLIC_PATH
            source_label = CV_PUBLIC_NAME
        else:
            src = CERT_SRC / definition["source"]
            assert src.exists(), f"Missing certificate {src}"
            pdf_rel = f"/certificates/{definition['publicFile']}"
            shutil.copy2(src, PUBLIC / pdf_rel.lstrip("/"))
            if not color_out.exists():
                render_pdf_cover(src, definition, color_out)
                dark_variant(Image.open(color_out).convert("RGB")).save(dark_out, "WEBP", quality=88)
            definition["pdf"] = pdf_rel
        produced[cid] = (dark_rel, color_rel, source_label)
    return produced


def make_cursor(name, out_path):
    im = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if "pointer" in name:
        d.polygon([(4, 2), (4, 19), (9, 14), (13, 22), (16, 20), (12, 12), (19, 12)],
                  fill=INK + (255,), outline=(246, 241, 231, 255))
    else:
        d.polygon([(3, 2), (3, 18), (8, 13), (12, 21), (15, 19), (11, 11), (18, 11)],
                  fill=INK + (230,), outline=(246, 241, 231, 255))
    im.save(out_path, "WEBP", quality=95)


def make_sound(name, out_path, duration=3.0):
    """Synthesize an original ambient/UI sound (WAV -> MP3/OGG with ffmpeg)."""
    wav = out_path.with_suffix(".wav")
    sr = 22050
    n = int(sr * duration)
    rng = seeded(name)
    import wave
    import struct
    freq = rng.choice([110, 146.8, 174.6, 196, 220, 261.6])
    clicks = any(k in name for k in ("drzwi", "otwarcie", "zamkniecie", "uchylenie", "papersound", "baloon"))
    frames = bytearray()
    for i in range(n):
        t = i / sr
        env = min(1.0, t * 8.0) * min(1.0, (duration - t) * 4.0)
        if "baloon" in name:
            env = math.exp(-t * 14.0)
            sig = math.sin(2 * math.pi * (420 - 260 * t) * t)
        elif clicks:
            env = math.exp(-t * 6.0)
            sig = sum(math.sin(2 * math.pi * f * t) for f in (freq, freq * 1.5, freq * 2.02)) / 3
            sig += rng.uniform(-0.15, 0.15)
        else:
            # Soft filtered noise + gentle harmonic drone for ambience
            sig = 0.35 * math.sin(2 * math.pi * freq * t + 0.3 * math.sin(t)) \
                + 0.2 * math.sin(2 * math.pi * freq * 1.5 * t) \
                + 0.12 * rng.uniform(-1, 1)
        val = int(max(-1.0, min(1.0, sig * env * 0.45)) * 32767)
        frames += struct.pack("<h", val)
    with wave.open(str(wav), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(sr)
        f.writeframes(bytes(frames))
    codec_args = ["-c:a", "libvorbis", "-q:a", "4"] if out_path.suffix == ".ogg" else \
                 ["-c:a", "libmp3lame", "-b:a", "64k"]
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav)] + codec_args + [str(out_path)], check=True)
    wav.unlink()


def make_scrub_video(out_path):
    """Original neutral animated line-art video for /start video scrubbing."""
    tmp = out_path.parent / "_frames"
    tmp.mkdir(parents=True, exist_ok=True)
    w, h = 640, 360
    total = 48
    for i in range(total):
        im = paper_canvas(w, h, seeded("vframe"), rgb=True)
        d = ImageDraw.Draw(im)
        ink_border(d, w, h, seeded("vb"), INK, 20, 2)
        angle = 2 * math.pi * i / total
        cx, cy = w // 2, h // 2 - 15
        r = 85 + 10 * math.sin(angle * 2)
        d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=TEAL, width=4)
        for k in range(6):
            a = angle + k * math.pi / 3
            px, py = cx + int(math.cos(a) * r), cy + int(math.sin(a) * r)
            d.line((cx, cy, px, py), fill=INK, width=2)
            d.ellipse((px - 7, py - 7, px + 7, py + 7), fill=GOLD, outline=INK, width=2)
        try:
            bbox = d.textbbox((0, 0), "VLN.CODES__", font=font(42, True))
            tw = bbox[2] - bbox[0]
            d.text(((w - tw) // 2, h - 76), "VLN.CODES__", font=font(42, True), fill=INK)
        except Exception:
            pass
        im.save(tmp / f"f{i:03d}.png")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "24",
                    "-i", str(tmp / "f%03d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p",
                    "-movflags", "+faststart", "-crf", "26", str(out_path)], check=True)
    shutil.rmtree(tmp)


def legacy_info(legacy, fallback_sizes):
    src = PUBLIC / legacy.lstrip("/")
    if src.exists() and src.suffix.lower() in (".webp", ".png", ".jpg", ".jpeg"):
        try:
            im = Image.open(src)
            return im.size, im.mode
        except Exception:
            pass
    return fallback_sizes.get(legacy, (1024, 1024)), "RGBA"


def classify(legacy):
    """Return (category, subdir, status, placeholder, source)."""
    path = legacy.lstrip("/")
    if legacy == "/favico.png":
        return "branding", "branding", "replaced-original", False, "pic/vln.codes__.png"
    if legacy == "/og-image.webp":
        return "social", "social", "replaced-original", False, "pic/vln.codes__.png"
    if legacy.startswith("/cursors/"):
        return "branding", "branding", "replaced-original", False, "generated: neutral ink cursor"
    if legacy.startswith("/fonts/") or legacy.startswith("/start/fonts/"):
        return "fonts", "fonts", "replaced-original", False, "OFL Google Font (third-party)"
    if legacy.startswith("/sounds/"):
        return "audio", "audio", "replaced-original", False, "generated: original synthesized audio"
    if legacy.startswith("/videos/"):
        return "video", "video", "replaced-original", False, "generated: original neutral animation"
    if legacy == "/textures/entrance/sign.webp":
        return "branding", "branding", "replaced-original", False, "pic/vln.codes__.png"
    if legacy == "/textures/entrance/belka.webp":
        return "branding", "branding", "replaced-original", False, "pic/vln.codes__.png"
    if "avatar" in path.lower() or "awatarnachmurce" in path.lower():
        return "portraits", "portraits", "temporary-placeholder", True, "generated: neutral VLN_ monogram (does not depict Valentin)"
    if "clouds/" in path or any(k in path for k in ("wall_texture", "ceiling_texture", "kawalekpodlogi",
            "texturadoprogow", "floor_paper", "wall_bricks_2", "stone-path", "texturadrewnadonozekbiurka",
            "gorastolika", "drzewkowdoniczce")):
        return "environment", "environment", "replaced-original", False, "generated: original neutral surface material"
    if legacy.startswith("/images/") or legacy == "/textures/paper-texture.webp":
        return "textures", "ui", "replaced-original", False, "generated: original neutral UI art"
    sub = "textures/" + path.split("/")[1] if legacy.startswith("/textures/") else "ui"
    return "textures", sub, "replaced-original", False, "generated: original neutral sketch/paper art"


SEMANTIC_KEYS = {
    "brandingWall": "/textures/entrance/sign.webp",
    "brandingBeam": "/textures/entrance/belka.webp",
    "corridorPictureDark": "/assets/vln/branding/corridor-vln-dark.webp",
    "corridorPictureColor": "/assets/vln/branding/corridor-vln-color.webp",
    "favicon": "/favico.png",
    "faviconIco": "/assets/vln/branding/favicon.ico",
    "favicon32": "/assets/vln/branding/favicon-32.png",
    "favicon192": "/assets/vln/branding/favicon-192.png",
    "appleTouchIcon": "/assets/vln/branding/favicon-180.png",
    "ogImage": "/og-image.webp",
    "projectIFront": "/assets/vln/projects/i-front.webp",
    "projectIPainted": "/assets/vln/projects/i-front.webp",
    "projectLaPorteFront": "/assets/vln/projects/la-porte-a-d-or-front.webp",
    "projectLaPortePainted": "/assets/vln/projects/la-porte-a-d-or-front.webp",
    "projectICodeFront": "/assets/vln/projects/icode-front.webp",
    "projectICodePainted": "/assets/vln/projects/icode-front.webp",
    "avatarWindow": "/textures/entrance/avatar_window.webp",
    "avatarSketch": "/textures/corridor/avatar_sketch.webp",
    "avatarThinking": "/images/avatar-thinking.webp",
    "avatarHero": "/images/avatar-hero.webp",
    "awardFeatured": "/textures/about/FEATURED.webp",
    "mapBase": "/images/map.webp",
    "contactBarrel": "/textures/contact/beczka.webp",
    "aboutSotyCard": "/textures/about/SOTY.webp",
    "aboutSotyCardPainted": "/textures/about/SOTY_painted.webp",
    "aboutSotdCard": "/textures/about/SOTD.webp",
    "aboutSotdCardPainted": "/textures/about/SOTD_painted.webp",
    "aboutSotmCard": "/textures/about/SOTM.webp",
    "aboutSotmCardPainted": "/textures/about/SOTM_painted.webp",
    "aboutAwardButton": "/textures/about/button.webp",
    "aboutAwardButtonPainted": "/textures/about/button_painted.webp",
    "studioBlogFront": "/textures/studio/monitorfront_postnafbdoublewinner.webp",
    "studioBlogFrontPainted": "/textures/studio/monitorfront_postnafbdoublewinner_painted.webp",
    "studioYouTubeFront": "/textures/studio/tvfront_filmikprojektdlamultiego.webp",
    "studioYouTubeFrontPainted": "/textures/studio/tvfront_filmikprojektdlamultiego_painted.webp",
    "studioTikTokFront": "/textures/studio/phonefront_followmeontiktok.webp",
    "studioTikTokFrontPainted": "/textures/studio/phonefront_followmeontiktok_painted.webp",
    **{f"badge{slug.capitalize()}": f"/assets/vln/projects/badges/badge-{slug}.webp" for slug in BADGES},
    **{f"cert{''.join(part.capitalize() for part in d['id'].split('-'))}Dark":
       f"/assets/vln/certificates/{d['id']}-dark.webp" for d in CERTIFICATE_DEFS},
    **{f"cert{''.join(part.capitalize() for part in d['id'].split('-'))}Color":
       f"/assets/vln/certificates/{d['id']}-color.webp" for d in CERTIFICATE_DEFS},
}

# Fallback dimensions for the 10 references that had no legacy file on disk.
FALLBACK_SIZES = {
    "/images/avatar-hero.webp": (512, 512),
    "/images/avatar-thinking.webp": (512, 512),
    "/textures/about/FEATURED.webp": (1290, 645),
    "/textures/about/PRZYCISKSOTD.webp": (512, 256),
    "/textures/about/PRZYCISKSOTD_painted.webp": (512, 256),
    "/textures/corridor/avatar_sketch.webp": (1024, 1024),
    "/textures/corridor/doors/drzwicontact.webp": (1024, 2048),
    "/textures/corridor/doors/drzwicontact_painted.webp": (1024, 2048),
    "/textures/corridor/doors/drzwigallery.webp": (1024, 2048),
    "/textures/corridor/doors/drzwigallery_painted.webp": (1024, 2048),
}


def main():
    active = json.loads(ACTIVE_LIST.read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    for sub in ("branding", "portraits", "textures", "environment", "audio", "video",
                "projects", "certificates", "social", "ui", "fonts", "textures/corridor", "textures/entrance",
                "textures/doors", "textures/gallery", "textures/studio", "textures/about",
                "textures/contact", "textures/clouds"):
        (OUT / sub).mkdir(parents=True, exist_ok=True)

    vln_brand = PIC / "vln.codes__.png"
    icode_logo = PIC / "icode.jpg"
    assert vln_brand.exists(), "Missing pic/vln.codes__.png"
    assert icode_logo.exists(), "Missing pic/icode.jpg"

    # Copy OFL fonts
    for p in list((PUBLIC / "fonts").glob("*.ttf")) + list((PUBLIC / "start" / "fonts").glob("*.woff2")) + \
             list((PUBLIC / "start" / "fonts").glob("*.txt")):
        shutil.copy2(p, OUT / "fonts" / p.name)

    # Favicons, social preview, tech badges
    make_badges(OUT / "projects" / "badges")
    favicons = make_favicons(vln_brand, OUT / "branding")
    make_og_image(vln_brand, OUT / "social" / "og-image.webp")
    make_corridor_picture_pair(
        vln_brand,
        OUT / "branding" / "corridor-vln-dark.webp",
        OUT / "branding" / "corridor-vln-color.webp",
    )
    cert_assets = make_certificate_assets()

    # Project cards from prepared images
    projects = {
        "i-front.webp": (PIC / "i lang.webp", "I", "Kinyarwanda Programming Language"),
        "la-porte-a-d-or-front.webp": (PIC / "la port dor.png", "La Porte d'Or", "Digital Choir Management Platform"),
        "icode-front.webp": (icode_logo, "iCode", "AI-Powered Coding Assistant Ecosystem"),
    }
    for fname, (src, title, subtitle) in projects.items():
        assert src.exists(), f"Missing project image {src}"
        make_project_card(fname, src, title, subtitle).save(OUT / "projects" / fname, "WEBP", quality=88)

    # Central mapping: legacy path -> replacement entry
    mapping = {}
    for legacy in active:
        category, subdir, status, placeholder, source = classify(legacy)
        fname = legacy.split("/")[-1]
        dest = OUT / subdir / fname
        rep = f"/assets/vln/{subdir}/{fname}"

        if legacy == "/favico.png":
            rep = "/assets/vln/branding/favico.png"
            dest = OUT / "branding" / "favico.png"
        elif legacy == "/og-image.webp":
            dest = OUT / "social" / "og-image.webp"
        elif legacy.startswith("/start/fonts/") or legacy.startswith("/fonts/"):
            dest = OUT / "fonts" / fname
        elif legacy in ("/textures/gallery/monetuneprzod.webp", "/textures/gallery/monetuneprzod_painted.webp"):
            dest = OUT / "projects" / "icode-front.webp"
            rep = "/assets/vln/projects/icode-front.webp"
            source = "pic/icode.jpg"

        if legacy.startswith("/sounds/"):
            make_sound(fname, dest, duration=2.5 if "baloon" in fname or "drzwi" in fname else 6.0)
        elif legacy.startswith("/videos/"):
            make_scrub_video(dest)
        elif legacy.startswith("/cursors/"):
            make_cursor(fname, dest)
        elif legacy == "/textures/entrance/sign.webp":
            size, mode = legacy_info(legacy, FALLBACK_SIZES)
            make_sign_asset(vln_brand, size, mode, dest)
        elif legacy == "/textures/entrance/belka.webp":
            size, mode = legacy_info(legacy, FALLBACK_SIZES)
            make_beam_asset(vln_brand, size, mode, dest)
        elif legacy.startswith("/fonts/") or legacy.startswith("/start/fonts/"):
            # Genuine OFL font files were copied verbatim above; never overwrite
            # them with generated WebP image data (troika needs a parseable font).
            pass
        elif legacy in ("/textures/gallery/monetuneprzod.webp", "/textures/gallery/monetuneprzod_painted.webp"):
            # The iCode project card was already generated from pic/icode.jpg above.
            pass
        elif category == "portraits":
            size, mode = legacy_info(legacy, FALLBACK_SIZES)
            make_avatar_placeholder(legacy, size, mode).save(dest, "WEBP", quality=85)
        elif legacy.startswith("/images/map"):
            size, mode = legacy_info(legacy, FALLBACK_SIZES)
            make_map_placeholder(legacy, size, mode).save(dest, "WEBP", quality=85)
        elif category == "environment":
            size, mode = legacy_info(legacy, FALLBACK_SIZES)
            make_environment_texture(legacy, size, mode).save(dest, "WEBP", quality=82)
        else:
            size, mode = legacy_info(legacy, FALLBACK_SIZES)
            painted = "_painted" in legacy
            make_abstract_texture(legacy, size, mode, painted=painted).save(dest, "WEBP", quality=82)

        mapping[legacy] = {
            "key": legacy,
            "category": category,
            "path": rep,
            "status": status,
            "placeholder": placeholder,
            "source": source,
            "dimensions": list(size) if (legacy.endswith((".webp", ".png"))) else None,
        }

    # Add non-legacy semantic asset entries
    cert_sources = {
        path: (f"certificates/{src}" if (CERT_SRC / src).exists() else src)
        for dark_rel, color_rel, src in cert_assets.values()
        for path in (dark_rel, color_rel)
    }
    for key, rep in SEMANTIC_KEYS.items():
        if rep.startswith("/assets/vln/") and rep not in mapping:
            cat = ("certificates" if rep.startswith("/assets/vln/certificates/")
                   else "branding" if ("favicon" in key or "Icon" in key or rep.startswith("/assets/vln/branding/"))
                   else "projects")
            mapping[rep] = {
                "key": key,
                "category": cat,
                "path": rep,
                "status": "replaced-original",
                "placeholder": False,
                "source": cert_sources.get(rep) or (
                    "pic/vln.codes__.png" if cat == "branding" else (
                        "pic/icode.jpg" if rep == "/assets/vln/projects/icode-front.webp"
                        else "generated: original neutral tech badge"
                    )
                ),
            }
    for rep, path in favicons.items():
        if rep not in mapping:
            mapping[rep] = {
                "key": "favicon", "category": "branding", "path": rep,
                "status": "replaced-original", "placeholder": False,
                "source": "pic/vln.codes__.png",
            }

    semantic = {k: (mapping[v]["path"] if v in mapping else v) for k, v in SEMANTIC_KEYS.items()}

    manifest = {
        "status": "replaced",
        "root": "/assets/vln",
        "brandImage": "pic/vln.codes__.png",
        "semanticKeys": semantic,
        "assets": mapping,
    }
    MAP_JSON.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    MAP_JS.write_text(
        "/**\n * VLN.CODES__ — Generated central asset manifest (Phase 2).\n"
        " * Do not edit by hand; run `python3 scripts/generate-vln-assets.py`.\n"
        " * Every active restricted-asset path maps to an original/neutral replacement\n"
        " * under public/assets/vln/ with explicit replacement status and placeholder flag.\n"
        " */\n"
        "export const ASSET_REPLACEMENT_STATUS = 'replaced';\n"
        "export const ASSET_ROOT = '/assets/vln';\n\n"
        "export const ASSET_SEMANTIC_KEYS = " + json.dumps(semantic, indent=4) + ";\n\n"
        "export const ASSET_MANIFEST = " + json.dumps(mapping, indent=2, ensure_ascii=False) + ";\n"
    )
    print(f"Generated {len(mapping)} manifest entries; {sum(1 for p in OUT.rglob('*') if p.is_file())} files in {OUT}")


if __name__ == "__main__":
    main()
