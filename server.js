const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load .env first
dotenv.config();

// Load .env.local if it exists (overriding .env)
const envLocalPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envLocalPath)) {
  console.log("Loading environment variables from .env.local");
  const envLocalConfig = dotenv.parse(fs.readFileSync(envLocalPath));
  for (const k in envLocalConfig) {
    process.env[k] = envLocalConfig[k];
  }
}

const express = require('express');
const bodyParser = require('body-parser');
const apiRoutes = require('./routes');

const app = express();
const port = process.env.PORT || 3000;

app.use(bodyParser.json());

// --- Middleware for CORS ---
app.use((req, res, next) => {
  // Allow all origins for this prototype
  res.header('Access-Control-Allow-Origin', '*');
  
  // Allow specific headers including the custom API key header
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, x-gemini-api-key');
  
  // Allow methods
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  
  next();
});

// --- API ENDPOINTS ---
// Mount the API routes from routes.js at the /api path
app.use('/api', apiRoutes);

// Explicit 404 for API routes to avoid returning index.html
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: "API endpoint not found" });
});

// --- STATIC FILES SERVING ---
const distPath = path.join(__dirname, 'dist');
const publicPath = path.join(__dirname, 'public');

// Serve static files from 'dist' (build output)
app.use(express.static(distPath));

// Also serve static files from 'public' (dev assets like logo.png)
app.use(express.static(publicPath));

// Catch-all route to serve index.html for client-side routing
app.get('*', (req, res) => {
  // Try to serve index.html from dist first
  const indexPath = path.join(distPath, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    // Fallback for dev/unbuilt environments
    // Check if index.html exists in root (Vite dev mode structure often keeps it in root)
    if (fs.existsSync(path.join(__dirname, 'index.html'))) {
        res.sendFile(path.join(__dirname, 'index.html'));
    } else {
        res.send('Capital Flow App: Please run "npm run build" to generate the frontend.');
    }
  }
});

app.listen(port, () => {
  console.log(`Capital Flow Server running on port ${port}`);
  if (process.env.API_KEY) {
      console.log("System API Key detected.");
  } else {
      console.log("No System API Key detected in env. Waiting for client-provided keys.");
  }
});