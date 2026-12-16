# Little Learners (ages 3–8)

Phaser 3 + TypeScript + Vite learning games, served by the Avianaa site at **/little-learners/**
and linked from the **More** menu.

- Magic Meadow, Bubble Letters, Apple Orchard, Memory Match, Spell It; Little (3–5) / Big (6–8) switch.
- No accounts, ads or tracking. Progress is saved in localStorage (`avianaa-little-learners-v1`).

This is its own npm package so Phaser and Vite never touch the main Next.js app.

```bash
npm --prefix little-learners ci
npm --prefix little-learners run dev     # http://localhost:5173/little-learners/
npm run build                            # root build: "prebuild" builds this into public/little-learners/, then next build
```

The build output `public/little-learners/` is generated and git-ignored.
