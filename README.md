# GridForge — Visual CSS Grid Layout Builder

Design CSS Grid layouts visually instead of guessing `grid-template-columns` in your head. Place blocks on a canvas, stretch them across columns and rows, then copy production-ready code.

**Live demo:** https://gridforge-inky.vercel.app/

## Features

- **Visual canvas** — click any empty cell to add a block there; click a block to select it, then click a cell to move it
- **Full grid controls** — 1–12 columns, 1–8 rows, gap and padding sliders, all updating live
- **Block editor** — rename blocks, set column/row start and width/height spans, pick from a colour palette or any custom colour, duplicate or delete
- **5 one-click presets** — Dashboard, Holy Grail, Gallery, Pricing and Magazine layouts
- **Smart feedback** — live coverage percentage and overlap warnings (overlapping blocks are outlined in red)
- **Three code exports** — clean CSS, Tailwind utility classes, or a complete standalone HTML file you can download and open
- **Auto-save** — your layout is remembered in `localStorage`; nothing is uploaded anywhere

## Tech stack

- Next.js 14 (App Router)
- React 18 + TypeScript
- Tailwind CSS 3
- Fully client-side — no backend, no API keys

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Build

```bash
npm run build
npm start
```

---

Built by [Dilawar Ayaz](https://github.com/dilawarayaz) as part of a daily build-in-public portfolio series.
