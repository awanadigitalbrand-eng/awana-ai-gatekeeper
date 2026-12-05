// ============================================
// AWANA AI GATEKEEPER - SERVICE JS - server.js
// Brand: AVA - Companies see AVA, Customers NEVER see AVA
// ============================================
require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const validator = require('validator');
const nodemailer = require('nodemailer');
const path = require('path');

// --- STARTUP CHECK: stop early if a required setting is missing ---
['DATABASE_URL', 'JWT_SECRET'].forEach(k => {
  if (!process.env[k]) { console.error('Missing environment variable: ' + k); process.exit(1); }
});

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Render sits behind a proxy; needed for rate limits and secure cookies

const useSsl = !/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL);
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: useSsl ? { rejectUnauthorized: false } : false });
pool.on('error', e => console.log('Database error', e.message));

app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Lets async routes pass errors to the error handler instead of crashing or hanging
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Trim and limit the length of text coming from users
const clip = (v, n) => String(v == null ? '' : v).trim().slice(0, n);

// --- SECURITY: Escape HTML ---
function esc(s){ return String(s||'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

// --- EMAIL: Free via Gmail App Password ---
const mailer = nodemailer.createTransport({ service:'gmail', auth:{ user:process.env.EMAIL_USER, pass:process.env.EMAIL_PASS } });
async function sendEmail(to, subject, text){
  if(!process.env.EMAIL_USER) return;
  try{ await mailer.sendMail({ from:process.env.EMAIL_USER, to, subject, text }); }catch(e){ console.log('Email failed', e.message); }
}

// --- RATE LIMIT ---
const chatLimiter = rateLimit({ windowMs: 60*1000, max: 10, message:{ error:'Too many messages, wait 1 minute' } });
const loginLimiter = rateLimit({ windowMs: 15*60*1000, max: 10 });

// --- AUTH ---
function sign(p){ return jwt.sign(p, process.env.JWT_SECRET, { expiresIn:'7d' }); }
function setLoginCookie(req, res, payload){
  res.cookie('token', sign(payload), { httpOnly:true, sameSite:'lax', secure:req.secure, maxAge:7*24*60*60*1000 });
}
function auth(req,res,next){
  const token = req.cookies.token;
  if(!token) return res.status(401).json({ error:'Login required' });
  try{ req.user = jwt.verify(token, process.env.JWT_SECRET); next(); }catch{ return res.status(401).json({ error:'Invalid login' }); }
}
function requireAdmin(req,res,next){ if(req.user?.role!=='admin') return res.status(403).json({ error:'Admin only' }); next(); }
function requireCompany(req,res,next){ if(req.user?.role!=='company') return res.status(403).json({ error:'Company only' }); next(); }

// --- PHONE VALIDATION ---
function cleanPhone(p){ return String(p||'').replace(/[\s-]/g,''); }
function validPhone(p){
  const clean = cleanPhone(p);
  return /^(\+234|234|0)[789][01]\d{8}$/.test(clean) || /^\+[1-9]\d{7,14}$/.test(clean);
}

// --- LEAD SCORING ---
function scoreLead({ answersText, timeline, phone, minBudget, budgetNum }){
  const text = (answersText+' '+(timeline||'')).toLowerCase();
  const hasBudget = budgetNum && budgetNum >= minBudget;
  const isSoon = /today|tomorrow|this week|within|30 days|2 weeks|next week|urgent|asap|immediately/.test(text);
  const vague = answersText.trim().split(/\s+/).length < 3;
  if(!validPhone(phone)) return { score:'COLD', reason:'Invalid phone' };
  if(hasBudget && isSoon && !vague) return { score:'HOT', reason:'Clear budget + close timeline + valid phone' };
  if(hasBudget || isSoon) return { score:'WARM', reason:'Some details, vague budget or timeline' };
  return { score:'COLD', reason:'Vague answers / no budget' };
}
// Reads amounts like 5,000,000 / 50m / 50 million / 300k and returns the biggest one
function extractBudget(text){
  const multipliers = { billion:1e9, bn:1e9, million:1e6, m:1e6, thousand:1e3, k:1e3 };
  let best = 0;
  for(const m of String(text).toLowerCase().matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(billion|bn|million|m|thousand|k)?\b/g)){
    const digits = m[1].replace(/,/g,'');
    if(!m[2] && digits.replace('.','').length >= 10) continue; // looks like a phone number, not money
    const value = parseFloat(digits) * (multipliers[m[2]] || 1);
    if(value > best) best = value;
  }
  return best;
}

// --- PUBLIC: GET COMPANY BY SLUG ---
app.get('/api/company/:slug', wrap(async (req,res)=>{
  const r = await pool.query('SELECT id, name, slug, industry, qualifying_questions FROM companies WHERE slug=$1', [req.params.slug]);
  if(!r.rows.length) return res.status(404).json({ error:'Company not found' });
  res.json(r.rows[0]);
}));

// --- PUBLIC: CREATE BOOKING ---
app.post('/api/book/:slug', chatLimiter, wrap(async (req,res)=>{
  const body = req.body || {};
  const customerName = clip(body.customerName, 100);
  const need = clip(body.need, 500);
  const timeline = clip(body.timeline, 200);
  const phone = cleanPhone(body.phone);
  const answers = (Array.isArray(body.answers) ? body.answers : []).slice(0, 10)
    .map(a => ({ q: clip(a && a.q, 300), answer: clip(a && a.answer, 500) }));
  if(!customerName || !need || !phone) return res.status(400).json({ error:'Name, need and phone required' });
  if(!validPhone(phone)) return res.status(400).json({ error:'Enter a valid phone number, e.g. 0803 123 4567 or +2348031234567' });
  const c = await pool.query('SELECT * FROM companies WHERE slug=$1', [req.params.slug]);
  if(!c.rows.length) return res.status(404).json({ error:'Company not found' });
  const company = c.rows[0];
  const recent = await pool.query("SELECT id FROM bookings WHERE company_id=$1 AND phone=$2 AND created_at > NOW() - INTERVAL '10 minutes'", [company.id, phone]);
  if(recent.rows.length) return res.status(429).json({ error:'You already sent a booking. Please wait 10 minutes.' });
  const answersText = answers.map(a=>a.answer).join(' ');
  const allText = answersText + ' ' + need;
  const budgetNum = extractBudget(allText);
  const budgetText = budgetNum ? `${company.currency} ${budgetNum.toLocaleString()}` : 'Not given';
  const { score, reason } = scoreLead({ answersText: allText, timeline, phone, minBudget: Number(company.min_budget||0), budgetNum });
  const b = await pool.query('INSERT INTO bookings (company_id, customer_name, need, answers, budget, timeline, phone, score, score_reason) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *',
    [company.id, esc(customerName), esc(need), JSON.stringify(answers.map(a=>({ q:esc(a.q), answer:esc(a.answer)}))), budgetText, esc(timeline), phone, score, reason]);
  if(score==='HOT'){
    // Not awaited, so the customer is not kept waiting for the email to send
    sendEmail(company.notification_email, `🔥 HOT LEAD - ${company.name}`, `New HOT booking:\nName: ${customerName}\nNeed: ${need}\nBudget: ${budgetText}\nTimeline: ${timeline}\nPhone: ${phone}\nAnswers: ${answersText}`);
  }
  // The customer only gets back their own details, never the lead score
  const saved = b.rows[0];
  res.json({ ok:true, booking:{ id:saved.id, customer_name:saved.customer_name, need:saved.need, budget:saved.budget, timeline:saved.timeline, phone:saved.phone, created_at:saved.created_at } });
}));

// --- LOGIN: AVA ---
app.post('/api/login', loginLimiter, wrap(async (req,res)=>{
  const email = clip((req.body || {}).email, 200);
  const password = String((req.body || {}).password || '');
  if(!email || !password) return res.status(401).json({ error:'Wrong email or password' });
  let u = await pool.query('SELECT * FROM admins WHERE LOWER(email)=LOWER($1)', [email]);
  if(u.rows.length && await bcrypt.compare(password, u.rows[0].password_hash)){
    setLoginCookie(req, res, { role:'admin', id:u.rows[0].id });
    return res.json({ role:'admin' });
  }
  u = await pool.query('SELECT * FROM companies WHERE LOWER(email)=LOWER($1)', [email]);
  if(u.rows.length && await bcrypt.compare(password, u.rows[0].password_hash)){
    setLoginCookie(req, res, { role:'company', id:u.rows[0].id });
    return res.json({ role:'company' });
  }
  res.status(401).json({ error:'Wrong email or password' });
}));
app.post('/api/logout', (req,res)=>{ res.clearCookie('token'); res.json({ ok:true }); });

// --- COMPANY DASHBOARD API ---
app.get('/api/my-bookings', auth, requireCompany, wrap(async (req,res)=>{
  const { score, status } = req.query;
  let q = 'SELECT * FROM bookings WHERE company_id=$1'; let params = [req.user.id];
  if(['HOT','WARM','COLD'].includes(score)){ params.push(score); q += ` AND score=$${params.length}`; }
  if(['New','Contacted','Done'].includes(status)){ params.push(status); q += ` AND status=$${params.length}`; }
  q += ` ORDER BY CASE score WHEN 'HOT' THEN 0 WHEN 'WARM' THEN 1 ELSE 2 END, created_at DESC`;
  const r = await pool.query(q, params); res.json(r.rows);
}));
app.post('/api/my-bookings/:id/status', auth, requireCompany, wrap(async (req,res)=>{
  const { status } = req.body || {};
  if(!['New','Contacted','Done'].includes(status)) return res.status(400).json({ error:'Invalid status' });
  if(!/^\d+$/.test(req.params.id)) return res.status(400).json({ error:'Invalid booking' });
  await pool.query('UPDATE bookings SET status=$1 WHERE id=$2 AND company_id=$3', [status, req.params.id, req.user.id]);
  res.json({ ok:true });
}));

// --- ADMIN API ---
app.get('/api/admin/companies', auth, requireAdmin, wrap(async (req,res)=>{
  const r = await pool.query('SELECT id, name, slug, industry, email, notification_email, min_budget, currency, qualifying_questions, created_at FROM companies ORDER BY created_at DESC');
  res.json(r.rows);
}));
app.post('/api/admin/companies', auth, requireAdmin, wrap(async (req,res)=>{
  const { name, slug, industry, email, password, notification_email, min_budget, currency, qualifying_questions } = req.body || {};
  if(!name || !slug || !email || !password) return res.status(400).json({ error:'Name, slug, email, password required' });
  if(!validator.isEmail(email)) return res.status(400).json({ error:'Valid email required' });
  const cleanSlug = String(slug).toLowerCase().replace(/[^a-z0-9-]/g,'-').replace(/^-+|-+$/g,'');
  if(!cleanSlug) return res.status(400).json({ error:'Name, slug, email, password required' });
  const hash = await bcrypt.hash(String(password), 10);
  try{
    const r = await pool.query('INSERT INTO companies (name, slug, industry, email, password_hash, notification_email, min_budget, currency, qualifying_questions) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id',
      [name, cleanSlug, industry||'other', email.toLowerCase(), hash, notification_email||email, Number(min_budget)||0, currency||'NGN', JSON.stringify(qualifying_questions||[])]);
    res.json({ ok:true, id:r.rows[0].id });
  }catch(e){ res.status(400).json({ error:'Slug or email already exists' }); }
}));
app.get('/api/admin/bookings', auth, requireAdmin, wrap(async (req,res)=>{
  const r = await pool.query('SELECT b.*, c.name as company_name FROM bookings b JOIN companies c ON c.id=b.company_id ORDER BY b.created_at DESC LIMIT 200');
  res.json(r.rows);
}));

// ============================================
// STAGE 1 - FACEBOOK DEVELOPER / META WEBHOOK
// This is what Facebook will call to verify your URL
// ============================================

// Facebook will call this to verify you own the URL
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  // The token must be set on the server, otherwise a missing token would match a missing token
  if (mode === 'subscribe' && process.env.META_VERIFY_TOKEN && token === process.env.META_VERIFY_TOKEN) {
    console.log('FACEBOOK VERIFIED - Webhook OK');
    return res.status(200).type('text/plain').send(String(challenge));
  }
  return res.sendStatus(403);
});

// Facebook will send WhatsApp / Messenger messages here
app.post('/webhook', (req, res) => {
  console.log('META MESSAGE RECEIVED:', JSON.stringify(req.body || {}).slice(0, 500));
  // For now, we just say OK. In Stage 2 we will connect this to AVA booking flow.
  // This keeps Facebook happy and your App stays VERIFIED.
  res.sendStatus(200);
});

// Facebook requires these 2 pages before they approve your App
app.get('/privacy', (req, res) => {
  res.send(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Privacy Policy</title></head><body><h1>Awana AI Gatekeeper - Privacy Policy</h1><p>We only collect name, need, phone and booking time to share with the company you booked with. We do not sell data. Contact: ${esc(process.env.ADMIN_EMAIL || 'admin@awana.com')}</p></body></html>`);
});

app.get('/terms', (req, res) => {
  res.send(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Terms</title></head><body><h1>Awana AI Gatekeeper - Terms</h1><p>AVA is a booking assistant for businesses. Companies use AVA to receive bookings. Customers book via the company page.</p></body></html>`);
});

// --- PAGE ROUTES ---
app.get('/c/:slug', (req,res)=> res.sendFile(path.join(__dirname,'public/customer.html')));
app.get('/dashboard', (req,res)=> res.sendFile(path.join(__dirname,'public/dashboard.html')));
app.get('/admin', (req,res)=> res.sendFile(path.join(__dirname,'public/admin.html')));
app.get('/login', (req,res)=> res.sendFile(path.join(__dirname,'public/login.html')));

// --- ERROR HANDLER: any unexpected problem returns a clean message ---
app.use((err, req, res, next)=>{
  console.log('Server error', err.message);
  if(res.headersSent) return next(err);
  res.status(500).json({ error:'Something went wrong, please try again' });
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, ()=> console.log('AVA running on '+PORT));
