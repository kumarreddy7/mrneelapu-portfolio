import React from 'react';
import { Typography, Timeline } from 'antd';
import { motion } from 'framer-motion';
import { Crosshair, Server, Gamepad2, Glasses, Code2 } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import GlowBorderCard from '../components/GlowBorderCard';
import { accentText } from '../utils/theme';
import './Experience.css';

const { Title, Paragraph } = Typography;

const experienceData = [
  {
    role: 'Senior Unity Developer',
    company: 'Spatial Grid',
    period: '2025 - Present',
    icon: <Glasses size={20} />,
    color: '#8b5cf6', // purple
    impact: [
      'Designed and developed VR training simulations and Web AR solutions using Unity, Unreal Engine, Three.js, A-Frame, and 8thWall.',
      'Optimized application performance and usability through efficient rendering techniques and integrated apps with external APIs and cloud services.',
      'Mentored junior developers, reviewed code, and researched emerging AR/VR technologies.'
    ]
  },
  {
    role: 'Full Stack Dev / Technical Trainer',
    company: 'Freelance',
    period: 'Jan 2024 - Jan 2025',
    icon: <Server size={20} />,
    color: '#10b981', // green
    impact: [
      'Designed and taught training modules on full-stack development (Java, Angular, Flutter, Go, SQL).',
      'Mentored students on real-time projects and industry best practices like Agile, clean code, and design patterns.',
      'Taught cross-platform development workflows and algorithm problem solving.'
    ]
  },
  {
    role: 'Test Engineer / Associate Game Designer',
    company: 'Indium Software (CSR2)',
    period: 'Jan 2022 - Jan 2024',
    icon: <Gamepad2 size={20} />,
    color: '#3b82f6', // blue
    impact: [
      'Developed and launched live events for CSR2, contributing to over $20M in revenue and boosting daily active users.',
      'Implemented car physics systems in Unity to ensure realistic handling and integrated 3D assets across release branches.',
      'Managed Live-Ops content, scheduling, and IAP integrations to keep players coming back.'
    ]
  },
  {
    role: 'Game Programmer',
    company: 'GoLive Games',
    period: 'Sept 2021 - Dec 2021',
    icon: <Code2 size={20} />,
    color: '#f59e0b', // amber
    impact: [
      'Wrote reusable C# gameplay code and contributed to level and game design.',
      'Built particle effects and fixed gameplay bugs.',
      'Integrated Google AdMob and set up in-app purchases.'
    ]
  },
  {
    role: 'Unity Game Designer',
    company: 'Colour Moon Technologies',
    period: 'Jan 2021 - Aug 2021',
    icon: <Crosshair size={20} />,
    color: '#ec4899', // pink
    impact: [
      'Owned end-to-end development of real-time multiplayer infrastructure using Photon PUN and PlayFab.',
      'Deployed casual mobile games (Ludo, Rummy, Puzzles) and optimized code for smooth Android performance.',
      'Integrated third-party SDKs for analytics and monetization, improving session reliability for thousands of users.'
    ]
  }
];

const Experience = () => {
  return (
    <PageTransition>
      <div className="experience-container">
        <div className="page-header">
          <Title level={1} className="text-gradient" style={{ fontSize: 'clamp(34px, 12vw, 48px)', marginBottom: 8 }}>Experience</Title>
          <Paragraph className="text-secondary" style={{ fontSize: 18, maxWidth: 600 }}>
            Games, XR and training work since 2021.
          </Paragraph>
        </div>

        <div className="timeline-wrapper">
          <Timeline
            className="glass-timeline"
            items={experienceData.map((item, index) => ({
              color: item.color,
              icon: (
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2 + index * 0.1, type: 'spring' }}
                  className="timeline-icon-wrapper"
                  style={{ color: item.color, background: `${item.color}20`, borderColor: item.color }}
                >
                  {item.icon}
                </motion.div>
              ),
              content: (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5 }}
                >
                  <GlowBorderCard className="experience-card glow-override-exp">
                    <div className="exp-card-header">
                      <div>
                        <h2 className="exp-role text-gradient">{item.role}</h2>
                        <h3 className="exp-company">{item.company}</h3>
                      </div>
                      <div className="exp-period" style={{ color: accentText(item.color), background: `${item.color}15` }}>
                        {item.period}
                      </div>
                    </div>
                    
                    <ul className="exp-impact-list text-secondary">
                      {item.impact.map((point, idx) => (
                        <li key={idx}>
                          <span className="bullet-point" style={{ backgroundColor: item.color }}></span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </GlowBorderCard>
                </motion.div>
              )
            }))}
          />
        </div>
      </div>
    </PageTransition>
  );
};

export default Experience;
