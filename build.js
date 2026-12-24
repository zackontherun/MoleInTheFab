// Bundles src/ into index.html (one self-contained page).
const fs = require('fs');
const path = require('path');
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
let html = src('index.src.html');
html = html.replace('/*AFTERHOURS*/', () => src('afterhours.js')).replace('/*ENGINE*/', () => src('engine.js')).replace('/*ART*/', () => src('art.js')).replace('/*THEME*/', () => src('theme.css')).replace('/*FX*/', () => src('fx.js')).replace('/*SCENE*/', () => src('scene.js')).replace('/*UI*/', () => src('ui.js'));
const assets = {
  STAFF: 'staff.webp',
  SANS: 'fonts/DMSans_400Regular.woff',
  BOLD: 'fonts/DMSans_700Bold.woff',
  DISPLAY: 'fonts/Fraunces_700Bold.woff',
  ITALIC: 'fonts/Fraunces_700Bold_Italic.woff'
};
for (const [marker, file] of Object.entries(assets)) {
  if (!html.includes('/*' + marker + '*/')) throw Error('Missing embedded asset ' + file);
  const bytes = fs.readFileSync(path.join(__dirname, 'src', file));
  html = html.replace('/*' + marker + '*/', () => bytes.toString('base64'));
}
for (const family of ['dm-sans', 'fraunces']) {
  html = html.replace('</head>', () => '<!-- '+family+' font licence\n'+src('fonts/'+family+'-OFL.txt')+' -->\n</head>');
}
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
const ver = src('ui.js').match(/const APP_VER = '([^']+)'/)[1]; fs.writeFileSync(path.join(__dirname, 'version.json'), JSON.stringify({ v: ver }) + '\n');
console.log('version', ver, 'index.html', Buffer.byteLength(html), 'bytes');
