#!/usr/bin/env python3
"""EN: Render the extension icons into chrome-extension/icons/ (16, 32, 48, 128 px).

   Design: a dark rounded square in Steam client colours, a light trophy in the centre
   (achievement hunting) and two blue arrows circling it (update). Small sizes use thicker
   strokes so the shapes stay readable at 16 px.

   Usage: python3 tools/make-icons.py [--preview out.png]
   Requires Pillow.
RU: Рисует значки расширения в chrome-extension/icons/ (16, 32, 48, 128 пикселей).

   Вид: тёмный скруглённый квадрат в цветах клиента Steam, в центре светлый кубок
   (охота за достижениями) и две синие стрелки вокруг него (обновление). У маленьких размеров линии
   толще, чтобы фигуры читались и в 16 пикселях.

   Запуск: python3 tools/make-icons.py [--preview out.png]
   Нужен Pillow.
"""
import math
import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'chrome-extension', 'icons')
S = 1024                                    # drawing canvas, downscaled afterwards · холст для рисования, потом уменьшается
BG_TOP, BG_BOT = (42, 71, 94), (23, 26, 33)  # #2a475e -> #171a21
ARROW_A, ARROW_B = (102, 192, 244), (26, 159, 255)  # #66c0f4 -> #1a9fff
TROPHY = (231, 238, 244)
TROPHY_SHADE = (176, 196, 214)


def lerp(a, b, k):
    return tuple(round(x + (y - x) * k) for x, y in zip(a, b))


def background(img):
    grad = Image.new('RGBA', (S, S))
    gd = ImageDraw.Draw(grad)
    for y in range(S):
        gd.line([(0, y), (S, y)], fill=lerp(BG_TOP, BG_BOT, y / (S - 1)) + (255,))
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=round(S * 0.22), fill=255)
    img.paste(grad, (0, 0), mask)
    # EN: thin inner highlight along the top edge
    # RU: тонкий внутренний блик вдоль верхнего края
    hl = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(hl).rounded_rectangle([6, 6, S - 7, S - 7], radius=round(S * 0.21),
                                         outline=(255, 255, 255, 28), width=8)
    img.alpha_composite(hl)


def arrow_arc(d, cx, cy, r, w, start, end):
    """EN: Arc from `start` to `end` degrees (clockwise, PIL convention) with a head at `end`.
    RU: Дуга от `start` до `end` градусов (по часовой стрелке, как в PIL) с наконечником в `end`.
    """
    steps = 48
    for i in range(steps):
        a0 = start + (end - start) * i / steps
        a1 = start + (end - start) * (i + 1) / steps
        col = lerp(ARROW_A, ARROW_B, i / steps)
        d.arc([cx - r, cy - r, cx + r, cy + r], start=a0, end=a1 + 0.6, fill=col, width=round(w))
    a = math.radians(end)
    ex, ey = cx + r * math.cos(a), cy + r * math.sin(a)
    tx, ty = -math.sin(a), math.cos(a)       # tangent, direction of travel · касательная, направление движения
    nx, ny = math.cos(a), math.sin(a)        # outward normal · внешняя нормаль
    h = w * 1.3
    tip = (ex + tx * h * 1.1, ey + ty * h * 1.1)
    d.polygon([tip, (ex + nx * h, ey + ny * h), (ex - nx * h, ey - ny * h)], fill=ARROW_B)


def trophy(d, cx, cy, k, bold):
    """EN: Trophy centred at (cx, cy); k = size unit.
    RU: Кубок с центром в (cx, cy); k = единица размера.
    """
    hw = k * 0.62                            # cup half width at the rim · половина ширины чаши у края
    top = cy - k * 0.78
    # EN: cup: rim line plus a half ellipse below
    # RU: чаша: линия края и половина эллипса под ней
    d.pieslice([cx - hw, top - k * 0.55, cx + hw, top + k * 1.05], 0, 180, fill=TROPHY)
    d.rectangle([cx - hw, top, cx + hw, top + k * 0.25], fill=TROPHY)
    # handles · ручки
    hr = k * 0.30
    hwid = round(k * (0.16 if bold else 0.12))
    for side in (-1, 1):
        hx = cx + side * (hw + hr * 0.15)
        d.arc([hx - hr, top + k * 0.02, hx + hr, top + k * 0.62],
              start=270 if side > 0 else 90, end=90 if side > 0 else 270, fill=TROPHY, width=hwid)
    # stem and base · ножка и основание
    sw = k * (0.15 if bold else 0.11)
    d.rectangle([cx - sw, top + k * 0.95, cx + sw, top + k * 1.30], fill=TROPHY_SHADE)
    d.rounded_rectangle([cx - k * 0.45, top + k * 1.28, cx + k * 0.45, top + k * 1.52],
                        radius=k * 0.06, fill=TROPHY)
    if not bold:
        # star on the cup · звезда на чаше
        sr, sx, sy = k * 0.20, cx, top + k * 0.40
        pts = []
        for i in range(10):
            ang = math.radians(-90 + i * 36)
            rr = sr if i % 2 == 0 else sr * 0.45
            pts.append((sx + rr * math.cos(ang), sy + rr * math.sin(ang)))
        d.polygon(pts, fill=(42, 71, 94))


def render(bold=False):
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    background(img)
    d = ImageDraw.Draw(img)
    c = S / 2
    r = S * 0.335
    w = S * (0.085 if bold else 0.062)
    arrow_arc(d, c, c, r, w, 200, 330)       # upper arc, head on the right · верхняя дуга, наконечник справа
    arrow_arc(d, c, c, r, w, 20, 150)        # lower arc, head on the left · нижняя дуга, наконечник слева
    trophy(d, c, c + S * 0.015, S * (0.25 if bold else 0.23), bold)
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    fine, bold = render(False), render(True)
    for n in (16, 32, 48, 128):
        src = bold if n <= 32 else fine
        src.resize((n, n), Image.LANCZOS).save(os.path.join(OUT, f'{n}.png'), optimize=True)
    if '--preview' in sys.argv:
        out = sys.argv[sys.argv.index('--preview') + 1]
        sheet = Image.new('RGBA', (4 * 136 + 512 + 40, 520), (13, 17, 23, 255))
        sheet.alpha_composite(fine.resize((512, 512), Image.LANCZOS), (4, 4))
        x = 532
        for n in (128, 48, 32, 16):
            ic = Image.open(os.path.join(OUT, f'{n}.png')).convert('RGBA')
            sheet.alpha_composite(ic.resize((128, 128), Image.NEAREST), (x, 40))
            sheet.alpha_composite(ic, (x, 200))
            x += 136
        sheet.save(out)
    print('icons:', os.path.normpath(OUT))


if __name__ == '__main__':
    main()
