const fs = require('fs');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const ask = (question) => new Promise((resolve) => rl.question(question, resolve));

async function main() {
  console.log('Portfolio email setup');
  console.log('Use a Gmail App Password, not your normal Gmail password.');
  console.log('Google Account -> Security -> 2-Step Verification -> App passwords');
  console.log('');

  const smtpUser = (await ask('Gmail address [Xamxyadav3@gmail.com]: ')).trim() || 'Xamxyadav3@gmail.com';
  const smtpPass = (await ask('16-character Gmail App Password: ')).trim().replace(/\s+/g, '');
  const emailTo = (await ask('Send contact messages to [Xamxyadav3@gmail.com]: ')).trim() || 'Xamxyadav3@gmail.com';

  rl.close();

  if (!smtpPass) {
    console.error('SMTP_PASS is required. Create a Gmail App Password first.');
    process.exit(1);
  }

  const env = [
    '# Gmail requires a 16-character App Password, not your normal Gmail password.',
    `SMTP_USER=${smtpUser}`,
    `SMTP_PASS=${smtpPass}`,
    'SMTP_HOST=smtp.gmail.com',
    'SMTP_PORT=465',
    'SMTP_SECURE=true',
    `EMAIL_TO=${emailTo}`,
    'ADMIN_PASSWORD=gunjan@2025',
    'PORT=3000',
    'CONTACT_DB_FILE=contact-data.json',
    '',
  ].join('\n');

  fs.writeFileSync('.env', env, 'utf8');
  console.log('');
  console.log('.env updated. Now run: npm.cmd run test:mail');
}

main().catch((error) => {
  rl.close();
  console.error(error.message);
  process.exit(1);
});
