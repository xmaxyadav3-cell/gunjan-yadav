require('dotenv').config();
const express = require('express');
const compression = require('compression');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const zlib = require('zlib');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;
const isServerless = Boolean(process.env.VERCEL || process.env.NETLIFY);
const curtainSiteDir = path.resolve(__dirname, '..');
const dbFile = process.env.CONTACT_DB_FILE
  ? path.resolve(process.env.CONTACT_DB_FILE)
  : path.join(isServerless ? '/tmp' : __dirname, 'contact-data.json');

const MAX_NAME_LENGTH = 80;
const MAX_EMAIL_LENGTH = 254;
const MAX_PHONE_LENGTH = 30;
const MAX_SUBJECT_LENGTH = 120;
const MAX_MESSAGE_LENGTH = 1500;

const normalizeDB = (data) => ({
  messages: Array.isArray(data.messages) ? data.messages : [],
  admin_sessions: Array.isArray(data.admin_sessions) ? data.admin_sessions : [],
});

const cleanText = (value) => String(value || '').replace(/\s+/g, ' ').trim();
const cleanMessage = (value) => String(value || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

const escapeHtml = (value) => String(value || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const setStaticCacheHeaders = (res, filePath) => {
  if (/\.(?:avif|webp|png|jpe?g|gif|svg|ico|css|js|mjs|woff2?)$/i.test(filePath)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return;
  }

  if (/\.html?$/i.test(filePath)) {
    res.setHeader('Cache-Control', 'no-cache');
  }
};

// Simple file-based database
const readDB = () => {
  try {
    if (fs.existsSync(dbFile)) {
      return normalizeDB(JSON.parse(fs.readFileSync(dbFile, 'utf8')));
    }
  } catch (err) {
    console.log('Error reading database:', err.message);
  }
  return { messages: [], admin_sessions: [] };
};

const writeDB = (data) => {
  const tempFile = `${dbFile}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(normalizeDB(data), null, 2), 'utf8');
  fs.renameSync(tempFile, dbFile);
};

// Initialize database
if (!fs.existsSync(dbFile)) {
  writeDB({ messages: [], admin_sessions: [] });
}

// Configuration
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'gunjan@2025';
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com';
const SMTP_PORT = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 465;
const SMTP_SECURE = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : true;
const EMAIL_TO = process.env.EMAIL_TO || 'Xamxyadav3@gmail.com';
const getEmailSetup = () => {
  const missing = [];
  if (!SMTP_USER) missing.push('SMTP_USER');
  if (!SMTP_PASS) missing.push('SMTP_PASS');

  return {
    configured: missing.length === 0,
    missing,
    to: EMAIL_TO,
    user: SMTP_USER || null,
  };
};

app.use(compression({
  threshold: 1024,
  level: 6,
  brotli: {
    params: {
      [zlib.constants.BROTLI_PARAM_QUALITY]: 5,
    },
  },
}));
app.use(cors());
app.use(express.json({ limit: '20kb' }));
app.use(express.urlencoded({ extended: true, limit: '20kb' }));
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
app.use('/curtain-assets', express.static(path.join(curtainSiteDir, 'curtain-assets'), {
  immutable: true,
  maxAge: '1y',
  setHeaders: setStaticCacheHeaders,
}));
app.use(express.static(path.join(__dirname), {
  etag: true,
  maxAge: '1h',
  setHeaders: setStaticCacheHeaders,
}));

const emailEnabled = Boolean(SMTP_USER && SMTP_PASS);
let transporter;

if (emailEnabled) {
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 8000,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  transporter.verify((error, success) => {
    if (error) {
      console.log('Email transporter verification failed:', error.message);
      console.log('Notifications will still be processed but not sent.');
    } else {
      console.log('Email service ready to send messages.');
    }
  });
} else {
  console.log('Email notifications disabled. Set SMTP_USER and SMTP_PASS to enable them.');
}

// Function to send email notification
const sendEmailNotification = async ({ name, email, phone, subject, message }) => {
  if (!emailEnabled || !transporter) {
    console.log('Email notification disabled or not configured.');
    return { sent: false, reason: 'Email is not configured. Add SMTP_USER and SMTP_PASS to .env.' };
  }

  const safeName = cleanText(name);
  const safeEmail = cleanText(email);
  const safePhone = cleanText(phone) || 'Not provided';
  const safeSubject = cleanText(subject);
  const safeMessage = cleanMessage(message);
  const receivedAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  const mailOptions = {
    from: `"Portfolio Contact" <${SMTP_USER}>`,
    to: EMAIL_TO,
    replyTo: safeEmail,
    subject: `New Portfolio Message: ${safeSubject || safeName}`,
    text: [
      'New Message from Your Portfolio',
      '',
      `Name: ${safeName}`,
      `Email: ${safeEmail}`,
      `Phone: ${safePhone}`,
      `Project Type: ${safeSubject}`,
      '',
      'Message:',
      safeMessage,
      '',
      `Received at: ${receivedAt}`,
    ].join('\n'),
    html: `
      <h2>New Message from Your Portfolio</h2>
      <p><strong>Name:</strong> ${escapeHtml(safeName)}</p>
      <p><strong>Email:</strong> <a href="mailto:${escapeHtml(safeEmail)}">${escapeHtml(safeEmail)}</a></p>
      <p><strong>Phone:</strong> ${escapeHtml(safePhone)}</p>
      <p><strong>Project Type:</strong> ${escapeHtml(safeSubject)}</p>
      <p><strong>Message:</strong></p>
      <p>${escapeHtml(safeMessage).replace(/\n/g, '<br>')}</p>
      <p><small>Received at: ${escapeHtml(receivedAt)}</small></p>
    `,
  };

  try {
    const info = await Promise.race([
      transporter.sendMail(mailOptions),
      new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Email delivery timed out after 8 seconds.')), 8000);
      }),
    ]);
    console.log('Email notification sent:', info.response || info.messageId);
    return { sent: true, messageId: info.messageId || null };
  } catch (error) {
    console.log('Email notification failed:', error.message);
    return { sent: false, reason: error.message };
  }
};

app.get('/api/health', (req, res) => {
  const emailSetup = getEmailSetup();

  res.json({
    status: 'success',
    message: 'Backend online',
    emailConfigured: emailSetup.configured,
    emailSetup,
    resumeAvailable: fs.existsSync(path.join(__dirname, 'resume_gunjan.pdf')),
  });
});

// Contact form submission
app.post('/api/contact', async (req, res) => {
  const name = cleanText(req.body.name);
  const email = cleanText(req.body.email).toLowerCase();
  const phone = cleanText(req.body.phone);
  const subject = cleanText(req.body.subject);
  const message = cleanMessage(req.body.message);
  const website = cleanText(req.body.website);

  if (website) {
    return res.json({ status: 'success', message: 'Thank you! Your message was sent successfully.' });
  }

  if (!name || !email || !subject || !message) {
    return res.status(400).json({ status: 'error', message: 'All fields are required.' });
  }

  if (name.length > MAX_NAME_LENGTH) {
    return res.status(400).json({ status: 'error', message: `Name must be ${MAX_NAME_LENGTH} characters or less.` });
  }

  if (email.length > MAX_EMAIL_LENGTH || !isValidEmail(email)) {
    return res.status(400).json({ status: 'error', message: 'Please enter a valid email address.' });
  }

  if (phone.length > MAX_PHONE_LENGTH) {
    return res.status(400).json({ status: 'error', message: `Phone number must be ${MAX_PHONE_LENGTH} characters or less.` });
  }

  if (subject.length > MAX_SUBJECT_LENGTH) {
    return res.status(400).json({ status: 'error', message: `Project type must be ${MAX_SUBJECT_LENGTH} characters or less.` });
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({ status: 'error', message: `Message must be ${MAX_MESSAGE_LENGTH} characters or less.` });
  }

  try {
    const db = readDB();
    const newMessage = {
      id: Date.now(),
      name,
      email,
      phone,
      subject,
      message,
      created_at: new Date().toISOString(),
      read: false,
      ip: req.headers['x-forwarded-for'] || req.socket.remoteAddress || '',
      user_agent: req.get('user-agent') || '',
    };

    db.messages.push(newMessage);
    writeDB(db);

    const emailResult = await sendEmailNotification(newMessage);
    newMessage.email_sent = emailResult.sent;
    newMessage.email_status = emailResult.sent ? 'sent' : emailResult.reason;
    writeDB(db);

    res.json({
      status: 'success',
      message: emailResult.sent
        ? 'Thank you! Your message was sent successfully and delivered by email.'
        : 'Thank you! Your message was saved successfully.',
      emailSent: emailResult.sent,
      data: {
        id: newMessage.id,
        created_at: newMessage.created_at,
        email_sent: newMessage.email_sent,
      },
    });
  } catch (error) {
    console.log('Contact save failed:', error.message);
    res.status(500).json({ status: 'error', message: 'Unable to save your message right now.' });
  }
});

// Get all messages (admin only)
app.get('/api/messages', (req, res) => {
  const token = req.query.token;
  const db = readDB();
  
  if (!token || !db.admin_sessions.find(s => s.token === token)) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }

  const messages = db.messages.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  res.json({ status: 'success', messages, total: messages.length });
});

// Get statistics
app.get('/api/stats', (req, res) => {
  const token = req.query.token;
  const db = readDB();
  
  if (!token || !db.admin_sessions.find(s => s.token === token)) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }

  const total = db.messages.length;
  const unread = db.messages.filter(m => !m.read).length;
  res.json({ status: 'success', total, unread });
});

// Mark message as read
app.put('/api/messages/:id/read', (req, res) => {
  const token = req.query.token;
  const db = readDB();
  
  if (!token || !db.admin_sessions.find(s => s.token === token)) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }

  const messageIndex = db.messages.findIndex(m => m.id === parseInt(req.params.id));
  
  if (messageIndex === -1) {
    return res.status(404).json({ status: 'error', message: 'Message not found' });
  }

  db.messages[messageIndex].read = true;
  writeDB(db);
  res.json({ status: 'success', message: 'Message marked as read' });
});

// Delete message
app.delete('/api/messages/:id', (req, res) => {
  const token = req.query.token;
  const db = readDB();
  
  if (!token || !db.admin_sessions.find(s => s.token === token)) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }

  const messageIndex = db.messages.findIndex(m => m.id === parseInt(req.params.id));
  
  if (messageIndex === -1) {
    return res.status(404).json({ status: 'error', message: 'Message not found' });
  }

  db.messages.splice(messageIndex, 1);
  writeDB(db);
  res.json({ status: 'success', message: 'Message deleted successfully' });
});

// Admin login
app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  const db = readDB();

  if (!password) {
    return res.status(400).json({ status: 'error', message: 'Password required' });
  }

  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({ status: 'error', message: 'Invalid password' });
  }

  const token = 'admin_' + Date.now() + '_' + Math.random().toString(36).substring(7);
  db.admin_sessions.push({ token, created_at: new Date().toISOString() });
  writeDB(db);

  res.json({ status: 'success', token, message: 'Logged in successfully' });
});

// Admin logout
app.post('/api/admin/logout', (req, res) => {
  const token = req.body.token;
  const db = readDB();

  if (!token) {
    return res.status(400).json({ status: 'error', message: 'Token required' });
  }

  const sessionIndex = db.admin_sessions.findIndex(s => s.token === token);
  if (sessionIndex !== -1) {
    db.admin_sessions.splice(sessionIndex, 1);
    writeDB(db);
  }

  res.json({ status: 'success', message: 'Logged out successfully' });
});


// Resume PDF generation
const createResumePdf = () => {
  const text = `Resume of Gunjan Yadav\n\nFull Stack Developer\n\nEmail: Xamxyadav3@gmail.com\nPhone: 9050045750\nLocation: Gurugram, Haryana\n\nSkills: HTML, CSS, JavaScript, Node.js, Express, JSON/lowdb, SQL fundamentals, Python\n\nProjects: Portfolio Website, Calculator App, Snake Game, Email Automation\n\nEducation: BCA, Gurugram University (2025-2029)`;
  const escapedText = text.replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const contentStream = `BT\n/F1 14 Tf\n72 720 Td\n(${escapedText.replace(/\n/g, '\\r')}) Tj\nET\n`;

  const parts = [];
  parts.push(Buffer.from('%PDF-1.4\n'));
  parts.push(Buffer.from('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'));
  parts.push(Buffer.from('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n'));
  parts.push(Buffer.from('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n'));
  parts.push(Buffer.from('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'));
  parts.push(Buffer.from(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`));

  let offset = 0;
  const offsets = [];
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (i > 0) {
      offsets.push(offset);
    }
    offset += part.length;
  }

  const xrefParts = [Buffer.from('xref\n0 6\n0000000000 65535 f \n')];
  for (let i = 0; i < offsets.length; i += 1) {
    xrefParts.push(Buffer.from(`${offsets[i].toString().padStart(10, '0')} 00000 n \n`));
  }
  const startXref = offset;
  const trailer = Buffer.from(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF\n`);

  return Buffer.concat([...parts, ...xrefParts, trailer]);
};

const resumePdf = createResumePdf();

app.get(['/resume_gunjan.pdf', '/resume-gunjan.pdf', '/resume gunjan.pdf'], (req, res) => {
  const resumeFile = path.join(__dirname, 'resume_gunjan.pdf');

  if (fs.existsSync(resumeFile)) {
    return res.download(resumeFile, 'resume_gunjan.pdf');
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="resume_gunjan.pdf"');
  return res.send(resumePdf);
});

// Serve portfolio homepage
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'Gunjan.html'));
});

app.get('/curtain', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(curtainSiteDir, 'curtain.html'));
});

app.get('/curtain.html', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(curtainSiteDir, 'curtain.html'));
});

app.get('/curtain-login.html', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(curtainSiteDir, 'curtain-login.html'));
});

// Serve admin panel
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log('\n========================================');
    console.log(`Portfolio server running on http://localhost:${PORT}`);
    console.log(`Admin panel: http://localhost:${PORT}/admin`);
    console.log(`Admin password: ${ADMIN_PASSWORD}`);
    console.log('========================================\n');
  });
}

module.exports = app;
