export const OLLAMA_DEFAULT_URL = 'http://localhost:11434';

export const checkConnection = async (baseUrl) => {
  try {
    const response = await fetch(`${baseUrl}/`);
    return response.ok;
  } catch (error) {
    return false;
  }
};

export const fetchTags = async (baseUrl) => {
  try {
    const response = await fetch(`${baseUrl}/api/tags`);
    if (!response.ok) throw new Error('Failed to fetch models');
    const data = await response.json();
    return data.models;
  } catch (error) {
    console.error('Error fetching tags:', error);
    throw error;
  }
};

