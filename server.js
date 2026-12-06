const express = require('express');
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || "awana-secret-123";

// ===== MASTER COMPANIES - 3 DEMO, YOU GO ADD MORE WHEN THEY PAY =====
const companies = {
  "abuja-luxury": {
    name: "Abuja Luxury Homes",
    city: "Abuja - Maitama / Asokoro",
    whatsapp: "2348000000001",
    tagline: "Luxury Duplexes & Estates in Abuja",
    properties: [
      { title: "5-Bed Luxury Duplex - Maitama", price: "₦450,000,000", desc: "5 Bed | 6 Bath | BQ | Swimming Pool | C of O" },
      { title: "4-Bed Terrace - Gwarinpa", price: "₦180,000,000", desc: "4 Bed | All Ensuite | Fitted Kitchen | 24hr Security" },
      { title: "Land 500sqm - Katampe Extension", price: "₦95,000,000", desc: "500sqm | C of O | Dry Land | Fenced & Gated" }
    ]
  },
  "lagos-luxury": {
    name: "Lagos Luxury Estates",
    city: "Lagos - Lekki / Ikoyi",
    whatsapp: "2348000000002",
    tagline: "Premium Apartments & Houses in Lagos",
    properties: [
      { title: "3-Bed Apartment - Lekki Phase 1", price: "₦180,000,000", desc: "3 Bed | Sea View | Gym | Pool | 24hr Power" },
      { title: "4-Bed Duplex - Ikoyi", price: "₦350,000,000", desc: "4 Bed | Smart Home | BQ | 2 Living Rooms" },
      { title: "Land 600sqm - Epe", price: "₦6,500,000", desc: "600sqm | Registered Survey | Close to Express" }
    ]
  },
  "epe-land": {
    name: "Epe Land & Investment",
    city: "Epe / Ibeju-Lekki",
    whatsapp: "2348000000003",
    tagline: "Affordable Land For Diaspora & Investors",
    properties: [
      { title: "500sqm Plot - Epe Town", price: "₦6,500,000", desc: "500sqm | Family Receipt | Free From Omonile Wahala" },
      { title: "1000sqm (Full Plot) - Ibeju", price: "₦12,000,000", desc: "1000sqm | Close to Dangote Refinery Road" },
      { title: "Estate Plot - Epe Gardens", price: "₦4,500,000", desc: "500sqm | Gated Estate | Payment Plan Available" }
    ]
  }
};

function header(title){
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} - Awana AI Gatekeeper</title><style>body{font-family:Arial,sans-serif;margin:0;background:#f6f6f6;color:#111} .wrap{max-width:900px;margin:0 auto;padding:20px} .top{background:#111;color:#fff;padding:24px;border-radius:12px} .top h1{margin:0;font-size:28px} .card{background:#fff;padding:18px;border-radius:12px;margin:14px 0;box-shadow:0 2px 8px rgba(0,0,0,.06)} .btn{display:inline-block;background:#25D366;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold} .btn2{background:#111} input,select,textarea{width:100%;padding:12px;margin:6px 0;border:1px solid #ddd;border-radius:8px} button{background:#111;color:#fff;padding:14px;border:none;border-radius:8px;width:100%;font-size:16px} small{color:#666}</style></head><body><div class="wrap">`;
}
function footer(){
  return `<div class="card"><small>Awana AI Gatekeeper by <b>Paul Awana's Technology</b> | Awana Digital Marketing Brand<br><a href="/privacy">Privacy Policy</a> | <a href="/">Home</a></small></div></div></body></html>`;
}

// HOME - MASTER PAGE
app.get('/', (req,res)=>{
  let list = Object.keys(companies).map(k=>{
    let c = companies[k];
    return `<div class="card"><h2>${c.name}</h2><p>${c.tagline}<br>${c.city}</p><a class="btn" href="/real-estate/${k}">View Properties & Book Inspection →</a></div>`;
  }).join('');
  res.send(header("Awana AI Gatekeeper - Real Estate") + `<div class="top"><h1>Awana AI Gatekeeper is Live</h1><p>One Gatekeeper. Many Real Estate Companies.<br>Every company gets their own link. Customers book, owner gets booking on WhatsApp.</p><p><b>For Business Owners:</b> Want your own link? Chat Awana on WhatsApp.</p></div>` + list + `<div class="card"><h3>How It Works</h3><p>1. Customer opens company link<br>2. Customer sees properties & price<br>3. Customer books inspection<br>4. Booking goes to company WhatsApp instantly</p></div>` + footer());
});

// COMPANY PAGE
app.get('/real-estate/:slug', (req,res)=>{
  let c = companies[req.params.slug];
  if(!c) return res.status(404).send(header("Not Found")+"<h2>Company Not Found</h2>"+footer());
  let props = c.properties.map(p=>`<div class="card"><h3>${p.title}</h3><p><b>${p.price}</b></p><p>${p.desc}</p></div>`).join('');
  res.send(header(c.name) + `<div class="top"><h1>${c.name}</h1><p>${c.tagline}<br>${c.city}</p></div>` + props + `
  <div class="card"><h2>Book Inspection</h2>
  <form method="POST" action="/book/${req.params.slug}">
    <input name="name" placeholder="Your Full Name" required>
    <input name="phone" placeholder="Your WhatsApp Number e.g 0803..." required>
    <select name="interest" required><option value="">Which property you want?</option>${c.properties.map(p=>`<option>${p.title} - ${p.price}</option>`).join('')}</select>
    <select name="budget" required><option value="">Your Budget</option><option>Cash - Ready Now</option><option>Installment / Payment Plan</option><option>Still Checking</option></select>
    <input name="date" type="date" required>
    <textarea name="message" placeholder="Any question? e.g Is it still available?"></textarea>
    <button type="submit">Submit Booking → Send to WhatsApp</button>
  </form><small>After you submit, you go see WhatsApp link to confirm with owner.</small></div>` + footer());
});

// BOOKING SUBMIT
app.post('/book/:slug', (req,res)=>{
  let c = companies[req.params.slug];
  if(!c) return res.redirect('/');
  let {name, phone, interest, budget, date, message} = req.body;
  let text = `Hello ${c.name}, NEW BOOKING from Awana Gatekeeper%0A%0AName: ${name}%0APhone: ${phone}%0AProperty: ${interest}%0ABudget: ${budget}%0AInspection Date: ${date}%0AMessage: ${message || 'No message'}`;
  let waLink = `https://wa.me/${c.whatsapp}?text=${text}`;
  res.send(header("Booking Received") + `<div class="card"><h2>Booking Received ✅</h2><p><b>${name}</b>, your booking for <b>${interest}</b> don enter.</p><p>Inspection Date: <b>${date}</b></p><p>Click below to confirm with ${c.name} on WhatsApp:</p><a class="btn" href="${waLink}">Confirm on WhatsApp →</a><br><br><a href="/real-estate/${req.params.slug}">← Back</a></div>` + footer());
});

// PRIVACY - FOR META APPROVAL
app.get('/privacy', (req,res)=>{
  res.send(header("Privacy Policy") + `<div class="card"><h1>Privacy Policy - Awana AI Gatekeeper</h1><p><b>By Paul Awana's Technology / Awana Digital Marketing Brand</b></p><p>We respect your privacy. When you use Awana AI Gatekeeper, we collect only what you give us for booking: your name, phone number, property interest, budget and inspection date.</p><p>We use this information only to connect you to the real estate company you selected, so they can confirm your inspection. We do not sell your data. We do not share it with third parties except the company you booked with.</p><p>You can ask us to delete your data anytime by contacting Awana Digital Marketing Brand on WhatsApp.</p><p>Last Updated: December 2026</p></div>` + footer());
});

// ===== WEBHOOK FOR FACEBOOK DEVELOPER =====
// GET - Facebook go use this to verify you
app.get('/webhook', (req,res)=>{
  let mode = req.query['hub.mode'];
  let token = req.query['hub.verify_token'];
  let challenge = req.query['hub.challenge'];
  if(mode === 'subscribe' && token === VERIFY_TOKEN){
    console.log("WEBHOOK VERIFIED");
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// POST - Facebook go send message here when customer chats
app.post('/webhook', (req,res)=>{
  console.log("WEBHOOK EVENT:", JSON.stringify(req.body));
  // For now we log it. Next step we go add auto-reply here.
  res.sendStatus(200);
});

app.listen(PORT, ()=> console.log("Awana Gatekeeper Live on " + PORT));
