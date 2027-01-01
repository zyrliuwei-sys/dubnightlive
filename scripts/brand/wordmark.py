"""Draws the symbol and the wordmark as outlined SVG, so no font is needed.

Run: uv run --with fonttools --with brotli scripts/brand/wordmark.py
"""

from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
FONT = ROOT / "node_modules/@fontsource/courier-prime/files/courier-prime-latin-700-normal.woff2"
OUT = ROOT / "docs/brand"
INK, PAPER = "#111111", "#ffffff"
PEN, PEN_ON_INK = "#d3121d", "#ff5a62"

font = TTFont(FONT)
glyphs, cmap, em = font.getGlyphSet(), font.getBestCmap(), font["head"].unitsPerEm


def num(n):
    return f"{n:.1f}".rstrip("0").rstrip(".")


def outline(text, scale=1.0, x=0.0, y=0.0, tracking=-0.06):
    """SVG path data for `text`, its bounds, and where the next letter goes."""
    paths, boxes = [], []
    for char in text:
        glyph = glyphs[cmap[ord(char)]]
        pen, bounds = SVGPathPen(glyphs, ntos=num), BoundsPen(glyphs)
        move = (scale, 0, 0, -scale, x, y)
        glyph.draw(TransformPen(pen, move))
        glyph.draw(TransformPen(bounds, move))
        paths.append(pen.getCommands())
        boxes.append(bounds.bounds)
        x += (glyph.width + tracking * em) * scale
    box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    return "".join(paths), box


# Symbol: a typed D on black, underlined by the red pen. 64 x 64.
_, d = outline("D")
size = 37 / (d[3] - d[1])
letter, _ = outline("D", size, 32 - (d[0] + d[2]) / 2 * size, 45)
MARK = (
    f'<path fill="{INK}" d="M0 0h64v64H0z"/><path fill="{PAPER}" d="{letter}"/>'
    f'<path fill="none" stroke="{PEN_ON_INK}" stroke-width="4.5" stroke-linecap="round" d="M9 55C22 51 38 57 55 52"/>'
)
for name in ("logo.svg", "favicon.svg"):
    (ROOT / "public" / name).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="DubNightLive">{MARK}</svg>\n'
    )

word, (left, top, right, bottom) = outline("DubNightLive")
width, height = right - left, bottom - top


def write(name, fill, pen, mark):
    """The word with its underline, or with the symbol in front instead."""
    if mark:
        side = height * 1.15
        x, h, w = side + height * 0.3, side, side + height * 0.3 + width
        y = (side - height) / 2 - top
        extra = f'<g transform="scale({side / 64:.3f})">{MARK}</g>'
    else:
        x, w, h, y = 0, width, height * 1.3, -top
        line = height * 1.16
        extra = (
            f'<path fill="none" stroke="{pen}" stroke-width="{height * 0.06:.0f}" stroke-linecap="round" '
            f'd="M{width * 0.01:.0f} {line:.0f}C{width * 0.3:.0f} {line - height * 0.1:.0f} {width * 0.6:.0f} {line + height * 0.12:.0f} {width * 0.99:.0f} {line - height * 0.02:.0f}"/>'
        )
    (OUT / name).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} {h:.0f}" role="img" aria-label="DubNightLive">'
        f'{extra}<path fill="{fill}" transform="translate({x - left:.0f} {y:.0f})" d="{word}"/></svg>\n'
    )


write("wordmark-light.svg", PAPER, PEN_ON_INK, False)
write("wordmark-dark.svg", INK, PEN, False)
write("lockup-light.svg", PAPER, PEN_ON_INK, True)
write("lockup-dark.svg", INK, PEN, True)
print("wrote 6 SVGs")
