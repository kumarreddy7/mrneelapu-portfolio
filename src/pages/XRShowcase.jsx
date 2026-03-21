import React from 'react';
import { Typography, Button } from 'antd';
import { motion } from 'framer-motion';
import { Glasses, Play } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import GlowBorderCard from '../components/GlowBorderCard';
import './XRShowcase.css';

const { Title, Paragraph } = Typography;

const XRShowcase = () => {
  return (
    <PageTransition>
      <div className="xr-container">
        <GlowBorderCard className="xr-content-wrapper-override">
          <div className="xr-content-wrapper-inner" style={{ display: 'flex', gap: '3rem', alignItems: 'center', justifyContent: 'center' }}>
            <div className="xr-animation-container">
              <div className="cube-wrapper">
                <div className="cube">
                  <div className="face front">XR</div>
                  <div className="face back">XR</div>
                  <div className="face right">XR</div>
                  <div className="face left">XR</div>
                  <div className="face top"></div>
                  <div className="face bottom"></div>
                </div>
              </div>
              <div className="cube-shadow"></div>
            </div>

            <div className="xr-info">
              <div className="availability-badge">
                <span className="dot offline"></span> Maintenance Mode
              </div>
              
              <Title level={1} className="text-gradient xr-title">
                Spatial Canvas
              </Title>
              
              <Paragraph className="text-secondary xr-desc">
                The Interactive WebXR showcase is currently being upgraded. This space will feature WebGL and Three.js prototypes demonstrating immersive hand-tracking mechanics and spatial computing UI designed for the browser.
              </Paragraph>

              <Button type="primary" size="large" className="neon-button primary xr-btn" disabled>
                <Glasses size={18} style={{ marginRight: 8 }} /> Enter Environment
              </Button>
            </div>
          </div>
        </GlowBorderCard>
      </div>
    </PageTransition>
  );
};

export default XRShowcase;
