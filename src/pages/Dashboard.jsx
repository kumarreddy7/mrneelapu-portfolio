import React from 'react';
import { Row, Col, Typography, Tag, Button } from 'antd';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Terminal, Gamepad2, Blocks, ArrowRight, Zap, Code2, Briefcase } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import './Dashboard.css';

const { Title, Paragraph } = Typography;

const Dashboard = () => {
  const navigate = useNavigate();

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  const navCards = [
    { title: 'Projects', icon: <Blocks size={24} />, path: '/projects', color: 'var(--accent-blue)', desc: 'Systems and platforms built' },
    { title: 'Experience', icon: <Briefcase size={24} />, path: '/experience', color: 'var(--accent-purple)', desc: 'Professional journey' },
    { title: 'Skills', icon: <Code2 size={24} />, path: '/skills', color: '#10b981', desc: 'Tools & technologies' },
    { title: 'XR Showcase', icon: <Gamepad2 size={24} />, path: '/xr', color: '#ec4899', desc: 'Interactive 3D prototypes' }
  ];

  return (
    <PageTransition>
      <div className="dashboard-container">
        
        {/* Header / Hero Section */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="hero-section glass-panel">
          <div className="hero-content">
            <div className="status-badge">
              <span className="pulse-dot"></span> System Online
            </div>
            <Title level={1} className="hero-title">
              Hi, I'm <span className="text-gradient">Kumar Reddy Neelapu</span>
            </Title>
            <Title level={3} className="hero-subtitle">
              Video Game Developer
            </Title>
            <Paragraph className="hero-desc text-secondary">
              I specialize in Games, XR, and Scalable Platforms. I build premium interactive interfaces and high-performance applications designed to feel like operating systems.
            </Paragraph>
            <div className="hero-actions">
              <Button type="primary" size="large" className="neon-button primary" onClick={() => navigate('/projects')}>
                View Projects <ArrowRight size={16} style={{ marginLeft: 8 }} />
              </Button>
              <Button size="large" className="neon-button secondary" onClick={() => navigate('/experience')}>
                Experience
              </Button>
            </div>
          </div>
          <div className="hero-graphic">
            <div className="graphic-ring ring-1"></div>
            <div className="graphic-ring ring-2"></div>
            <Terminal size={64} className="graphic-icon" color="var(--accent-blue)" />
          </div>
        </motion.div>

        {/* Quick Nav Cards */}
        <div className="section-title">
          <Zap size={20} color="var(--accent-purple)" />
          <span>System Modules</span>
        </div>
        
        <motion.div 
          className="nav-cards-grid"
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          {navCards.map((card, idx) => (
            <motion.div key={idx} variants={itemVariants} className="nav-card glass-panel" onClick={() => navigate(card.path)}>
              <div className="card-icon" style={{ color: card.color, background: `${card.color}20` }}>
                {card.icon}
              </div>
              <div className="card-info">
                <h3>{card.title}</h3>
                <p>{card.desc}</p>
              </div>
              <div className="card-arrow" style={{ color: card.color }}>
                <ArrowRight size={18} />
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Skills Quick view */}
        <Row gutter={[24, 24]} className="mt-8">
          <Col xs={24} md={12}>
            <div className="skills-overview glass-panel">
               <h3>Core Proficiencies</h3>
               <div className="tags-container">
                 <Tag className="glass-tag">React / Vite</Tag>
                 <Tag className="glass-tag">TypeScript</Tag>
                 <Tag className="glass-tag">Three.js / WebGL</Tag>
                 <Tag className="glass-tag">Unity 3D / C#</Tag>
                 <Tag className="glass-tag">Node.js</Tag>
                 <Tag className="glass-tag">System Design</Tag>
               </div>
            </div>
          </Col>
          <Col xs={24} md={12}>
            <div className="stats-overview glass-panel">
               <div className="stat-box">
                 <div className="stat-val text-gradient">5+</div>
                 <div className="stat-label">Years Exp</div>
               </div>
               <div className="stat-box">
                 <div className="stat-val text-gradient">20+</div>
                 <div className="stat-label">Projects</div>
               </div>
               <div className="stat-box">
                 <div className="stat-val text-gradient">3</div>
                 <div className="stat-label">Domains</div>
               </div>
            </div>
          </Col>
        </Row>

      </div>
    </PageTransition>
  );
};

export default Dashboard;
