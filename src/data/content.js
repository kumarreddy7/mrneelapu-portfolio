import fieldAssistScores from '../../projects/field-assist/eval/results.json';
import auraLoad from '../../projects/aura-protocol/loadtest.json';

const CODE = 'https://github.com/kumarreddy7/mrneelapu-portfolio/tree/main/projects';

// Each id names the island for that project or job. See src/scene/stations.js
// Every project has name, field (its category), summary and stack.
// HiringHat and Stepwise are private and have no stack listed yet.
export const projects = [
  {
    id: 'wehire',
    name: 'HiringHat',
    field: 'AI product',
    summary: 'A hiring platform that runs first-round interviews by voice with AI, so a small team can screen a large group.',
    detail: 'In one campus hiring drive, 229 students started the voice interview and 193 reached the end.',
    links: [{ label: 'Visit the official site', url: 'https://hiringhat.com/', main: true }],
  },
  {
    id: 'field-assist',
    name: 'Field Assist',
    field: 'AI search',
    summary:
      'Ask an aircraft engine maintenance question and get the exact passage and page from the FAA handbook. If the handbook does not cover it, the answer is "not found" instead of a guess.',
    detail: `On ${fieldAssistScores.answerable} test questions, the right page was among the three shown ${fieldAssistScores.right_page_in_top_3} times, and the first result was fully correct ${fieldAssistScores.correct_answers} times.`,
    more: [
      'Seven handbook chapters are split into 1,377 passages, each tagged with its page.',
      'A keyword ranking (BM25) finds the closest passages. If the best one covers too little of the question, the answer is "not found".',
      'Settings were tuned on 60 questions. The scores come from 34 others, 10 of which the handbook cannot answer.',
      'No language model is used, so every answer is a direct quote.',
    ],
    stack: 'Python, React',
    links: [{ label: 'Open the demo', url: '/field-assist/' }, { label: 'Source code', url: `${CODE}/field-assist` }],
    question: 'What protects the oil pump drive if the gears seize?',
  },
  {
    id: 'aura',
    name: 'Aura Protocol',
    field: 'Multiplayer systems',
    summary:
      'A multiplayer game server that decides the game state itself, with a robot arena to prove it. Turn the network delay up to 400 ms and feel how the game hides it.',
    detail: `In a load test on one ${auraLoad.machine_cores}-core machine, ${auraLoad.players} players in ${auraLoad.rooms} rooms used ${auraLoad.server_cpu_cores_used} of a core, with no dropped connections.`,
    more: [
      'The server runs 30 steps a second and decides every move and hit. Clients send only what they want to do.',
      'Your robot moves at once by prediction, then corrects itself when the server answers.',
      'When you fire, the server checks the hit against what you saw on your screen, up to a third of a second back.',
      'Sending inputs faster than real time gains nothing, and a dropped player can return with the same score.',
      'The demo runs the same Go server inside your browser. A public online server is not hosted yet.',
    ],
    stack: 'Go, WebSockets, WebAssembly, Three.js',
    links: [{ label: 'Play in your browser', url: '/aura/', main: true }, { label: 'Source code', url: `${CODE}/aura-protocol` }],
  },
  {
    id: 'stepwise',
    name: 'Stepwise',
    field: 'Education',
    summary: 'A learning platform for colleges that teaches programming by showing each step as it happens.',
    private: true,
  },
  {
    id: 'tas-shooting',
    name: 'Botuga',
    field: 'Mobile game',
    summary: 'A third-person mobile shooter in an abandoned shipyard. Waves of combat robots come for you, and you choose from rifles, lasers, rockets and grenades.',
    detail: 'In development, single player. The browser version is playable. The rules of combat are plain C# with their own tests, apart from the Unity scene code.',
    more: [
      'Seven kinds of weapon share one interface: hitscan, projectile, beam, piercing, chain, area and melee. A new kind is a new class, with no change to the others.',
      'Every hit goes through one damage pipeline: check, critical hit and distance, then shield, armour and health. Nothing else may change health.',
      'Who decides a shot is behind an interface, so an online server could replace the local one later.',
      'The camera is plain maths too. Explosions shake the picture but never the aim, and it slides in when a wall is behind you.',
      'Editor tools build the whole scene and every screen from code, then check it for missing parts.',
    ],
    stack: 'Unity 6, C#, URP',
    video: { src: '/botuga/trailer.mp4', poster: '/botuga/trailer.jpg', label: 'Botuga gameplay, 26 seconds' },
    links: [{ label: 'Play in your browser', url: '/botuga/', main: true }],
  },
  {
    id: 'visionary',
    name: 'Visionary XR',
    field: 'Extended reality',
    summary: 'A workspace of floating windows that you move with your bare hands. A webcam is enough, and a headset works from the same link.',
    detail: 'Pinch to grab, throw and stretch windows, draw in the air, and take a working gearbox apart.',
    more: [
      'Mouse, touch, webcam hands, headset hands and controllers all become the same kind of pointer, so a window does not know what moves it.',
      'Hand tracking runs on the visitor\'s device. The camera picture is not sent anywhere, and the page\'s security rules block every other address.',
      'Hands are smoothed with a one euro filter, and a lost camera picture does not drop what you hold. These rules are plain functions with their own tests.',
      'The gearbox is calculated from its 18, 15 and 48 teeth. A test checks that they mesh.',
      'The headset mode was tested with a simulated Meta Quest, not yet on a real one.',
    ],
    stack: 'WebXR, Three.js, MediaPipe, React',
    links: [{ label: 'Open the workspace', url: '/visionary/', main: true }],
  },
  {
    id: 'repair-guide',
    name: 'Repair Guide MR',
    field: 'Mixed reality',
    summary: 'Change a spark plug on an aircraft cylinder in 3D, with the page of the FAA handbook beside every step.',
    detail: 'You turn the wrenches yourself. It notices a lead pulled sideways, a dropped plug and too much torque.',
    more: [
      'Every step quotes the handbook. A test compares each quote with the handbook text, word for word, and checks its page.',
      'The repair is a set of rules apart from the 3D view, so it is tested without a browser or a headset.',
      'Questions go to Field Assist, which answers with a passage and its page, or says that the handbook does not cover it.',
      'The steps also open without a network after the first visit. Progress is kept on the device.',
      'The headset mode, in VR or in your own room, was tested with a simulated Meta Quest, not yet on a real one.',
    ],
    stack: 'WebXR, Three.js, React, Field Assist API',
    links: [{ label: 'Start the repair', url: '/repair-guide/', main: true }],
  },
  {
    id: 'quick-drop',
    name: 'Quick Drop',
    field: 'Web app',
    summary: 'Send files, text or links to another device with a 4-digit code. No account and no app.',
    detail: 'Files up to 500 MB are encrypted in the browser and uploaded. Bigger ones go straight from one browser to the other.',
    more: [
      'Each share gets its own AES-256-GCM key, made in the sender\'s browser. In link or QR mode the key never reaches the server. With a typed code the server keeps it, and the page says so.',
      'Uploads are split into encrypted 1 MB parts, so they resume after a dropped connection.',
      'One Durable Object hands out the codes and limits abuse. Another is created for each share.',
      'Two devices can pair for a two-way session, and devices on the same network can find each other.',
      'Every push runs the tests, then deploys.',
    ],
    stack: 'Cloudflare Workers, Durable Objects, WebRTC, Web Crypto',
    links: [{ label: 'Open Quick Drop', url: 'https://qdrp.pages.dev/', main: true }],
  },
];

// These have no id or links: they share one island and are not built yet.
export const plannedProjects = [
  {
    name: 'Neon Nexus',
    field: 'Graphics engine',
    stack: 'WebGL2, Web Workers',
    summary: 'A small WebGL2 engine built to draw thousands of moving objects in the browser.',
    plan: 'An Entity Component System with instanced drawing, so the GPU gets few, large batches, and a worker for the simulation.',
    doneWhen: 'Anyone can run the benchmark in their browser and compare it with a Three.js version.',
  },
];

export const experience = [
  {
    id: 'spatial-grid',
    role: 'Senior Unity Developer',
    company: 'Spatial Grid',
    period: '2025 to now',
    points: [
      'Designed and developed VR training simulations and Web AR solutions using Unity, Unreal Engine, Three.js, A-Frame and 8thWall.',
      'Improved performance through efficient rendering, and connected apps to external APIs and cloud services.',
      'Mentored junior developers, reviewed code and researched new AR/VR technology.',
    ],
  },
  {
    id: 'freelance',
    role: 'Full Stack Developer and Technical Trainer',
    company: 'Freelance',
    period: 'Jan 2024 to Jan 2025',
    points: [
      'Designed and taught training modules on full-stack development with Java, Angular, Flutter, Go and SQL.',
      'Mentored students on real projects and on Agile, clean code and design patterns.',
      'Taught cross-platform development workflows and algorithm problem solving.',
    ],
  },
  {
    id: 'indium',
    role: 'Test Engineer and Associate Game Designer',
    company: 'Indium Software (CSR2)',
    period: 'Jan 2022 to Jan 2024',
    points: [
      'Developed and launched live events for CSR2, contributing to over $20M in revenue and more daily active users.',
      'Implemented car physics in Unity for realistic handling, and integrated 3D assets across release branches.',
      'Managed LiveOps content, scheduling and in-app purchases to keep players coming back.',
    ],
  },
  {
    id: 'golive',
    role: 'Game Programmer',
    company: 'GoLive Games',
    period: 'Sept 2021 to Dec 2021',
    points: [
      'Wrote reusable C# gameplay code and contributed to level and game design.',
      'Built particle effects and fixed gameplay bugs.',
      'Integrated Google AdMob and set up in-app purchases.',
    ],
  },
  {
    id: 'colour-moon',
    role: 'Unity Game Designer',
    company: 'Colour Moon Technologies',
    period: 'Jan 2021 to Aug 2021',
    points: [
      'Owned real-time multiplayer development with Photon PUN and PlayFab from start to finish.',
      'Released casual mobile games, including Ludo, Rummy and puzzles, and tuned them to run smoothly on Android.',
      'Integrated third-party SDKs for analytics and monetization, and made sessions more reliable for thousands of users.',
    ],
  },
];

export const skills = [
  {
    area: 'AR and VR',
    detail: 'VR training simulations and Web AR apps for Meta Quest, PC and mobile.',
    tools: ['Unity', 'Unreal', 'Three.js', 'A-Frame', '8thWall'],
  },
  {
    area: 'Games and multiplayer',
    detail: 'Gameplay, car physics, real-time multiplayer and live events for released games.',
    tools: ['Unity', 'C#', 'C++', 'Go', 'Photon PUN', 'PlayFab', 'PlayCanvas', 'GameMaker'],
  },
  {
    area: 'AI products',
    detail: 'Voice interviews, and search that shows its source.',
    tools: ['Python', 'FastAPI', 'Speech and language model APIs'],
  },
  {
    area: 'Full stack',
    detail: 'Products from interface to database and hosting.',
    tools: ['TypeScript', 'JavaScript', 'React', 'Next.js', 'Angular', 'Flutter', 'Node.js', 'Java', 'Spring Boot', 'PostgreSQL', 'MySQL', 'Redis', 'Docker', 'Cloudflare'],
  },
];
