// Regenerate test-mix-app.html = index.html + audio stub injected before the app script.
// Run from anywhere: node tests/rebuild-test.js
const fs = require('fs');
const path = require('path');
const { MIX_STUB } = require(path.join(__dirname, 'test-mix-stub.js'));
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const marker = "<script>\n'use strict';";
if (!html.includes(marker)) { console.error('marker not found'); process.exit(1); }
fs.writeFileSync(path.join(__dirname, 'test-mix-app.html'), html.replace(marker, MIX_STUB + marker));
console.log('rebuilt tests/test-mix-app.html');
