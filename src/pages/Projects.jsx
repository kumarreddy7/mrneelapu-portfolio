import React, { useState } from 'react';
import { Typography, Tag, Drawer } from 'antd';
import { motion } from 'framer-motion';
import { Code2, Layers, Gamepad2, X } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import GlowBorderCard from '../components/GlowBorderCard';
import './Projects.css';

const { Title, Paragraph } = Typography;

const projectsData = [
  {
    id: 1,
    title: 'Neon Nexus',
    category: 'Game Engine',
    description: 'A custom WebGL2 rendering engine for browser games, with a post-processing pipeline.',
    problem: 'Browser games lose frames and use too much memory once a scene holds thousands of moving entities.',
    solution: 'A WebGL renderer that culls what the camera cannot see, built around a custom Entity Component System (ECS).',
    systemDesign: 'Heavy calculations run off the main thread through SharedArrayBuffer. Results feed a WebGL2 deferred rendering pipeline.',
    tech: ['WebGL', 'TypeScript', 'GLSL', 'Vite', 'C++ (WASM)'],
    icon: <Gamepad2 size={24} />,
    color: '#8b5cf6'
  },
  {
    id: 2,
    title: 'Aura Protocol',
    category: 'Multiplayer Backend',
    description: 'A distributed backend for multiplayer games, covering socket connections and player accounts.',
    problem: 'A single game server is a single point of failure, and keeping player state in sync across regions is hard.',
    solution: 'Rust and Tokio handle the networking layer. Node.js services handle the player account APIs.',
    systemDesign: 'Event-driven pub/sub on Redis clusters. Game servers connect over TCP/UDP and web clients use WebSockets.',
    tech: ['Rust', 'Node.js', 'Redis', 'Docker', 'Kubernetes'],
    icon: <Layers size={24} />,
    color: '#3b82f6'
  },
  {
    id: 3,
    title: 'Visionary XR',
    category: 'WebXR',
    description: 'A WebXR playground for testing hand tracking and spatial UI.',
    problem: 'Flat 2D interfaces do not carry over to 3D space. They tire users and make input inaccurate.',
    solution: 'A physics-based UI framework designed for bare hands, with no controllers.',
    systemDesign: 'Built on React Three Fiber and WebXR, with physics-based collision detection on virtual buttons.',
    tech: ['Three.js', 'WebXR', 'React Three Fiber', 'Cannon.js'],
    icon: <Code2 size={24} />,
    color: '#10b981'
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
          <Title level={1} className="text-gradient" style={{ fontSize: 48, marginBottom: 8 }}>Projects</Title>
          <Paragraph className="text-secondary" style={{ fontSize: 18, maxWidth: 600 }}>
            Engines, backends and XR experiments.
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
                  <span className="project-category" style={{ color: project.color }}>{project.category}</span>
                </div>
                
                <h3 className="project-title" style={{ color: '#fff', fontSize: '1.4rem', marginTop: '1rem', fontWeight: 600 }}>{project.title}</h3>
                <p className="project-desc text-secondary" style={{ marginTop: '0.8rem', lineHeight: 1.6 }}>{project.description}</p>
                
                <div className="project-tech" style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {project.tech.slice(0, 3).map(t => (
                    <Tag key={t} className="glass-tag tech-tag" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', borderRadius: '6px', padding: '4px 10px' }}>{t}</Tag>
                  ))}
                  {project.tech.length > 3 && <Tag className="glass-tag tech-tag" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', borderRadius: '6px', padding: '4px 10px' }}>+{project.tech.length - 3}</Tag>}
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
          styles={{ body: { padding: 0, background: '#020617', overflowX: 'hidden' } }}
        >
          {selectedProject && (
            <motion.div 
              className="drawer-content-container"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 50 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              style={{ minHeight: '100vh', padding: '4rem 8%', color: '#fff', position: 'relative' }}
            >
              <button
                type="button"
                aria-label="Close project details"
                onClick={() => setSelectedProject(null)}
                style={{ position: 'fixed', top: '1.5rem', right: '1.5rem', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%', width: '48px', height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff', zIndex: 100, backdropFilter: 'blur(10px)' }}
              >
                <X size={24} />
              </button>
              
              <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '1.5rem' }}>
                  <div style={{ color: selectedProject.color, background: `${selectedProject.color}20`, padding: '1rem', borderRadius: '16px' }}>
                    {selectedProject.icon}
                  </div>
                  <div>
                    <h1 style={{ fontSize: 'clamp(2rem, 8vw, 3rem)', margin: 0, background: `linear-gradient(135deg, #fff, ${selectedProject.color})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                      {selectedProject.title}
                    </h1>
                    <span style={{ color: selectedProject.color, fontSize: '1.1rem', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 600 }}>
                      {selectedProject.category}
                    </span>
                  </div>
                </div>

                <div className="project-details-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: '3rem', marginBottom: '3rem' }}>
                  <div>
                    <h3 style={{ fontSize: '1.5rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                      <span style={{ color: '#f43f5e' }}>■</span> Problem
                    </h3>
                    <p style={{ color: '#cbd5e1', lineHeight: 1.8, fontSize: '1.1rem' }}>{selectedProject.problem}</p>
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.5rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                      <span style={{ color: '#10b981' }}>■</span> Solution
                    </h3>
                    <p style={{ color: '#cbd5e1', lineHeight: 1.8, fontSize: '1.1rem' }}>{selectedProject.solution}</p>
                  </div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '2.5rem', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '3rem' }}>
                  <h3 style={{ fontSize: '1.5rem', color: '#fff', marginBottom: '1rem' }}>Architecture</h3>
                  <p style={{ color: '#cbd5e1', lineHeight: 1.8, fontSize: '1.1rem' }}>{selectedProject.systemDesign}</p>
                </div>

                <div style={{ marginBottom: '4rem' }}>
                  <h3 style={{ fontSize: '1.2rem', color: '#94a3b8', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Tech Stack</h3>
                  <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                    {selectedProject.tech.map(t => (
                      <Tag key={t} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', padding: '8px 16px', borderRadius: '8px', fontSize: '1rem' }}>{t}</Tag>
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
