import { Moon, Sun } from 'lucide-react';
import { toggleTheme, useTheme } from '../utils/theme';

const ThemeToggle = () => {
  const isLight = useTheme() === 'light';
  const label = isLight ? 'Switch to dark theme' : 'Switch to light theme';
  return (
    <button type="button" className="icon-button" onClick={toggleTheme} aria-label={label} title={label}>
      {isLight ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
    </button>
  );
};

export default ThemeToggle;
