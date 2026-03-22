import React from 'react';
import { Row, Col, Typography, Tag, Button } from 'antd';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Terminal, Gamepad2, Blocks, ArrowRight, Zap, Code2, Briefcase, MonitorPlay, Archive } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import GlowBorderCard from '../components/GlowBorderCard';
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
        {/* Header / Hero Section */}
        <GlowBorderCard className="hero-section v-hero-override">
          <div className="hero-content">
            <div className="status-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', borderRadius: '20px', color: '#60a5fa', fontSize: '0.85rem', fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '1.5rem', boxShadow: '0 0 15px rgba(59, 130, 246, 0.2)' }}>
              <span className="pulse-dot" style={{ width: '8px', height: '8px', background: '#3b82f6', borderRadius: '50%', boxShadow: '0 0 10px #3b82f6' }}></span> System Online
            </div>
            
            <Title level={1} className="hero-title v-title" style={{ fontSize: '4rem', marginBottom: '0.5rem', marginTop: 0 }}>
              <span className="text-secondary" style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.5rem' }}>Kumar Reddy Neelapu</span>
              Game Developer
            </Title>
            
            <Paragraph className="hero-desc v-subtitle" style={{ fontSize: '1.25rem', lineHeight: 1.7, marginTop: '1.5rem', color: '#cbd5e1', maxWidth: '800px' }}>
              Unity 2D, 3D, AR/VR • Senior Developer with 4+ years experience creating games, training simulations, and immersive XR solutions across PC, Mobile, and Meta Quest.
            </Paragraph>
            
            <div className="hero-actions" style={{ display: 'flex', gap: '1.5rem', marginTop: '3rem', flexWrap: 'wrap' }}>
              <button className="animated-v-btn" style={{ width: '220px' }} onClick={() => {
                document.getElementById('what-i-build')?.scrollIntoView({ behavior: 'smooth' });
              }}>
                Explore Systems <MonitorPlay size={18} />
              </button>
              
              <button 
                className="animated-v-btn ghost-override" 
                style={{ 
                  width: '220px', 
                  background: 'rgba(255,255,255,0.05)', 
                  border: '1px solid rgba(255,255,255,0.1)', 
                  animation: 'none', 
                  boxShadow: 'none' 
                }} 
                onClick={() => { document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' }); }}
              >
                View Projects <Archive size={18} />
              </button>
            </div>
          </div>
          
          {/* Quick Stats Panel */}
          <div className="quick-stats-panel" style={{ marginTop: '4rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '2.5rem' }}>
            <div className="stat-block">
              <div style={{ color: '#94a3b8', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Experience</div>
              <div style={{ color: '#fff', fontSize: '1.2rem', fontWeight: 600 }}>4+ Years</div>
            </div>
            <div className="stat-block">
              <div style={{ color: '#94a3b8', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Domains</div>
              <div style={{ color: '#fff', fontSize: '1.2rem', fontWeight: 600 }}>Games | XR | Web</div>
            </div>
            <div className="stat-block">
              <div style={{ color: '#94a3b8', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Systems</div>
              <div style={{ color: '#3b82f6', fontSize: '1.1rem', fontWeight: 600 }}>Multiplayer, LiveOps, AR/VR</div>
            </div>
            <div className="stat-block">
              <div style={{ color: '#94a3b8', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Core Tech</div>
              <div style={{ color: '#fff', fontSize: '1.1rem', fontWeight: 600 }}>Unity, Three.js, React</div>
            </div>
          </div>

          <div className="hero-graphic" style={{ position: 'absolute', right: '5%', top: '30%', transform: 'translateY(-50%)', opacity: 0.4, zIndex: -1 }}>
            <Terminal size={180} color="rgba(59, 130, 246, 0.2)" strokeWidth={1} style={{ filter: 'drop-shadow(0 0 30px rgba(59, 130, 246, 0.1))' }} />
          </div>
        </GlowBorderCard>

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
