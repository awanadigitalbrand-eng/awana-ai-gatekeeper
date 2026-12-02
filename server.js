/**
 * Awana Digital Brand Gatekeeper - Status Service
 */

const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Awana Digital Brand Gatekeeper</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; text-align: center; padding: 60px 20px; background: #f4f6f8; color: #333; }
        .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
        h1 { color: #1a1a1a; font-size: 24px; margin-bottom: 12px; }
        p { color: #555; line-height: 1.5; }
        a { color: #0066cc; text-decoration: none; font-weight: 500; }
        a:hover { text-decoration: underline; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>Awana Digital Brand Gatekeeper</h1>
        <p>Your Awana AI Gatekeeper is LIVE and working!</p>
        <p>Check system status at <a href="/health">/health</a></p>
      </div>
    </body>
    </html>
  `);
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'awana-ai-gatekeeper',
    timestamp: new Date().toISOString()
  });
});

// Server Initialization
app.listen(PORT, () => {
  console.log(`[Awana Gatekeeper] Running successfully on port ${PORT}`);
});
