// Direct test file
require('dotenv').config();

// Set the API key directly
process.env.HUGGINGFACE_API_KEY = 'test_api_key_123';

console.log('=== ENVIRONMENT VARIABLES ===');
console.log('HUGGINGFACE_API_KEY:', process.env.HUGGINGFACE_API_KEY ? 'Exists (first 4 chars: ' + process.env.HUGGINGFACE_API_KEY.substring(0, 4) + '...)' : 'Not found');
console.log('============================');

// Import the huggingface/inference module to test it
try {
  const { HfInference } = require('@huggingface/inference');
  
  // Initialize with the API key
  const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);
  
  console.log('Successfully initialized Hugging Face client!');
} catch (error) {
  console.error('Error initializing Hugging Face client:', error.message);
} 