// Awana AI Gatekeeper - AVA - server.js
require('dotenv').config();
const express = require('express');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.META_VERIFY_TOKEN;
const APP_SECRET = process.env.META_APP_SECRET;

if (!VERIFY_TOKEN) {
  console.error('Missing META_VERIFY_TOKEN in .env');
  process.exit(1);
}

// Keep raw body for Meta signature check
app.use(express.json({
  verify: (req, res, buf) => { req.rawBody = buf; }
}));

function safeEqual(a, b) {
  if (!a || !b) return false;
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isValidMetaSignature(req) {
  if (!APP_SECRET) return true; // allow in dev, must set in prod
  const signature = req.headers['x-hub-signature-256'];
  if (!signature || !req.rawBody) return false;
  const expected = 'sha256=' + crypto.createHmac('sha256', APP_SECRET).update(req.rawBody).digest('hex');
  return safeEqual(signature, expected);
}

// 1. WEBHOOK VERIFICATION - Meta calls this once to verify you
app.get('/webhook', (req, res) => {
  try {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && challenge && safeEqual(token, VERIFY_TOKEN)) {
      return res.status(200).send(challenge);
    }
    return res.sendStatus(403);
  } catch (err) {
    console.error('Verify error:', err.message);
    return res.sendStatus(500);
  }
});

// 2. RECEIVE MESSAGES - 【entity-Meta¦canonical_name=Meta】 calls this for every message
app.post('/webhook', (req, res) => {
  // Reply 200 fast, then process. 【entity-Meta¦canonical_name=Meta】 retries if you are slow.
  res.sendStatus(200);

  try {
    if (!isValidMetaSignature(req)) {
      console.warn('Invalid 【entity-Meta¦canonical_name=Meta】 signature, ignoring request');
      return;
    }
    console.log('Webhook object:', req.body?.object);
    // Stage 2 goes here: parse req.body and reply
  } catch (err) {
    console.error('Webhook processing error:', err.message);
  }
});

// 3. COMPLIANCE PAGES - Must be public HTTPS for App Review
app.get('/privacy', (req, res) => {
  res.send(`
    <h1>Awana AI Gatekeeper - Privacy Policy</h1>
    <p>Last updated: December 2026</p>
    <p><b>What we collect:</b> Name, phone, need, and booking time you share when booking.</p>
    <p><b>Why:</b> Only to share your booking with the business you booked with.</p>
    <p><b>What we do NOT do:</b> We do not sell your data.</p>
    <p><b>How long:</b> We keep booking data for 30 days for support, then delete it.</p>
    <p><b>Your rights:</b> You can ask for deletion by messaging the business or emailing support@your-domain.com</p>
    <p><b>Contact:</b> support@your-domain.com</p>
  `);
});

app.get('/terms', (req, res) => {
  res.send(`
    <h1>Awana AI Gatekeeper - Terms</h1>
    <p>AVA is an AI booking assistant, not a human. By using it you agree to share your booking details with the business you are booking with.</p>
  `);
});

app.get('/data-deletion', (req, res) => {
  res.send(`<h1>Data Deletion</h1><p>To delete your data, email support@your-domain.com with your phone number. We will delete within 30 days.</p>`);
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'AVA' });
});

app.listen(PORT, () => console.log('AVA running on ' + PORT));
