const path = require('path');
const express = require('express');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT = __dirname;

app.disable('x-powered-by');

app.use((req, res, next) => {
  if (
    req.path === '/server.js' ||
    req.path === '/package.json' ||
    req.path === '/package-lock.json'
  ) {
    return res.status(404).end();
  }
  next();
});

app.use(express.static(ROOT, { dotfiles: 'ignore', index: 'index.html' }));

app.use((req, res) => {
  if (req.method !== 'GET' || path.extname(req.path)) {
    return res.status(404).type('text/plain').send('Not found');
  }
  res.sendFile(path.join(ROOT, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Eclipse of Aethel server listening on http://${HOST}:${PORT}`);
});
