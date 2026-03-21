import React from 'react';
import { Typography, Timeline } from 'antd';
import { motion } from 'framer-motion';
import { Briefcase, Crosshair, Server, Gamepad2 } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import GlowBorderCard from '../components/GlowBorderCard';
import './Experience.css';

const { Title, Paragraph } = Typography;

const experienceData = [
  {
    role: 'Lead Interactive Systems Engineer',
    company: 'Nexus Realities',
    period: '2023 - Present',
    icon: <Gamepad2 size={20} />,
    color: 'var(--accent-purple)',
    impact: [
      'Architected a distributed multiplayer game server handling up to 10k concurrent connections using Rust and WebSockets.',
      'Developed an in-house WebGL renderer for a browser-based MMO, improving framerates by 40% over off-the-shelf alternatives.',
      'Mentored a team of 4 frontend engineers on state management and performance optimization.'
    ]
  },
  {
    role: 'Platform Engineer',
    company: 'Synapse Tech',
    period: '2020 - 2023',
    icon: <Server size={20} />,
    color: 'var(--accent-blue)',
    impact: [
      'Built a scalable microservices architecture adopting Node.js and Docker, reducing deployment times to under 5 minutes.',
      'Designed highly interactive, low-latency dashboard interfaces using React and Canvas APIs.',
      'Implemented robust CI/CD pipelines ensuring zero-downtime deployments for continuous system upgrades.'
    ]
  },
  {
    role: 'Creative Developer',
    company: 'Vanguard Interfaces',
    period: '2018 - 2020',
    icon: <Crosshair size={20} />,
    color: '#10b981',
    impact: [
      'Prototyped WebVR and WebXR experiences for product visualization in the browser.',
      'Created custom UI component libraries translating complex product specs into intuitive responsive designs.',
      'Enhanced client retention by delivering highly polished, animated marketing websites.'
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
