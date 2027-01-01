"""Draws the wordmark as outlined SVG, so it needs no font installed.

Run: uv run --with fonttools --with brotli scripts/brand/wordmark.py
"""
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[2]
FONT = ROOT / "node_modules/@fontsource-variable/anybody/files/anybody-latin-wdth-normal.woff2"
OUT = ROOT / "docs/brand"
# Keep in step with src/components/wordmark.tsx.
PARTS = [("Dub", 70), ("Night", 150), ("Live", 95)]
INK, SCREEN = "#060c3f", "#f5f8ff"

paths, x, top, bottom = [], 0, 0, 0
for text, width in PARTS:
    font = instantiateVariableFont(TTFont(FONT), {"wdth": width, "wght": 800})
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    for char in text:
        glyph = glyphs[cmap[ord(char)]]
        pen = SVGPathPen(glyphs, ntos=lambda n: str(round(n, 1)))
        glyph.draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))
        paths.append(pen.getCommands())
        bounds = BoundsPen(glyphs)
        glyph.draw(bounds)
        bottom, top = min(bottom, bounds.bounds[1]), max(top, bounds.bounds[3])
        x += glyph.width
letters = "".join(paths)
h = top - bottom


def write(name, fill, mark):
    """`mark` puts the symbol in front, as tall as the capitals plus a bit."""
    size = top * 1.35 if mark else 0
    left = size + top * 0.32 if mark else 0
    up = (size + top) / 2 if mark else top
    low = max(size - up, -bottom)
    symbol = ""
    if mark:
        k = size / 64
        symbol = (
            f'<g transform="translate(0 {-up}) scale({k:.4f})"><clipPath id="t"><rect width="64" height="64" rx="10"/></clipPath>'
            f'<g clip-path="url(#t)"><rect width="64" height="64" fill="{INK}"/><rect x="27" y="12" width="37" height="17" fill="#ffbf47"/>'
            f'<rect y="35" width="44" height="17" fill="#ffb3c4"/><rect x="20" width="7" height="64" fill="{SCREEN}"/></g></g>'
        )
    (OUT / name).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 {-up:.0f} {left + x:.0f} {up + low:.0f}" role="img" aria-label="DubNightLive">'
        f'{symbol}<path fill="{fill}" transform="translate({left:.0f} 0)" d="{letters}"/></svg>\n'
    )


write("wordmark-light.svg", SCREEN, False)
write("wordmark-dark.svg", INK, False)
write("lockup-light.svg", SCREEN, True)
write("lockup-dark.svg", INK, True)
print("wrote 4 SVGs, height", h)
