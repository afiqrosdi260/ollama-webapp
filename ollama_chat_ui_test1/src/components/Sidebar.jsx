import React from 'react';
import { MessageSquare, Plus, Trash2, X, PanelLeftClose } from 'lucide-react';
import { clsx } from 'clsx';

export function Sidebar({ 
  conversations, 
  currentId, 
  onSelect, 
  onNew, 
  onDelete, 
  isOpen, 
  onClose 
}) {
  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div className={clsx(
        "fixed md:static inset-y-0 left-0 z-50 w-[260px] bg-black md:bg-secondary/30 border-r border-border transform transition-transform duration-300 ease-in-out flex flex-col",
        isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      )}>
        <div className="p-3 flex items-center justify-between md:hidden">
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-md text-white/70">
                <PanelLeftClose className="w-5 h-5" />
            </button>
        </div>

        <div className="p-3 px-4 pt-4">
          <button
            onClick={() => {
                onNew();
                if (window.innerWidth < 768) onClose();
            }}
            className="group w-full flex items-center justify-between px-3 py-2.5 bg-transparent hover:bg-secondary/80 border border-border/50 rounded-lg transition-colors text-sm font-medium text-foreground text-left"
          >
            <div className="flex items-center gap-2">
                <div className="p-0.5 bg-foreground text-background rounded-full">
                    <Plus className="w-3.5 h-3.5" />
                </div>
                <span>New chat</span>
            </div>
            <MessageSquare className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
          {conversations.length === 0 ? (
            <div className="px-4 text-sm text-muted-foreground">
              <p>Chat history will appear here.</p>
            </div>
          ) : (
            <div>
                 <div className="px-4 py-2 text-xs font-medium text-muted-foreground/70">History</div>
                 <div className="space-y-1">
                    {conversations.map((chat) => (
                      <div
                        key={chat.id}
                        className={clsx(
                          "group relative flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer text-sm transition-colors",
                          chat.id === currentId 
                            ? "bg-secondary text-foreground font-medium" 
                            : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                        )}
                        onClick={() => {
                            onSelect(chat.id);
                            if (window.innerWidth < 768) onClose();
                        }}
                      >
                        <span className="truncate flex-1 pr-6">
                          {chat.title || 'New Chat'}
                        </span>
                        
                        {/* Hover Actions */}
                        <div className={clsx(
                            "absolute right-2 flex items-center gap-1",
                            chat.id === currentId ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                        )}>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onDelete(chat.id);
                              }}
                              className="p-1.5 hover:bg-background/80 hover:text-destructive rounded-md transition-colors"
                              title="Delete chat"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                        </div>
                        
                        {/* Gradient overlay for long text */}
                        {chat.id !== currentId && (
                            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-background/0 to-transparent pointer-events-none group-hover:from-secondary/50" />
                        )}
                      </div>
                    ))}
                 </div>
            </div>
          )}
        </div>
        
        {/* User Profile / Settings stub could go here */}
        <div className="p-4 border-t border-border/50">
            <div className="flex items-center gap-3 px-2 py-2 text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer transition-colors">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs">
                    OP
                </div>
                <div className="flex flex-col">
                    <span className="text-foreground">Ollama User</span>
                    <span className="text-xs text-muted-foreground">Local Mode</span>
                </div>
            </div>
        </div>
      </div>
    </>
  );
}
