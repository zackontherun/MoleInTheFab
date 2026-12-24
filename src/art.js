/* Internal Affairs art: illustrated cast portraits and SVG role badges. */
var Art = (() => {
  const svg = (inner, vb = '0 0 40 40', cls = '') => `<svg viewBox="${vb}" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${inner}</svg>`;
  // Portrait order follows the top three rows of staff.webp, left to right.
  const CHARS = [
    { name: 'Chio Bu', line: 'Has never missed a meeting she organised.' },
    { name: 'Cleaner Aunty', line: 'Has a key to every office.' },
    { name: 'Ah Lian', line: 'Saves the first version of every email.' },
    { name: 'Tiong Bu', line: 'Remembers exactly who was at dinner.' },
    { name: 'Dinobu', line: 'Knows where the spare access cards are.' },
    { name: 'Ah Beng', line: 'Always offers to drive.' },
    { name: 'MC King', line: 'On medical leave. Available for lunch.' },
    { name: 'Kak HR', line: 'Keeps a second set of minutes.' },
    { name: 'Kopi Uncle', line: 'Knows who ordered two coffees.' },
    { name: 'IT Raj', line: 'Restores deleted messages on request.' },
    { name: 'Wayang King', line: 'Gets in just before the boss.' },
    { name: 'OT Ghost', line: 'Last to leave. Usually.' },
  ];
  // custom cast: names, lines and photos the owner set on their phone (or the host's, in an online room)
  const BASE = CHARS.map((c) => ({ name: c.name, line: c.line }));
  const IMG_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
  const clean = (x, i) => {
    const o = x && typeof x === 'object' ? x : {};
    const name = typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, 18) : BASE[i].name;
    const line = typeof o.line === 'string' ? o.line.trim().slice(0, 60) : BASE[i].line;
    const img = typeof o.img === 'string' && o.img.length < 250000 && IMG_OK.test(o.img) ? o.img : null;
    return { name, line, img };
  };
  const setOne = (i, x) => { if (i < 0 || i >= CHARS.length) return; const v = clean(x, i); CHARS[i].name = v.name; CHARS[i].line = v.line; CHARS[i].img = v.img; };
  const setCast = (list) => { CHARS.forEach((_, i) => setOne(i, Array.isArray(list) ? list[i] : null)); };
  const castOf = () => CHARS.map((c, i) => ({ name: c.name, line: c.line, img: c.img || null }));
  const isEdited = (i) => { const c = CHARS[i]; return !!c.img || c.name !== BASE[i].name || c.line !== BASE[i].line; };
  // Share a single decoded image across the table. Custom photos replace individual tiles.
  const avatar = (i, original = false) => {
    const k = ((i % CHARS.length) + CHARS.length) % CHARS.length;
    const photo = !original && CHARS[k].img;
    const face = photo
      ? `<image href="${photo}" width="40" height="40" preserveAspectRatio="xMidYMid slice"/>`
      : `<use href="#castFaces" x="${-40 * (k % 4)}" y="${-40 * Math.floor(k / 4)}"/>`;
    return svg(`<g clip-path="url(#avc)">${face}</g>`);
  };

  // Elegant monogram badges for the story characters, so nothing cartoon sits beside the paintings.
  // A painted-looking gradient disc, brush strokes, a gold rim and the initials in the display font.
  const monogram = (letters, grad) => `<g clip-path="url(#pcc)"><circle cx="40" cy="40" r="39" fill="url(#${grad})"/>
<g filter="url(#mgPaint)" opacity=".55"><path d="M2 28q20-10 40-4t38-6M0 52q24-8 44-2t36-4M6 68q18-6 36-2t34-6" stroke="#ffffff" stroke-opacity=".16" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M4 40q22-6 42 0t34-2" stroke="#000" stroke-opacity=".18" stroke-width="9" fill="none" stroke-linecap="round"/></g>
<circle cx="40" cy="40" r="39" fill="url(#mgSheen)"/></g>
<circle cx="40" cy="40" r="37.4" fill="none" stroke="url(#mgGold)" stroke-width="3"/><circle cx="40" cy="40" r="33" fill="none" stroke="url(#mgGold)" stroke-width=".8" opacity=".7"/>
<text x="40" y="${letters.length > 2 ? 47 : 50}" text-anchor="middle" font-family="QuarkDisplay,Fraunces,Georgia,serif" font-weight="700" font-size="${letters.length > 1 ? 29 : 36}" letter-spacing="-1" fill="url(#mgGold)" stroke="#2a1606" stroke-opacity=".35" stroke-width=".6">${letters}</text>`;
  const staffPortrait = column => `<g clip-path="url(#pcc)"><g transform="scale(2)"><use href="#castFaces" x="${-40*column}" y="-120"/></g></g>`;
  const R = {
    eng: staffPortrait(2),
    mole: staffPortrait(3),
    fixer: monogram('FX', 'mgFixer'),
    congress: monogram('SH', 'mgHoot'),
    ceo: monogram('DM', 'mgDex'),
    wife: monogram('MM', 'mgWife'),
  };
  const DEFS = `<svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none" aria-hidden="true"><defs><image id="castFaces" href="data:image/webp;base64,/*STAFF*/" width="160" height="160"/><linearGradient id="wv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9ad5"/><stop offset=".35" stop-color="#9ad7ff"/><stop offset=".7" stop-color="#b9ffb0"/><stop offset="1" stop-color="#ffe59a"/></linearGradient><clipPath id="avc" clipPathUnits="userSpaceOnUse"><circle cx="20" cy="20" r="19.5"/></clipPath><clipPath id="pcc" clipPathUnits="userSpaceOnUse"><circle cx="40" cy="40" r="39"/></clipPath><radialGradient id="mgDex" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#2f6b62"/><stop offset=".55" stop-color="#123c3a"/><stop offset="1" stop-color="#06181b"/></radialGradient><radialGradient id="mgWife" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#8a2d45"/><stop offset=".55" stop-color="#4c1426"/><stop offset="1" stop-color="#1c0610"/></radialGradient><radialGradient id="mgFixer" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#9a3a2c"/><stop offset=".55" stop-color="#4d1a16"/><stop offset="1" stop-color="#180706"/></radialGradient><radialGradient id="mgHoot" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#3d4f7a"/><stop offset=".55" stop-color="#1b2645"/><stop offset="1" stop-color="#080c1a"/></radialGradient><radialGradient id="mgSheen" cx=".3" cy=".22" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient><linearGradient id="mgGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c4"/><stop offset=".35" stop-color="#f2c46d"/><stop offset=".6" stop-color="#b9862f"/><stop offset="1" stop-color="#ffe3a0"/></linearGradient><radialGradient id="silBg" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff" stop-opacity=".12"/><stop offset="1" stop-color="#ffffff" stop-opacity=".03"/></radialGradient><filter id="mgPaint" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter></defs></svg>`;
  const role = (k) => svg(R[k], '0 0 80 80', 'portrait');

  // files and track icons
  const file = (kind) => kind === 'C'
    ? svg(`<path d="M8 3h17l7 7v27H8z" fill="#eafff3" stroke="#1f9d61" stroke-width="1.6"/><path d="M25 3v7h7" fill="#c9f5dc" stroke="#1f9d61" stroke-width="1.6"/><path d="M13 22l5 5 9-10" stroke="#1f9d61" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)
    : svg(`<path d="M8 3h17l7 7v27H8z" fill="#fff0f0" stroke="#d62839" stroke-width="1.6"/><path d="M25 3v7h7" fill="#ffd1d6" stroke="#d62839" stroke-width="1.6"/><path d="M20 13c4 6 6 8.5 6 11.5a6 6 0 0 1-12 0c0-3 2-5.5 6-11.5z" fill="#d62839"/><circle cx="17.8" cy="25.5" r="1.5" fill="#fff" opacity=".8"/>`);
  const back = () => svg(`<rect x="6" y="3" width="28" height="34" rx="3" fill="#2f3b48" stroke="#8aa0b6" stroke-width="1.4"/><path d="M12 12h16M12 17h16M12 22h10" stroke="#8aa0b6" stroke-width="2" stroke-linecap="round"/><circle cx="27" cy="29" r="3.5" fill="#ffd166"/>`);
  const ship = () => svg(`<rect x="3" y="17" width="34" height="13" rx="2" fill="#ef476f"/><path d="M9 17v13M15 17v13M21 17v13M27 17v13" stroke="#c22f55" stroke-width="1.4"/><path d="M2 31h36l-4 6H6z" fill="#264653"/>`);
  const rocket = () => svg(`<path d="M20 3q9 7 8 20l-8 5-8-5q-1-13 8-20z" fill="#fff" stroke="#1f9d61" stroke-width="1.5"/><circle cx="20" cy="15" r="3.5" fill="#7fd3ff" stroke="#1f9d61" stroke-width="1.3"/><path d="M12 23l-5 6 6-1M28 23l5 6-6-1" fill="#1f9d61"/><path d="M17 29q3 9 3 9t3-9" fill="#ffb703"/>`);
  // an empty seat: a faint painted-portrait silhouette instead of a question mark
  const mystery = () => svg(`<g clip-path="url(#avc)"><circle cx="20" cy="20" r="19.5" fill="url(#silBg)"/><circle cx="20" cy="15.6" r="6.6" fill="#ffffff" fill-opacity=".2"/><path d="M6.4 40q.8-11.6 13.6-11.6T33.6 40z" fill="#ffffff" fill-opacity=".2"/></g><circle cx="20" cy="20" r="19" fill="none" stroke="#ffffff" stroke-opacity=".22" stroke-dasharray="2.4 2.2"/>`, '0 0 40 40', 'silhouette');
  // deal n different characters at random
  const deal = (n) => { const a = CHARS.map((_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
  return { mystery, deal, CHARS, BASE, setCast, setOne, castOf, isEdited, DEFS, avatar, role, file, back, ship, rocket, svg };
})();
