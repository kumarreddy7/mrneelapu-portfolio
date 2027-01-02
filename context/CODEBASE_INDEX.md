# Codebase Index

Where things live, how they connect, and what to watch for when editing.

## Overview

Five static pages, two Python functions and one Go project. React 19, Vite 8 and Three.js, plain JavaScript and plain CSS. No UI library and no router. Live at <https://neelapu.dev>.

| Page | HTML | Code |
|---|---|---|
| Portfolio | `index.html` | `src/main.jsx`, `src/App.jsx`, `src/sections/`, `src/scene/` |
| Field Assist demo | `field-assist/index.html` | `src/field-assist/` |
| Aura Protocol demo | `aura/index.html` | `src/aura/` |
| Visionary XR | `visionary/index.html` | `src/visionary/`, tracking files in `public/visionary/hands/` |
| Repair Guide MR | `repair-guide/index.html` | `src/repair/`, offline support in `public/repair-guide/sw.js`. Input code shared with Visionary XR in `src/visionary/stage.js` |
| Botuga, playable | `botuga/index.html` | `src/botuga/`, Unity build in `public/botuga/Build/` |

| Function | Job |
|---|---|
| `api/field-assist.py` | Answers questions for the Field Assist demo |
| `api/weather.py` | Weather, sunrise and sunset near the visitor, for the sky |

A new page needs its HTML file listed in `vite.config.js` and its title in `scripts/pages.js`.

## Commands

| Command | Purpose |
|---|---|
| `npm ci` | Install dependencies |
| `npm run dev` | Development server. Run `python api/field-assist.py` beside it for the demo API. The weather function does not run locally, so the sky follows the clock only |
| `npm run build` | Production build to `dist/` |
| `npm run lint` | ESLint |
| `python -m pytest projects/field-assist` | Python tests |
| `node --test "src/**/*.test.js"` | JavaScript tests: Aura client, sky rules, Visionary XR movement |
| `go test ./...` in `projects/aura-protocol` | Game server tests |

## Where to edit content

| To change | Edit |
|---|---|
| Projects, planned projects, jobs, skills | `src/data/content.js` |
| Headline and summary | `src/sections/Hero.jsx` |
| Contact links | `src/sections/Contact.jsx` |
| Contact form fields and messages | `src/components/ContactForm.jsx` |
| Menu and section order | `src/App.jsx` (`SECTIONS` and the list inside `<main>`) |
| Page titles, descriptions | `scripts/pages.js` |

Years of experience appear in `Hero.jsx` only. Test numbers are read from `projects/field-assist/eval/results.json` and `projects/aura-protocol/loadtest.json`.

## The 3D world

Each stop in the text has a floating island, and the camera flies between them on scroll.

| File | Job |
|---|---|
| `src/components/WorldView.jsx` | Loads the world after the text and connects it to the page |
| `src/scene/world.js` | Renderer, camera path, loading order, picking islands |
| `src/scene/islands.js` | Loads models and their day and night pictures, fades them in, moves parts |
| `src/scene/stations.js` | The list of islands and how their moving parts move |
| `src/scene/sky.js` | Sky, clouds and the reflections on moving parts |
| `src/scene/scrollView.js` | Works out which stop is being read |
| `public/world/` | One `.glb` per island, with `-day` and `-night` pictures, each also in a `-small` size |

How the realistic look works: the islands were built in Blender and lit there with real light, and the result was stored in one picture for day and one for night. The browser only shows that picture on the model, so no lights are needed and phones can run it. Parts that move are separate objects with normal materials.

- Each `data-stop` in the page must match an id in `STATIONS`, in the same order. Projects and jobs take theirs from `id` in `src/data/content.js`.
- To add an island: export a `.glb` whose still objects are one mesh named `baked`, add its four pictures, and add it to `STATIONS`.
- Small pictures load first, nearest island first. The full-size picture loads for the island being visited, and only three are kept.
- Wide screens put text left and world right. Upright phones and tablets put the world above the text. The switch is written twice, in `App.css` and `scrollView.js`.
- The world lowers its own quality if frames are slow, then stops its moving parts.
- With reduced motion on, nothing moves by itself and the camera cuts. Without WebGL 2, the page is a plain column of text.
- Screen readers skip the world. Everything it does is also in the menu.
- Models and surfaces that were not made for this site come from Poly Haven and are free for any use (CC0). See `public/world/CREDITS.md`.

## Build and page data

`npm run build` does three things: builds the pages, builds `src/entry-server.jsx`, and runs `scripts/prerender.js`, which writes the page text into the HTML so it can be read without JavaScript. The same script adds titles, share data and structured data, and writes `sitemap.xml`, `robots.txt` and `llms.txt`.

- Page titles and descriptions: `scripts/pages.js`
- Components must not touch `window` or `document` while rendering or at the top of a file, only in effects and handlers
- `public/boot.js` sets the theme and checks for WebGL 2 before first paint
- Security headers are in `vercel.json`, in separate blocks for `/botuga/`, `/visionary/` and everything else. An outside service that the browser calls must be added to `connect-src` in the right block, or the browser blocks it
- The sky of the 3D world: rules for hour and weather in `src/scene/skyState.js` (tests next to it), drawing in `sky.js`, `precipitation.js`, `bakedMaterial.js` (cloud shadows, wet ground, snow) and `life.js` (birds, fireflies, splashes), live data in `src/utils/liveSky.js` and `api/weather.py`
- Without a choice of their own, visitors get the light theme by day and the dark one at night
- HiringHat (id `wehire`) and Stepwise are private: show only the short text in `content.js` and the official link, never code. Stepwise has no link there yet

## Design

- Sky blue with dark text by day, deep navy with amber headings by night. Colours are variables in `src/base.css`. The sky's own colours are in `src/scene/sky.js`.
- Font: Archivo, bundled with the site. Large headings use its widest width.
- `src/base.css` holds shared pieces: buttons, inputs, headings. `src/App.css` and `src/field-assist/FieldAssist.css` hold page layout.
- `src/utils/theme.js` switches the theme and remembers the choice. `public/boot.js` sets it before first paint.
- Supported widths: 280px and up. Oldest browsers targeted: Chrome 88, Edge 88, Firefox 78, Safari 14.

## Field Assist

- API: `api/field-assist.py`, a Vercel Python function. `vercel.json` bundles the project files with it
- Search code, data, questions and tests: `projects/field-assist/`
- The question is kept in the page address as `?q=`, so answers can be linked

## Aura Protocol

- Server, tests, load test and notes: `projects/aura-protocol/`
- The demo runs the same server in the browser: `public/aura/server.wasm`. After changing Go code, run `projects/aura-protocol/build-wasm.sh` and commit the result, because the site build has no Go
- Movement rules exist in Go and in `src/aura/rules.js`. `testdata/movement.json` makes the tests fail if they differ

## External services

- **Web3Forms** delivers the contact form. The access key in `ContactForm.jsx` is public by design.
- **Open-Meteo** supplies the weather. Only `api/weather.py` calls it, with a place rounded to half a degree, so the browser never contacts it.

## Related

- Project build plan: [PROJECT_ROADMAP.md](PROJECT_ROADMAP.md). Only list a project as live when its demo works.

## Two views

The button in the corner switches between the page and the 3D world on the whole screen, which has its own address, `/#explore`.

- `src/utils/view.js` holds which view is on and which island is picked.
- `src/components/Explore.jsx` has the names of the islands, the bar at the bottom and the keys. It marks the text of the picked island with `data-open`.
- `src/App.css`, last part: in the world, that text is the card and the rest of the page is hidden. So every text exists once.
- `src/scene/world.js`: `getView()` says where the camera goes. Dragging, zooming and flying on the whole screen are in `placeCamera()` and the pointer handlers.
- On foot: `src/scene/walkMap.js` works out from each model where there is room to walk, and `src/scene/walker.js` moves the visitor over islands and bridges. Nobody gets behind the islands, because their backs are not modelled.
- `src/utils/sounds.js` makes all sounds in the browser. There are no sound files.
- Fine models: `public/world/<id>-hd.*`, for islands with an `hd` number in `stations.js`. Raise the number when the files are baked again: it is part of their address, and a model only fits the pictures of its own bake. `refine()` in `src/scene/islands.js` loads them on computers only, for the island being visited, and keeps two at most. Large pictures reach the graphics card in strips, one in each frame (`src/scene/pictures.js`), so that nothing stops when they arrive.
