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
    title: 'Multiplayer Games',
    description: 'Real-time multiplayer with Photon PUN and PlayFab, including casual mobile games such as Ludo and Rummy.',
    icon: <Server size={24} />,
    color: '#3b82f6'
  },
  {
    title: 'Gameplay Programming',
    description: 'Gameplay code, car physics and particle effects in Unity and C#, tuned to run well on Android.',
    icon: <Swords size={24} />,
    color: '#8b5cf6'
  },
  {
    title: 'AR and VR',
    description: 'VR training simulations and Web AR apps with Unity, Unreal Engine, Three.js, A-Frame and 8thWall.',
    icon: <Glasses size={24} />,
    color: '#ec4899'
  },
  {
    title: 'LiveOps',
    description: 'Live events, content scheduling, analytics and in-app purchases for released games.',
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
          <Title level={1} className="text-gradient" style={{ fontSize: 'clamp(34px, 12vw, 48px)', marginBottom: 8 }}>What I Build</Title>
          <Paragraph className="text-secondary" style={{ fontSize: 18, maxWidth: 650 }}>
            Games and XR apps, from first prototype to live operations.
          </Paragraph>
        </div>

        <motion.div 
          className="build-grid"
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
        >
          {buildData.map((item, idx) => (
            <motion.div key={idx} variants={itemVariants} style={{ height: '100%' }}>
              <GlowBorderCard className="build-card-wrapper" style={{ height: '100%' }}>
                <div className="build-icon-wrapper" style={{ color: item.color, background: `${item.color}15`, border: `1px solid ${item.color}30` }}>
                  {item.icon}
                </div>
                <h3 style={{ color: 'var(--text-primary)', fontSize: '1.4rem', marginTop: '1.5rem', marginBottom: '0.8rem', fontWeight: 600 }}>{item.title}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', lineHeight: 1.6 }}>{item.description}</p>
              </GlowBorderCard>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </PageTransition>
  );
};

export default WhatIBuild;
