// Simple script to check environment variables
require('dotenv').config();
 
console.log('Checking environment variables:');
console.log('Current directory:', process.cwd());
console.log('HUGGINGFACE_API_KEY:', process.env.HUGGINGFACE_API_KEY ? 
  `Found (${process.env.HUGGINGFACE_API_KEY.length} chars)` : 'Not found');
console.log('All env variables:', Object.keys(process.env)); 