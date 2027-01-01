# Codebase Index

Where things live, how they connect, and what to watch for when editing.

## Overview

Two static pages and one Python function. React 19 and Vite 8, plain JavaScript and plain CSS. No UI library and no router. Live at <https://mrneelapu-portfolio.vercel.app>.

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
| Headline, summary, key facts | `src/sections/Hero.jsx` |
| Live project panel | `src/sections/Work.jsx` |
| Contact links | `src/sections/Contact.jsx` |
| Contact form fields and messages | `src/components/ContactForm.jsx` |
| Menu and section order | `src/App.jsx` (`SECTIONS` and the list inside `<main>`) |
| Page titles, descriptions | the two HTML files |

Years of experience appear in `Hero.jsx` only. Test scores on both pages come from `projects/field-assist/eval/results.json`.

## Design

- Neutral greys, one blue accent, and the red, green and blue axis colours Unity uses. Axis red and green appear only in the 3D view.
- Font: Archivo, bundled with the site. Headings use its wider width.
- All colours are variables in `src/base.css`. Dark is the default set and light overrides it. Use the variables, not fixed colours.
- `src/base.css` holds shared pieces: buttons, inputs, headings, page width. `src/App.css` and `src/field-assist/FieldAssist.css` hold page layout.
- `src/utils/theme.js` switches the theme and remembers the choice. Each HTML file sets it before first paint.
- `src/utils/headsetScene.js` draws the headset on a 2D canvas, without WebGL. It draws only while something moves.
- Supported widths: 280px and up. Oldest browsers targeted: Chrome 88, Edge 88, Firefox 78, Safari 14.

## Field Assist

- API: `api/field-assist.py`, a Vercel Python function. `vercel.json` bundles the project files with it
- Search code, data, questions and tests: `projects/field-assist/`
- The question is kept in the page address as `?q=`, so answers can be linked

## External services

- **Web3Forms** delivers the contact form. The access key in `ContactForm.jsx` is public by design.

## Related

- Project build plan: [PROJECT_ROADMAP.md](PROJECT_ROADMAP.md). Only list a project as live when its demo works.
