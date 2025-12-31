import React, { useState, useEffect, useRef } from 'react';
import { Menu, Settings2, RefreshCw, AlertCircle } from 'lucide-react';
import { useSettings } from './hooks/useSettings';
import { useConversations } from './hooks/useConversations';
import { useOllama } from './hooks/useOllama';
import { Sidebar } from './components/Sidebar';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { ModelSelector } from './components/ModelSelector';
import { SettingsPanel } from './components/SettingsPanel';
import { ThemeToggle } from './components/ThemeToggle';

function App() {
  const { settings, updateSettings } = useSettings();
  const { 
    conversations, 
    currentId, 
    setCurrentId, 
    currentChat, 
    createNewChat, 
    deleteChat, 
    updateCurrentChat 
  } = useConversations();
  
  const { 
    models, 
    isConnected, 
    isGenerating, 
    error, 
    refreshModels, 
    chat, 
    stopGeneration 
  } = useOllama(settings);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState('');
  const chatEndRef = useRef(null);
  const isProcessingRef = useRef(false);
  const currentResponseRef = useRef(null);
  const updateTimeoutRef = useRef(null);

  // Helper function to check if model supports vision
  const checkVisionSupport = (modelName) => {
    if (!modelName) return false;
    const modelLower = modelName.toLowerCase();
    return (
      modelLower.includes('vision') || 
      modelLower.includes('llava') ||
      modelLower.includes('bakllava') ||
      modelLower.includes('llama-vision') ||
      modelLower.includes('qwen-vl') ||
      modelLower.includes('minicpm-v') ||
      modelLower.includes('moondream') ||
      modelLower.includes('nomic-vision')
    );
  };

  // Initialize selected model if available
  useEffect(() => {
    if (!selectedModel && models.length > 0) {
      // Try to get from last used or default to first
      const lastUsed = localStorage.getItem('ollama_playground_last_model');
      const modelExists = models.find(m => m.name === lastUsed);
      setSelectedModel(modelExists ? lastUsed : models[0].name);
    }
  }, [models, selectedModel]);

  // Save selected model
  useEffect(() => {
    if (selectedModel) {
      localStorage.setItem('ollama_playground_last_model', selectedModel);
    }
  }, [selectedModel]);

  // Auto-scroll to bottom - throttle for performance
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
    return () => clearTimeout(timeoutId);
  }, [currentChat?.messages?.length, isGenerating]);

  // Cleanup on unmount or chat change
  useEffect(() => {
    return () => {
      if (updateTimeoutRef.current) {
        cancelAnimationFrame(updateTimeoutRef.current);
      }
      if (isProcessingRef.current) {
        isProcessingRef.current = false;
      }
    };
  }, [currentId]);

  const handleSendMessage = async (messageData) => {
    const { text, files = [] } = messageData;
    
    if ((!text.trim() && files.length === 0) || !selectedModel || isProcessingRef.current || isGenerating) {
      return;
    }

    // Prevent multiple simultaneous requests
    isProcessingRef.current = true;

    try {
      // Create new chat if none selected
      let activeChatId = currentId;
      let isNewChat = false;
      if (!activeChatId) {
        activeChatId = createNewChat();
        isNewChat = true;
        // Small delay to ensure state is updated
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      // Stop any ongoing generation
      if (isGenerating) {
        stopGeneration();
        await new Promise(resolve => setTimeout(resolve, 100)); // Small delay to ensure cleanup
      }

      // Get current chat state
      // For new chats, we know messages will be empty, so we can use that directly
      // For existing chats, find it from conversations
      let chatSnapshot;
      if (isNewChat) {
        chatSnapshot = { messages: [], title: 'New Chat' };
      } else {
        chatSnapshot = conversations.find(c => c.id === activeChatId);
        if (!chatSnapshot) {
          // Fallback: use empty chat
          chatSnapshot = { messages: [], title: 'New Chat' };
        }
      }
      
      // Ensure we have a valid messages array
      if (!chatSnapshot.messages) {
        chatSnapshot = { ...chatSnapshot, messages: [] };
      }
      
      // Filter out any incomplete/pending assistant messages
      const completeMessages = chatSnapshot.messages.filter(
        msg => !msg.pending && msg.content !== ''
      );

      // Build user message content
      let userContent = text.trim();
      
      // For PDFs, append extracted text
      const pdfFiles = files.filter(f => f.category === 'pdf');
      if (pdfFiles.length > 0) {
        userContent += '\n\n';
        pdfFiles.forEach(file => {
          userContent += `\n[PDF Content from ${file.name}]\n${file.data}\n`;
        });
      }

      // Add user message with unique ID
      const userMessage = { 
        role: 'user', 
        content: userContent,
        files: files, // Store files for display
        id: `user-${Date.now()}-${Math.random()}`
      };
      const updatedMessages = [...completeMessages, userMessage];
      
      // Update local state with user message immediately - pass activeChatId explicitly
      updateCurrentChat({
        messages: updatedMessages,
        title: completeMessages.length === 0 ? (text.slice(0, 30) || 'File upload') + '...' : chatSnapshot.title,
        model: selectedModel
      }, activeChatId);

      // Build API messages
      const apiMessages = [
        { role: 'system', content: settings.systemPrompt },
        ...completeMessages.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
      ];

      // Check if model supports vision (for image files)
      const imageFiles = files.filter(f => f.category === 'image');
      const supportsVision = checkVisionSupport(selectedModel);

      if (imageFiles.length > 0) {
        if (supportsVision) {
          // Add message with images for vision models
          // Ollama expects base64 strings in an images array
          const imageBase64Array = imageFiles.map(f => {
            // Ensure we have just the base64 data (no data URI prefix)
            let base64Data = f.data;
            // If it somehow has a data URI prefix, remove it
            if (base64Data && base64Data.includes(',')) {
              base64Data = base64Data.split(',')[1];
            }
            return base64Data;
          }).filter(Boolean); // Remove any null/undefined values
          
          const visionMessage = {
            role: 'user',
            content: userContent || 'What do you see in this image?',
            images: imageBase64Array
          };
          
          apiMessages.push(visionMessage);
          
          console.log('📸 Sending images to vision model:', {
            model: selectedModel,
            imageCount: imageBase64Array.length,
            firstImagePreview: imageBase64Array[0]?.substring(0, 50) + '...',
            messageContent: userContent || '(no text)'
          });
        } else {
          // Warning: images without vision model
          apiMessages.push({
            role: 'user',
            content: `${userContent}\n\n⚠️ Note: ${imageFiles.length} image(s) attached, but current model "${selectedModel}" doesn't support vision. Please switch to a vision-capable model like:\n- llava\n- llava:7b\n- llava:13b\n- bakllava\n- moondream`
          });
          console.warn('⚠️ Images attached but model does not support vision:', selectedModel);
        }
      } else {
        // Text-only or PDF
        apiMessages.push({
          role: 'user',
          content: userContent
        });
      }

      // Reset response ref
      currentResponseRef.current = '';
      
      // Add placeholder for AI response
      const assistantMessageId = Date.now();
      updateCurrentChat(chat => ({
        ...chat,
        messages: [...chat.messages, { 
          role: 'assistant', 
          content: '', 
          model: selectedModel, 
          pending: true,
          id: assistantMessageId
        }]
      }), activeChatId);

      await chat(
        selectedModel, 
        apiMessages,
        (chunk) => {
          // Accumulate chunks immediately
          currentResponseRef.current += chunk;
          
          // Throttle UI updates using requestAnimationFrame for smooth streaming
          if (updateTimeoutRef.current) {
            cancelAnimationFrame(updateTimeoutRef.current);
          }
          
          updateTimeoutRef.current = requestAnimationFrame(() => {
            // Update only the last message (assistant response)
            updateCurrentChat(chat => {
              const messages = [...chat.messages];
              const lastIndex = messages.length - 1;
              
              if (lastIndex >= 0 && messages[lastIndex].role === 'assistant' && messages[lastIndex].id === assistantMessageId) {
                messages[lastIndex] = {
                  ...messages[lastIndex],
                  content: currentResponseRef.current,
                  pending: false
                };
              }
              
              return { ...chat, messages };
            }, activeChatId);
            updateTimeoutRef.current = null;
          });
        },
        () => {
          // Finished - ensure pending is removed
          updateCurrentChat(chat => ({
            ...chat,
            messages: chat.messages.map(msg => 
              msg.id === assistantMessageId ? { ...msg, pending: false } : msg
            )
          }), activeChatId);
        },
        (err) => {
          // Cancel any pending animation frame
          if (updateTimeoutRef.current) {
            cancelAnimationFrame(updateTimeoutRef.current);
            updateTimeoutRef.current = null;
          }
          
          // Handle error - replace pending message with error
          updateCurrentChat(chat => ({
            ...chat,
            messages: chat.messages.map(msg => 
              msg.id === assistantMessageId 
                ? { role: 'assistant', content: `Error: ${err}`, isError: true, model: selectedModel }
                : msg
            )
          }), activeChatId);
        }
      );
    } finally {
      isProcessingRef.current = false;
      currentResponseRef.current = null;
      if (updateTimeoutRef.current) {
        cancelAnimationFrame(updateTimeoutRef.current);
        updateTimeoutRef.current = null;
      }
    }
  };

  // Handle stop generation - clean up pending messages
  const handleStopGeneration = () => {
    stopGeneration();
    
    // Remove any pending assistant messages
    if (currentChat) {
      updateCurrentChat(chat => ({
        ...chat,
        messages: chat.messages.filter(msg => !msg.pending)
      }));
    }
    
    // Clean up refs
    isProcessingRef.current = false;
    currentResponseRef.current = null;
    if (updateTimeoutRef.current) {
      cancelAnimationFrame(updateTimeoutRef.current);
      updateTimeoutRef.current = null;
    }
  };

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden font-sans">
      <Sidebar
        conversations={conversations}
        currentId={currentId}
        onSelect={setCurrentId}
        onNew={createNewChat}
        onDelete={deleteChat}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 relative bg-background">
        {/* Header - Transparent/Minimal */}
        <header className="h-14 flex items-center justify-between px-3 md:px-4 z-20">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 md:hidden hover:bg-secondary rounded-lg text-muted-foreground"
            >
              <Menu className="w-5 h-5" />
            </button>
            
            {/* Model Selector - Top Left like ChatGPT */}
            <div className="flex items-center gap-2">
                <ModelSelector
                models={models}
                currentModel={selectedModel}
                onSelect={setSelectedModel}
                isLoading={!isConnected && models.length === 0}
                />
                {selectedModel && checkVisionSupport(selectedModel) && (
                    <span className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400 bg-green-500/10 px-2 py-1 rounded-full font-medium" title="This model supports image analysis">
                        👁️ Vision
                    </span>
                )}
                {!isConnected && (
                    <span className="flex items-center gap-1.5 text-xs text-destructive bg-destructive/10 px-2 py-1 rounded-full font-medium">
                        <AlertCircle className="w-3 h-3" />
                        Disconnected
                    </span>
                )}
            </div>
          </div>

          <div className="flex items-center gap-1">
             <button 
                onClick={refreshModels}
                className="p-2 hover:bg-secondary rounded-lg transition-colors text-muted-foreground"
                title="Refresh Models"
            >
                <RefreshCw className={!isConnected ? 'text-destructive' : 'w-4 h-4'} />
            </button>
            <ThemeToggle settings={settings} updateSettings={updateSettings} />
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 hover:bg-secondary rounded-lg transition-colors text-muted-foreground"
            >
              <Settings2 className="w-5 h-5" />
            </button>
            {/* User Avatar Stub */}
            <div className="ml-2 w-7 h-7 rounded-full bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center text-[10px] text-white font-bold cursor-pointer hover:opacity-90">
                O
            </div>
          </div>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto scroll-smooth">
          {!currentChat ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4">
              <div className="w-12 h-12 bg-background border border-border rounded-full flex items-center justify-center mb-6 shadow-sm">
                <div className="w-8 h-8 bg-foreground rounded-full" />
              </div>
              <h2 className="text-2xl font-semibold text-foreground mb-2">How can I help you today?</h2>
              <p className="text-sm text-muted-foreground">Upload images or PDFs to analyze content</p>
            </div>
          ) : (
            <div className="flex flex-col w-full">
              {currentChat.messages.map((msg, index) => (
                <ChatMessage 
                    key={msg.id || `msg-${index}-${msg.role}-${msg.content.slice(0, 10)}`} 
                    message={msg} 
                    isDark={settings.theme === 'dark'} 
                />
              ))}
              <div className="h-8" ref={chatEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <ChatInput
          onSend={handleSendMessage}
          disabled={!isConnected || !selectedModel || isProcessingRef.current}
          isGenerating={isGenerating}
          onStop={handleStopGeneration}
        />

        {/* Settings Panel */}
        <SettingsPanel
          settings={settings}
          updateSettings={updateSettings}
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
        />
      </div>
    </div>
  );
}

export default App;
