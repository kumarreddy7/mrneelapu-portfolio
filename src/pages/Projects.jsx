import React, { useState } from 'react';
import { Row, Col, Typography, Tag, Drawer, Button } from 'antd';
import { motion, AnimatePresence } from 'framer-motion';
import { ExternalLink, Github, Code2, Layers, Gamepad2, X, MonitorPlay, CheckCircle2 } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import GlowBorderCard from '../components/GlowBorderCard';
import './Projects.css';

const { Title, Paragraph } = Typography;

const projectsData = [
  {
    id: 1,
    title: 'Neon Nexus',
    category: 'Game Engine / Systems',
    description: 'A custom WebGL rendering engine built for high-performance browser games with advanced post-processing pipelines.',
    problem: 'Browser-based games often suffer from framerate drops and high memory overhead when handling thousands of concurrent entities.',
    solution: 'Engineered a highly optimized WebGL rendering pipeline featuring an aggressive culling system and a custom Entity Component System (ECS).',
    systemDesign: 'Client-heavy architecture utilizing SharedArrayBuffer for multi-threading calculations off the main thread, routing to a WebGL2 deferred rendering pipeline.',
    impact: 'Improved absolute frame times by 40% vs Three.js vanilla setups, supporting 10,000+ interactive entities at a locked 60FPS.',
    demo: 'WebGL rendering benchmark capturing 10k rotating cubes with real-time soft shadows.',
    tech: ['WebGL', 'TypeScript', 'GLSL', 'Vite', 'C++ (WASM)'],
    icon: <Gamepad2 size={24} />,
    color: 'var(--accent-purple)'
  },
  {
    id: 2,
    title: 'Aura Protocol',
    category: 'Scalable Platforms',
    description: 'A decentralized infrastructure orchestrator handling millions of concurrent socket connections.',
    problem: 'Massive multiplayer servers have single points of failure and struggle to scale state management globally across regions.',
    solution: 'Built a distributed backend using Rust and Tokio for raw networking speed, paired with Node.js microservices for player account APIs.',
    systemDesign: 'Event-driven pub/sub mesh running on Redis clusters. Game servers connect via raw TCP/UDP, while web clients use WebSockets.',
    impact: 'Scaled to support 1M+ concurrent users horizontally, reducing server cold-start deployment times to under 3 seconds.',
    demo: 'Live telemetry dashboard visualizing real-time packet routing across 5 global regions.',
    tech: ['Rust', 'Node.js', 'Redis', 'Docker', 'Kubernetes'],
    icon: <Layers size={24} />,
    color: 'var(--accent-blue)'
  },
  {
    id: 3,
    title: 'Visionary XR',
    category: 'Interactive XR',
    description: 'An experimental WebXR playground focusing on hand-tracking and spatial UI paradigms.',
    problem: 'Standard 2D UI paradigms do not translate well to volumetric 3D spaces, causing user fatigue and inaccurate inputs.',
    solution: 'Designed and programmed a physics-based UI framework specifically for bare-hand tracking without controllers.',
    systemDesign: 'Built on top of React Three Fiber and WebXR capabilities, utilizing a custom physics integration for robust collision detection on virtual buttons.',
    impact: 'Achieved sub-millimeter tracking accuracy precision for interface interactions. Acquired by a leading educational tech firm.',
    demo: 'First-person view of hand-tracking pinching a holographic data cube and tossing it into a folder.',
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
            A curated selection of interactive systems, engines, and scalable applications.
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
              onClick={() => setSelectedProject(project)}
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
          width="100vw"
          onClose={() => setSelectedProject(null)}
          open={!!selectedProject}
          closable={false}
          destroyOnClose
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
                onClick={() => setSelectedProject(null)} 
                style={{ position: 'fixed', top: '2rem', right: '3rem', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%', width: '48px', height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff', zIndex: 100, backdropFilter: 'blur(10px)' }}
              >
                <X size={24} />
              </button>
              
              <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '1.5rem' }}>
                  <div style={{ color: selectedProject.color, background: `${selectedProject.color}20`, padding: '1rem', borderRadius: '16px' }}>
                    {selectedProject.icon}
                  </div>
                  <div>
                    <h1 style={{ fontSize: '3rem', margin: 0, background: `linear-gradient(135deg, #fff, ${selectedProject.color})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                      {selectedProject.title}
                    </h1>
                    <span style={{ color: selectedProject.color, fontSize: '1.1rem', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 600 }}>
                      {selectedProject.category}
                    </span>
                  </div>
                </div>

                <div className="demo-placeholder" style={{ width: '100%', height: '400px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '3rem', flexDirection: 'column', gap: '1rem' }}>
                  <MonitorPlay size={48} color={selectedProject.color} opacity={0.5} />
                  <p style={{ color: '#94a3b8', fontStyle: 'italic' }}>Demo Visual: {selectedProject.demo}</p>
                </div>

                <div className="project-details-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '3rem', marginBottom: '3rem' }}>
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
                  <h3 style={{ fontSize: '1.5rem', color: '#fff', marginBottom: '1rem' }}>System Design & Architecture</h3>
                  <p style={{ color: '#cbd5e1', lineHeight: 1.8, fontSize: '1.1rem' }}>{selectedProject.systemDesign}</p>
                </div>

                <div style={{ marginBottom: '3rem' }}>
                  <h3 style={{ fontSize: '1.5rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                    <CheckCircle2 color="#3b82f6" /> System Impact
                  </h3>
                  <p style={{ color: '#94a3b8', fontSize: '1.2rem', fontWeight: 500, paddingLeft: '2rem', borderLeft: '3px solid #3b82f6' }}>
                    {selectedProject.impact}
                  </p>
                </div>

                <div style={{ marginBottom: '4rem' }}>
                  <h3 style={{ fontSize: '1.2rem', color: '#94a3b8', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Core Tech Stack</h3>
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
