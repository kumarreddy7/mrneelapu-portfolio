import React from 'react';
import { Row, Col, Typography, Tag } from 'antd';
import { motion } from 'framer-motion';
import { Terminal, Gamepad2, Blocks, ArrowRight, Zap, Code2, Briefcase, MonitorPlay, Archive } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import GlowBorderCard from '../components/GlowBorderCard';
import { scrollToSection } from '../utils/scrollToSection';
import './Dashboard.css';

const { Title, Paragraph } = Typography;

const Dashboard = () => {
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
    { title: 'Projects', icon: <Blocks size={24} />, section: 'projects', color: '#3b82f6', desc: 'What I am building' },
    { title: 'Experience', icon: <Briefcase size={24} />, section: 'experience', color: '#8b5cf6', desc: 'Where I have worked' },
    { title: 'Skills', icon: <Code2 size={24} />, section: 'skills', color: '#10b981', desc: 'Tools and languages' },
    { title: 'XR Showcase', icon: <Gamepad2 size={24} />, section: 'xr', color: '#ec4899', desc: 'WebXR work in progress' }
  ];

  return (
    <PageTransition>
      <div className="dashboard-container">
        {/* Hero */}
        <GlowBorderCard className="hero-section v-hero-override">
          <div className="hero-content">
            <div className="status-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', borderRadius: '20px', color: 'var(--link)', fontSize: '0.85rem', fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '1.5rem', boxShadow: '0 0 15px rgba(59, 130, 246, 0.2)' }}>
              <span className="pulse-dot" style={{ width: '8px', height: '8px', background: '#3b82f6', borderRadius: '50%', boxShadow: '0 0 10px #3b82f6' }}></span> Unity & XR
            </div>
            
            <Title level={1} className="hero-title v-title" style={{ marginBottom: '0.5rem', marginTop: 0 }}>
              <span className="hero-name">Kumar Reddy Neelapu</span>
              Game Developer
            </Title>
            
            <Paragraph className="hero-desc v-subtitle" style={{ fontSize: '1.25rem', lineHeight: 1.7, marginTop: '1.5rem', color: 'var(--text-body)', maxWidth: '800px' }}>
              Senior Unity developer with 4+ years of experience building 2D and 3D games, VR training simulations and AR apps for PC, mobile and Meta Quest.
            </Paragraph>
            
            <div className="hero-actions" style={{ display: 'flex', gap: '1.5rem', marginTop: '3rem', flexWrap: 'wrap' }}>
              <button className="animated-v-btn" style={{ width: '220px' }} onClick={() => scrollToSection('what-i-build')}>
                What I Build <MonitorPlay size={18} />
              </button>
              
              <button 
                className="animated-v-btn ghost-override" 
                style={{ 
                  width: '220px', 
                  background: 'rgba(var(--tint), 0.05)', 
                  color: 'var(--text-primary)',
                  border: '1px solid rgba(var(--tint), 0.15)',
                  animation: 'none', 
                  boxShadow: 'none' 
                }} 
                onClick={() => scrollToSection('projects')}
              >
                View Projects <Archive size={18} />
              </button>
            </div>
          </div>
          
          {/* Quick Stats Panel */}
          <div className="quick-stats-panel" style={{ marginTop: '4rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', borderTop: '1px solid rgba(var(--tint), 0.08)', paddingTop: '2.5rem' }}>
            <div className="stat-block">
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Experience</div>
              <div style={{ color: 'var(--text-primary)', fontSize: '1.2rem', fontWeight: 600 }}>4+ Years</div>
            </div>
            <div className="stat-block">
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Domains</div>
              <div style={{ color: 'var(--text-primary)', fontSize: '1.2rem', fontWeight: 600 }}>Games, XR, Web</div>
            </div>
            <div className="stat-block">
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Focus</div>
              <div style={{ color: 'var(--link)', fontSize: '1.1rem', fontWeight: 600 }}>Multiplayer, LiveOps, AR/VR</div>
            </div>
            <div className="stat-block">
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Core Tech</div>
              <div style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 600 }}>Unity, Three.js, React</div>
            </div>
          </div>

          <div className="hero-graphic" style={{ position: 'absolute', right: '5%', top: '30%', transform: 'translateY(-50%)', opacity: 0.4, zIndex: -1 }}>
            <Terminal size={180} color="rgba(59, 130, 246, 0.2)" strokeWidth={1} style={{ filter: 'drop-shadow(0 0 30px rgba(59, 130, 246, 0.1))' }} />
          </div>
        </GlowBorderCard>

        {/* Quick Nav Cards */}
        <div className="section-title">
          <Zap size={20} color="var(--accent-purple)" />
          <span>Explore</span>
        </div>
        
        <motion.div 
          className="nav-cards-grid"
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          {navCards.map((card, idx) => (
            <motion.button type="button" key={idx} variants={itemVariants} className="nav-card glass-panel" onClick={() => scrollToSection(card.section)}>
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
            </motion.button>
          ))}
        </motion.div>

        {/* Skills Quick view */}
        <Row gutter={[24, 24]} className="mt-8">
          <Col xs={24} md={12}>
            <div className="skills-overview glass-panel">
               <h3>Main Tools</h3>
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
                 <div className="stat-val text-gradient">4+</div>
                 <div className="stat-label">Years Exp</div>
               </div>
               <div className="stat-box">
                 <div className="stat-val text-gradient">5</div>
                 <div className="stat-label">Roles</div>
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
