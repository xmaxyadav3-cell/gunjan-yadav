const http = require('http');
const data = JSON.stringify({
  name: 'Automated Test',
  email: 'tester@example.com',
  phone: '9999999999',
  subject: 'Backend / Contact Form',
  message: 'This is a test submission from the automated test run.'
});

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/contact',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data),
  },
};

const req = http.request(options, (res) => {
  let body = '';
  res.on('data', (chunk) => (body += chunk));
  res.on('end', () => {
    console.log('RESPONSE:', body);
  });
});

req.on('error', (err) => {
  console.error('ERROR:', err.message);
});

req.write(data);
req.end();
