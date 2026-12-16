#!/usr/bin/env python3
"""Draw the site icons: the green zombie head from the game's sprite.

Writes, into assets/icons/:
  favicon.svg           browser tab icon, transparent background
  favicon.png           the same as a 40x40 PNG, for browsers without SVG icons
  apple-touch-icon.png  180x180 on black, for "Add to Home Screen" on phones

Run it from anywhere:  python3 tools/make-icons.py
It only uses Python's standard library.
"""
import os
import struct
import zlib

# The head of the garden zombie (top rows of ZOMBIE_TOP in js/gfx/sprites.js),
# with a black outline so it reads on light and dark browser tabs.
HEAD = [
    '..........',
    '..kkkkkk..',
    '.khhhhhhk.',
    'khhhhghhhk',
    'kGgGGGGGGk',
    'kGRGGGGRGk',
    'kGGGGGGGGk',
    '.kGDDDDGk.',
    '..kkkkkk..',
    '..........',
]
COLOURS = {  # the grass theme's zombie palette in js/core/config.js
    'G': (0x6a, 0xb0, 0x4c),  # skin
    'g': (0x47, 0x7a, 0x30),  # skin shadow
    'h': (0x2e, 0x4a, 0x22),  # hair
    'R': (0xff, 0x30, 0x30),  # eyes
    'D': (0x40, 0x10, 0x10),  # mouth
    'k': (0x00, 0x00, 0x00),  # outline
}

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'icons')


def write_svg(path):
    size = len(HEAD)
    rects = []
    for y, row in enumerate(HEAD):
        for x, ch in enumerate(row):
            if ch in COLOURS:
                r, g, b = COLOURS[ch]
                rects.append(f'<rect x="{x}" y="{y}" width="1" height="1" fill="#{r:02x}{g:02x}{b:02x}"/>')
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" shape-rendering="crispEdges">'
           + ''.join(rects) + '</svg>\n')
    with open(path, 'w') as f:
        f.write(svg)


def write_png(path, pixels_wide, background=None):
    """Scale the head up to pixels_wide square; transparent unless background is (r, g, b)."""
    size = len(HEAD)
    scale = pixels_wide / size
    rows = []
    for py in range(pixels_wide):
        row = bytearray([0])  # PNG filter type: none
        for px in range(pixels_wide):
            ch = HEAD[int(py / scale)][int(px / scale)]
            if ch in COLOURS:
                row += bytes(COLOURS[ch]) + b'\xff'
            elif background:
                row += bytes(background) + b'\xff'
            else:
                row += b'\x00\x00\x00\x00'
        rows.append(bytes(row))

    def chunk(kind, data):
        body = kind + data
        return struct.pack('>I', len(data)) + body + struct.pack('>I', zlib.crc32(body) & 0xffffffff)

    png = b'\x89PNG\r\n\x1a\n'
    png += chunk(b'IHDR', struct.pack('>IIBBBBB', pixels_wide, pixels_wide, 8, 6, 0, 0, 0))
    png += chunk(b'IDAT', zlib.compress(b''.join(rows), 9))
    png += chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    write_svg(os.path.join(OUT, 'favicon.svg'))
    write_png(os.path.join(OUT, 'favicon.png'), 40)  # 4 px per head pixel, so edges stay crisp
    write_png(os.path.join(OUT, 'apple-touch-icon.png'), 180, background=(0, 0, 0))
    print('Wrote icons to', os.path.normpath(OUT))
