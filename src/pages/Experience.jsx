import React from 'react';
import { Typography, Timeline } from 'antd';
import { motion } from 'framer-motion';
import { Briefcase, Crosshair, Server, Gamepad2, Glasses, Code2 } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import GlowBorderCard from '../components/GlowBorderCard';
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
      'Designed and developed immersive VR training simulations and Web AR solutions using Unity, Unreal Engine, Three.js, A-Frame, and 8thWall.',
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
      'Designed and delivered intensive training modules on full-stack development (Java, Angular, Flutter, Go, SQL).',
      'Mentored students on real-time projects and industry best practices like Agile, clean code, and design patterns.',
      'Demonstrated cross-platform software development workflows to solve complex algorithmic challenges.'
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
      'Managed Live-Ops content, scheduling, and IAP integrations to drive heavy player retention.'
    ]
  },
  {
    role: 'Game Programmer',
    company: 'GoLive Games',
    period: 'Sept 2021 - Dec 2021',
    icon: <Code2 size={20} />,
    color: '#f59e0b', // amber
    impact: [
      'Authored clean, reusable C# logic and actively participated in core level and game design pipelines.',
      'Engineered dynamic particle systems and rapidly fixed gameplay bugs during development cycles.',
      'Integrated Google AdMob and configured complex In-App Purchase ecosystems.'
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
          <Title level={1} className="text-gradient" style={{ fontSize: 48, marginBottom: 8 }}>Experience</Title>
          <Paragraph className="text-secondary" style={{ fontSize: 18, maxWidth: 600 }}>
            My professional timeline defining scalable systems and interactive interfaces.
          </Paragraph>
        </div>

        <div className="timeline-wrapper">
          <Timeline
            className="glass-timeline"
            items={experienceData.map((item, index) => ({
              color: item.color,
              dot: (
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
              children: (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.5 }}
                >
                  <GlowBorderCard className="experience-card glow-override-exp">
                    <div className="exp-card-header">
                      <div>
                        <h2 className="exp-role text-gradient">{item.role}</h2>
                        <h3 className="exp-company">{item.company}</h3>
                      </div>
                      <div className="exp-period" style={{ color: item.color, background: `${item.color}15` }}>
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
