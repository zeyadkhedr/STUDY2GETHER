// Test script for Hugging Face API key
const { HfInference } = require('@huggingface/inference');
require('dotenv').config();

// Get API key from command line or environment variable
const apiKey = process.argv[2] || process.env.HUGGINGFACE_API_KEY;

if (!apiKey) {
  console.error('Please provide an API key as a command line argument or in the .env file');
  console.error('Usage: node test-hf-api.js YOUR_API_KEY');
  process.exit(1);
}

console.log(`Testing Hugging Face API key: ${apiKey.substring(0, 5)}... (${apiKey.length} chars)`);

// Initialize the HF client
const hf = new HfInference(apiKey);

// Test input text
const textToSummarize = `
A collaborative whiteboard application allows multiple users to draw, write, and share ideas in real-time.
It provides tools for sketching, adding shapes, text, and uploading images. The application includes 
features for user management, authentication, and persistent storage of whiteboard content. It also 
offers real-time collaboration through WebSockets, enabling instant updates across all connected users.
`;

// Models to test
const models = [
  { type: 'summarization', name: 'facebook/bart-large-cnn', fn: testSummarization },
  { type: 'summarization', name: 'sshleifer/distilbart-cnn-12-6', fn: testSummarization },
  { type: 'text-generation', name: 'gpt2', fn: testTextGeneration },
  { type: 'text-generation', name: 'distilgpt2', fn: testTextGeneration },
  { type: 'text-classification', name: 'distilbert-base-uncased-finetuned-sst-2-english', fn: testClassification }
];

// Main test function
async function runTests() {
  console.log('Starting tests...\n');
  
  let passedTests = 0;
  let failedTests = 0;
  
  for (const model of models) {
    try {
      console.log(`Testing ${model.type} model: ${model.name}`);
      const result = await model.fn(model.name);
      console.log('✅ SUCCESS:', result);
      console.log('-'.repeat(80));
      passedTests++;
    } catch (error) {
      console.error(`❌ FAILED: ${error.message}`);
      console.log('-'.repeat(80));
      failedTests++;
    }
  }
  
  console.log(`\nTest Summary: ${passedTests} passed, ${failedTests} failed`);
  
  if (passedTests > 0) {
    console.log('\n🎉 Your API key works with at least one model!');
    if (failedTests > 0) {
      console.log('Some models failed, but that\'s normal with free tier API keys');
    }
  } else {
    console.log('\n⚠️ Your API key doesn\'t work with any of the tested models.');
    console.log('Consider upgrading to a paid tier for better model access.');
  }
}

// Test functions for each model type
async function testSummarization(modelName) {
  const result = await hf.summarization({
    model: modelName,
    inputs: textToSummarize,
    parameters: {
      max_length: 100,
      min_length: 30,
    },
  });
  
  return result.summary_text;
}

async function testTextGeneration(modelName) {
  const result = await hf.textGeneration({
    model: modelName,
    inputs: 'Summarize the following: ' + textToSummarize,
    parameters: {
      max_new_tokens: 50,
      return_full_text: false,
    },
  });
  
  return result.generated_text;
}

async function testClassification(modelName) {
  const result = await hf.textClassification({
    model: modelName,
    inputs: textToSummarize,
  });
  
  return `Sentiment: ${result[0].label}, Score: ${result[0].score.toFixed(4)}`;
}

// Run the tests
runTests().catch(err => {
  console.error('Test failed with error:', err);
}); 