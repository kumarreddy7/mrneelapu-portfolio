import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { toggleTheme, useTheme } from '../utils/theme';
import './ThemeToggle.css';

const ThemeToggle = ({ className = '' }) => {
  const isLight = useTheme() === 'light';
  const label = isLight ? 'Switch to dark theme' : 'Switch to light theme';
  return (
    <button type="button" className={`theme-toggle ${className}`} onClick={toggleTheme} aria-label={label} title={label}>
      {isLight ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
};

export default ThemeToggle;
