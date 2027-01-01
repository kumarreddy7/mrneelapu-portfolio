# Codebase Index

Where things live, how they connect, and what to watch for when editing.

## Overview

Two static pages and one Python function. React 19 and Vite 8, plain JavaScript and plain CSS. Three.js draws the 3D view. No UI library and no router. Live at <https://mrneelapu-portfolio.vercel.app>.

| Page | HTML | Code |
|---|---|---|
| Portfolio | `index.html` | `src/main.jsx`, `src/App.jsx`, `src/sections/` |
| Field Assist demo | `field-assist/index.html` | `src/field-assist/` |

## Commands

| Command | Purpose |
|---|---|
| `npm ci` | Install dependencies |
| `npm run dev` | Development server. Run `python api/field-assist.py` beside it for the demo API |
| `npm run build` | Production build to `dist/` |
| `npm run lint` | ESLint |
| `python -m pytest projects/field-assist` | Python tests |

## Where to edit content

| To change | Edit |
|---|---|
| Jobs, skills, planned projects | `src/data/content.js` |
| Headline and summary | `src/sections/Hero.jsx` |
| Live project text | `src/sections/Work.jsx` |
| Contact links | `src/sections/Contact.jsx` |
| Contact form fields and messages | `src/components/ContactForm.jsx` |
| Menu and section order | `src/App.jsx` (`SECTIONS` and the list inside `<main>`) |
| Page titles, descriptions | the two HTML files |

Years of experience appear in `Hero.jsx` only. Test scores on both pages come from `projects/field-assist/eval/results.json`.

## The 3D world

The page is a small floating world. Each stop in the text has an island, and the camera flies between them on scroll.

| File | Job |
|---|---|
| `src/components/WorldView.jsx` | Loads the world after the text and connects it to the page |
| `src/scene/world.js` | Renderer, lights, camera path, picking islands |
| `src/scene/stations.js` | The model on each island and its moving parts |
| `src/scene/builder.js` | Makes simple coloured shapes and merges them into few draw calls |
| `src/scene/scrollView.js` | Works out which stop is being read |

- Each `data-stop` in the page must match an id in `STATIONS`, in the same order. Jobs take theirs from `id` in `src/data/content.js`.
- To add an island: write a model function, add it to `STATIONS`, and give the text block the same `data-stop`.
- Wide screens put text left and world right. Upright phones and tablets put the world above the text. The switch is written twice, in `App.css` and `scrollView.js`.
- The world lowers its own quality if frames are slow, then stops its moving parts.
- With reduced motion on, nothing moves by itself and the camera cuts. Without WebGL 2, the page is a plain column of text.
- Screen readers skip the world. Everything it does is also in the menu.

## Design

- Mint and dark text by day, deep teal and yellow headings by night. Colours are variables in `src/base.css`. The world's own colours are `PALETTE` in `builder.js`.
- Font: Archivo, bundled with the site. Large headings use its widest width.
- `src/base.css` holds shared pieces: buttons, inputs, headings. `src/App.css` and `src/field-assist/FieldAssist.css` hold page layout.
- `src/utils/theme.js` switches the theme and remembers the choice. Each HTML file sets it before first paint.
- Supported widths: 280px and up. Oldest browsers targeted: Chrome 88, Edge 88, Firefox 78, Safari 14.

## Field Assist

- API: `api/field-assist.py`, a Vercel Python function. `vercel.json` bundles the project files with it
- Search code, data, questions and tests: `projects/field-assist/`
- The question is kept in the page address as `?q=`, so answers can be linked

## External services

- **Web3Forms** delivers the contact form. The access key in `ContactForm.jsx` is public by design.

## Related

- Project build plan: [PROJECT_ROADMAP.md](PROJECT_ROADMAP.md). Only list a project as live when its demo works.
