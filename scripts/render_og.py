#!/usr/bin/env python3
"""Render assets/og.png (1200x630) for the Federal AI Visibility Snapshot.

Flat brand colors and type only. No photos and no people.
Run from the repo root: python3 scripts/render_og.py
"""

import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "og.png")
WIDTH, HEIGHT = 1200, 630

INK = (15, 27, 45)
ACCENT = (11, 92, 173)
WHITE = (255, 255, 255)
MIST = (213, 228, 245)
MUTED = (159, 179, 200)


def load_font(size, weight):
    names = {
        "bold": ("Inter-Bold.ttf", "DejaVuSans-Bold.ttf", "LiberationSans-Bold.ttf"),
        "regular": ("Inter-Regular.ttf", "DejaVuSans.ttf", "LiberationSans-Regular.ttf"),
        "medium": ("Inter-Medium.ttf", "DejaVuSans.ttf", "LiberationSans-Regular.ttf"),
    }[weight]
    roots = (
        "/usr/share/fonts/truetype/macos",
        "/usr/share/fonts/truetype/dejavu",
        "/usr/share/fonts/truetype/liberation",
    )
    for folder in roots:
        for name in names:
            path = os.path.join(folder, name)
            if os.path.isfile(path):
                return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def main():
    image = Image.new("RGB", (WIDTH, HEIGHT), INK)
    draw = ImageDraw.Draw(image)
    draw.rectangle((0, 0, 18, HEIGHT), fill=ACCENT)
    draw.rectangle((0, HEIGHT - 14, WIDTH, HEIGHT), fill=ACCENT)

    # Magnifying glass, matching favicon.svg. Shapes only.
    cx, cy, radius = 168, 250, 78
    draw.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), outline=WHITE, width=14)
    draw.line((cx + 52, cy + 52, cx + 118, cy + 118), fill=WHITE, width=16)

    eyebrow = load_font(22, "medium")
    title = load_font(64, "bold")
    subtitle = load_font(32, "regular")
    meta = load_font(26, "medium")
    fine = load_font(22, "regular")

    x = 340
    draw.text((x, 150), "FEDERAL CONTRACTING", font=eyebrow, fill=MIST)
    draw.text((x, 196), "Federal AI Visibility", font=title, fill=WHITE)
    draw.text((x, 274), "Snapshot", font=title, fill=WHITE)
    draw.text((x, 370), "What does AI say about your firm?", font=subtitle, fill=MIST)
    draw.text((x, 450), "$497  ·  48-hour report  ·  ChatGPT, Perplexity, Google AI", font=meta, fill=WHITE)
    draw.text((x, 510), "Delivery guarantee, not a result guarantee", font=fine, fill=MUTED)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    image.save(OUT, "PNG", optimize=True)
    saved = Image.open(OUT)
    if saved.size != (WIDTH, HEIGHT):
        raise SystemExit("expected %sx%s, got %s" % (WIDTH, HEIGHT, saved.size))
    print("wrote %s (%s bytes)" % (OUT, os.path.getsize(OUT)))


if __name__ == "__main__":
    main()
