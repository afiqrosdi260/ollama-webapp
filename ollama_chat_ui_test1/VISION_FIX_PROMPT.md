# COMPREHENSIVE PROMPT: Ollama Playground - Full Stack with Vision Support

## Project Overview

Build a production-ready full-stack chat application with:
- **Frontend**: React + Vite + TailwindCSS
- **Backend**: Go (Chi router)
- **Database**: Redis (100% backend storage, zero localStorage)
- **LLM**: Ollama with full vision model support
- **File Processing**: Universal document support (images, PDFs, Word, Excel, CSV, code, audio)

## CRITICAL: Vision Model Support Fix

### Problem
Vision models like Qwen3-VL:8B are not processing images correctly. The model responds as if it can't see images.

### Root Causes to Fix
1. **Model Detection**: Must recognize all vision model variants (Qwen3-VL, Qwen2-VL, Qwen2.5-VL, etc.)
2. **Image Format**: Ollama expects pure base64 strings (no data URI prefix)
3. **Message Structure**: Images must be in correct format in the messages array
4. **API Format**: Verify Ollama API receives images correctly

### Solution Implementation

#### 1. Enhanced Vision Model Detection

```javascript
// src/App.jsx - checkVisionSupport function
const checkVisionSupport = (modelName) => {
  if (!modelName) return false;
  const modelLower = modelName.toLowerCase();
  
  // Comprehensive vision model detection
  return (
    // LLaVA family
    modelLower.includes('llava') ||
    modelLower.includes('bakllava') ||
    
    // Qwen vision models (all variants)
    (modelLower.includes('qwen') && (
      modelLower.includes('vl') || 
      modelLower.includes('vision') ||
      modelLower.includes('-v')
    )) ||
    modelLower.includes('qwen-vl') ||
    modelLower.includes('qwen2-vl') ||
    modelLower.includes('qwen2.5-vl') ||
    modelLower.includes('qwen3-vl') ||
    modelLower.includes('qwen2.5-72b-instruct-vl') ||
    
    // Other vision models
    modelLower.includes('vision') ||
    modelLower.includes('llama-vision') ||
    modelLower.includes('minicpm-v') ||
    modelLower.includes('moondream') ||
    modelLower.includes('nomic-vision') ||
    modelLower.includes('cogvlm') ||
    modelLower.includes('yi-vl') ||
    modelLower.includes('gpt-4-vision') ||
    modelLower.includes('gpt4v')
  );
};
```

#### 2. Correct Image Format for Ollama

Ollama API expects:
```json
{
  "model": "qwen3-vl:8b",
  "messages": [
    {
      "role": "user",
      "content": "What's in this image?",
      "images": ["base64_string_without_prefix"]
    }
  ],
  "stream": true
}
```

**Key Points:**
- Images array contains **pure base64 strings** (no `data:image/png;base64,` prefix)
- Each image is a separate string in the array
- Base64 must be valid (only A-Z, a-z, 0-9, +, /, =)

#### 3. Image Processing Fix

```javascript
// src/utils/fileProcessing.js - Ensure correct base64 extraction
export const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      // Extract ONLY the base64 part (after comma)
      const result = reader.result;
      if (result.includes(',')) {
        const base64 = result.split(',')[1];
        resolve(base64);
      } else {
        // Already base64, use as-is
        resolve(result);
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};
```

#### 4. Message Construction with Images

```javascript
// src/App.jsx - When sending messages with images
if (imageFiles.length > 0 && supportsVision) {
  // Validate and clean base64 images
  const imageBase64Array = imageFiles.map(f => {
    let base64Data = f.data;
    
    // Remove data URI prefix if present
    if (base64Data && base64Data.includes(',')) {
      base64Data = base64Data.split(',')[1];
    }
    
    // Validate base64 format
    const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
    if (!base64Regex.test(base64Data)) {
      console.error('Invalid base64 format for image:', f.name);
      return null;
    }
    
    return base64Data;
  }).filter(Boolean); // Remove nulls
  
  if (imageBase64Array.length === 0) {
    throw new Error('No valid images to send');
  }
  
  // Construct message with images
  apiMessages.push({
    role: 'user',
    content: userContent || 'What do you see in this image?',
    images: imageBase64Array  // Pure base64 array
  });
  
  // Debug logging
  console.log('📸 Vision message prepared:', {
    model: selectedModel,
    imageCount: imageBase64Array.length,
    firstImageLength: imageBase64Array[0]?.length,
    hasContent: !!userContent
  });
}
```

#### 5. Backend Ollama Proxy (Go)

```go
// backend/internal/services/ollama.go
func (s *OllamaService) Chat(ctx context.Context, req *ChatRequest) (*ChatResponse, error) {
    // Ensure images are properly formatted
    for i, msg := range req.Messages {
        if len(msg.Images) > 0 {
            // Validate each image is pure base64
            for j, img := range msg.Images {
                // Remove data URI prefix if present
                if strings.Contains(img, ",") {
                    parts := strings.Split(img, ",")
                    if len(parts) == 2 {
                        msg.Images[j] = parts[1]
                    }
                }
                
                // Validate base64
                if !isValidBase64(msg.Images[j]) {
                    return nil, fmt.Errorf("invalid base64 in image %d", j)
                }
            }
        }
    }
    
    // Forward to Ollama
    ollamaReq := map[string]interface{}{
        "model":    req.Model,
        "messages": req.Messages,
        "stream":   req.Stream,
        "options":  req.Options,
    }
    
    // ... rest of implementation
}

func isValidBase64(s string) bool {
    matched, _ := regexp.MatchString(`^[A-Za-z0-9+/]*={0,2}$`, s)
    return matched && len(s) > 0
}
```

## COMPLETE PROJECT ARCHITECTURE

### Project Structure

```
project_bear/
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── index.js          # API client (all endpoints)
│   │   ├── hooks/
│   │   │   ├── useApi.js          # React Query setup
│   │   │   ├── useConversations.js
│   │   │   ├── useMessages.js
│   │   │   ├── useSettings.js     # From Redis, not localStorage
│   │   │   ├── useFiles.js
│   │   │   └── useMemories.js
│   │   ├── components/
│   │   │   ├── ChatInput.jsx      # Enhanced file upload
│   │   │   ├── ChatMessage.jsx    # Display images, tables
│   │   │   ├── DocumentViewer.jsx # NEW: View documents
│   │   │   ├── TableViewer.jsx    # NEW: Display tables
│   │   │   ├── MemoryPanel.jsx    # NEW: Manage memories
│   │   │   └── ...
│   │   ├── utils/
│   │   │   ├── fileProcessing.js  # Universal file processor
│   │   │   └── visionHelper.js    # NEW: Vision model utilities
│   │   └── App.jsx
│   └── package.json
│
├── backend/
│   ├── cmd/server/main.go
│   ├── internal/
│   │   ├── api/
│   │   │   ├── router.go
│   │   │   ├── conversations.go
│   │   │   ├── messages.go
│   │   │   ├── files.go
│   │   │   ├── settings.go
│   │   │   ├── memories.go
│   │   │   └── ollama.go          # Vision-aware proxy
│   │   ├── models/
│   │   │   ├── conversation.go
│   │   │   ├── message.go         # With Images field
│   │   │   ├── file.go
│   │   │   ├── memory.go
│   │   │   └── settings.go
│   │   ├── services/
│   │   │   ├── conversation.go
│   │   │   ├── file_processor.go  # Universal processor
│   │   │   ├── memory.go
│   │   │   └── ollama.go          # Vision support
│   │   └── storage/
│   │       └── redis.go           # 100% Redis storage
│   └── go.mod
│
├── uploads/                        # File storage
├── docker-compose.yml
└── .env
```

### REDIS DATA STRUCTURE (Complete)

```
# Settings (single global)
settings:global                    → JSON {
                                        "apiUrl": "http://localhost:11434",
                                        "theme": "dark",
                                        "temperature": 0.7,
                                        "numCtx": 2048,
                                        "lastModel": "qwen3-vl:8b",
                                        ...
                                      }

# Conversations
conversation:{id}                  → JSON { id, title, model, summary, createdAt, updatedAt }
conversations                      → Sorted Set [ id1, id2, ... ] by updatedAt

# Messages (with images support)
messages:{conversationId}          → List [
                                        { role: "user", content: "...", images: ["base64..."] },
                                        { role: "assistant", content: "..." },
                                        ...
                                      ]

# Files
file:{id}                          → JSON { id, name, type, category, size, path, extractedText, tables }
files:{conversationId}             → Set [ fileId1, fileId2, ... ]

# Memories
memory:{id}                        → JSON { id, type, content, relatedConversations, createdAt }
memories                           → Sorted Set [ id1, id2, ... ] by createdAt
```

### GO BACKEND - OLLAMA SERVICE WITH VISION

```go
// backend/internal/services/ollama.go
package services

import (
    "bytes"
    "context"
    "encoding/json"
    "fmt"
    "io"
    "net/http"
    "regexp"
    "strings"
    
    "github.com/user/ollama-playground/internal/config"
    "github.com/user/ollama-playground/internal/models"
)

type OllamaService struct {
    config *config.Config
    client *http.Client
}

func NewOllamaService(cfg *config.Config) *OllamaService {
    return &OllamaService{
        config: cfg,
        client: &http.Client{},
    }
}

// Check if model supports vision
func (s *OllamaService) SupportsVision(modelName string) bool {
    if modelName == "" {
        return false
    }
    modelLower := strings.ToLower(modelName)
    
    visionKeywords := []string{
        "llava", "bakllava", "vision", "llama-vision",
        "qwen-vl", "qwen2-vl", "qwen2.5-vl", "qwen3-vl",
        "minicpm-v", "moondream", "nomic-vision",
        "cogvlm", "yi-vl", "gpt-4-vision", "gpt4v",
    }
    
    for _, keyword := range visionKeywords {
        if strings.Contains(modelLower, keyword) {
            return true
        }
    }
    
    // Check for Qwen with VL/Vision
    if strings.Contains(modelLower, "qwen") && 
       (strings.Contains(modelLower, "vl") || 
        strings.Contains(modelLower, "vision") ||
        strings.Contains(modelLower, "-v")) {
        return true
    }
    
    return false
}

// Clean and validate base64 image
func (s *OllamaService) CleanBase64Image(img string) (string, error) {
    // Remove data URI prefix if present
    if strings.Contains(img, ",") {
        parts := strings.Split(img, ",")
        if len(parts) == 2 {
            img = parts[1]
        }
    }
    
    // Validate base64 format
    base64Regex := regexp.MustCompile(`^[A-Za-z0-9+/]*={0,2}$`)
    if !base64Regex.MatchString(img) {
        return "", fmt.Errorf("invalid base64 format")
    }
    
    if len(img) < 100 {
        return "", fmt.Errorf("image too small (likely invalid)")
    }
    
    return img, nil
}

// Prepare messages for Ollama (clean images)
func (s *OllamaService) PrepareMessages(messages []models.Message) ([]map[string]interface{}, error) {
    prepared := make([]map[string]interface{}, 0, len(messages))
    
    for _, msg := range messages {
        preparedMsg := map[string]interface{}{
            "role":    msg.Role,
            "content": msg.Content,
        }
        
        // Process images if present
        if len(msg.Images) > 0 {
            cleanedImages := make([]string, 0, len(msg.Images))
            for _, img := range msg.Images {
                cleaned, err := s.CleanBase64Image(img)
                if err != nil {
                    return nil, fmt.Errorf("invalid image: %w", err)
                }
                cleanedImages = append(cleanedImages, cleaned)
            }
            preparedMsg["images"] = cleanedImages
        }
        
        prepared = append(prepared, preparedMsg)
    }
    
    return prepared, nil
}

// Chat with streaming support
func (s *OllamaService) ChatStream(ctx context.Context, req *ChatRequest, onChunk func([]byte)) error {
    // Prepare messages
    preparedMessages, err := s.PrepareMessages(req.Messages)
    if err != nil {
        return err
    }
    
    // Build Ollama request
    ollamaReq := map[string]interface{}{
        "model":    req.Model,
        "messages": preparedMessages,
        "stream":   true,
        "options":  req.Options,
    }
    
    body, _ := json.Marshal(ollamaReq)
    
    // Make request to Ollama
    httpReq, err := http.NewRequestWithContext(ctx, "POST", 
        fmt.Sprintf("%s/api/chat", s.config.OllamaURL),
        bytes.NewReader(body))
    if err != nil {
        return err
    }
    
    httpReq.Header.Set("Content-Type", "application/json")
    
    resp, err := s.client.Do(httpReq)
    if err != nil {
        return err
    }
    defer resp.Body.Close()
    
    if resp.StatusCode != http.StatusOK {
        return fmt.Errorf("ollama error: %s", resp.Status)
    }
    
    // Stream response
    buffer := make([]byte, 4096)
    for {
        n, err := resp.Body.Read(buffer)
        if n > 0 {
            onChunk(buffer[:n])
        }
        if err == io.EOF {
            break
        }
        if err != nil {
            return err
        }
    }
    
    return nil
}

type ChatRequest struct {
    Model    string
    Messages []models.Message
    Options  map[string]interface{}
    Stream   bool
}
```

### FRONTEND - VISION HELPER

```javascript
// src/utils/visionHelper.js
export const VISION_MODELS = [
  // LLaVA family
  'llava', 'bakllava', 'llava:7b', 'llava:13b', 'llava:34b',
  
  // Qwen vision models
  'qwen-vl', 'qwen2-vl', 'qwen2.5-vl', 'qwen3-vl',
  'qwen2.5-72b-instruct-vl', 'qwen2-vl-7b', 'qwen2-vl-2b',
  
  // Other vision models
  'moondream', 'nomic-vision', 'cogvlm', 'yi-vl',
  'minicpm-v', 'llama-vision', 'gpt-4-vision', 'gpt4v'
];

export function checkVisionSupport(modelName) {
  if (!modelName) return false;
  const modelLower = modelName.toLowerCase();
  
  // Exact match
  if (VISION_MODELS.some(m => modelLower === m.toLowerCase())) {
    return true;
  }
  
  // Pattern matching
  return (
    modelLower.includes('llava') ||
    modelLower.includes('bakllava') ||
    (modelLower.includes('qwen') && (
      modelLower.includes('vl') || 
      modelLower.includes('vision') ||
      modelLower.includes('-v')
    )) ||
    modelLower.includes('vision') ||
    modelLower.includes('moondream') ||
    modelLower.includes('nomic-vision') ||
    modelLower.includes('cogvlm') ||
    modelLower.includes('yi-vl') ||
    modelLower.includes('minicpm-v')
  );
}

export function validateBase64Image(base64) {
  // Remove data URI prefix
  let clean = base64;
  if (clean.includes(',')) {
    clean = clean.split(',')[1];
  }
  
  // Validate format
  const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
  if (!base64Regex.test(clean)) {
    return { valid: false, error: 'Invalid base64 format' };
  }
  
  if (clean.length < 100) {
    return { valid: false, error: 'Image too small' };
  }
  
  return { valid: true, data: clean };
}

export function prepareImagesForOllama(files) {
  const results = files.map(file => {
    const validation = validateBase64Image(file.data);
    if (!validation.valid) {
      console.error(`Invalid image ${file.name}:`, validation.error);
      return null;
    }
    return validation.data;
  }).filter(Boolean);
  
  return results;
}
```

### FRONTEND - API CLIENT WITH VISION SUPPORT

```javascript
// src/api/index.js
export const api = {
  // ... other methods ...
  
  async sendMessage(conversationId, message, files = []) {
    const body = {
      content: message,
      files: files.map(f => f.id), // File IDs from upload
    };
    
    // If files contain images and model supports vision, include image data
    const imageFiles = files.filter(f => f.category === 'image');
    if (imageFiles.length > 0) {
      // Get image base64 from file objects
      body.images = imageFiles.map(f => {
        // Ensure clean base64
        let base64 = f.data;
        if (base64 && base64.includes(',')) {
          base64 = base64.split(',')[1];
        }
        return base64;
      }).filter(Boolean);
    }
    
    const res = await fetch(`${API_BASE}/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    
    return res.json();
  },
  
  async streamChat(conversationId, message, files, onChunk, onDone, onError) {
    const body = {
      content: message,
      files: files.map(f => f.id),
    };
    
    // Include images for vision models
    const imageFiles = files.filter(f => f.category === 'image');
    if (imageFiles.length > 0) {
      body.images = imageFiles.map(f => {
        let base64 = f.data;
        if (base64 && base64.includes(',')) {
          base64 = base64.split(',')[1];
        }
        return base64;
      }).filter(Boolean);
    }
    
    const response = await fetch(`${API_BASE}/ollama/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversationId, ...body }),
    });
    
    if (!response.ok) {
      onError(new Error(response.statusText));
      return;
    }
    
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        onDone();
        break;
      }
      
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.message?.content) {
              onChunk(data.message.content);
            }
          } catch (e) {
            console.error('Parse error:', e);
          }
        }
      }
    }
  },
};
```

### TESTING VISION MODELS

Create test endpoint:

```go
// backend/internal/api/ollama.go
func (s *Server) testVision(w http.ResponseWriter, r *http.Request) {
    // Test if model supports vision
    model := r.URL.Query().Get("model")
    supports := s.ollamaService.SupportsVision(model)
    
    json.NewEncoder(w).Encode(map[string]interface{}{
        "model": model,
        "supportsVision": supports,
    })
}
```

### DEBUGGING CHECKLIST

When vision models don't work:

1. **Check Model Detection**
   - Call `/api/ollama/test-vision?model=qwen3-vl:8b`
   - Verify `supportsVision: true`

2. **Check Image Format**
   - Console log: `imageBase64Array[0].substring(0, 50)`
   - Should be pure base64 (no `data:image/...`)

3. **Check API Request**
   - Network tab: Verify `images` array in request
   - Each image should be a string (not object)

4. **Check Ollama Response**
   - Should process images without errors
   - Response should reference image content

5. **Validate Base64**
   - Use `validateBase64Image()` helper
   - Check for invalid characters

### IMPLEMENTATION ORDER

1. ✅ Fix vision model detection (include Qwen3-VL)
2. ✅ Fix image base64 format (remove data URI prefix)
3. ✅ Add image validation
4. ✅ Update backend Ollama proxy with vision support
5. ✅ Add debugging/logging
6. ✅ Test with Qwen3-VL:8B
7. ✅ Test with other vision models
8. ✅ Document vision model requirements

### ENVIRONMENT VARIABLES

```env
# Backend
PORT=8080
OLLAMA_URL=http://localhost:11434

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Frontend
VITE_API_URL=http://localhost:8080/api
```

### DEPENDENCIES

**Frontend:**
```bash
npm install @tanstack/react-query
```

**Backend:**
```bash
go get github.com/go-chi/chi/v5
go get github.com/go-chi/cors
go get github.com/redis/go-redis/v9
go get github.com/google/uuid
```

### FINAL NOTES

- **Zero localStorage**: All data in Redis
- **Vision support**: All Qwen variants, LLaVA, and others
- **Image format**: Pure base64, validated
- **Error handling**: Comprehensive validation and logging
- **Testing**: Debug endpoints for vision model detection

This architecture ensures vision models work correctly with proper image formatting and comprehensive model detection.

