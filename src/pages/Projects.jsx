import React, { useState } from 'react';
import { Row, Col, Typography, Tag, Modal, Button } from 'antd';
import { motion, AnimatePresence } from 'framer-motion';
import { ExternalLink, Github, Code2, Layers, Gamepad2 } from 'lucide-react';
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
    details: 'Neon Nexus provides a scalable architecture for handling thousands of entities in real-time. It features a custom Entity Component System (ECS) and integrates bleeding-edge WebGL2 features for lighting and PBR materials.',
    tech: ['WebGL', 'TypeScript', 'GLSL', 'Vite'],
    icon: <Gamepad2 size={24} />,
    color: 'var(--accent-purple)'
  },
  {
    id: 2,
    title: 'Aura Protocol',
    category: 'Scalable Platforms',
    description: 'A decentralized infrastructure orchestrator handling millions of concurrent socket connections.',
    details: 'Developed to eliminate single points of failure in massive multiplayer game servers. Uses Rust for the core networking loop and Node.js for management APIs.',
    tech: ['Rust', 'Node.js', 'Redis', 'Docker'],
    icon: <Layers size={24} />,
    color: 'var(--accent-blue)'
  },
  {
    id: 3,
    title: 'Visionary XR',
    category: 'Interactive XR',
    description: 'An experimental WebXR playground focusing on hand-tracking and spatial UI paradigms.',
    details: 'Explores how users interact with 3D interfaces in mixed reality without controllers. Implements pinch-to-grab, throwing physics, and transparent glass UIs in 3D space.',
    tech: ['Three.js', 'WebXR', 'React Three Fiber'],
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

        <AnimatePresence>
          {selectedProject && (
            <Modal
              open={!!selectedProject}
              onCancel={() => setSelectedProject(null)}
              footer={null}
              closeIcon={<span className="close-modal-icon">×</span>}
              className="glass-modal"
              width={700}
              centered
              destroyOnClose
            >
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
              >
                <div className="modal-header-section">
                  <div className="project-icon modal-icon" style={{ color: selectedProject.color, background: `${selectedProject.color}20` }}>
                    {selectedProject.icon}
                  </div>
                  <div>
                    <h2 className="modal-title">{selectedProject.title}</h2>
                    <span className="modal-category" style={{ color: selectedProject.color }}>{selectedProject.category}</span>
                  </div>
                </div>

                <div className="modal-content-section">
                  <h4 className="section-heading">Overview</h4>
                  <p className="modal-desc text-secondary">{selectedProject.details}</p>
                  
                  <h4 className="section-heading mt-6">Technologies Used</h4>
                  <div className="modal-tech">
                    {selectedProject.tech.map(t => (
                      <Tag key={t} className="glass-tag tech-tag">{t}</Tag>
                    ))}
                  </div>

                  <div className="modal-actions mt-8">
                    <Button type="primary" className="neon-button primary" icon={<ExternalLink size={16} />}>
                      Live Demo
                    </Button>
                    <Button className="neon-button secondary" icon={<Github size={16} />}>
                      Source Code
                    </Button>
                  </div>
                </div>
              </motion.div>
            </Modal>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
};

export default Projects;
