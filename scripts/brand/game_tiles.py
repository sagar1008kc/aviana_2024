"""Original tile art for the Avianaa mini games (drawn here as SVG, no outside images).

Writes /tmp/avianaa-tiles/<slug>.svg plus an HTML page that renders each one with
the Fredoka font; scripts/brand/render_tiles.mjs turns them into public/images/games/*.webp.
"""
import os

OUT = "/tmp/avianaa-tiles"
INK = "#1D1640"
GRAPE, SUN, CORAL, MINT, SKY, OCEAN, BERRY = "#8358F0", "#FFC43D", "#FF6B57", "#1FC9A0", "#3AA8F5", "#2554C7", "#E2459A"
os.makedirs(OUT, exist_ok=True)


def svg(bg: str, body: str) -> str:
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320"><rect width="320" height="320" fill="{bg}"/>{body}</svg>'


def text(x, y, s, size=40, fill=INK, weight=700, anchor="middle"):
    return f'<text x="{x}" y="{y}" font-family="Fredoka" font-weight="{weight}" font-size="{size}" fill="{fill}" text-anchor="{anchor}">{s}</text>'


def star(cx, cy, r, fill):
    import math
    pts = []
    for k in range(10):
        a = -math.pi / 2 + k * math.pi / 5
        rr = r if k % 2 == 0 else r * 0.45
        pts.append(f"{cx + rr * math.cos(a):.1f},{cy + rr * math.sin(a):.1f}")
    return f'<polygon points="{" ".join(pts)}" fill="{fill}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'


def heart(cx, cy, s, fill):
    return (f'<path transform="translate({cx} {cy}) scale({s})" d="M0 9C-9 2-14-3-14-8a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 5-5 10-14 17Z" '
            f'fill="{fill}" stroke="{INK}" stroke-width="{3 / s:.2f}" stroke-linejoin="round"/>')


tiles = {}

# Connect Four
cells, discs = [], {(5, 1): "Y", (5, 2): "R", (5, 3): "Y", (5, 4): "R", (4, 2): "Y", (4, 3): "R", (4, 4): "R", (3, 3): "Y", (3, 4): "R", (2, 4): "R", (5, 5): "Y", (4, 5): "Y", (3, 5): "Y"}
for r in range(6):
    for c in range(7):
        d = discs.get((r, c))
        cells.append(f'<circle cx="{55 + c * 34}" cy="{93 + r * 34}" r="13" fill="{ {"Y": SUN, "R": CORAL}.get(d, "#1C419C") }" stroke="{INK if d else "none"}" stroke-width="2"/>')
tiles["connect-four"] = svg("#D9EEFF", f'<circle cx="270" cy="50" r="34" fill="#FFE38A"/><rect x="28" y="66" width="264" height="222" rx="22" fill="{OCEAN}" stroke="{INK}" stroke-width="4"/>{"".join(cells)}'
                         f'<rect x="40" y="288" width="18" height="20" rx="4" fill="{INK}"/><rect x="262" y="288" width="18" height="20" rx="4" fill="{INK}"/>'
                         f'<circle cx="191" cy="33" r="15" fill="{SUN}" stroke="{INK}" stroke-width="3"/><path d="M191 52v10M185 57l6 6 6-6" stroke="{INK}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')

# Picture Sudoku: shapes instead of pictures
def shape(kind, cx, cy):
    if kind == "star": return star(cx, cy, 17, SUN)
    if kind == "heart": return heart(cx, cy - 2, 1.25, CORAL)
    if kind == "circle": return f'<circle cx="{cx}" cy="{cy}" r="14" fill="{SKY}" stroke="{INK}" stroke-width="3"/>'
    return f'<polygon points="{cx},{cy - 16} {cx + 16},{cy + 13} {cx - 16},{cy + 13}" fill="{MINT}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
grid = [["star", "heart", "circle", "tri"], ["circle", "tri", "star", "heart"], ["heart", "", "tri", ""], ["tri", "circle", "", "star"]]
parts = []
for r in range(4):
    for c in range(4):
        x, y = 44 + c * 58 + (8 if c >= 2 else 0), 48 + r * 58 + (8 if r >= 2 else 0)
        parts.append(f'<rect x="{x}" y="{y}" width="52" height="52" rx="10" fill="{"#FFF1C2" if ((r // 2) + (c // 2)) % 2 == 0 else "#FFFFFF"}" stroke="{INK}" stroke-width="2.5"/>')
        if grid[r][c]:
            parts.append(shape(grid[r][c], x + 26, y + 27))
tiles["picture-sudoku"] = svg("#DFF7EE", f'<rect x="30" y="34" width="260" height="260" rx="24" fill="{MINT}" stroke="{INK}" stroke-width="4"/>{"".join(parts)}'
                           f'<g transform="translate(228 240) rotate(-12)"><rect width="74" height="36" rx="18" fill="{CORAL}" stroke="{INK}" stroke-width="3"/>{text(37, 26, "?!", 22, "#fff")}</g>')

# Tic-Tac-Toe
xo = []
marks = {(0, 0): "X", (0, 2): "O", (1, 1): "X", (2, 0): "O", (2, 2): "X"}
for (r, c), m in marks.items():
    cx, cy = 92 + c * 68, 92 + r * 68
    if m == "X":
        xo.append(f'<path d="M{cx - 20} {cy - 20}L{cx + 20} {cy + 20}M{cx + 20} {cy - 20}L{cx - 20} {cy + 20}" stroke="{CORAL}" stroke-width="12" stroke-linecap="round"/>')
    else:
        xo.append(f'<circle cx="{cx}" cy="{cy}" r="21" fill="none" stroke="{GRAPE}" stroke-width="11"/>')
tiles["tic-tac-toe"] = svg("#EFE9FF", f'<rect x="40" y="40" width="240" height="240" rx="28" fill="#fff" stroke="{INK}" stroke-width="4"/>'
                        f'<path d="M126 62v196M194 62v196M62 126h196M62 194h196" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>{"".join(xo)}'
                        f'<path d="M66 66L254 254" stroke="{SUN}" stroke-width="8" stroke-linecap="round" opacity=".55"/>')

# Memory Match: two face-down cards and one face-up cat
cat = (f'<circle cx="0" cy="8" r="34" fill="{SUN}" stroke="{INK}" stroke-width="4"/><path d="M-30-10-24-40-6-22M30-10 24-40 6-22" fill="{SUN}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
       f'<circle cx="-12" cy="4" r="4.5" fill="{INK}"/><circle cx="12" cy="4" r="4.5" fill="{INK}"/><path d="M-8 20Q0 27 8 20" stroke="{INK}" stroke-width="4" fill="none" stroke-linecap="round"/>')
def card(x, y, rot, up):
    face = f'<g transform="translate(55 78)">{cat}</g>' if up else text(55, 100, "?", 64, "#fff")
    return f'<g transform="translate({x} {y}) rotate({rot})"><rect width="110" height="150" rx="16" fill="{"#fff" if up else GRAPE}" stroke="{INK}" stroke-width="4"/>{face}</g>'
tiles["memory"] = svg("#D9EEFF", card(30, 105, -10, False) + card(185, 95, 9, False) + card(105, 70, 0, True) + star(260, 60, 20, SUN))

# Trivia: question bubble and answer pills
pills = "".join(f'<g transform="translate({48 + (k % 2) * 118} {170 + (k // 2) * 56})"><rect width="106" height="44" rx="22" fill="{"#fff" if k != 2 else MINT}" stroke="{INK}" stroke-width="3"/>{text(53, 30, "ABCD"[k], 24)}</g>' for k in range(4))
tiles["trivia"] = svg("#FFF1C2", f'<path d="M60 40h200a24 24 0 0 1 24 24v56a24 24 0 0 1-24 24H150l-24 22v-22H60a24 24 0 0 1-24-24V64a24 24 0 0 1 24-24Z" fill="{GRAPE}" stroke="{INK}" stroke-width="4"/>'
                   f'{text(160, 118, "?", 74, "#fff")}{pills}{star(262, 268, 16, SUN)}')

# Hangman (kid version): letter blanks and hearts
blanks = "".join(f'<g transform="translate({46 + k * 58} 150)"><path d="M0 50h44" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>{text(22, 40, l, 40) if l else ""}</g>' for k, l in enumerate(["A", "", "C", ""]))
hearts = "".join(heart(90 + k * 46, 88, 1.6, CORAL if k < 3 else "#E7E3F3") for k in range(4))
keys = "".join(f'<g transform="translate({44 + k * 40} 238)"><rect width="34" height="38" rx="9" fill="#fff" stroke="{INK}" stroke-width="3"/>{text(17, 27, l, 20)}</g>' for k, l in enumerate("ABCDEFG"))
tiles["hangman"] = svg("#DFF7EE", hearts + blanks + keys)

# Puzzle Master: puzzle piece with a sum
piece = (f'<path d="M70 70h60a20 20 0 1 1 40 0h60v60a20 20 0 1 1 0 40v60h-60a20 20 0 1 0-40 0H70v-60a20 20 0 1 0 0-40Z" fill="{SKY}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>')
tiles["puzzle-master"] = svg("#EFF5FF", piece + text(150, 150, "7 + 5", 50, "#fff") + text(150, 196, "= ?", 40, "#fff") + star(262, 62, 22, SUN) + star(58, 268, 14, SUN))

# Word Hint: chat bubbles and a light bulb
bulb = (f'<g transform="translate(240 80)"><circle r="34" fill="{SUN}" stroke="{INK}" stroke-width="4"/><rect x="-14" y="30" width="28" height="20" rx="5" fill="#fff" stroke="{INK}" stroke-width="4"/>'
        f'<path d="M-50-10h-14M50-10h14M-34-44l-10-10M34-44l10-10M0-48v-14" stroke="{INK}" stroke-width="4" stroke-linecap="round"/></g>')
tiles["word-hint"] = svg("#FCE4F1", f'<path d="M34 150h150a18 18 0 0 1 18 18v40a18 18 0 0 1-18 18H70l-20 18v-18H34a18 18 0 0 1-18-18v-40a18 18 0 0 1 18-18Z" fill="#fff" stroke="{INK}" stroke-width="4"/>'
                      f'{text(108, 198, "Clue 1…", 26)}<path d="M120 246h150a18 18 0 0 1 18 18v20a18 18 0 0 1-18 18H120a18 18 0 0 1-18-18v-20a18 18 0 0 1 18-18Z" fill="{BERRY}" stroke="{INK}" stroke-width="4"/>'
                      f'{text(195, 283, "Banana!", 24, "#fff")}{bulb}')

for slug, s in tiles.items():
    with open(f"{OUT}/{slug}.svg", "w") as f:
        f.write(s)
print(len(tiles), "tiles")
