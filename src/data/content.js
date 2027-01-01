const REPOSITORY = 'https://github.com/kumarreddy7/mrneelapu-portfolio';

export const fieldAssist = {
  demo: '/field-assist/',
  source: `${REPOSITORY}/tree/main/projects/field-assist`,
};

export const plannedProjects = [
  {
    name: 'Aura Protocol',
    field: 'Multiplayer backend',
    summary: 'A multiplayer game server that decides the game state itself, with a small browser arena game to prove it.',
    problem: 'Clients can cheat, networks lag, and a single server limits how many people can play.',
    plan: 'Go game servers over WebSockets run the simulation. Clients predict their own movement and correct themselves when the server disagrees. Redis holds shared state.',
    doneWhen: 'Two browsers can play through added lag, and a load test reports players per server with the method included.',
  },
  {
    name: 'Visionary XR',
    field: 'WebXR and mixed reality',
    summary: 'A hand-tracked workspace that runs in the headset browser, with mouse controls for everyone else.',
    problem: 'Flat 2D interfaces do not carry over to 3D space. Small targets and floating panels tire people out.',
    plan: 'Three.js and WebXR with one input layer, so hands, controllers and mouse drive the same panels, placed in the real room through passthrough.',
    doneWhen: 'It runs on a Meta Quest at its display refresh rate, and opens from a link on any laptop.',
  },
  {
    name: 'Repair Guide MR',
    field: 'Unity and OpenXR',
    summary: 'A mixed reality app that guides a repair step by step, with answers supplied by Field Assist.',
    problem: 'A technician with both hands busy cannot scroll through a PDF.',
    plan: 'A Unity client pins steps to the equipment and takes voice questions. Steps are saved for when the network drops.',
    doneWhen: 'A full repair can be completed in the headset and recorded in one take.',
  },
  {
    name: 'Neon Nexus',
    field: 'Graphics and engine',
    summary: 'A small WebGL2 engine built to draw thousands of moving objects in the browser.',
    problem: 'Browser games lose frames once a scene holds thousands of moving entities.',
    plan: 'An Entity Component System with instanced drawing, so the GPU gets few, large batches, and a worker for the simulation.',
    doneWhen: 'Anyone can run the benchmark in their browser and compare it with a Three.js version.',
  },
];

// Each id names the island for that job in src/scene/stations.js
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
    area: 'Gameplay',
    detail: 'Gameplay code, car physics and particle effects, tuned to run well on Android.',
    tools: ['Unity', 'C#', 'C++', 'PlayCanvas', 'GameMaker'],
  },
  {
    area: 'Multiplayer and LiveOps',
    detail: 'Real-time multiplayer, live events, analytics and in-app purchases for released games.',
    tools: ['Photon PUN', 'PlayFab', 'WebSockets'],
  },
  {
    area: 'Web and data',
    detail: 'Full-stack apps, from interface to database.',
    tools: ['React', 'Angular', 'Flutter', 'Node.js', 'TypeScript', 'JavaScript', 'HTML and CSS', 'MySQL', 'Java', 'Python', 'Go'],
  },
];
