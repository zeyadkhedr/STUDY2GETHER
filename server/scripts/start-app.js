// Script to start both server and client
const { spawn } = require('child_process');
const path = require('path');
const readline = require('readline');

// Configure paths
const serverPath = path.resolve(__dirname, '..');
const clientPath = path.resolve(__dirname, '../../client');

// Create readline interface for user input
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  server: '\x1b[36m', // Cyan
  client: '\x1b[35m', // Magenta
  error: '\x1b[31m',  // Red
  warning: '\x1b[33m', // Yellow
  info: '\x1b[34m'    // Blue
};

console.log(`${colors.info}Starting Whiteboard Application...${colors.reset}`);

// Start server
console.log(`${colors.info}Starting server...${colors.reset}`);
const server = spawn('npm', ['start'], { 
  cwd: serverPath,
  shell: true,
  env: { ...process.env },
  stdio: ['ignore', 'pipe', 'pipe']
});

// Start client
console.log(`${colors.info}Starting client...${colors.reset}`);
const client = spawn('npm', ['start'], { 
  cwd: clientPath,
  shell: true,
  env: { ...process.env, BROWSER: 'none' },
  stdio: ['ignore', 'pipe', 'pipe']
});

// Track server and client status
let serverRunning = false;
let clientRunning = false;

// Handle server output
server.stdout.on('data', (data) => {
  const output = data.toString();
  process.stdout.write(`${colors.server}[SERVER] ${output}${colors.reset}`);
  
  if (output.includes('Server running') && !serverRunning) {
    serverRunning = true;
    console.log(`${colors.info}Server started successfully${colors.reset}`);
  }
});

server.stderr.on('data', (data) => {
  process.stderr.write(`${colors.error}[SERVER ERR] ${data.toString()}${colors.reset}`);
});

// Handle client output
client.stdout.on('data', (data) => {
  const output = data.toString();
  process.stdout.write(`${colors.client}[CLIENT] ${output}${colors.reset}`);
  
  if ((output.includes('Compiled successfully') || output.includes('Local:')) && !clientRunning) {
    clientRunning = true;
    console.log(`${colors.info}Client started successfully${colors.reset}`);
  }
});

client.stderr.on('data', (data) => {
  process.stderr.write(`${colors.error}[CLIENT ERR] ${data.toString()}${colors.reset}`);
});

// Handle process exit events
server.on('exit', (code) => {
  console.log(`${colors.warning}[SERVER] Exited with code ${code}${colors.reset}`);
  if (client) client.kill();
  process.exit(0);
});

client.on('exit', (code) => {
  console.log(`${colors.warning}[CLIENT] Exited with code ${code}${colors.reset}`);
  if (server) server.kill();
  process.exit(0);
});

// Handle user input
rl.on('line', (input) => {
  if (input.toLowerCase() === 'exit' || input.toLowerCase() === 'quit') {
    console.log(`${colors.info}Shutting down...${colors.reset}`);
    process.exit(0);
  }
});

// Handle process termination
process.on('SIGINT', () => {
  console.log(`${colors.info}Received SIGINT. Shutting down...${colors.reset}`);
  process.exit(0);
});

process.on('exit', () => {
  console.log(`${colors.info}Exiting application${colors.reset}`);
  if (client) client.kill();
  if (server) server.kill();
}); 