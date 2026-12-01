const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Ava is live - Awana Digital Brand Gatekeeper');
});

app.post('/chat', async (req, res) => {
  try {
    const userMessage = req.body?.message || '';

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-5-5',
        max_tokens: 400,
        system: 'You are Ava, the friendly gatekeeper for Awana Digital Brand. Help with branding, websites, and marketing. Keep replies short and helpful.',
        messages: [{ role: 'user', content: userMessage }]
      })
    });

    const data = await r.json();

    if (!r.ok) {
      console.error('API Error:', data);
      return res.status(500).json({ reply: 'Sorry, something went wrong.' });
    }

    res.json({ reply: data.content?.[0]?.text || 'Sorry, something went wrong.' });
  } catch (e) {
    console.error('Server Error:', e);
    res.status(500).json({ reply: 'Sorry, I am having trouble right now.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Ava listening on ' + PORT));
