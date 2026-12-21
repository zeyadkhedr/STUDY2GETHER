const express = require('express');
const router = express.Router();
const { HfInference } = require('@huggingface/inference');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const crypto = require('crypto');

// Setup multer storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

// Configure multer
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: function (req, file, cb) {
    if (file.mimetype !== 'application/pdf') {
      return cb(new Error('Only PDF files are allowed'));
    }
    cb(null, true);
  }
});

// Initialize Hugging Face client - improved initialization
let hf = null;
try {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (apiKey && apiKey.trim() !== '') {
    console.log('Initializing Hugging Face client with API key');
    hf = new HfInference(apiKey);
  } else {
    console.error('HUGGINGFACE_API_KEY not found or empty in environment variables');
  }
} catch (error) {
  console.error('Error initializing Hugging Face client:', error);
}

// Create cache directory if it doesn't exist
const cacheDir = path.join(__dirname, '../cache');
if (!fs.existsSync(cacheDir)) {
  fs.mkdirSync(cacheDir, { recursive: true });
}

// Summary cache with TTL (time-to-live)
const summaryCache = new Map();
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

// Clean cache periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of summaryCache.entries()) {
    if (now - value.timestamp > CACHE_TTL) {
      summaryCache.delete(key);
    }
  }
}, 60 * 60 * 1000); // Check every hour

// Extract text from PDF using pdf-parse
async function extractTextFromPDF(pdfPath) {
  try {
    const dataBuffer = fs.readFileSync(pdfPath);
    const data = await pdfParse(dataBuffer);
    return data.text || 'No text content found in the PDF.';
  } catch (error) {
    console.error('Error extracting text from PDF:', error);
    throw new Error('Failed to extract text from PDF');
  }
}

// Text preprocessing - improves text quality before summarization
function preprocessText(text) {
  return text
    .replace(/\s+/g, ' ')               // Replace multiple spaces with a single space
    .replace(/\n+/g, ' ')               // Replace newlines with spaces
    .replace(/\t+/g, ' ')               // Replace tabs with spaces
    .replace(/\[[\d\s,]+\]/g, '')       // Remove citation brackets [1], [2,3], etc.
    .replace(/Fig\.\s\d+/gi, '')        // Remove figure references
    .replace(/Table\s\d+/gi, '')        // Remove table references
    .replace(/(\w+)- (\w+)/g, '$1$2')   // Fix hyphenated words split across lines
    .replace(/\(cid:\d+\)/g, '')        // Remove PDF artifacts like (cid:123)
    .replace(/\s{2,}/g, ' ')            // Final cleanup of multiple spaces
    .trim();
}

// Calculate the frequency of each word in the text
function calculateWordFrequency(text) {
  // Convert to lowercase and remove punctuation
  const words = text.toLowerCase()
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, '')
    .split(/\s+/);
  
  // Remove stopwords
  const stopwords = new Set([
    'a', 'an', 'the', 'and', 'or', 'but', 'for', 'nor', 'so', 'yet',
    'to', 'of', 'in', 'on', 'at', 'by', 'with', 'about', 'as', 'into',
    'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'this', 'that', 'these', 'those', 'it', 'its', 'it\'s',
    'i', 'you', 'he', 'she', 'we', 'they', 'me', 'him', 'her', 'us', 'them'
  ]);
  
  const filteredWords = words.filter(word => !stopwords.has(word) && word.length > 1);
  
  // Count frequency
  const wordFreq = {};
  for (const word of filteredWords) {
    wordFreq[word] = (wordFreq[word] || 0) + 1;
  }
  
  return wordFreq;
}

// Advanced text summarizer function (TextRank-inspired approach)
function advancedSummarize(text, maxSentences = 5) {
  // Preprocess text
  const cleanText = preprocessText(text);
  
  // Split into sentences
  const sentences = cleanText
    .replace(/([.?!])\s*(?=[A-Z])/g, "$1|")
    .split("|")
    .filter(s => s.trim().length > 20 && s.split(' ').length > 5);
  
  // If text is too short, return it as is
  if (sentences.length <= maxSentences) {
    return cleanText;
  }
  
  // Calculate word frequency
  const wordFreq = calculateWordFrequency(cleanText);
  
  // Score each sentence based on word importance
  const sentenceScores = sentences.map(sentence => {
    const words = sentence.toLowerCase()
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, '')
      .split(/\s+/);
    
    let score = 0;
    for (const word of words) {
      if (wordFreq[word]) {
        score += wordFreq[word];
      }
    }
    
    // Normalize by sentence length to avoid bias toward longer sentences
    // But with a slight preference for medium-length sentences
    const length = words.length;
    const normalizedScore = length > 0 ? score / Math.sqrt(length) : 0;
    
    // Bonus for sentences that start with indicator phrases
    const indicatorPhrases = ['in conclusion', 'to summarize', 'in summary', 'therefore', 'thus', 'hence', 'overall', 'as a result'];
    const lowerSentence = sentence.toLowerCase();
    for (const phrase of indicatorPhrases) {
      if (lowerSentence.includes(phrase)) {
        return normalizedScore * 1.5;
      }
    }
    
    // Position bias - favor introduction and conclusion
    if (sentences.indexOf(sentence) < Math.ceil(sentences.length * 0.2) || 
        sentences.indexOf(sentence) > Math.floor(sentences.length * 0.8)) {
      return normalizedScore * 1.2;
    }
    
    return normalizedScore;
  });
  
  // Create sentence objects with their scores and original positions
  const scoredSentences = sentences.map((sentence, index) => ({
    sentence,
    score: sentenceScores[index],
    position: index
  }));
  
  // Sort by score in descending order
  scoredSentences.sort((a, b) => b.score - a.score);
  
  // Select top N sentences
  const topSentences = scoredSentences.slice(0, maxSentences);
  
  // Re-sort by original position to maintain narrative flow
  topSentences.sort((a, b) => a.position - b.position);
  
  // Join the selected sentences
  return topSentences.map(item => item.sentence.trim()).join(' ');
}

// Route to generate summary from uploaded PDF
router.post('/summarize', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No PDF file uploaded' });
    }
    
    // Calculate file hash for caching
    const fileBuffer = fs.readFileSync(req.file.path);
    const fileHash = crypto.createHash('md5').update(fileBuffer).digest('hex');
    
    // Check cache first
    if (summaryCache.has(fileHash)) {
      const cachedResult = summaryCache.get(fileHash);
      console.log('Returning cached summary for file:', req.file.originalname);
      
      // Clean up the uploaded file
      try {
        fs.unlinkSync(req.file.path);
      } catch (cleanupError) {
        console.error('Error cleaning up uploaded file:', cleanupError);
      }
      
      return res.json({ 
        summary: cachedResult.summary, 
        fromCache: true, 
        cachedAt: new Date(cachedResult.timestamp).toISOString()
      });
    }
    
    // Extract text from the PDF
    let fullText;
    try {
      fullText = await extractTextFromPDF(req.file.path);
      
      if (!fullText || fullText.trim().length === 0) {
        throw new Error('No text content found in the PDF');
      }
      
      // Preprocess the text
      fullText = preprocessText(fullText);
    } catch (error) {
      console.error('PDF text extraction error:', error);
      return res.status(422).json({ message: 'Error extracting text from PDF: ' + error.message });
    }
    
    // Generate summary
    let summary;
    let method = 'advanced';
    
    try {
      // Check if Hugging Face client is initialized
      if (hf) {
        try {
          console.log('Attempting to use Hugging Face API for summarization');
      const result = await hf.summarization({
            model: 'facebook/bart-large-cnn', // Changed to a more commonly available model
            inputs: fullText.slice(0, 1024), // Limit input size for API
        parameters: {
          max_length: 500,
          min_length: 100,
        },
      });
      summary = result.summary_text;
          method = 'huggingface';
          console.log('Hugging Face summarization successful');
        } catch (apiError) {
          console.error('Hugging Face API error:', apiError);
          console.log('Falling back to advanced summarizer');
          summary = advancedSummarize(fullText, 8);
        }
      } else {
        // Fall back to advanced summarizer if API key not configured
        console.log('No Hugging Face client available, using advanced summarizer');
        summary = advancedSummarize(fullText, 8);
      }
    } catch (error) {
      console.error('Summarization error:', error);
      summary = advancedSummarize(fullText, 5) + 
              `\n\n[Note: This is a simplified summary as the AI summarization service is currently unavailable. The PDF contains approximately ${fullText.length} characters of text.]`;
    }
    
    // Cache the result
    summaryCache.set(fileHash, {
      summary,
      timestamp: Date.now()
    });
    
    // Save summary to cache file
    try {
      const cacheFilePath = path.join(cacheDir, `${fileHash}.json`);
      fs.writeFileSync(cacheFilePath, JSON.stringify({
        summary,
        timestamp: Date.now(),
        filename: req.file.originalname,
        method
      }));
    } catch (cacheError) {
      console.error('Error writing to cache:', cacheError);
    }
    
    // Clean up the uploaded file
    try {
      fs.unlinkSync(req.file.path);
    } catch (cleanupError) {
      console.error('Error cleaning up uploaded file:', cleanupError);
    }
    
    res.json({ 
      summary,
      method,
      characters: fullText.length,
      sentences: summary.split(/[.!?]/).length
    });
  } catch (error) {
    console.error('PDF summary error:', error);
    res.status(500).json({ message: 'Server error processing PDF: ' + error.message });
  }
});

// Get cached summaries (for admin purposes)
router.get('/cache', async (req, res) => {
  try {
    const cacheFiles = fs.readdirSync(cacheDir).filter(file => file.endsWith('.json'));
    const cacheInfo = cacheFiles.map(file => {
      try {
        const content = fs.readFileSync(path.join(cacheDir, file), 'utf8');
        const data = JSON.parse(content);
        return {
          id: file.replace('.json', ''),
          filename: data.filename || 'Unknown',
          timestamp: data.timestamp,
          date: new Date(data.timestamp).toISOString(),
          method: data.method || 'unknown'
        };
      } catch (e) {
        return {
          id: file.replace('.json', ''),
          error: 'Could not read cache entry'
        };
      }
    });
    
    res.json(cacheInfo);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving cache information' });
  }
});

module.exports = router; 