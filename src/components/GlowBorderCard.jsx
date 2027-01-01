import React from 'react';
import './GlowBorderCard.css';

const GlowBorderCard = ({ children, className = '', style }) => {
  return (
    <div className={`global-glow-border-card ${className}`} style={style}>
      <div className="global-glow-border-card-inner">
        {children}
      </div>
    </div>
  );
};

export default GlowBorderCard;
