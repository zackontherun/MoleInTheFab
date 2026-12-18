// Bundles src/ into index.html (one self-contained page).
const fs = require('fs');
const path = require('path');
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
let html = src('index.src.html');
html = html.replace('/*AFTERHOURS*/', () => src('afterhours.js')).replace('/*ENGINE*/', () => src('engine.js')).replace('/*ART*/', () => src('art.js')).replace('/*UI*/', () => src('ui.js'));
const logo = fs.readFileSync(path.join(__dirname, 'src', 'office-logo.webp'));
html = html.replace('/*OFFICE_LOGO*/', () => logo.toString('base64'));
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('index.html', Buffer.byteLength(html), 'bytes');
