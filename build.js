// Bundles src/ into index.html (one self-contained page).
const fs = require('fs');
const path = require('path');
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
let html = src('index.src.html');
html = html.replace('/*AFTERHOURS*/', () => src('afterhours.js')).replace('/*ENGINE*/', () => src('engine.js')).replace('/*ART*/', () => src('art.js')).replace('/*UI*/', () => src('ui.js'));
for (const [marker, file] of [['OFFICE_LOGO', 'office-logo.webp'], ['PORTRAITS', 'portraits.webp'], ['JUANGS', 'juangs.webp']]) {
  const bytes = fs.readFileSync(path.join(__dirname, 'src', file));
  html = html.replace('/*' + marker + '*/', () => bytes.toString('base64'));
}
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('index.html', Buffer.byteLength(html), 'bytes');
