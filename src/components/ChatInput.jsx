import React, { useState, useRef, useEffect } from 'react';
import { Send, Square, ArrowUp } from 'lucide-react';
import { clsx } from 'clsx';

export function ChatInput({ onSend, disabled, isGenerating, onStop }) {
  const [input, setInput] = useState('');
  const textareaRef = useRef(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || disabled) return;
    onSend(input);
    setInput('');
    if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="w-full bg-gradient-to-t from-background via-background to-transparent pt-10 pb-6 px-4">
      <div className="max-w-3xl mx-auto">
        <form onSubmit={handleSubmit} className="relative flex items-end w-full p-3 bg-secondary/30 border border-border/50 rounded-2xl shadow-sm focus-within:ring-1 focus-within:ring-ring focus-within:border-ring/50 transition-all backdrop-blur-sm">
            
            <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message Ollama..."
                className="w-full bg-transparent border-0 focus:ring-0 resize-none py-2 px-3 min-h-[24px] max-h-[200px] text-base placeholder:text-muted-foreground focus:outline-none"
                rows={1}
                disabled={disabled || isGenerating}
            />

            <div className="flex-shrink-0 pb-1 pr-1">
                {isGenerating ? (
                    <button
                        type="button"
                        onClick={onStop}
                        className="p-2 bg-foreground text-background rounded-lg hover:opacity-90 transition-opacity"
                        title="Stop generation"
                    >
                        <Square className="w-3 h-3 fill-current" />
                    </button>
                ) : (
                    <button
                        type="submit"
                        disabled={!input.trim() || disabled}
                        className={clsx(
                            "p-2 rounded-lg transition-all",
                            !input.trim() || disabled 
                                ? "bg-muted text-muted-foreground cursor-not-allowed" 
                                : "bg-foreground text-background hover:opacity-90"
                        )}
                    >
                        <ArrowUp className="w-4 h-4" />
                    </button>
                )}
            </div>
        </form>
        <div className="text-center mt-2">
            <p className="text-xs text-muted-foreground/50">
                Ollama Playground can make mistakes. Consider checking important information.
            </p>
        </div>
      </div>
    </div>
  );
}
