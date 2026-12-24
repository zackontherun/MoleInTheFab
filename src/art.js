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

  // ---------- illustrated scenes: painterly flat SVG for the big moments ----------
  // Every call gets its own gradient ids, so two copies on one page never share (or lose) a gradient.
  let sceneSeq = 0;
  const lg = (id, stops, x2 = 0, y2 = 1, x1 = 0, y1 = 0) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
  const rg = (id, stops, cx = .5, cy = .5, r = .5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`;
  const stars = (pts, fill = '#fff6dc') => pts.map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${o}"/>`).join('');
  // a lit loading bay at night: a sealed crate on the dock under a green DELIVERED light
  function sceneDeliver(P, opt) {
    const sign = String(opt.sign || 'DELIVERED').replace(/[^A-Z0-9 ]/gi, '').toUpperCase().slice(0, 12);
    return `<defs>${lg(P + 'sky', [[0, '#040814'], [.55, '#0f1c33'], [1, '#26344c']])}
      ${rg(P + 'bay', [[0, '#fff0c8'], [.4, '#f3b25c'], [.8, '#8a4a1c'], [1, '#3c1e0c']], .5, .3, .85)}
      ${lg(P + 'wall', [[0, '#26303f'], [1, '#121821']])}
      ${lg(P + 'cone', [[0, '#ffe7b0', .62], [1, '#ffe7b0', 0]])}
      ${rg(P + 'grn', [[0, '#e6fff1'], [.22, '#5cf0a6', .9], [.6, '#20c878', .28], [1, '#20c878', 0]])}
      ${lg(P + 'wood', [[0, '#e3ad6a'], [1, '#a66a34']])}
      ${lg(P + 'woodT', [[0, '#f4c98c'], [1, '#d39a58']])}
      ${lg(P + 'woodS', [[0, '#8f582a'], [1, '#5e3619']], 1, 0)}
      ${lg(P + 'gnd', [[0, '#1d2533'], [1, '#06080d']])}
      ${lg(P + 'dock', [[0, '#4a5366'], [1, '#262c3a']])}
      ${rg(P + 'pud', [[0, '#7dffbf', .55], [.5, '#2ee08a', .18], [1, '#2ee08a', 0]])}
      ${rg(P + 'spill', [[0, '#ffd890', .5], [1, '#ffd890', 0]])}</defs>
      <rect width="360" height="240" fill="url(#${P}sky)"/>
      ${stars([[22, 18, 1.1, .9], [58, 34, .8, .6], [96, 12, 1, .8], [140, 28, .7, .5], [300, 16, 1.2, .9], [332, 40, .8, .6], [270, 30, .7, .5], [204, 10, .9, .7]])}
      <path d="M0 128V96h18v-8h14v14h12V80h20v24h10V92h16v36z" fill="#0b1424"/>
      <path d="M272 128V90h14V74h18v20h12V86h20v14h24v28z" fill="#0b1424"/>
      <g fill="#ffd27e" opacity=".7"><rect x="23" y="94" width="3" height="3"/><rect x="50" y="86" width="3" height="3"/><rect x="56" y="96" width="3" height="3"/><rect x="292" y="80" width="3" height="3"/><rect x="322" y="94" width="3" height="3"/><rect x="341" y="104" width="3" height="3"/></g>
      <rect x="56" y="58" width="248" height="122" fill="url(#${P}wall)"/>
      <rect x="50" y="52" width="260" height="10" rx="2" fill="#323d50"/>
      <path d="M70 62v118M290 62v118" stroke="#0a0e15" stroke-width="3" opacity=".6"/>
      <path d="M74 70h30v6H74zM256 70h30v6h-30z" fill="#3b475c"/>
      <rect x="104" y="96" width="152" height="84" fill="url(#${P}bay)"/>
      <g fill="#5a2f14" opacity=".55"><rect x="112" y="128" width="34" height="52"/><rect x="216" y="120" width="32" height="60"/><rect x="150" y="150" width="20" height="30"/></g>
      <path d="M112 140h34M112 154h34M216 134h32M216 150h32" stroke="#ffd79a" stroke-opacity=".35" stroke-width="1.4"/>
      <rect x="104" y="96" width="152" height="18" fill="#59657a"/>
      <path d="M104 101h152M104 106h152M104 111h152" stroke="#3a4455" stroke-width="1.2"/>
      <rect x="98" y="92" width="6" height="88" fill="#2c3545"/><rect x="256" y="92" width="6" height="88" fill="#2c3545"/>
      <path d="M150 114h60l34 84H116z" fill="url(#${P}cone)"/>
      <rect x="162" y="112" width="36" height="5" rx="2" fill="#fff1c9"/>
      <circle cx="180" cy="80" r="46" fill="url(#${P}grn)"/>
      <rect x="126" y="70" width="108" height="20" rx="4" fill="#062616" stroke="#5cf0a6" stroke-width="1.6"/>
      <text x="180" y="84.5" text-anchor="middle" font-family="QuarkSans,system-ui,sans-serif" font-weight="800" font-size="11" letter-spacing="1.6" fill="#d6ffe9">${sign}</text>
      <circle cx="133" cy="80" r="2.4" fill="#b9ffd9"/><circle cx="227" cy="80" r="2.4" fill="#b9ffd9"/>
      <rect x="0" y="180" width="360" height="60" fill="url(#${P}gnd)"/>
      <rect x="86" y="172" width="188" height="16" fill="url(#${P}dock)"/>
      <path d="M86 188h188" stroke="#ffc94a" stroke-width="4" stroke-dasharray="8 8"/>
      <path d="M86 188h188" stroke="#14171d" stroke-width="4" stroke-dasharray="8 8" stroke-dashoffset="8"/>
      <rect x="96" y="176" width="10" height="16" rx="2" fill="#11151c"/><rect x="254" y="176" width="10" height="16" rx="2" fill="#11151c"/>
      <ellipse cx="180" cy="200" rx="96" ry="12" fill="url(#${P}spill)"/>
      <ellipse cx="180" cy="222" rx="70" ry="9" fill="url(#${P}pud)"/>
      <path d="M130 222h22M196 224h30M160 228h16" stroke="#b9ffd9" stroke-opacity=".35" stroke-width="1.2" stroke-linecap="round"/>
      <rect x="150" y="166" width="66" height="8" rx="1" fill="#7a5230"/><path d="M156 166v8M170 166v8M184 166v8M198 166v8M210 166v8" stroke="#4e3219" stroke-width="2"/>
      <path d="M152 128l14-10h56l-14 10z" fill="url(#${P}woodT)"/>
      <path d="M208 128l14-10v38l-14 10z" fill="url(#${P}woodS)"/>
      <rect x="152" y="128" width="56" height="38" fill="url(#${P}wood)"/>
      <path d="M152 140h56M152 153h56" stroke="#8a5428" stroke-width="1.4" opacity=".7"/>
      <path d="M152 128l56 38M208 128l-56 38" stroke="#8a5428" stroke-width="2" opacity=".35"/>
      <rect x="166" y="128" width="6" height="38" fill="#2b2f38" opacity=".85"/><rect x="190" y="128" width="6" height="38" fill="#2b2f38" opacity=".85"/>
      <circle cx="180" cy="147" r="8.5" fill="#0c3a24" stroke="#5cf0a6" stroke-width="1.8"/>
      <path d="M176 147.5l3 3 5.5-6" stroke="#b9ffd9" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="158" y="138" font-family="ui-monospace,Menlo,monospace" font-weight="700" font-size="5.5" fill="#5a3418" opacity=".8">QW·07</text>
      <path d="M210 122l7-5M214 126l7-5" stroke="#fff3d0" stroke-opacity=".5" stroke-width="1"/>
      <g fill="#fff6dc"><path d="M232 132l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4z" opacity=".85"/><path d="M140 120l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" opacity=".6"/></g>
      <g><rect x="40" y="176" width="10" height="30" rx="3" fill="#ffc94a"/><path d="M40 184h10M40 194h10" stroke="#14171d" stroke-width="4"/><rect x="310" y="176" width="10" height="30" rx="3" fill="#ffc94a"/><path d="M310 184h10M310 194h10" stroke="#14171d" stroke-width="4"/></g>`;
  }
  // a dark port at night: a crate splits open on the pier, red light spills out, a small boat waits
  function sceneSmuggle(P) {
    return `<defs>${lg(P + 'sky', [[0, '#02030a'], [.6, '#0c0f1f'], [1, '#2a0d1c']])}
      ${lg(P + 'sea', [[0, '#141b2e'], [1, '#020308']])}
      ${rg(P + 'red', [[0, '#ffe1e6'], [.18, '#ff4d6d', .95], [.5, '#c4163f', .38], [1, '#c4163f', 0]])}
      ${rg(P + 'moon', [[0, '#fff6df', .55], [1, '#fff6df', 0]])}
      ${lg(P + 'ray', [[0, '#ff6b86', .55], [1, '#ff6b86', 0]])}
      ${lg(P + 'wood', [[0, '#8a5a33'], [1, '#4a2c16']])}
      ${lg(P + 'pier', [[0, '#2b2a33'], [1, '#121118']])}
      ${lg(P + 'fog', [[0, '#c9d2ff', 0], [.5, '#c9d2ff', .1], [1, '#c9d2ff', 0]], 1, 0)}
      ${rg(P + 'rref', [[0, '#ff4d6d', .5], [1, '#ff4d6d', 0]])}</defs>
      <rect width="360" height="240" fill="url(#${P}sky)"/>
      ${stars([[30, 20, 1, .8], [80, 40, .7, .5], [120, 16, .9, .7], [250, 24, 1, .8], [330, 14, .8, .6], [196, 34, .6, .4]])}
      <circle cx="292" cy="46" r="34" fill="url(#${P}moon)"/><circle cx="292" cy="46" r="11" fill="#f4ead2"/><circle cx="296" cy="43" r="9.5" fill="#0c0f1f" opacity=".35"/>
      <g fill="#070912"><path d="M14 112V58h4v54zM6 60h46v4H6zM40 64l-4 22h3l4-22z"/><path d="M70 112V48h5v64zM58 50h60v4H58zM104 54l-5 26h3l5-26z"/><path d="M226 112V62h4v50zM214 64h44v3h-44z"/></g>
      <g><rect x="120" y="94" width="40" height="18" fill="#2a1420"/><rect x="160" y="88" width="34" height="24" fill="#16202c"/><rect x="194" y="98" width="30" height="14" fill="#2d2416"/><rect x="130" y="80" width="34" height="14" fill="#1b2433"/><path d="M124 98v12M132 98v12M140 98v12M148 98v12M166 92v18M174 92v18M182 92v18" stroke="#000" stroke-opacity=".35"/></g>
      <rect x="0" y="112" width="360" height="128" fill="url(#${P}sea)"/>
      <path d="M0 112h360" stroke="#3a4560" stroke-width="1" opacity=".6"/>
      <g fill="#f4ead2" opacity=".35"><rect x="276" y="122" width="34" height="1.6" rx=".8"/><rect x="284" y="132" width="22" height="1.4" rx=".7"/><rect x="270" y="144" width="40" height="1.6" rx=".8"/><rect x="288" y="158" width="18" height="1.4" rx=".7"/></g>
      <g><path d="M238 150h66l-8 12h-52z" fill="#06070c"/><rect x="252" y="140" width="22" height="10" fill="#06070c"/><path d="M262 140V116" stroke="#06070c" stroke-width="2"/><path d="M262 118l16 8-16 4z" fill="#0b0d16"/><circle cx="276" cy="145" r="1.8" fill="#ff8aa0"/><circle cx="276" cy="145" r="7" fill="url(#${P}rref)"/></g>
      <path d="M232 166q14-4 28 0t28 0 28 0" stroke="#3b4766" stroke-width="1.2" fill="none" opacity=".6"/>
      <path d="M180 180q16-4 32 0t32 0" stroke="#3b4766" stroke-width="1.2" fill="none" opacity=".45"/>
      <path d="M260 196q18-4 36 0t36 0" stroke="#3b4766" stroke-width="1.2" fill="none" opacity=".45"/>
      <ellipse cx="128" cy="206" rx="120" ry="22" fill="url(#${P}rref)"/>
      <path d="M0 160h214l-30 30H0z" fill="url(#${P}pier)"/>
      <path d="M0 168h206M0 176h198M0 184h190" stroke="#000" stroke-opacity=".4" stroke-width="1.2"/>
      <g fill="#0b0a10"><rect x="18" y="190" width="8" height="50"/><rect x="66" y="190" width="8" height="50"/><rect x="118" y="190" width="8" height="50"/><rect x="166" y="190" width="8" height="50"/></g>
      <rect x="190" y="150" width="9" height="16" rx="3" fill="#1d1c24"/><circle cx="194.5" cy="150" r="5" fill="#2a2933"/>
      <circle cx="40" cy="160" r="8" fill="none" stroke="#5a4636" stroke-width="2.4"/><circle cx="40" cy="160" r="4" fill="none" stroke="#5a4636" stroke-width="2"/>
      <circle cx="112" cy="140" r="78" fill="url(#${P}red)"/>
      <path d="M112 138L62 40h24zM112 138l8-110h22zM112 138l60-84 14 14zM112 138L40 92l6-16z" fill="url(#${P}ray)"/>
      <rect x="96" y="132" width="32" height="10" fill="#ffd5dc"/>
      <path d="M78 136l20-4 4 32-22 4z" fill="url(#${P}wood)"/><path d="M80 146l20-3M81 156l20-3" stroke="#2c1a0c" stroke-width="1.2"/>
      <path d="M146 134l-20-4-4 32 22 4z" fill="url(#${P}wood)"/><path d="M144 144l-20-3M143 154l-20-3" stroke="#2c1a0c" stroke-width="1.2"/>
      <path d="M90 110l40-12 6 10-40 12z" fill="#9a6a3e"/><path d="M96 112l32-9" stroke="#2c1a0c" stroke-width="1.2"/>
      <path d="M94 164h36l-2 6H96z" fill="#3a2414"/>
      <g><rect x="104" y="120" width="7" height="5" rx="1" fill="#ffd166" transform="rotate(-20 107 122)"/><rect x="118" y="114" width="7" height="5" rx="1" fill="#74e5af" transform="rotate(16 121 116)"/><rect x="112" y="104" width="6" height="4" rx="1" fill="#ffd166" transform="rotate(30 115 106)"/><rect x="126" y="126" width="6" height="4" rx="1" fill="#ffe3a0"/></g>
      <rect x="0" y="120" width="360" height="26" fill="url(#${P}fog)"/>
      <rect x="0" y="196" width="360" height="22" fill="url(#${P}fog)"/>`;
  }
  // a lorry with its headlights on, on a road at night. anim: moving road and a gentle bob (SVG only).
  function sceneTransit(P, opt) {
    const anim = (vals, dur) => opt.anim ? `<animateTransform attributeName="transform" type="translate" values="${vals}" dur="${dur}" repeatCount="indefinite"/>` : '';
    return `<defs>${lg(P + 'sky', [[0, '#050a18'], [.7, '#142640'], [1, '#2b3a55']])}
      ${lg(P + 'road', [[0, '#272d38'], [1, '#0d1016']])}
      ${lg(P + 'box', [[0, '#e9b878'], [1, '#a8703a']])}
      ${lg(P + 'cab', [[0, '#ff6b8a'], [1, '#b81f45']])}
      ${lg(P + 'glass', [[0, '#cdf2ff'], [1, '#4f8fb3']])}
      ${lg(P + 'beam', [[0, '#fff4cc', .7], [1, '#fff4cc', 0]], 1, 0)}
      ${rg(P + 'hl', [[0, '#ffffff'], [.3, '#fff1b8', .9], [1, '#fff1b8', 0]])}
      ${rg(P + 'tail', [[0, '#ff8aa0', .9], [1, '#ff2d55', 0]])}
      ${rg(P + 'lamp', [[0, '#ffd98e', .55], [1, '#ffd98e', 0]])}</defs>
      <rect width="320" height="150" fill="url(#${P}sky)"/>
      ${stars([[20, 14, 1, .8], [64, 28, .7, .5], [118, 10, .9, .7], [176, 24, .7, .5], [236, 12, 1, .8], [296, 30, .8, .6]])}
      <circle cx="262" cy="30" r="9" fill="#f6ecd2"/><circle cx="266" cy="27" r="8" fill="#142640" opacity=".45"/>
      <path d="M0 92q40-26 86-10t92-4 86-14 56 10v26H0z" fill="#101a2c"/>
      <path d="M0 100q50-14 110-2t110-6 100 4v14H0z" fill="#0a1220"/>
      <g fill="#ffd27e" opacity=".55"><rect x="48" y="90" width="2" height="2"/><rect x="140" y="94" width="2" height="2"/><rect x="210" y="88" width="2" height="2"/></g>
      <rect x="0" y="104" width="320" height="46" fill="url(#${P}road)"/>
      <path d="M0 106h320M0 147h320" stroke="#5d6778" stroke-width="1.4"/>
      <g>${anim('0 0;-160 0', '4.4s')}<g fill="#2c3445"><rect x="40" y="40" width="3" height="66"/><rect x="200" y="40" width="3" height="66"/><rect x="360" y="40" width="3" height="66"/><path d="M41 42h10M201 42h10M361 42h10" stroke="#2c3445" stroke-width="2.4"/></g>
        <g fill="#ffe3a0"><rect x="46" y="42" width="12" height="3" rx="1.5"/><rect x="206" y="42" width="12" height="3" rx="1.5"/><rect x="366" y="42" width="12" height="3" rx="1.5"/></g>
        <g fill="url(#${P}lamp)"><ellipse cx="52" cy="110" rx="30" ry="6"/><ellipse cx="212" cy="110" rx="30" ry="6"/><ellipse cx="372" cy="110" rx="30" ry="6"/></g></g>
      <g>${anim('0 0;-40 0', '.5s')}<path d="M-20 128H420" stroke="#f3e3b8" stroke-width="2.6" stroke-dasharray="20 20" opacity=".75"/></g>
      <path d="M214 106l106-12v52l-106-24z" fill="url(#${P}beam)"/>
      <ellipse cx="250" cy="140" rx="60" ry="4" fill="#fff4cc" opacity=".12"/>
      <g>${anim('0 0;0 -.8;0 0', '.36s')}
        <path d="M30 112h-18M26 104h-22M32 120h-14" stroke="#9fb0c2" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>
        <circle cx="40" cy="108" r="12" fill="url(#${P}tail)"/>
        <rect x="40" y="62" width="130" height="58" rx="4" fill="url(#${P}box)"/>
        <path d="M40 70h130M40 112h130" stroke="#8a5428" stroke-width="1.4" opacity=".7"/>
        <path d="M66 62v58M92 62v58M118 62v58M144 62v58" stroke="#8a5428" stroke-width="1.2" opacity=".45"/>
        <rect x="88" y="78" width="34" height="24" rx="3" fill="#10263d" stroke="#6bc7db" stroke-width="1.4"/>
        <text x="105" y="94" text-anchor="middle" font-family="QuarkSans,system-ui,sans-serif" font-weight="800" font-size="10" fill="#ffc778">QW</text>
        <rect x="38" y="104" width="4" height="8" rx="1" fill="#ff4d6d"/>
        <rect x="170" y="112" width="12" height="6" fill="#2a3442"/>
        <path d="M180 76h26l16 18v26h-42z" fill="url(#${P}cab)"/>
        <path d="M186 80h18l12 14h-30z" fill="url(#${P}glass)"/><path d="M190 81l-4 12" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
        <path d="M186 98v18" stroke="#7a1430" stroke-width="1.2"/><rect x="192" y="100" width="7" height="2" rx="1" fill="#7a1430"/>
        <rect x="214" y="104" width="10" height="10" rx="2" fill="#3a1220"/><path d="M216 106v6M219 106v6M222 106v6" stroke="#ff9fb4" stroke-width=".8"/>
        <circle cx="220" cy="99" r="10" fill="url(#${P}hl)"/><circle cx="220" cy="99" r="3" fill="#fff"/>
        <rect x="176" y="118" width="50" height="5" rx="2" fill="#1f2632"/>
        <path d="M184 76v-8h4v8" fill="#4a5568"/><circle cx="187" cy="64" r="3" fill="#cfd6e0" opacity=".35"/><circle cx="183" cy="58" r="4" fill="#cfd6e0" opacity=".2"/>
        <g fill="#141a24" stroke="#8fa0b4" stroke-width="2"><circle cx="62" cy="124" r="10"/><circle cx="86" cy="124" r="10"/><circle cx="200" cy="124" r="10"/></g>
        <g fill="#cfd6e0"><circle cx="62" cy="124" r="3"/><circle cx="86" cy="124" r="3"/><circle cx="200" cy="124" r="3"/></g>
        <path d="M72 116v12M210 116v12" stroke="#0c0f14" stroke-width="3"/></g>`;
  }
  const SCENES = { deliver: [sceneDeliver, '0 0 360 240'], smuggle: [sceneSmuggle, '0 0 360 240'], transit: [sceneTransit, '0 0 320 150'] };
  const scene = (kind, opt = {}) => {
    const s = SCENES[kind]; if (!s) return '';
    const P = 'sc' + (++sceneSeq) + kind[0];
    return `<svg class="ng-scene ng-scene--${kind}${opt.cls ? ' ' + opt.cls : ''}" viewBox="${s[1]}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s[0](P, opt)}</svg>`;
  };
  // small icons from the same set, for the deliver / smuggle choices
  const icon = (kind) => {
    const P = 'ic' + (++sceneSeq);
    if (kind === 'smuggle') return svg(`<defs>${rg(P + 'r', [[0, '#ffe1e6'], [.3, '#ff4d6d', .9], [1, '#c4163f', 0]])}</defs><circle cx="24" cy="24" r="22" fill="url(#${P}r)"/>
      <path d="M8 22l12-3 2 17-13 2z" fill="#8a5a33"/><path d="M40 22l-12-3-2 17 13 2z" fill="#8a5a33"/><path d="M12 13l22-7 3 6-22 7z" fill="#a8743f"/>
      <path d="M18 22l6-14 6 14z" fill="#ffd5dc" opacity=".8"/><rect x="21" y="20" width="5" height="3.5" rx=".8" fill="#ffd166" transform="rotate(-18 23 22)"/>`, '0 0 48 48', 'ng-choice__svg');
    return svg(`<defs>${rg(P + 'g', [[0, '#e6fff1'], [.35, '#5cf0a6', .7], [1, '#20c878', 0]])}</defs><circle cx="24" cy="22" r="22" fill="url(#${P}g)"/>
      <path d="M10 18l8-6h22l-8 6z" fill="#f4c98c"/><path d="M32 18l8-6v20l-8 6z" fill="#8f582a"/><rect x="10" y="18" width="22" height="20" fill="#d39a58"/>
      <rect x="17" y="18" width="3" height="20" fill="#2b2f38" opacity=".8"/><rect x="24" y="18" width="3" height="20" fill="#2b2f38" opacity=".8"/>
      <circle cx="21.5" cy="28" r="5.4" fill="#0c3a24" stroke="#5cf0a6" stroke-width="1.2"/><path d="M19 28.4l2 2 3.6-4" stroke="#d6ffe9" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="6" y="38" width="36" height="4" rx="1.5" fill="#5a3a20"/>`, '0 0 48 48', 'ng-choice__svg');
  };
  // deal n different characters at random
  const deal = (n) => { const a = CHARS.map((_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
  return { scene, icon, mystery, deal, CHARS, BASE, setCast, setOne, castOf, isEdited, DEFS, avatar, role, file, back, ship, rocket, svg };
})();
