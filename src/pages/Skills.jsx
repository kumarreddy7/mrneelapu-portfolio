import React from 'react';
import { Row, Col, Typography } from 'antd';
import { motion } from 'framer-motion';
import { MonitorPlay, Database, Layers, Glasses } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import GlowBorderCard from '../components/GlowBorderCard';
import './Skills.css';

const { Title, Paragraph } = Typography;

const skillCategories = [
  {
    title: 'Game Development',
    icon: <MonitorPlay size={28} />,
    color: 'var(--accent-blue)',
    skills: ['Unity 3D', 'C#', 'WebGL', 'GLSL / HLSL', 'Entity Component System (ECS)', 'Network Topology']
  },
  {
    title: 'XR & Spatial Computing',
    icon: <Glasses size={28} />,
    color: '#ec4899',
    skills: ['WebXR', 'Three.js', 'React Three Fiber', 'Hand Tracking', 'Spatial UI/UX']
  },
  {
    title: 'Frontend / UI Systems',
    icon: <Layers size={28} />,
    color: 'var(--accent-purple)',
    skills: ['React / Vite', 'TypeScript', 'Framer Motion', 'Tailwind', 'Ant Design', 'State Management']
  },
  {
    title: 'Scalable Backend Platforms',
    icon: <Database size={28} />,
    color: '#10b981',
    skills: ['Node.js', 'Rust', 'WebSockets', 'Redis', 'Docker', 'Microservices', 'PostgreSQL']
  }
];

const Skills = () => {
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 80 } }
  };

  const tagVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    show: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 100 } }
  };

  return (
    <PageTransition>
      <div className="skills-container">
        <div className="page-header">
          <Title level={1} className="text-gradient" style={{ fontSize: 48, marginBottom: 8 }}>Skills & Proficiencies</Title>
          <Paragraph className="text-secondary" style={{ fontSize: 18, maxWidth: 600 }}>
            Categorized overview of my technical stack and specialized disciplines.
          </Paragraph>
        </div>

        <motion.div 
          className="skills-grid"
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          {skillCategories.map((category, idx) => (
            <motion.div key={idx} variants={itemVariants} style={{ height: '100%' }}>
              <GlowBorderCard className="skill-category-card-wrapper" style={{ height: '100%' }}>
                <div className="skill-cat-header">
                  <div className="skill-icon" style={{ color: category.color, background: `${category.color}15` }}>
                    {category.icon}
                  </div>
                  <h2 className="skill-title" style={{ color: category.color }}>{category.title}</h2>
                </div>
                
                <motion.div 
                  className="skills-tags-wrapper"
                  variants={{
                    hidden: { opacity: 0 },
                    show: {
                      opacity: 1,
                      transition: { staggerChildren: 0.05, delayChildren: 0.2 }
                    }
                  }}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true }}
                >
                  {category.skills.map((skill, sIdx) => (
                    <motion.div key={sIdx} variants={tagVariants} className="skill-tag">
                      <span className="skill-dot" style={{ backgroundColor: category.color, boxShadow: `0 0 8px ${category.color}80` }}></span>
                      <span className="skill-name">{skill}</span>
                    </motion.div>
                  ))}
                </motion.div>
              </GlowBorderCard>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </PageTransition>
  );
};

export default Skills;
