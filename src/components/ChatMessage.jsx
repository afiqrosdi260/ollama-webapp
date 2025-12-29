import React, { memo } from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { User, Copy, Check, Bot } from 'lucide-react';
import { clsx } from 'clsx';
import { useState } from 'react';

const CodeBlock = ({ language, children, theme }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group rounded-lg overflow-hidden my-4 border border-border/50">
      <div className="flex items-center justify-between px-4 py-2 bg-muted/50 text-xs text-muted-foreground border-b border-border/50">
        <span className="font-medium">{language || 'code'}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 hover:text-foreground transition-colors"
        >
          {copied ? (
            <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied</span>
            </>
          ) : (
            <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <SyntaxHighlighter
        language={language || 'text'}
        style={theme === 'dark' ? vscDarkPlus : vs}
        customStyle={{ 
            margin: 0, 
            padding: '1rem 1rem',
            fontSize: '0.875rem',
            lineHeight: '1.5',
            backgroundColor: theme === 'dark' ? '#0d0d0d' : '#f8f9fa' // Slightly darker background for code
        }}
        wrapLines={true}
        wrapLongLines={true}
      >
        {children}
      </SyntaxHighlighter>
    </div>
  );
};

export const ChatMessage = memo(({ message, isDark }) => {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="group w-full text-foreground border-b border-transparent">
      <div className="w-full max-w-3xl mx-auto flex gap-6 px-4 py-8 md:py-10">
        
        {/* Avatar */}
        <div className="flex-shrink-0 flex flex-col relative items-end">
          <div className={clsx(
              "w-8 h-8 rounded-sm flex items-center justify-center overflow-hidden shadow-sm",
              isUser ? "bg-secondary" : "bg-green-500/10 border border-green-500/20"
          )}>
            {isUser ? (
              <User className="w-5 h-5 text-muted-foreground" />
            ) : (
              <div className="w-full h-full bg-emerald-500 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-white" />
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="relative flex-1 overflow-hidden">
          <div className="flex items-center gap-2 mb-1">
             <span className="font-semibold text-sm">
                {isUser ? 'You' : message.model || 'Assistant'}
             </span>
          </div>

          <div className="prose prose-sm md:prose-base dark:prose-invert max-w-none break-words leading-7">
            {message.isError ? (
                <div className="text-destructive flex items-center gap-2">
                    {message.content}
                </div>
            ) : (
                <ReactMarkdown
                components={{
                    code({ node, inline, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || '');
                    return !inline && match ? (
                        <CodeBlock language={match[1]} theme={isDark ? 'dark' : 'light'} {...props}>
                        {String(children).replace(/\n$/, '')}
                        </CodeBlock>
                    ) : (
                        <code className={clsx("bg-muted px-1.5 py-0.5 rounded-md text-[0.9em] font-medium font-mono text-foreground", className)} {...props}>
                        {children}
                        </code>
                    );
                    },
                    p: ({children}) => <p className="mb-4 last:mb-0">{children}</p>,
                    a: ({node, ...props}) => <a className="text-primary underline underline-offset-4 hover:text-primary/80" {...props} />
                }}
                >
                {message.content}
                </ReactMarkdown>
            )}
            
            {message.pending && (
                 <span className="inline-block w-2 h-4 ml-1 bg-foreground animate-pulse align-middle" />
            )}
          </div>

          {/* Action Buttons (Footer) */}
          {!isUser && !message.pending && !message.isError && (
              <div className="flex items-center gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                 <button 
                    onClick={handleCopyMessage}
                    className="p-1 text-muted-foreground hover:text-foreground transition-colors"
                    title="Copy response"
                 >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                 </button>
              </div>
          )}
        </div>
      </div>
    </div>
  );
});

ChatMessage.displayName = 'ChatMessage';
