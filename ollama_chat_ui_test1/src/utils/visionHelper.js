// src/utils/visionHelper.js

/**
 * Comprehensive list of known vision-capable models
 */
export const VISION_MODELS = [
  // LLaVA family
  'llava', 'bakllava', 'llava:7b', 'llava:13b', 'llava:34b', 'llava:latest',
  
  // Qwen vision models (all variants)
  'qwen-vl', 'qwen2-vl', 'qwen2.5-vl', 'qwen3-vl',
  'qwen2-vl-2b', 'qwen2-vl-7b', 'qwen2.5-72b-instruct-vl',
  'qwen-vl-max', 'qwen-vl-plus',
  
  // Other vision models
  'moondream', 'nomic-vision', 'cogvlm', 'yi-vl',
  'minicpm-v', 'llama-vision', 'gpt-4-vision', 'gpt4v',
  'gemini-vision', 'claude-vision'
];

/**
 * Check if a model supports vision capabilities
 * @param {string} modelName - The model name to check
 * @returns {boolean} - True if model supports vision
 */
export function checkVisionSupport(modelName) {
  if (!modelName) return false;
  const modelLower = modelName.toLowerCase();
  
  // Exact match against known vision models
  if (VISION_MODELS.some(m => modelLower === m.toLowerCase())) {
    return true;
  }
  
  // Pattern matching for vision indicators
  const visionPatterns = [
    // LLaVA family
    /llava/i,
    /bakllava/i,
    
    // Qwen with vision indicators
    /qwen.*vl/i,
    /qwen.*vision/i,
    /qwen.*-v[^a-z]/i,
    
    // Generic vision indicators
    /vision/i,
    /-vl/i,
    /-v[^a-z]/i,
    
    // Specific models
    /moondream/i,
    /nomic-vision/i,
    /cogvlm/i,
    /yi-vl/i,
    /minicpm-v/i,
    /llama-vision/i,
    /gpt-?4-?vision/i,
    /gpt4v/i,
    /gemini.*vision/i,
    /claude.*vision/i
  ];
  
  return visionPatterns.some(pattern => pattern.test(modelName));
}

/**
 * Validate and clean base64 image data
 * @param {string} base64 - Base64 string (may include data URI prefix)
 * @returns {{valid: boolean, data?: string, error?: string}}
 */
export function validateBase64Image(base64) {
  if (!base64 || typeof base64 !== 'string') {
    return { valid: false, error: 'Invalid input: not a string' };
  }
  
  // Remove data URI prefix if present
  let clean = base64.trim();
  if (clean.includes(',')) {
    const parts = clean.split(',');
    if (parts.length === 2) {
      clean = parts[1];
    } else {
      return { valid: false, error: 'Invalid data URI format' };
    }
  }
  
  // Validate base64 format (only valid base64 characters)
  const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
  if (!base64Regex.test(clean)) {
    return { valid: false, error: 'Invalid base64 format: contains invalid characters' };
  }
  
  // Check minimum size (very small images are likely invalid)
  if (clean.length < 100) {
    return { valid: false, error: 'Image too small: likely invalid or corrupted' };
  }
  
  // Check if it's a reasonable size (not too large for base64)
  if (clean.length > 50 * 1024 * 1024) { // ~50MB base64 = ~37MB binary
    return { valid: false, error: 'Image too large: exceeds 50MB limit' };
  }
  
  return { valid: true, data: clean };
}

/**
 * Prepare images for Ollama API
 * Validates and cleans all images, returns only valid ones
 * @param {Array} files - Array of file objects with .data property
 * @returns {Array<string>} - Array of clean base64 strings
 */
export function prepareImagesForOllama(files) {
  if (!Array.isArray(files) || files.length === 0) {
    return [];
  }
  
  const results = files
    .map((file, index) => {
      if (!file.data) {
        console.warn(`File ${index} (${file.name}) has no data`);
        return null;
      }
      
      const validation = validateBase64Image(file.data);
      if (!validation.valid) {
        console.error(`Invalid image ${file.name} (index ${index}):`, validation.error);
        return null;
      }
      
      return validation.data;
    })
    .filter(Boolean);
  
  if (results.length === 0) {
    console.error('No valid images after processing');
  } else {
    console.log(`✅ Prepared ${results.length} valid image(s) for Ollama`);
  }
  
  return results;
}

/**
 * Get model display name with vision indicator
 * @param {string} modelName - Model name
 * @returns {string} - Display name with vision badge if applicable
 */
export function getModelDisplayName(modelName) {
  if (!modelName) return '';
  const hasVision = checkVisionSupport(modelName);
  return hasVision ? `${modelName} 👁️` : modelName;
}

/**
 * Get vision model recommendations
 * @returns {Array<string>} - List of recommended vision models
 */
export function getRecommendedVisionModels() {
  return [
    'llava:latest',
    'llava:13b',
    'qwen2-vl:7b',
    'qwen2.5-vl:7b',
    'qwen3-vl:8b',
    'moondream',
    'bakllava'
  ];
}

