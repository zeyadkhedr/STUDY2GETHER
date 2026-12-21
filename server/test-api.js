const { HfInference } = require('@huggingface/inference');

// API key from .env file
const apiKey = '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';

async function testApi() {
  console.log('Testing Hugging Face API key...');
  
  try {
    const hf = new HfInference(apiKey);
    console.log('HF client created successfully');
    
    // Test a text generation model that should be available
    console.log('Testing text generation with model: gpt2');
    const generation = await hf.textGeneration({
      model: 'gpt2',
      inputs: 'Hello, I am a language model',
      parameters: {
        max_new_tokens: 20,
        return_full_text: false
      }
    });
    
    console.log('Text generation test successful!');
    console.log('Generated text:', generation.generated_text);
    
  } catch (error) {
    console.error('API Test failed:', error.message);
    console.error('Full error:', error);
  }
}

testApi(); 