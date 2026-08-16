require('dotenv').config();
const nodemailer = require('nodemailer');

const required = ['SMTP_USER', 'SMTP_PASS', 'SMTP_HOST', 'SMTP_PORT', 'EMAIL_TO'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.error(`Missing email setup: ${missing.join(', ')}`);
  console.error('Fill these values in .env, then restart the server.');
  process.exit(1);
}

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function main() {
  await transporter.verify();

  const info = await transporter.sendMail({
    from: `"Portfolio Mail Test" <${process.env.SMTP_USER}>`,
    to: process.env.EMAIL_TO,
    subject: 'Portfolio email setup test',
    text: 'Your portfolio SMTP setup is working. Contact form emails can now be delivered.',
  });

  console.log('Email setup is working.');
  console.log(`Test email sent to ${process.env.EMAIL_TO}.`);
  console.log(`Message id: ${info.messageId}`);
}

main().catch((error) => {
  console.error('Email setup failed.');
  console.error(error.message);
  process.exit(1);
});
