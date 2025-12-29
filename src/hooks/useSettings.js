import { useState, useEffect } from 'react';
import { OLLAMA_DEFAULT_URL } from '../utils/api';

const DEFAULT_SETTINGS = {
  apiUrl: OLLAMA_DEFAULT_URL,
  temperature: 0.7,
  systemPrompt: 'You are a helpful AI assistant.',
  stream: true,
  theme: 'dark',
  // Model parameters
  numCtx: 2048, // Context window size
  numPredict: -1, // Max tokens to generate (-1 = unlimited)
  topP: 0.9, // Nucleus sampling
  topK: 40, // Top-k sampling
  repeatPenalty: 1.1, // Repetition penalty
  seed: -1, // Random seed (-1 = random)
};

export function useSettings() {
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('ollama_playground_settings');
    return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
  });

  useEffect(() => {
    localStorage.setItem('ollama_playground_settings', JSON.stringify(settings));
    
    // Apply theme
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings]);

  const updateSettings = (newSettings) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  return { settings, updateSettings };
}

