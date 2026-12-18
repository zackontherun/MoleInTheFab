// Bundles src/ into index.html (one self-contained page).
const fs = require('fs');
const path = require('path');
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
let html = src('index.src.html');
html = html.replace('/*ENGINE*/', () => src('engine.js')).replace('/*ART*/', () => src('art.js')).replace('/*UI*/', () => src('ui.js'));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), html);
console.log('index.html', html.length, 'bytes');
