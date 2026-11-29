const express = require('express');
const app = express();
app.use(express.json());
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send(`
  <!DOCTYPE html>
  <html><head><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Ava - Awana Digital Brand</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box;font-family:Arial,sans-serif}
    body{background:#0f0f0f;color:white}
    .top{background:#FF6D00;padding:10px;text-align:center;font-weight:bold;font-size:13px}
    header{text-align:center;padding:25px 15px}
    header h1{font-size:32px} header h1 span{color:#FF6D00}
    header p{color:#aaa;margin-top:5px}
    .hero{background:linear-gradient(135deg,#FF6D00,#FF3D00);padding:30px 20px;text-align:center;border-radius:20px;margin:0 15px}
    .hero h2{font-size:26px;line-height:1.3}
    .hero p{margin:12px 0;opacity:0.95}
    .chat{background:#1c1c1c;margin:20px 15px;border-radius:20px;padding:20px}
    .msg{background:#2a2a2a;padding:12px 15px;border-radius:15px;margin:10px 0;font-size:15px;line-height:1.4}
    .msg b{color:#FF6D00}
    .btns{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:15px}
    button{padding:14px;border:none;border-radius:12px;font-weight:bold;font-size:14px;cursor:pointer;background:#FF6D00;color:white}
    button:nth-child(2){background:white;color:black}
    button:nth-child(3){background:#25D366;color:white}
    button:nth-child(4){background:#333;color:white}
    input{width:100%;padding:13px;border-radius:10px;border:none;margin-top:15px;font-size:15px}
    .footer{text-align:center;color:#777;padding:20px;font-size:12px}
  </style></head>
  <body>
    <div class="top">✦ AWANA DIGITAL BRAND ✦</div>
    <header><h1>Ava <span>AI</span></h1><p>Your Awana Digital Brand Gatekeeper</p><p style="color:#25D366;font-size:13px">● Online Now - Replies Instantly</p></header>
    <div class="hero"><h2>Hi! I'm Ava<br>Welcome to Awana!</h2><p>What do you need today? I will help you fast.</p></div>
    <div class="chat">
      <div class="msg"><b>Ava:</b> Hello! Welcome to Awana Digital Brand. I am Ava, your AI Assistant. What service do you want?</div>
      <div id="reply"></div>
      <div class="btns">
        <button onclick="ask('Website')">I Need a Website</button>
        <button onclick="ask('Branding')">I Need Branding</button>
        <button onclick="ask('Marketing')">I Need Marketing</button>
        <button onclick="ask('Human')">Talk to Human</button>
      </div>
      <input id="input" placeholder="Type your message here..." onkeypress="if(event.key==='Enter')send()">
      <button style="width:100%;margin-top:10px;background:white;color:black" onclick="send()">SEND</button>
    </div>
    <div class="footer">© 2026 Awana Digital Brand • Powered by Ava AI Gatekeeper<br>Made in Abuja, Nigeria</div>
    <script>
      function ask(t){
        document.getElementById('reply').innerHTML='<div class="msg"><b>You:</b> '+t+'</div><div class="msg"><b>Ava:</b> Great choice! '+t+' is one of our best services at Awana. Prices start from affordable packages. Can you tell me your business name so I can help you better?</div>';
      }
      function send(){
        let v=document.getElementById('input').value;
        if(!v) return;
        document.getElementById('reply').innerHTML='<div class="msg"><b>You:</b> '+v+'</div><div class="msg"><b>Ava:</b> Thank you! I have received: "'+v+'". Our team at Awana will reply to you very soon.</div>';
        document.getElementById('input').value='';
      }
    </script>
  </body></html>
  `);
});
app.get('/health', (req, res) => { res.json({ status: 'ok' }); });
app.listen(PORT, () => console.log('Ava Live on ' + PORT));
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
