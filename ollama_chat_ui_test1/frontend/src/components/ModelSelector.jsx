import React from 'react';
import { ChevronDown, Loader2, Sparkles } from 'lucide-react';

export function ModelSelector({ models, currentModel, onSelect, isLoading }) {
  return (
    <div className="relative group">
      <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none text-muted-foreground/50">
        {isLoading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5" />
        )}
      </div>
      <div className="absolute inset-y-0 left-0 flex items-center pl-2.5 pointer-events-none text-muted-foreground">
          <Sparkles className="w-3.5 h-3.5" />
      </div>
      <select
        value={currentModel || ''}
        onChange={(e) => onSelect(e.target.value)}
        className="appearance-none bg-transparent hover:bg-secondary/50 rounded-lg py-2 pl-8 pr-8 text-lg font-semibold text-foreground/80 hover:text-foreground focus:outline-none cursor-pointer transition-colors min-w-[140px]"
        disabled={isLoading || models.length === 0}
      >
        <option value="" disabled>
          {models.length === 0 ? 'No models' : 'Select model'}
        </option>
        {models.map((model) => (
          <option key={model.name} value={model.name} className="text-sm">
            {model.name}
          </option>
        ))}
      </select>
    </div>
  );
}
