// YimsWaveVJsystem — tiny static server. Run: node serve.js
// Serves on all interfaces: localhost + LAN (phone/other PCs on the same WiFi).
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const root = __dirname;
const port = 8899;
http.createServer((req, res) => {
  const p = path.normalize(path.join(root, req.url === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0])));
  if (!p.startsWith(root)) { res.writeHead(403); res.end('forbidden'); return; }
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' });
    res.end(data);
  });
}).listen(port, '0.0.0.0', () => {
  console.log('YimsWaveVJsystem:');
  console.log('  local:   http://localhost:' + port + '/');
  for (const [name, list] of Object.entries(os.networkInterfaces()))
    for (const ni of list || [])
      if (ni.family === 'IPv4' && !ni.internal)
        console.log('  network: http://' + ni.address + ':' + port + '/  (' + name + ')');
});
