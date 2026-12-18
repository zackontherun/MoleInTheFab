// Bundles src/ into index.html (one self-contained page).
const fs = require('fs');
const path = require('path');
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
let html = src('index.src.html');
html = html.replace('/*AFTERHOURS*/', () => src('afterhours.js')).replace('/*ENGINE*/', () => src('engine.js')).replace('/*ART*/', () => src('art.js')).replace('/*UI*/', () => src('ui.js'));
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('index.html', html.length, 'bytes');
