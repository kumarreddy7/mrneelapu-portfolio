import React from 'react';
import { Typography } from 'antd';
import { motion } from 'framer-motion';
import { Server, Database, Glasses, Swords } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import GlowBorderCard from '../components/GlowBorderCard';
import './WhatIBuild.css';

const { Title, Paragraph } = Typography;

const buildData = [
  {
    title: 'Real-time Multiplayer Systems',
    description: 'Architecting scalable server-authoritative backends, deterministic netcode, and state synchronization for competitive latency-sensitive gameplay.',
    icon: <Server size={24} />,
    color: '#3b82f6'
  },
  {
    title: 'Scalable Game Mechanics',
    description: 'Designing extensible Entity Component Systems (ECS) and data-oriented implementations handling thousands of concurrent entities.',
    icon: <Swords size={24} />,
    color: '#8b5cf6'
  },
  {
    title: 'XR & Spatial Computing',
    description: 'Transforming interfaces from 2D planes into immersive 3D/AR environments using WebXR, Three.js, and hand-tracking interactions.',
    icon: <Glasses size={24} />,
    color: '#ec4899'
  },
  {
    title: 'Data-driven Game Systems',
    description: 'Engineering robust LiveOps infrastructure, player telemetry, and dynamic balancing systems leveraging persistent databases.',
    icon: <Database size={24} />,
    color: '#10b981'
  }
];

const WhatIBuild = () => {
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

  return (
    <PageTransition>
      <div className="what-i-build-container">
        <div className="page-header" style={{ marginBottom: '4rem' }}>
          <Title level={1} className="text-gradient" style={{ fontSize: 48, marginBottom: 8 }}>What I Build</Title>
          <Paragraph className="text-secondary" style={{ fontSize: 18, maxWidth: 650 }}>
            Systems and platforms engineered for maximum scalability, deterministic behavior, and immersive engagement.
          </Paragraph>
        </div>

        <motion.div 
          className="build-grid"
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.1 }}
        >
          {buildData.map((item, idx) => (
            <motion.div key={idx} variants={itemVariants} style={{ height: '100%' }}>
              <GlowBorderCard className="build-card-wrapper" style={{ height: '100%' }}>
                <div className="build-icon-wrapper" style={{ color: item.color, background: `${item.color}15`, border: `1px solid ${item.color}30` }}>
                  {item.icon}
                </div>
                <h3 style={{ color: '#fff', fontSize: '1.4rem', marginTop: '1.5rem', marginBottom: '0.8rem', fontWeight: 600 }}>{item.title}</h3>
                <p style={{ color: '#94a3b8', fontSize: '1.05rem', lineHeight: 1.6 }}>{item.description}</p>
              </GlowBorderCard>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </PageTransition>
  );
};

export default WhatIBuild;
