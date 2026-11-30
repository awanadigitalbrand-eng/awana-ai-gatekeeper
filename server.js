app.post('/chat', async (req, res) => {
  try {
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
        system: 'You are Ava, the friendly gatekeeper for Awana Digital Brand. Help with branding, websites, and marketing. Keep replies short and ask what service the visitor needs.',
        messages: [{ role: 'user', content: req.body.message || '' }]
      })
    });
    const data = await r.json();
    res.json({ reply: data.content?.[0]?.text || 'Sorry, something went wrong.' });
  } catch (e) {
    res.json({ reply: 'Sorry, I am having trouble right now.' });
  }
});
