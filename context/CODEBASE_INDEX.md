# Codebase Index

Map of the repository: where things live, how they connect, and what to watch for when editing.

## Overview

Single-page portfolio site. React 19 + Vite 8, plain JavaScript (no TypeScript), plain CSS (no Tailwind or CSS modules). One Python function serves the Field Assist demo. Live at <https://mrneelapu-portfolio.vercel.app>.

| Library | Used for |
|---|---|
| antd 6 | Layout, sidebar menu, form, drawer, timeline, tags, dark theme |
| framer-motion 12 | Entrance, scroll and hover animation |
| lucide-react | Icons |
| react-router-dom 7 | One real route (`/`); everything else redirects to it |

## Commands

| Command | Purpose |
|---|---|
| `npm ci` | Install dependencies |
| `npm run dev` | Development server |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | ESLint |

## Render tree

```
index.html
└─ src/main.jsx            StrictMode root, loads index.css
   └─ src/App.jsx          antd ConfigProvider (theme tokens) + Router
      └─ layouts/MainLayout.jsx    fixed sidebar, scroll-spy
         └─ pages/Home.jsx         stacks every section on one page
            ├─ #dashboard      pages/Dashboard.jsx
            ├─ #what-i-build   pages/WhatIBuild.jsx
            ├─ #projects       pages/Projects.jsx
            ├─ #experience     pages/Experience.jsx
            ├─ #skills         pages/Skills.jsx
            ├─ #xr             pages/XRShowcase.jsx
            └─ #connect        pages/Connect.jsx
```

Navigation is by scrolling, not routing (`src/utils/scrollToSection.js`). The sidebar menu keys in `MainLayout.jsx` must match the section `id`s in `Home.jsx`. An `IntersectionObserver` highlights the section in view.

## Where to edit content

Content is hardcoded in each component file.

| To change | Edit |
|---|---|
| Name and tagline in sidebar, menu items | `src/layouts/MainLayout.jsx` (`menuItems`) |
| Hero text, quick stats, tool tags, counters | `src/pages/Dashboard.jsx` |
| Capability cards | `src/pages/WhatIBuild.jsx` (`buildData`) |
| Projects and their detail drawer | `src/pages/Projects.jsx` (`projectsData`) |
| Job history | `src/pages/Experience.jsx` (`experienceData`) |
| Skill groups | `src/pages/Skills.jsx` (`skillCategories`) |
| XR section text and cube | `src/pages/XRShowcase.jsx` |
| Social links, contact form | `src/pages/Connect.jsx` (`socialLinks`, `onFinish`) |
| Page title, favicon | `index.html`, `public/favicon.png` |

To add a section: create the page in `src/pages/`, add a `<section id="...">` to `Home.jsx`, and add a `menuItems` entry with the same key.

## Field Assist

- Web page: `field-assist/index.html` and `src/field-assist/`, built as a second Vite entry
- API: `api/field-assist.py`, a Vercel Python function. `vercel.json` bundles the project files with it
- Search code, data, questions and tests: `projects/field-assist/`

## Shared components

- `src/components/GlowBorderCard.jsx`: glass card wrapper. Props: `children`, `className`, `style`.
- `src/components/PageTransition.jsx`: fade and slide in, once, on scroll into view.

## Styling

- Colours and design variables: `:root` in `src/index.css`. antd tokens are set separately in `App.jsx`; change both together.
- Themes: dark is the default set of variables, light overrides them under `:root[data-theme='light']`. `src/utils/theme.js` switches and remembers the choice; each HTML entry sets it before first paint. Use variables, not fixed colours, for text, fills and borders.
- Utilities `.glass-panel` and `.text-gradient`: `src/index.css`.
- Each page has a matching CSS file, but every file is global once loaded. Classes used across pages:
  - `.animated-v-btn`, `.v-title`, `.v-subtitle`: defined in `Connect.css`, also used by Dashboard
  - `.page-header`: defined in `Projects.css`, used by most sections
  - `.glass-tag`: defined in `Dashboard.css`, used by Projects
- Supported widths: 280px and up. Oldest browsers targeted: Chrome 88, Edge 88, Firefox 78, Safari 14 (`vite.config.js`).
- Scroll-in animations must not set a minimum visible `amount`. Tall sections would stay blank on short screens.
- Main layout breakpoint: 992px. The sidebar collapses below it, and closes after a menu tap.

## External services

- **Web3Forms**: the contact form posts to `https://api.web3forms.com/submit`. The access key is a constant in `Connect.jsx`.
- **Google Fonts**: Inter, imported in `src/index.css`.

## Notes

- Project build plan: [PROJECT_ROADMAP.md](PROJECT_ROADMAP.md). Each project's `status` in `projectsData` must match what is really built.
- Project and skill `color` values must be hex. Alpha is added by appending two digits, which breaks with `var(--...)`.
- Years of experience appear three times in `Dashboard.jsx`, and once more as a start year in `Experience.jsx`. Update them together.
- Vendor code is split into separate chunks in `vite.config.js`.
