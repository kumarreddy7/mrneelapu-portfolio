# Codebase Index

Map of the repository: where things live, how they connect, and what to watch for when editing.
Indexed at commit `76df896`.

## Overview

Single-page portfolio site. React 19 + Vite 8, plain JavaScript (no TypeScript), plain CSS (no Tailwind or CSS modules). No backend, no tests. Live at <https://mrneelapu-portfolio.vercel.app>.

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

Navigation is by scrolling, not routing. The sidebar menu keys in `MainLayout.jsx` must match the section `id`s in `Home.jsx`. An `IntersectionObserver` highlights the section in view.

## Where to edit content

Content is hardcoded in each component file.

| To change | Edit |
|---|---|
| Name and tagline in sidebar, menu items | `src/layouts/MainLayout.jsx` (`menuItems`) |
| Hero text, quick stats, proficiency tags, counters | `src/pages/Dashboard.jsx` |
| Capability cards | `src/pages/WhatIBuild.jsx` (`buildData`) |
| Projects and their detail drawer | `src/pages/Projects.jsx` (`projectsData`) |
| Job history | `src/pages/Experience.jsx` (`experienceData`) |
| Skill groups | `src/pages/Skills.jsx` (`skillCategories`) |
| XR section text and cube | `src/pages/XRShowcase.jsx` |
| Social links, contact form | `src/pages/Connect.jsx` (`socialLinks`, `onFinish`) |
| Page title, favicon | `index.html`, `public/favicon.png` |

To add a section: create the page in `src/pages/`, add a `<section id="...">` to `Home.jsx`, and add a `menuItems` entry with the same key.

## Shared components

- `src/components/GlowBorderCard.jsx`: glass card wrapper. Props: `children`, `className`.
- `src/components/PageTransition.jsx`: fade and slide in, once, on scroll into view.
- `Connect.jsx` defines its own local `GlowBorderCard`, styled by `.glow-border-card` in `Connect.css`. It is separate from the shared one.

## Styling

- Colours and design variables: `:root` in `src/index.css`. antd tokens are set separately in `App.jsx`; change both together.
- Utilities `.glass-panel` and `.text-gradient`: `src/index.css`.
- Each page has a matching CSS file, but every file is global once loaded. Classes used across pages:
  - `.animated-v-btn`, `.v-title`, `.v-subtitle`: defined in `Connect.css`, also used by Dashboard
  - `.page-header`: defined in `Projects.css`, used by most sections
  - `.glass-tag`, `.neon-button`: defined in `Dashboard.css`, used by Projects and XR
- Main layout breakpoint: 992px. The sidebar collapses below it.

## External services

- **Web3Forms**: the contact form posts to `https://api.web3forms.com/submit`. The access key is a constant in `Connect.jsx`.
- **Google Fonts**: Inter, imported in `src/index.css`.

## Known issues

1. **Dashboard module cards do not navigate.** They call `navigate('/projects')` and similar, but the catch-all route redirects to `/`. They should use `scrollIntoView` like the hero buttons.
2. **Placeholder contact links** in `Connect.jsx`: Twitter, Instagram, Gmail and WhatsApp.
3. **Experience figures differ** in `Dashboard.jsx`: "4+ Years" in the hero, "5+" in the counters.
4. **`GlowBorderCard` drops the `style` prop.** Callers pass `height: '100%'`, which has no effect.
5. **Invalid tint colours.** `` `${color}20` `` breaks when `color` is a `var(--...)` value (Dashboard, Projects, Skills).
6. **Lint fails** with 8 errors and 1 warning. The errors are false positives on `motion`, because the ESLint config does not track JSX member usage. The warning is a missing `menuItems` dependency in `MainLayout.jsx`.
7. **Single large bundle**: 856 kB (276 kB gzipped), no code splitting.
8. **Unused files**: everything in `src/assets/`, plus `public/favicon.svg`, `public/game_console.png` and `public/icons.svg`.
9. **Leftover CSS**: modal styles in `Projects.css` and ring graphics in `Dashboard.css`.
10. **README** is still the Vite template text.
