const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (req, res) => {
  res.send('Awana AI Gatekeeper is Live');
});

app.get('/privacy', (req, res) => {
  res.send(`<!DOCTYPE html><html><head><title>Privacy Policy - Awana AI Gatekeeper</title><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="font-family:Arial;max-width:700px;margin:40px auto;padding:20px;line-height:1.6"><h1>Privacy Policy</h1><p><b>Awana AI Gatekeeper</b> - Last updated: December 2026</p><p>We respect your privacy. This service only collects the information you provide when you sign up, such as your name and email, to create your account and keep it secure.</p><p>We do not sell your personal data. We do not share it with third parties except where required by law.</p><p>For questions, contact: support@awanadigitalbrand.com</p><a href="/">Back to Home</a></body></html>`);
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
