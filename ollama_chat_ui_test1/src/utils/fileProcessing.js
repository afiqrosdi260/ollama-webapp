// src/utils/fileProcessing.js

/**
 * Convert file to base64 string
 */
export const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Extract text from PDF using PDF.js (you'll need to install pdfjs-dist)
 * npm install pdfjs-dist
 */
export const extractTextFromPDF = async (file) => {
  try {
    // Dynamically import pdfjs to avoid bundling issues
    const pdfjsLib = await import('pdfjs-dist');
    
    // Set worker - use local worker from public folder
    // Vite serves files from public/ at the root path
    const localWorkerPath = '/pdf.worker.min.mjs';
    pdfjsLib.GlobalWorkerOptions.workerSrc = localWorkerPath;
    
    const arrayBuffer = await file.arrayBuffer();
    
    // Load PDF document with error handling
    let pdf;
    try {
      const loadingTask = pdfjsLib.getDocument({ 
        data: arrayBuffer,
        useSystemFonts: true,
        verbosity: 0 // Suppress console warnings
      });
      pdf = await loadingTask.promise;
    } catch (loadError) {
      // If local worker fails, try CDN fallback
      if (loadError.message && loadError.message.includes('worker')) {
        console.warn('Local worker failed, trying CDN fallback');
        const version = pdfjsLib.version || '5.4.530';
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${version}/build/pdf.worker.min.mjs`;
        
        // Retry with CDN worker
        const retryTask = pdfjsLib.getDocument({ 
          data: arrayBuffer,
          useSystemFonts: true,
          verbosity: 0
        });
        pdf = await retryTask.promise;
      } else {
        throw loadError;
      }
    }
    
    let fullText = '';
    
    // Extract text from each page
    for (let i = 1; i <= pdf.numPages; i++) {
      try {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .map(item => item.str)
          .join(' ')
          .trim();
        
        if (pageText) {
          fullText += `\n\n--- Page ${i} ---\n${pageText}`;
        }
      } catch (pageError) {
        console.warn(`Error extracting text from page ${i}:`, pageError);
        // Continue with other pages
      }
    }
    
    if (!fullText.trim()) {
      throw new Error('No text could be extracted from the PDF. It may be a scanned image or encrypted.');
    }
    
    return fullText.trim();
  } catch (error) {
    console.error('Error extracting PDF text:', error);
    
    // Provide more helpful error messages
    if (error.message.includes('Invalid PDF')) {
      throw new Error('Invalid PDF file. Please ensure the file is not corrupted.');
    } else if (error.message.includes('encrypted')) {
      throw new Error('PDF is encrypted and cannot be processed. Please use an unencrypted PDF.');
    } else if (error.message.includes('No text')) {
      throw error; // Re-throw our custom message
    } else {
      throw new Error(`Failed to extract text from PDF: ${error.message || 'Unknown error'}`);
    }
  }
};

/**
 * Process uploaded file based on type
 */
export const processFile = async (file) => {
  const fileInfo = {
    name: file.name,
    size: file.size,
    type: file.type,
    data: null,
    preview: null,
  };

  if (file.type.startsWith('image/')) {
    // For images, store base64
    fileInfo.data = await fileToBase64(file);
    fileInfo.preview = URL.createObjectURL(file);
    fileInfo.category = 'image';
  } else if (file.type === 'application/pdf') {
    // For PDFs, extract text
    try {
      fileInfo.data = await extractTextFromPDF(file);
      fileInfo.category = 'pdf';
    } catch (error) {
      throw new Error(`Failed to process PDF: ${error.message}`);
    }
  } else {
    throw new Error('Unsupported file type. Please upload images or PDFs.');
  }

  return fileInfo;
};

/**
 * Format file size for display
 */
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

