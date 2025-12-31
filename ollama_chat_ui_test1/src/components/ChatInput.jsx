import React, { useState, useRef, useEffect } from 'react';
import { Send, Square, ArrowUp, Paperclip, X, File, Image as ImageIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { processFile, formatFileSize } from '../utils/fileProcessing';

export function ChatInput({ onSend, disabled, isGenerating, onStop }) {
  const [input, setInput] = useState('');
  const [attachedFiles, setAttachedFiles] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setIsProcessing(true);
    
    try {
      const processedFiles = await Promise.all(
        files.map(file => processFile(file))
      );
      
      setAttachedFiles(prev => [...prev, ...processedFiles]);
    } catch (error) {
      alert(error.message);
    } finally {
      setIsProcessing(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removeFile = (index) => {
    setAttachedFiles(prev => {
      const newFiles = [...prev];
      // Revoke object URL if it exists
      if (newFiles[index].preview) {
        URL.revokeObjectURL(newFiles[index].preview);
      }
      newFiles.splice(index, 1);
      return newFiles;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if ((!input.trim() && attachedFiles.length === 0) || disabled || isProcessing) return;
    
    onSend({
      text: input,
      files: attachedFiles
    });
    
    // Clean up
    attachedFiles.forEach(file => {
      if (file.preview) {
        URL.revokeObjectURL(file.preview);
      }
    });
    
    setInput('');
    setAttachedFiles([]);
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
        
        {/* File Previews */}
        {attachedFiles.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {attachedFiles.map((file, index) => (
              <div
                key={index}
                className="relative group flex items-center gap-2 bg-secondary/50 border border-border rounded-lg px-3 py-2 max-w-xs"
              >
                {file.category === 'image' ? (
                  <>
                    <img 
                      src={file.preview} 
                      alt={file.name}
                      className="w-10 h-10 object-cover rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-10 h-10 bg-muted rounded flex items-center justify-center">
                      <File className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                    </div>
                  </>
                )}
                <button
                  onClick={() => removeFile(index)}
                  className="absolute -top-2 -right-2 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="relative flex items-end w-full p-3 bg-secondary/30 border border-border/50 rounded-2xl shadow-sm focus-within:ring-1 focus-within:ring-ring focus-within:border-ring/50 transition-all backdrop-blur-sm">
            
            {/* File Upload Button */}
            <div className="flex-shrink-0 pb-1 pl-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf"
                multiple
                onChange={handleFileSelect}
                className="hidden"
                disabled={disabled || isGenerating || isProcessing}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled || isGenerating || isProcessing}
                className={clsx(
                  "p-2 rounded-lg transition-colors",
                  disabled || isGenerating || isProcessing
                    ? "text-muted-foreground cursor-not-allowed"
                    : "text-foreground hover:bg-secondary"
                )}
                title="Attach file"
              >
                <Paperclip className="w-4 h-4" />
              </button>
            </div>

            <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message Ollama..."
                className="w-full bg-transparent border-0 focus:ring-0 resize-none py-2 px-3 min-h-[24px] max-h-[200px] text-base placeholder:text-muted-foreground focus:outline-none"
                rows={1}
                disabled={disabled || isGenerating || isProcessing}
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
                        disabled={(!input.trim() && attachedFiles.length === 0) || disabled || isProcessing}
                        className={clsx(
                            "p-2 rounded-lg transition-all",
                            (!input.trim() && attachedFiles.length === 0) || disabled || isProcessing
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
                {isProcessing ? 'Processing files...' : 'Ollama Playground can make mistakes. Consider checking important information.'}
            </p>
        </div>
      </div>
    </div>
  );
}
