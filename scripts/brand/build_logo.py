"""Build the Avianaa logo system as font-independent SVGs.

    python3 scripts/brand/build_logo.py

Design: the "avianaa" wordmark in a rounded geometric face (Fredoka 500,
SIL Open Font License, converted to outlines). The bowl of the first "a" holds
a clean happy face, and the "i" has a blue dot. The face "a" alone is the
favicon and app icon.

Colours are neutral: black on light backgrounds, white on dark backgrounds,
with blue as the single accent. Fully black and fully white versions exist
too.

Outputs:
  public/brand/*.svg, public/favicon.svg (switches to white in dark mode),
  src/components/brand-paths.ts (the same outlines for the React logo).
"""
from __future__ import annotations

import io
import json
import re
from pathlib import Path

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "brand"
FONT = ROOT / "node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2"

BLACK = "#111111"
WHITE = "#FFFFFF"
BLUE = "#2F80ED"
SIZE = 100          # font size in SVG units
BASE = 100          # baseline y
TRACK = -1.5        # letter-spacing in SVG units
PAD = 4

font = instantiateVariableFont(TTFont(io.BytesIO(FONT.read_bytes())), {"wght": 500})
glyphs = font.getGlyphSet()
cmap = font.getBestCmap()
hmtx = font["hmtx"]
SCALE = SIZE / font["head"].unitsPerEm
ADAPTIVE = "<style>svg{color:#111111}@media (prefers-color-scheme:dark){svg{color:#FFFFFF}}</style>"


def glyph_path(ch: str, x: float, y: float = BASE) -> str:
    pen = SVGPathPen(glyphs)
    glyphs[cmap[ord(ch)]].draw(TransformPen(pen, (SCALE, 0, 0, -SCALE, x, y)))
    return pen.getCommands()


def advance(ch: str) -> float:
    return hmtx[cmap[ord(ch)]][0] * SCALE + TRACK


def contour_boxes(ch: str) -> list[tuple[float, float, float, float]]:
    rp = DecomposingRecordingPen(glyphs)
    glyphs[cmap[ord(ch)]].draw(rp)
    boxes, cur = [], []
    for op, args in rp.value:
        cur += [p for p in args]
        if op in ("closePath", "endPath"):
            xs, ys = [p[0] for p in cur], [p[1] for p in cur]
            boxes.append((min(xs), min(ys), max(xs), max(ys)))
            cur = []
    return boxes


def a_counter(x: float, y: float = BASE) -> tuple[float, float, float]:
    """Centre and radius of the bowl (counter) of 'a' drawn at x, in SVG coords."""
    x0, y0, x1, y1 = contour_boxes("a")[1]
    return x + (x0 + x1) / 2 * SCALE, y - (y0 + y1) / 2 * SCALE, min(x1 - x0, y1 - y0) / 2 * SCALE


def i_dot(x: float, y: float = BASE) -> tuple[float, float, float]:
    x0, y0, x1, y1 = contour_boxes("i")[1]
    return x + (x0 + x1) / 2 * SCALE, y - (y0 + y1) / 2 * SCALE, (x1 - x0) / 2 * SCALE * 1.25


def face(cx: float, cy: float, r: float, color: str) -> str:
    """A clean happy face inside the 'a' bowl: two eyes and a gentle smile."""
    e, w = 0.13 * r, 0.11 * r
    return (
        f'<circle cx="{cx - 0.36 * r:.2f}" cy="{cy - 0.06 * r:.2f}" r="{e:.2f}" fill="{color}"/>'
        f'<circle cx="{cx + 0.36 * r:.2f}" cy="{cy - 0.06 * r:.2f}" r="{e:.2f}" fill="{color}"/>'
        f'<path d="M{cx - 0.24 * r:.2f} {cy + 0.3 * r:.2f}Q{cx:.2f} {cy + 0.48 * r:.2f} {cx + 0.24 * r:.2f} {cy + 0.3 * r:.2f}" fill="none" stroke="{color}" stroke-width="{w:.2f}" stroke-linecap="round"/>'
    )


_BOUNDS: dict[str, tuple[float, float, float, float]] = {}


def glyph_bounds(ch: str, x: float, y: float = BASE) -> tuple[float, float, float, float]:
    """Exact outline bounds (SVG coords) of a glyph drawn at x."""
    from fontTools.pens.boundsPen import BoundsPen
    bp = BoundsPen(glyphs)
    glyphs[cmap[ord(ch)]].draw(bp)
    x0, y0, x1, y1 = bp.bounds
    return x + x0 * SCALE, y - y1 * SCALE, x + x1 * SCALE, y - y0 * SCALE


def union(boxes):
    return min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes)


def wordmark_parts():
    letters, x = "", 0.0
    fc = dot = None
    boxes = []
    for idx, ch in enumerate("avianaa"):
        glyph = "ı" if ch == "i" else ch  # dotless i; its dot is drawn separately
        letters += glyph_path(glyph, x)
        boxes.append(glyph_bounds(glyph, x))
        if ch == "i":
            dot = i_dot(x)
        if idx == 0:
            fc = a_counter(x)
        x += advance(ch)
    x0, y0, x1, y1 = union(boxes)
    y0 = min(y0, dot[1] - dot[2])
    return letters, fc, dot, (x0 - PAD, y0 - PAD, x1 - x0 + 2 * PAD, y1 - y0 + 2 * PAD)


LETTERS, FACE, DOT, WORD_VB = wordmark_parts()


def wordmark_body(letter: str, dot: str) -> str:
    return f'<path fill="{letter}" d="{LETTERS}"/>' + face(*FACE, letter) + f'<circle cx="{DOT[0]:.2f}" cy="{DOT[1]:.2f}" r="{DOT[2]:.2f}" fill="{dot}"/>'


A_PATH = glyph_path("a", 0)
A_FACE = a_counter(0)
ax0, ay0, ax1, ay1 = glyph_bounds("a", 0)
A_SIDE = max(ax1 - ax0, ay1 - ay0) + 2 * PAD
A_VB = ((ax0 + ax1) / 2 - A_SIDE / 2, (ay0 + ay1) / 2 - A_SIDE / 2, A_SIDE, A_SIDE)


def mark_body(color: str) -> str:
    return f'<path fill="{color}" d="{A_PATH}"/>' + face(*A_FACE, color)


def svg(vb, body: str, title: str = "Avianaa", px_h: float | None = None, extra: str = "") -> str:
    x, y, w, h = vb
    size = f' width="{px_h * w / h:.0f}" height="{px_h:.0f}"' if px_h else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x:.2f} {y:.2f} {w:.2f} {h:.2f}"{size} role="img" aria-label="{title}"><title>{title}</title>{extra}{body}</svg>\n'


def tile(bg: str, glyph_color: str, n: int, rx: float, fill_ratio: float = 0.56, border: str | None = None) -> str:
    s = n * fill_ratio / max(ax1 - ax0, ay1 - ay0)
    tx = n / 2 - (ax0 + ax1) / 2 * s
    ty = n / 2 - (ay0 + ay1) / 2 * s
    stroke = f' stroke="{border}" stroke-width="{n / 80:.1f}"' if border else ""
    rect = f'<rect x="{n / 160 if border else 0:.2f}" y="{n / 160 if border else 0:.2f}" width="{n - (n / 80 if border else 0):.2f}" height="{n - (n / 80 if border else 0):.2f}" rx="{rx}" fill="{bg}"{stroke}/>'
    return svg((0, 0, n, n), rect + f'<g transform="translate({tx:.2f} {ty:.2f}) scale({s:.4f})">{mark_body(glyph_color)}</g>', px_h=n)


def header_lockup(scale: float = 1.3, fill: float = 0.8, gap_ratio: float = 0.07) -> tuple[tuple[float, float, float, float], str]:
    """Website header logo: the face "a" app-icon tile, 30% bigger than the letters, then "vianaa"."""
    h = ay1 - ay0                       # height of the plain "a"
    glyph = max(ax1 - ax0, h) * scale   # the "a" drawn 30% bigger
    side = glyph / fill                 # tile around it
    cy = (ay0 + ay1) / 2                # centred on the letters
    tx0, ty0 = 0.0, cy - side / 2
    s = glyph / max(ax1 - ax0, h)
    gx = tx0 + side / 2 - (ax0 + ax1) / 2 * s
    gy = cy - (ay0 + ay1) / 2 * s
    tile_svg = (f'<rect x="{tx0:.2f}" y="{ty0:.2f}" width="{side:.2f}" height="{side:.2f}" rx="{side * 0.24:.2f}" fill="{BLACK}"/>'
                f'<g transform="translate({gx:.2f} {gy:.2f}) scale({s:.4f})">{mark_body(WHITE)}</g>')
    # "vianaa", starting just after the tile
    x = side + h * gap_ratio - glyph_bounds("v", 0)[0]
    tail, boxes, dot = "", [], None
    for ch in "vianaa":
        g = "ı" if ch == "i" else ch
        tail += glyph_path(g, x)
        boxes.append(glyph_bounds(g, x))
        if ch == "i":
            dot = i_dot(x)
        x += advance(ch)
    bx0, by0, bx1, by1 = union(boxes)
    top = min(ty0, dot[1] - dot[2], by0)
    bottom = max(ty0 + side, by1)
    vb = (-PAD, top - PAD, bx1 + 2 * PAD, bottom - top + 2 * PAD)
    body = tile_svg + f'<path fill="{BLACK}" d="{tail}"/><circle cx="{dot[0]:.2f}" cy="{dot[1]:.2f}" r="{dot[2]:.2f}" fill="{BLUE}"/>'
    return vb, body


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.svg"):
        old.unlink()
    write = lambda name, content: (OUT / name).write_text(content)

    # Wordmark (website logo)
    write("avianaa-logo.svg", svg(WORD_VB, wordmark_body(BLACK, BLUE), px_h=64))               # light backgrounds
    write("avianaa-logo-white.svg", svg(WORD_VB, wordmark_body(WHITE, BLUE), px_h=64))         # dark backgrounds
    write("avianaa-logo-black.svg", svg(WORD_VB, wordmark_body(BLACK, BLACK), px_h=64))         # one colour (print)
    write("avianaa-logo-white-mono.svg", svg(WORD_VB, wordmark_body(WHITE, WHITE), px_h=64))    # one colour, dark
    write("avianaa-logo-adaptive.svg", svg(WORD_VB, wordmark_body("currentColor", BLUE), px_h=64, extra=ADAPTIVE))

    # Website header lockup: [a]vianaa
    HVB, HBODY = header_lockup()
    write("avianaa-header-logo.svg", svg(HVB, HBODY, px_h=64))

    # The face "a" mark
    write("avianaa-a.svg", svg(A_VB, mark_body(BLACK), px_h=64))
    write("avianaa-a-white.svg", svg(A_VB, mark_body(WHITE), px_h=64))
    write("avianaa-a-adaptive.svg", svg(A_VB, mark_body("currentColor"), px_h=64, extra=ADAPTIVE))

    # App icons (neutral black tile; a light tile for light contexts)
    write("avianaa-app-icon.svg", tile(BLACK, WHITE, 512, 112, 0.6))
    write("avianaa-app-icon-light.svg", tile(WHITE, BLACK, 512, 112, 0.6, border="#E5E5E5"))
    write("src-icon.svg", tile(BLACK, WHITE, 512, 112, 0.6))
    write("src-maskable.svg", tile(BLACK, WHITE, 512, 0, 0.5))
    write("src-apple.svg", tile(BLACK, WHITE, 180, 0, 0.6))

    # Favicon: black "a" in light browser tabs, white in dark ones.
    (ROOT / "public" / "favicon.svg").write_text(svg(A_VB, mark_body("currentColor"), extra=ADAPTIVE))

    # Share image 1200×630: wordmark + tagline
    vx, vy, vw, vh = WORD_VB
    s = 760 / vw
    tag, tx, tag_d = "Learn · Grow · Achieve", 0.0, ""
    for ch in tag:
        if ch == " ":
            tx += 24
            continue
        tag_d += glyph_path(ch, tx, 0)
        tx += advance(ch) + 2
    ts = 34 / SIZE
    og = (f'<rect width="1200" height="630" fill="#FFFFFF"/>'
          f'<g transform="translate({(1200 - vw * s) / 2 - vx * s:.2f} {150 - vy * s:.2f}) scale({s:.4f})">{wordmark_body(BLACK, BLUE)}</g>'
          f'<g transform="translate({(1200 - tx * ts) / 2:.2f} 520) scale({ts:.4f})"><path fill="#555555" d="{tag_d}"/></g>')
    write("src-og.svg", svg((0, 0, 1200, 630), og, "Avianaa — Learn, grow, achieve", px_h=630))

    # React component data
    (ROOT / "src" / "components" / "brand-paths.ts").write_text(
        "// Generated by scripts/brand/build_logo.py — do not edit by hand.\n"
        f'export const WORDMARK = {{ viewBox: "{" ".join(f"{v:.2f}" for v in WORD_VB)}", letters: "{LETTERS}", face: [{FACE[0]:.2f}, {FACE[1]:.2f}, {FACE[2]:.2f}] as const, dot: [{DOT[0]:.2f}, {DOT[1]:.2f}, {DOT[2]:.2f}] as const }};\n'
        f'export const MARK = {{ viewBox: "{" ".join(f"{v:.2f}" for v in A_VB)}", letter: "{A_PATH}", face: [{A_FACE[0]:.2f}, {A_FACE[1]:.2f}, {A_FACE[2]:.2f}] as const }};\n'
        f'export const BRAND = {{ black: "{BLACK}", white: "{WHITE}", blue: "{BLUE}" }};\n'
        f'export const HEADER_LOGO = {{ viewBox: "{" ".join(f"{v:.2f}" for v in HVB)}", body: {json.dumps(HBODY)} }};\n'
    )
    print("wrote", sorted(p.name for p in OUT.glob("*.svg")))


if __name__ == "__main__":
    main()
