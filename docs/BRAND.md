# Avianaa brand

## Logo

The logo is the word **avianaa** in a soft, rounded typeface:

- **The face in the "a":** the bowl of the first "a" holds a clean happy face (two eyes and a smile). It says "this is for kids" without saying "boys" or "girls".
- **The blue dot on the "i":** a single friendly, calm accent that works for every child.
- **Neutral colours:** black letters on light backgrounds and white letters on dark backgrounds, with no blue or pink, so it reads as gender-neutral.
- **The face "a" on its own** is the favicon, app icon and small-space mark.

Every file is pure vector outlines, so it renders identically everywhere. The wordmark is Fredoka Medium (SIL Open Font License) converted to outlines.

| File (`public/brand/`) | Use |
|---|---|
| `avianaa-logo.svg` | **Primary logo** on white or light backgrounds (black + blue dot) |
| `avianaa-logo-white.svg` | On black, dark or photo backgrounds (white + blue dot) |
| `avianaa-logo-adaptive.svg` | Switches black ↔ white with the viewer's light or dark mode (docs, email, GitHub) |
| `avianaa-logo-black.svg`, `avianaa-logo-white-mono.svg` | One colour only: print, stamps, engraving |
| `avianaa-a.svg`, `avianaa-a-white.svg`, `avianaa-a-adaptive.svg` | The face "a" mark: avatars, small spaces |
| `avianaa-app-icon.svg`, `avianaa-app-icon-light.svg` | App icon on a black or white tile |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` | Phone home screen (PWA manifest) |
| `og-image.png` | Link previews (1200×630) |

Everything is SVG for the sharpest result at any size. PNGs exist only where platforms require them: the Apple home-screen icon, Android/PWA icon sizes and link-preview images.
| `/favicon.svg` | Browser tab: black "a" in light mode, white "a" in dark mode |

In the app, use `<Wordmark />` and `<LogoMark />` from `src/components/Brand.tsx`. Both follow the current text colour, so they work on light and dark surfaces automatically.

Regenerate everything with:

```bash
python3 scripts/brand/build_logo.py   # SVGs + src/components/brand-paths.ts (needs fonttools + brotli)
node scripts/brand/render_icons.mjs   # PNG icons
```

### Rules

- **Clear space:** keep at least the height of the "a" empty on all sides.
- **Minimum size:** the wordmark at 80px wide; the face "a" at 16px.
- **Colours:** letters are only black `#111111` or white `#FFFFFF`. The dot is blue `#2F80ED`, or the same colour as the letters in one-colour use.
- **Don't:** recolour the letters, stretch, rotate, outline, add shadows, or change or remove the face in the "a".

## Colour

| Name | Hex | Use |
|---|---|---|
| Logo Black | `#111111` | Logo on light backgrounds |
| White | `#FFFFFF` | Logo on dark backgrounds |
| Avianaa Blue | `#2F80ED` | The i-dot accent |

Inside the app, the playful interface palette (grape, sun, coral, mint, sky, berry, leaf) colours subjects and realms. The logo itself stays neutral.

## Type

- **Fredoka** (rounded, friendly) for headings and the wordmark.
- **Nunito** for body text.

Both are under the SIL Open Font License and self-hosted. Body text is at least 16px, and no text is smaller than 13px except the icon labels in the bottom menu.

## Mascot

**Quizzy**, the round explorer with a star antenna, is the guide and cheerleader. Quizzy appears in the product, never inside the logo.

## Kid-friendly UI rules used across the app

- Mobile first: no sideways scrolling at 360px; every tap target is at least 44×44px.
- One main action per card, short sentences, and positive feedback that never shames.
- Colour is never the only signal: icons and words accompany it.
- Reduced-motion setting respected; everything works by keyboard and screen reader (axe-checked in tests).
