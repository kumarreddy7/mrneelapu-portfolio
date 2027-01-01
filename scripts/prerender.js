// Runs after the two builds. Puts the rendered text, page data and links into
// each HTML file, so the pages can be read before or without JavaScript.
import { readFile, rm, writeFile } from 'node:fs/promises';
import { experience, projects, render } from '../dist-ssr/entry-server.js';
import { PAGES, PERSON, SITE } from './pages.js';

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

const person = {
  '@type': 'Person',
  '@id': `${SITE}/#person`,
  name: PERSON,
  url: `${SITE}/`,
  jobTitle: experience[0].role,
  worksFor: { '@type': 'Organization', name: experience[0].company },
  knowsAbout: ['Unity', 'Virtual reality', 'Augmented reality', 'Game development', 'Multiplayer networking', 'Full-stack development', 'System design'],
  sameAs: ['https://github.com/kumarreddy7', 'https://linkedin.com/in/kumarkaneelapu'],
};

function structuredData(page) {
  const graph = page.path === '/'
    ? [
        { '@type': 'ProfilePage', url: `${SITE}/`, name: page.title, mainEntity: { '@id': person['@id'] } },
        person,
        { '@type': 'WebSite', url: `${SITE}/`, name: PERSON, inLanguage: 'en' },
      ]
    : [{ '@type': 'WebApplication', url: SITE + page.path, name: page.title.split(' | ')[0], description: page.description, applicationCategory: page.category ?? 'DeveloperApplication', operatingSystem: 'Any', author: person }];
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c');
}

function head(page) {
  const url = SITE + page.path;
  return [
    `<title>${escape(page.title)}</title>`,
    `<meta name="description" content="${escape(page.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${page.path === '/' ? 'profile' : 'website'}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${escape(page.title)}" />`,
    `<meta property="og:description" content="${escape(page.description)}" />`,
    `<meta property="og:image" content="${SITE}/share.jpg" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:alt" content="Realistic floating islands joined by rope bridges, around a large VR headset" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<script type="application/ld+json">${structuredData(page)}</script>`,
  ].join('\n    ');
}

for (const page of PAGES) {
  const path = `dist/${page.file}`;
  const html = await readFile(path, 'utf8');
  const filled = html
    .replace('<!--head-->', () => head(page))
    .replace('<div id="root"></div>', () => `<div id="root">${render(page.path)}</div>`);
  if (!filled.includes('rel="canonical"') || filled.includes('<div id="root"></div>')) throw new Error(`Could not fill ${path}`);
  await writeFile(path, filled);
}

await writeFile(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map(({ path }) => `  <url><loc>${SITE}${path}</loc></url>`).join('\n')}\n</urlset>\n`,
);
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

// A plain summary for AI assistants and other tools that read text.
const projectLines = projects.map(({ name, summary, detail, links = [], private: isPrivate }) => {
  const where = links.map(({ label, url }) => `${label}: ${url.startsWith('http') ? url : SITE + url}`).join('. ');
  return `- ${name}: ${[summary, detail, isPrivate && 'Ask for a walkthrough.', where].filter(Boolean).join(' ')}`;
});
const jobLines = experience.map(({ role, company, period, points }) => `- ${role}, ${company} (${period}): ${points[0]}`);
await writeFile(
  'dist/llms.txt',
  `# ${PERSON}\n\n> ${PAGES[0].description}\n\n## Work\n\n${projectLines.join('\n')}\n\n## Experience\n\n${jobLines.join('\n')}\n\n## Contact\n\n- Contact form: ${SITE}/#contact\n- LinkedIn: ${person.sameAs[1]}\n- GitHub: ${person.sameAs[0]}\n`,
);
await rm('dist-ssr', { recursive: true });
console.log(`Rendered ${PAGES.length} pages.`);
