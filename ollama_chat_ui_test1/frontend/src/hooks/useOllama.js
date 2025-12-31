import { useState, useEffect, useRef } from 'react';
import { fetchTags, checkConnection } from '../utils/api';

export function useOllama(settings) {
  const [models, setModels] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);
  const abortControllerRef = useRef(null);

  // Check connection and fetch models
  useEffect(() => {
    const init = async () => {
      const connected = await checkConnection(settings.apiUrl);
      setIsConnected(connected);
      if (connected) {
        try {
          const fetchedModels = await fetchTags(settings.apiUrl);
          setModels(fetchedModels);
          setError(null);
        } catch (e) {
          setError('Failed to fetch models');
        }
      } else {
        setError('Ollama is not running');
      }
    };
    
    init();
    // Poll for connection every 5 seconds if not connected
    const interval = setInterval(() => {
        if (!isConnected) init();
    }, 5000);

    return () => clearInterval(interval);
  }, [settings.apiUrl, isConnected]);

  const refreshModels = async () => {
    try {
      const fetchedModels = await fetchTags(settings.apiUrl);
      setModels(fetchedModels);
      return true;
    } catch (e) {
      return false;
    }
  };

  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  };

  const chat = async (model, messages, onChunk, onFinish, onError) => {
    if (!model) {
      onError('No model selected');
      return;
    }

    setIsGenerating(true);
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch(`${settings.apiUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          options: {
            temperature: settings.temperature,
            num_ctx: settings.numCtx,
            num_predict: settings.numPredict > 0 ? settings.numPredict : undefined,
            top_p: settings.topP,
            top_k: settings.topK,
            repeat_penalty: settings.repeatPenalty,
            seed: settings.seed >= 0 ? settings.seed : undefined,
          },
          stream: settings.stream,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.statusText}`);
      }

      if (settings.stream) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || ''; // Keep the last potential partial line

          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const json = JSON.parse(line);
              // Only send content chunks, not empty messages
              if (json.message?.content) {
                onChunk(json.message.content);
              }
              if (json.done) {
                onFinish(json);
                break;
              }
            } catch (e) {
              // Silently skip malformed JSON (common with streaming)
              if (e.message !== 'Unexpected end of JSON input') {
                console.warn('Error parsing JSON chunk:', e.message);
              }
            }
          }
        }
        
        // Process any remaining buffer
        if (buffer.trim()) {
           try {
              const json = JSON.parse(buffer);
              if (json.message?.content) {
                onChunk(json.message.content);
              }
              if (json.done) {
                onFinish(json);
              }
           } catch (e) {
              // Ignore incomplete JSON at end (expected)
           }
        }

      } else {
        const json = await response.json();
        onChunk(json.message.content); // Full response at once
        onFinish(json);
      }

    } catch (e) {
      if (e.name === 'AbortError') {
        console.log('Generation stopped by user');
      } else {
        console.error('Chat error:', e);
        onError(e.message);
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  return {
    models,
    isConnected,
    isGenerating,
    error,
    refreshModels,
    chat,
    stopGeneration
  };
}
