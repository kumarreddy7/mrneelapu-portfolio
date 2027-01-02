// Used once, at build time, to put the page text into the HTML files.
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';
import Aura from './aura/Aura';
import Botuga from './botuga/Botuga';
import Repair from './repair/Repair';
import Visionary from './visionary/Visionary';
import { experience, projects } from './data/content';
import FieldAssist from './field-assist/FieldAssist';

const PAGES = { '/': App, '/field-assist/': FieldAssist, '/aura/': Aura, '/botuga/': Botuga, '/visionary/': Visionary, '/repair-guide/': Repair };

export function render(path) {
  const Page = PAGES[path];
  return renderToString(<StrictMode><Page /></StrictMode>);
}

export { experience, projects };
