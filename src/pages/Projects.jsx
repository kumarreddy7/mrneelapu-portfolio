import React, { useState } from 'react';
import { Typography, Tag, Drawer } from 'antd';
import { motion } from 'framer-motion';
import { BookOpenCheck, Gamepad2, Glasses, Layers, Wrench, X } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import GlowBorderCard from '../components/GlowBorderCard';
import { accentText } from '../utils/theme';
import './Projects.css';

const { Title, Paragraph } = Typography;

const projectsData = [
  {
    id: 1,
    title: 'Field Assist',
    status: 'Live demo',
    live: true,
    demo: '/field-assist/',
    source: 'https://github.com/kumarreddy7/mrneelapu-portfolio/tree/main/projects/field-assist',
    category: 'Search / Full Stack',
    description: 'Answers engine maintenance questions with the exact passage and page from the FAA powerplant handbook.',
    problem: 'Technicians lose time searching long manuals. A chatbot that guesses is worse than no chatbot.',
    solution: 'Search the manual, quote only what was found, cite the page, and say "not found" when too little of the question is covered.',
    systemDesign: 'A Python API ranks 1,377 page-tagged passages with BM25 keyword search, using only the standard library. A fixed question set scores every change.',
    results: 'On 24 test questions, the right page was among the three shown 22 times and the first result was fully correct 16 times. It refused 8 of 10 questions the handbook cannot answer.',
    next: 'Vector search measured against this baseline, then an optional language model that answers from the passages found.',
    tech: ['Python', 'BM25', 'React', 'Vercel Functions'],
    icon: <BookOpenCheck size={24} />,
    color: '#f59e0b'
  },
  {
    id: 2,
    title: 'Aura Protocol',
    status: 'Next up',
    category: 'Multiplayer Backend',
    description: 'A multiplayer game server that decides the game state itself, with a small browser arena game to prove it.',
    problem: 'Clients can cheat, networks lag, and a single server limits how many people can play.',
    solution: 'The server runs the simulation. Clients predict their own movement and correct themselves when the server disagrees.',
    systemDesign: 'Go game servers over WebSockets, a matchmaker, Redis for shared state, and metrics for every room.',
    doneWhen: 'Two browsers can play through added lag, and a load test reports players per server with the method included.',
    tech: ['Go', 'WebSockets', 'Redis', 'TypeScript', 'Docker'],
    icon: <Layers size={24} />,
    color: '#3b82f6'
  },
  {
    id: 3,
    title: 'Visionary XR',
    status: 'Planned',
    category: 'WebXR / Mixed Reality',
    description: 'A hand-tracked workspace that runs in the headset browser, with mouse controls for everyone else.',
    problem: 'Flat 2D interfaces do not carry over to 3D space. Small targets and floating panels tire people out.',
    solution: 'Panels and buttons designed for bare hands, placed in the real room through passthrough.',
    systemDesign: 'Three.js and WebXR with a shared input layer, so hands, controllers and mouse drive the same interface.',
    doneWhen: 'Runs on a Meta Quest at its display refresh rate, and opens from a link on any laptop.',
    tech: ['Three.js', 'WebXR', 'TypeScript'],
    icon: <Glasses size={24} />,
    color: '#10b981'
  },
  {
    id: 4,
    title: 'Repair Guide MR',
    status: 'Planned',
    category: 'Unity / AI',
    description: 'A Unity mixed reality app that guides a repair step by step, with answers supplied by Field Assist.',
    problem: 'A technician with both hands busy cannot scroll through a PDF.',
    solution: 'Steps pinned to the equipment, voice questions, and answers that cite the manual.',
    systemDesign: 'Unity and OpenXR client using the Field Assist API, with saved steps for when the network drops.',
    doneWhen: 'A full repair can be completed in the headset and recorded in one take.',
    tech: ['Unity', 'C#', 'OpenXR', 'Meta Quest'],
    icon: <Wrench size={24} />,
    color: '#ec4899'
  },
  {
    id: 5,
    title: 'Neon Nexus',
    status: 'Planned',
    category: 'Graphics / Engine',
    description: 'A small WebGL2 engine built to draw thousands of moving objects in the browser.',
    problem: 'Browser games lose frames once a scene holds thousands of moving entities.',
    solution: 'An Entity Component System (ECS) with instanced drawing, so the GPU gets few, large batches.',
    systemDesign: 'Typed-array component storage, a worker for simulation, and a WebGL2 renderer with culling.',
    doneWhen: 'A benchmark anyone can run in their browser, compared fairly with a Three.js version.',
    tech: ['TypeScript', 'WebGL2', 'GLSL'],
    icon: <Gamepad2 size={24} />,
    color: '#8b5cf6'
  }
];

const Projects = () => {
  const [selectedProject, setSelectedProject] = useState(null);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } }
  };

  return (
    <PageTransition>
      <div className="projects-container">
        <div className="page-header">
          <Title level={1} className="text-gradient" style={{ fontSize: 'clamp(34px, 12vw, 48px)', marginBottom: 8 }}>Projects</Title>
          <Paragraph className="text-secondary" style={{ fontSize: 18, maxWidth: 600 }}>
            One live, four to come. Each goes live with a demo and source code when it is done.
          </Paragraph>
        </div>

        <motion.div 
          className="projects-grid"
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          {projectsData.map(project => (
            <motion.div 
              key={project.id} 
              variants={itemVariants}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedProject(project)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedProject(project);
                }
              }}
              whileHover={{ y: -8, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              style={{ cursor: 'pointer', height: '100%' }}
            >
              <GlowBorderCard className="project-card-wrapper" style={{ height: '100%' }}>
                <div className="project-card-header">
                  <div className="project-icon" style={{ color: project.color, background: `${project.color}20` }}>
                    {project.icon}
                  </div>
                  <span className="project-category" style={{ color: accentText(project.color) }}>{project.category}</span>
                </div>
                
                <h3 className="project-title" style={{ color: 'var(--text-primary)', fontSize: '1.4rem', marginTop: '1rem', fontWeight: 600 }}>{project.title}</h3>
                <span className={`project-status ${project.live ? 'live' : ''}`}>{project.status}</span>
                <p className="project-desc text-secondary" style={{ marginTop: '0.8rem', lineHeight: 1.6 }}>{project.description}</p>
                
                <div className="project-tech" style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {project.tech.slice(0, 3).map(t => (
                    <Tag key={t} className="glass-tag tech-tag" style={{ background: 'rgba(var(--tint), 0.05)', border: '1px solid rgba(var(--tint), 0.1)', color: 'var(--text-secondary)', borderRadius: '6px', padding: '4px 10px' }}>{t}</Tag>
                  ))}
                  {project.tech.length > 3 && <Tag className="glass-tag tech-tag" style={{ background: 'rgba(var(--tint), 0.05)', border: '1px solid rgba(var(--tint), 0.1)', color: 'var(--text-secondary)', borderRadius: '6px', padding: '4px 10px' }}>+{project.tech.length - 3}</Tag>}
                </div>
              </GlowBorderCard>
            </motion.div>
          ))}
        </motion.div>

        <Drawer
          title={null}
          placement="right"
          size="100vw"
          onClose={() => setSelectedProject(null)}
          open={!!selectedProject}
          closable={false}
          destroyOnHidden
          className="portfolio-os-drawer"
          styles={{ body: { padding: 0, background: 'var(--page)', overflowX: 'hidden' } }}
        >
          {selectedProject && (
            <motion.div 
              className="drawer-content-container"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 50 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              style={{ minHeight: '100vh', padding: 'clamp(5.5rem, 12vh, 7rem) 8% 4rem', color: 'var(--text-primary)', position: 'relative' }}
            >
              <button
                type="button"
                aria-label="Close project details"
                onClick={() => setSelectedProject(null)}
                style={{ position: 'fixed', top: '1.5rem', right: '1.5rem', background: 'rgba(var(--tint), 0.1)', border: 'none', borderRadius: '50%', width: '48px', height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-primary)', zIndex: 100, backdropFilter: 'blur(10px)' }}
              >
                <X size={24} />
              </button>
              
              <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '1.5rem' }}>
                  <div style={{ color: selectedProject.color, background: `${selectedProject.color}20`, padding: '1rem', borderRadius: '16px' }}>
                    {selectedProject.icon}
                  </div>
                  <div>
                    <h1 style={{ fontSize: 'clamp(2rem, 8vw, 3rem)', margin: 0, background: `linear-gradient(135deg, var(--text-primary), ${selectedProject.color})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                      {selectedProject.title}
                    </h1>
                    <span style={{ color: accentText(selectedProject.color), fontSize: '1.1rem', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 600 }}>
                      {selectedProject.category}
                    </span>
                    <div><span className={`project-status ${selectedProject.live ? 'live' : ''}`}>{selectedProject.status}</span></div>
                  </div>
                </div>

                {selectedProject.live && (
                  <div className="project-links">
                    <a href={selectedProject.demo}>Open demo</a>
                    <a href={selectedProject.source} target="_blank" rel="noopener noreferrer">Source code</a>
                  </div>
                )}

                <div className="project-details-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: '3rem', marginBottom: '3rem' }}>
                  <div>
                    <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                      <span style={{ color: '#f43f5e' }}>■</span> Problem
                    </h3>
                    <p style={{ color: 'var(--text-body)', lineHeight: 1.8, fontSize: '1.1rem' }}>{selectedProject.problem}</p>
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                      <span style={{ color: '#10b981' }}>■</span> {selectedProject.live ? 'Solution' : 'Plan'}
                    </h3>
                    <p style={{ color: 'var(--text-body)', lineHeight: 1.8, fontSize: '1.1rem' }}>{selectedProject.solution}</p>
                  </div>
                </div>

                <div style={{ background: 'rgba(var(--tint), 0.02)', padding: '2.5rem', borderRadius: '24px', border: '1px solid rgba(var(--tint), 0.05)', marginBottom: '3rem' }}>
                  <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>Architecture</h3>
                  <p style={{ color: 'var(--text-body)', lineHeight: 1.8, fontSize: '1.1rem' }}>{selectedProject.systemDesign}</p>
                </div>

                {[['Results', selectedProject.results], ['Next', selectedProject.next], ['Done When', selectedProject.doneWhen]]
                  .filter(([, text]) => text)
                  .map(([label, text]) => (
                    <div key={label} style={{ marginBottom: '3rem' }}>
                      <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>{label}</h3>
                      <p style={{ color: 'var(--text-body)', lineHeight: 1.8, fontSize: '1.1rem' }}>{text}</p>
                    </div>
                  ))}

                <div style={{ marginBottom: '4rem' }}>
                  <h3 style={{ fontSize: '1.2rem', color: 'var(--text-secondary)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Tech Stack</h3>
                  <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                    {selectedProject.tech.map(t => (
                      <Tag key={t} style={{ background: 'rgba(var(--tint), 0.05)', border: '1px solid rgba(var(--tint), 0.1)', color: 'var(--text-primary)', padding: '8px 16px', borderRadius: '8px', fontSize: '1rem' }}>{t}</Tag>
                    ))}
                  </div>
                </div>

              </div>
            </motion.div>
          )}
        </Drawer>
      </div>
    </PageTransition>
  );
};

export default Projects;
