import React from 'react';
import './GlowBorderCard.css';

const GlowBorderCard = ({ children, className = '' }) => {
  return (
    <div className={`global-glow-border-card ${className}`}>
      <div className="global-glow-border-card-inner">
        {children}
      </div>
    </div>
  );
};

export default GlowBorderCard;
