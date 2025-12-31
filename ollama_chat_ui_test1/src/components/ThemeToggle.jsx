import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useSettings } from '../hooks/useSettings';

export function ThemeToggle({ settings, updateSettings }) {
  const toggleTheme = () => {
    updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });
  };

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-lg hover:bg-muted transition-colors"
      title={settings.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
    >
      {settings.theme === 'dark' ? (
        <Moon className="w-5 h-5" />
      ) : (
        <Sun className="w-5 h-5" />
      )}
    </button>
  );
}

