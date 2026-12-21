// Script to start the server
const { spawn } = require('child_process');
const path = require('path');
const readline = require('readline');

// Configure paths
const serverPath = path.resolve(__dirname, '..');

// Create readline interface for user input
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  server: '\x1b[36m', // Cyan
  error: '\x1b[31m',   // Red
  warning: '\x1b[33m', // Yellow
  info: '\x1b[34m'     // Blue
};

console.log(`${colors.info}Starting Whiteboard Server...${colors.reset}`);

// Start server
console.log(`${colors.info}Starting server...${colors.reset}`);
const server = spawn('node', ['index.js'], { 
  cwd: serverPath,
  shell: true,
  env: { ...process.env, PORT: 3001 },
  stdio: 'inherit'
});

// Track server status
let serverRunning = false;

server.on('exit', (code) => {
  console.log(`${colors.warning}[SERVER] Exited with code ${code}${colors.reset}`);
  process.exit(0);
});

// Handle user input
rl.on('line', (input) => {
  if (input.toLowerCase() === 'exit' || input.toLowerCase() === 'quit') {
    console.log(`${colors.info}Shutting down server...${colors.reset}`);
    process.exit(0);
  }
});

// Handle process termination
process.on('SIGINT', () => {
  console.log(`${colors.info}Received SIGINT. Shutting down...${colors.reset}`);
  process.exit(0);
});

process.on('exit', () => {
  console.log(`${colors.info}Exiting server${colors.reset}`);
  if (server) server.kill();
}); 