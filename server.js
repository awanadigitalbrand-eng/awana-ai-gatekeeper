const express = require('express');
const app = express();
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Awana AI Gatekeeper is live!');
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/chat', (req, res) => {
  const message = (req.body.message || '').toLowerCase();
  let reply = 'Hello! Welcome to Awana Digital Brand. How can I help you today?';
  if (message.includes('price') || message.includes('cost')) {
    reply = 'Our prices depend on the service. Tell me what you need - logo, website, or social media - and I will guide you.';
  } else if (message.includes('hello') || message.includes('hi')) {
    reply = 'Hello! Welcome to Awana. Are you looking for branding, website, or marketing help?';
  }
  res.json({ reply: reply });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Running on ' + PORT));
