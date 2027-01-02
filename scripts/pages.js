// The public pages: used for page titles, search data, the sitemap and llms.txt.
export const SITE = 'https://neelapu.dev';
export const PERSON = 'Kumar Reddy Neelapu';

export const PAGES = [
  {
    path: '/',
    file: 'index.html',
    title: `${PERSON} | Unity, XR and full-stack developer`,
    description: 'Senior Unity developer who also builds full-stack and AI products. Games, VR training, a multiplayer server and more, shown in a 3D world.',
  },
  {
    path: '/field-assist/',
    file: 'field-assist/index.html',
    title: `Field Assist | ${PERSON}`,
    description: 'Ask an engine maintenance question and get the exact passage and page from the FAA powerplant handbook.',
  },
  {
    path: '/aura/',
    file: 'aura/index.html',
    title: `Aura Protocol | ${PERSON}`,
    description: 'A small multiplayer arena game. Add network delay, switch the fixes on and off, and feel what each one does.',
  },
  {
    path: '/botuga/',
    file: 'botuga/index.html',
    title: `Botuga | ${PERSON}`,
    description: 'A third-person shooter in an abandoned shipyard, made in Unity. Play it in the browser.',
    category: 'GameApplication',
  },
  {
    path: '/visionary/',
    file: 'visionary/index.html',
    title: `Visionary XR | ${PERSON}`,
    description: 'A workspace of floating windows that you move with your bare hands, in the browser. Works with a webcam, a mouse, touch or a headset.',
  },
  {
    path: '/repair-guide/',
    file: 'repair-guide/index.html',
    title: `Repair Guide MR | ${PERSON}`,
    description: 'Change a spark plug on an aircraft cylinder in 3D, step by step, with quotes from the FAA handbook. Works on a screen, with a webcam or in a headset.',
  },
];
