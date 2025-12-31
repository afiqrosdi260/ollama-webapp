import { useState, useEffect } from 'react';

export function useConversations() {
  const [conversations, setConversations] = useState(() => {
    const saved = localStorage.getItem('ollama_playground_conversations');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [currentId, setCurrentId] = useState(null);

  useEffect(() => {
    localStorage.setItem('ollama_playground_conversations', JSON.stringify(conversations));
  }, [conversations]);

  const createNewChat = () => {
    const newId = crypto.randomUUID();
    const newChat = {
      id: newId,
      title: 'New Chat',
      messages: [],
      createdAt: Date.now(),
      model: null // Will be set when first message is sent or model selected
    };
    setConversations(prev => [newChat, ...prev]);
    setCurrentId(newId);
    return newId;
  };

  const deleteChat = (id) => {
    setConversations(prev => prev.filter(c => c.id !== id));
    if (currentId === id) {
      setCurrentId(null);
    }
  };

  const updateCurrentChat = (updater, chatId = null) => {
    const targetId = chatId || currentId;
    if (!targetId) return;
    
    setConversations(prev => prev.map(c => {
      if (c.id === targetId) {
        return typeof updater === 'function' ? updater(c) : { ...c, ...updater };
      }
      return c;
    }));
  };

  const currentChat = conversations.find(c => c.id === currentId);

  return {
    conversations,
    currentId,
    setCurrentId,
    currentChat,
    createNewChat,
    deleteChat,
    updateCurrentChat
  };
}

