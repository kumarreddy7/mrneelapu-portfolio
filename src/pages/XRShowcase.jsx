import React from 'react';
import { Typography } from 'antd';
import PageTransition from '../components/PageTransition';
import GlowBorderCard from '../components/GlowBorderCard';
import './XRShowcase.css';

const { Title, Paragraph } = Typography;

const XRShowcase = () => {
  return (
    <PageTransition>
      <div className="xr-container">
        <GlowBorderCard className="xr-content-wrapper-override">
          <div className="xr-content-wrapper-inner">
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
                <span className="dot offline"></span> In Progress
              </div>
              
              <Title level={1} className="text-gradient xr-title">
                XR Showcase
              </Title>
              
              <Paragraph className="text-secondary xr-desc">
                I am building WebXR demos with Three.js that run in the browser, including hand tracking and 3D interfaces. They will appear here when ready.
              </Paragraph>
            </div>
          </div>
        </GlowBorderCard>
      </div>
    </PageTransition>
  );
};

export default XRShowcase;
