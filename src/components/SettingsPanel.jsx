import React, { useState } from 'react';
import { X, Settings2, ChevronDown, ChevronUp } from 'lucide-react';

export function SettingsPanel({ settings, updateSettings, isOpen, onClose }) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
        onClick={onClose}
      />
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-sm bg-background border-l border-border shadow-lg transform transition-transform duration-200 ease-in-out">
        <div className="flex flex-col h-full">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold text-lg flex items-center gap-2">
              <Settings2 className="w-5 h-5" />
              Settings
            </h2>
            <button
              onClick={onClose}
              className="p-1 hover:bg-muted rounded transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* API URL */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Ollama API URL</label>
              <input
                type="text"
                value={settings.apiUrl}
                onChange={(e) => updateSettings({ apiUrl: e.target.value })}
                className="w-full px-3 py-2 bg-secondary/50 border border-border rounded-lg text-sm focus:ring-2 focus:ring-primary/50 focus:border-transparent outline-none"
                placeholder="http://localhost:11434"
              />
              <p className="text-xs text-muted-foreground">
                Default: http://localhost:11434
              </p>
            </div>

            {/* Temperature */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Temperature</label>
                <span className="text-sm text-muted-foreground">{settings.temperature}</span>
              </div>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={settings.temperature}
                onChange={(e) => updateSettings({ temperature: parseFloat(e.target.value) })}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Higher values make output more random, lower values more deterministic.
              </p>
            </div>

            {/* System Prompt */}
            <div className="space-y-2">
              <label className="text-sm font-medium">System Prompt</label>
              <textarea
                value={settings.systemPrompt}
                onChange={(e) => updateSettings({ systemPrompt: e.target.value })}
                rows={4}
                className="w-full px-3 py-2 bg-secondary/50 border border-border rounded-lg text-sm focus:ring-2 focus:ring-primary/50 focus:border-transparent outline-none resize-none"
                placeholder="You are a helpful assistant..."
              />
            </div>

            {/* Streaming */}
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Stream Responses</label>
              <input
                type="checkbox"
                checked={settings.stream}
                onChange={(e) => updateSettings({ stream: e.target.checked })}
                className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
              />
            </div>

            {/* Divider */}
            <div className="border-t border-border pt-6">
              <button
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="flex items-center justify-between w-full text-left mb-4"
              >
                <h3 className="text-sm font-semibold text-foreground">Advanced Model Parameters</h3>
                {showAdvanced ? (
                  <ChevronUp className="w-4 h-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                )}
              </button>
            </div>

            {showAdvanced && (
              <div className="space-y-6 animate-in slide-in-from-top-2 duration-200">

            {/* Context Window */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Context Window (num_ctx)</label>
                <span className="text-sm text-muted-foreground">{settings.numCtx?.toLocaleString() || '2048'}</span>
              </div>
              <input
                type="range"
                min="512"
                max="32768"
                step="512"
                value={settings.numCtx || 2048}
                onChange={(e) => updateSettings({ numCtx: parseInt(e.target.value) })}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>512</span>
                <span>32,768</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Maximum number of tokens in the context window. Higher values use more memory.
              </p>
            </div>

            {/* Max Tokens to Generate */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Max Tokens (num_predict)</label>
                <input
                  type="number"
                  min="-1"
                  max="32768"
                  value={settings.numPredict || -1}
                  onChange={(e) => updateSettings({ numPredict: parseInt(e.target.value) || -1 })}
                  className="w-20 px-2 py-1 bg-secondary/50 border border-border rounded text-sm text-right focus:ring-2 focus:ring-primary/50 focus:border-transparent outline-none"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Maximum tokens to generate. Use -1 for unlimited (default).
              </p>
            </div>

            {/* Top P */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Top P (Nucleus Sampling)</label>
                <span className="text-sm text-muted-foreground">{settings.topP || 0.9}</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={settings.topP || 0.9}
                onChange={(e) => updateSettings({ topP: parseFloat(e.target.value) })}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Controls diversity via nucleus sampling. Lower = more focused, Higher = more diverse.
              </p>
            </div>

            {/* Top K */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Top K</label>
                <span className="text-sm text-muted-foreground">{settings.topK || 40}</span>
              </div>
              <input
                type="range"
                min="1"
                max="100"
                step="1"
                value={settings.topK || 40}
                onChange={(e) => updateSettings({ topK: parseInt(e.target.value) })}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Limits sampling to top K most likely tokens. Lower = more deterministic.
              </p>
            </div>

            {/* Repeat Penalty */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Repeat Penalty</label>
                <span className="text-sm text-muted-foreground">{settings.repeatPenalty || 1.1}</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={settings.repeatPenalty || 1.1}
                onChange={(e) => updateSettings({ repeatPenalty: parseFloat(e.target.value) })}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Penalty for repetition. Higher values reduce repetition. 1.0 = no penalty.
              </p>
            </div>

            {/* Seed */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Random Seed</label>
                <input
                  type="number"
                  min="-1"
                  value={settings.seed || -1}
                  onChange={(e) => updateSettings({ seed: parseInt(e.target.value) || -1 })}
                  className="w-24 px-2 py-1 bg-secondary/50 border border-border rounded text-sm text-right focus:ring-2 focus:ring-primary/50 focus:border-transparent outline-none"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Seed for reproducibility. Use -1 for random (default).
              </p>
            </div>
              </div>
            )}
          </div>

          <div className="p-4 border-t border-border bg-secondary/10">
            <p className="text-xs text-center text-muted-foreground">
              Changes are saved automatically.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

