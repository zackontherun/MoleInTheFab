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
  // ---------- painterly finish: a pre-baked grain tile (64 px PNG), a vignette and soft haze, shared by every scene ----------
  const GRAIN = 'data:image/png;base64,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';
  const haze = (P, id, c, a = .22) => lg(P + id, [[0, c, 0], [.5, c, a], [1, c, 0]]);
  const finish = (P, w, h, warm = '#ffd9a0') => `<defs><pattern id="${P}gr" patternUnits="userSpaceOnUse" width="56" height="56"><image href="${GRAIN}" width="56" height="56"/></pattern>
      ${rg(P + 'vig', [[0, '#000', 0], [.58, '#000', 0], [1, '#000', .66]], .5, .48, .78)}${lg(P + 'top', [[0, warm, .1], [.4, warm, 0]])}</defs>
      <rect width="${w}" height="${h}" fill="url(#${P}top)"/><rect width="${w}" height="${h}" fill="url(#${P}vig)"/>
      <rect width="${w}" height="${h}" fill="url(#${P}gr)" opacity=".2" style="mix-blend-mode:overlay"/><rect width="${w}" height="${h}" fill="url(#${P}gr)" opacity=".05"/>`;
  // a painted cast portrait placed inside a scene (the castFaces atlas, or the owner's photo), square or round
  const faceAt = (k, x, y, s, round) => {
    if (k == null || !CHARS.length) return `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 40 40"><rect width="40" height="40" fill="#1b2433"/><circle cx="20" cy="15.6" r="6.6" fill="#fff" fill-opacity=".22"/><path d="M6.4 40q.8-11.6 13.6-11.6T33.6 40z" fill="#fff" fill-opacity=".22"/></svg>`;
    const kk = ((k % CHARS.length) + CHARS.length) % CHARS.length;
    const f = CHARS[kk].img ? `<image href="${CHARS[kk].img}" width="40" height="40" preserveAspectRatio="xMidYMid slice"/>`
      : `<use href="#castFaces" x="${-40 * (kk % 4)}" y="${-40 * Math.floor(kk / 4)}"/>`;
    return `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 40 40" preserveAspectRatio="xMidYMid slice">${round ? `<g clip-path="url(#avc)">${f}</g>` : f}</svg>`;
  };
  const pairOf = (opt) => { const f = Array.isArray(opt.faces) ? opt.faces : []; return [f[0] != null ? f[0] : null, f[1] != null ? f[1] : null]; };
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
      <defs>${haze(P, 'hz', '#9fc4ff', .2)}${haze(P, 'hzg', '#7dffbf', .16)}${lg(P + 'rim', [[0, '#b9ffd9', 0], [.5, '#e6fff1', .95], [1, '#b9ffd9', 0]], 1, 0)}
      ${lg(P + 'shaft', [[0, '#ffe7b0', .24], [1, '#ffe7b0', 0]])}${lg(P + 'board', [[0, '#7a4f2c'], [1, '#3e2614']])}${lg(P + 'paper', [[0, '#fffaf0'], [1, '#e9dcc0']])}
      ${lg(P + 'clip', [[0, '#f4f6fa'], [.5, '#9aa3b2'], [1, '#596273']])}${lg(P + 'prim', [[0, '#ffd890', 0], [1, '#ffd890', .9]], 1, 0)}</defs>
      <rect x="0" y="88" width="360" height="48" fill="url(#${P}hz)"/>
      <rect x="56" y="58" width="248" height="122" fill="url(#${P}wall)"/>
      <rect x="50" y="52" width="260" height="10" rx="2" fill="#323d50"/>
      <path d="M50 52.6h260" stroke="url(#${P}rim)" stroke-width="1.6"/><path d="M56 62v116" stroke="#7dffbf" stroke-opacity=".18" stroke-width="2"/><path d="M304 62v116" stroke="#7dffbf" stroke-opacity=".18" stroke-width="2"/>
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
      <path d="M112 114L60 240h90l14-126zM248 114l52 126h-90l-14-126z" fill="url(#${P}shaft)" opacity=".7"/>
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
      <path d="M152.5 128.4l13.6-10h55.4" stroke="#fff3d0" stroke-opacity=".75" stroke-width="1.1" fill="none"/><path d="M221.6 118.4v37.6" stroke="#ffe7b0" stroke-opacity=".5" stroke-width="1"/>
      <rect x="0" y="170" width="360" height="34" fill="url(#${P}hzg)"/>
      <g><rect x="310" y="176" width="10" height="30" rx="3" fill="#ffc94a"/><path d="M310 184h10M310 194h10" stroke="#14171d" stroke-width="4"/><path d="M311 177v28" stroke="#fff6d0" stroke-opacity=".6" stroke-width="1.2"/></g>
      ${(() => { const [a, b] = pairOf(opt); return `<g transform="translate(18 116) rotate(-7 48 58)">
        <ellipse cx="50" cy="118" rx="52" ry="7" fill="#000" opacity=".55"/>
        <rect x="0" y="0" width="98" height="116" rx="6" fill="url(#${P}board)"/><rect x=".8" y=".8" width="96.4" height="114.4" rx="5.4" fill="none" stroke="#c48a52" stroke-opacity=".5"/>
        <rect x="6" y="12" width="86" height="98" rx="1.5" fill="url(#${P}paper)"/>
        <path d="M92 13v96" stroke="url(#${P}prim)" stroke-width="2"/>
        <rect x="34" y="-5" width="30" height="13" rx="3" fill="url(#${P}clip)"/><rect x="41" y="-9" width="16" height="7" rx="3" fill="none" stroke="#9aa3b2" stroke-width="2"/>
        <text x="12" y="23" font-family="ui-monospace,Menlo,monospace" font-weight="800" font-size="5.2" letter-spacing=".4" fill="#5b4a33">SIGNED FOR · QW-07</text>
        <path d="M12 26.5h74" stroke="#b9a582" stroke-width=".7"/>
        <rect x="11" y="30" width="34" height="34" fill="#1b2433"/>${faceAt(a, 12, 31, 32, false)}<rect x="11" y="30" width="34" height="34" fill="none" stroke="#3b2c1a" stroke-width="1.2"/>
        <rect x="52" y="30" width="34" height="34" fill="#1b2433"/>${faceAt(b, 53, 31, 32, false)}<rect x="52" y="30" width="34" height="34" fill="none" stroke="#3b2c1a" stroke-width="1.2"/>
        <path d="M12 30l7-4M79 26l7 4" stroke="#c9c2b4" stroke-width="3" stroke-linecap="round"/>
        <path d="M13 75q4-8 7-1t6-3 5 2 6-4M54 75q3-7 7 0t5-4 4 3 7-3" stroke="#1f3d8a" stroke-width="1.3" fill="none" stroke-linecap="round"/>
        <path d="M11 79h34M52 79h34" stroke="#8d7c5e" stroke-width=".7"/>
        <path d="M12 86h50M12 91h38" stroke="#c9b893" stroke-width="1.6" stroke-linecap="round"/>
        <g transform="rotate(-10 66 96)"><rect x="47" y="89" width="40" height="14" rx="2.5" fill="none" stroke="#17a463" stroke-width="1.8" opacity=".9"/><text x="67" y="99" text-anchor="middle" font-family="QuarkSans,system-ui,sans-serif" font-weight="900" font-size="7" letter-spacing=".5" fill="#17a463" opacity=".9">RECEIVED</text></g>
      </g>`; })()}
      ${finish(P, 360, 240, '#bfffe0')}`;
  }
  // a dark port at night: a crate splits open on the pier, red light spills out, a small boat waits
  function sceneSmuggle(P, opt) {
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
      <rect x="0" y="196" width="360" height="22" fill="url(#${P}fog)"/>
      <defs>${haze(P, 'hz', '#ff9fb4', .14)}${lg(P + 'rimR', [[0, '#ff4d6d', .95], [1, '#ff4d6d', 0]], 1, 0)}${lg(P + 'scan', [[0, '#000', .0], [1, '#000', .0]])}
        <pattern id="${P}sl" patternUnits="userSpaceOnUse" width="4" height="3"><rect width="4" height="1.1" fill="#000" opacity=".38"/></pattern>
        <clipPath id="${P}c1"><circle cx="46" cy="44" r="24"/></clipPath><clipPath id="${P}c2"><circle cx="104" cy="44" r="24"/></clipPath></defs>
      <rect x="0" y="100" width="360" height="40" fill="url(#${P}hz)"/>
      <g>
        <ellipse cx="178" cy="163" rx="20" ry="3.4" fill="#000" opacity=".6"/>
        <path d="M168 124q2-8 10-9 8 1 10 9l2 10 3 28h-30l3-28z" fill="#06050a"/>
        <path d="M171 121q0-11 7-12.5 7 1.5 7 12.5-3 3-7 3t-7-3z" fill="#09070e"/>
        <path d="M173 120q5 3 10 0" stroke="#000" stroke-width="2.4" fill="none"/>
        <path d="M169.5 125q-1.6 8-2.6 14l-3 23" stroke="url(#${P}rimR)" stroke-width="1.6" fill="none" stroke-linecap="round"/>
        <path d="M171.2 120.6q.3-9.6 6.8-11" stroke="#ff6b86" stroke-opacity=".9" stroke-width="1.2" fill="none" stroke-linecap="round"/>
        <path d="M166 140l-6 8" stroke="#06050a" stroke-width="4.2" stroke-linecap="round"/><rect x="152" y="146" width="12" height="9" rx="1.5" fill="#1a1016" transform="rotate(-10 158 150)"/>
        <circle cx="176" cy="118.5" r=".9" fill="#ff8aa0"/>
        <text x="194" y="116" font-family="QuarkSans,system-ui,sans-serif" font-weight="900" font-size="13" fill="#ff4d6d" opacity=".85">?</text>
      </g>
      <path d="M118 58Q150 74 168 112" stroke="#ff6b86" stroke-opacity=".55" stroke-width="1" stroke-dasharray="3 3" fill="none"/><circle cx="168" cy="112" r="2" fill="#ff6b86" opacity=".8"/>
      ${(() => { const [a, b] = pairOf(opt); const cam = (k, cx, n, c) => `<g><circle cx="${cx}" cy="44" r="27" fill="#ff2d55" opacity=".16"/><circle cx="${cx}" cy="44" r="24" fill="#0b0d16"/>
        <g clip-path="url(#${P}${c})">${faceAt(k, cx - 24, 20, 48, false)}<rect x="${cx - 24}" y="20" width="48" height="48" fill="#ff2d55" opacity=".2" style="mix-blend-mode:color"/><rect x="${cx - 24}" y="20" width="48" height="48" fill="url(#${P}sl)"/></g>
        <circle cx="${cx}" cy="44" r="24" fill="none" stroke="#ff4d6d" stroke-width="2"/><circle cx="${cx}" cy="44" r="27.5" fill="none" stroke="#ffd0dc" stroke-opacity=".35" stroke-width=".8" stroke-dasharray="2 3"/>
        <rect x="${cx - 17}" y="71" width="34" height="9" rx="4.5" fill="#1a0a12" stroke="#ff4d6d" stroke-width=".8"/><circle cx="${cx - 11}" cy="75.5" r="1.8" fill="#ff2d55"/>
        <text x="${cx + 3}" y="77.8" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-weight="800" font-size="5.6" letter-spacing=".6" fill="#ffd0dc">CAM ${n}</text></g>`;
        return cam(a, 46, 1, 'c1') + cam(b, 104, 2, 'c2'); })()}
      ${finish(P, 360, 240, '#ffb3c2')}`;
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
      ${rg(P + 'lamp', [[0, '#ffd98e', .55], [1, '#ffd98e', 0]])}${haze(P, 'hz', '#a8c4ff', .2)}
      <clipPath id="${P}win"><path d="M181 67h27.4q3 0 4.6 2.6l11 18q1.2 2 1.2 4.2V93h-44.2z"/></clipPath></defs>
      <rect width="320" height="150" fill="url(#${P}sky)"/>
      ${stars([[20, 14, 1, .8], [64, 28, .7, .5], [118, 10, .9, .7], [176, 24, .7, .5], [236, 12, 1, .8], [296, 30, .8, .6]])}
      <circle cx="262" cy="30" r="9" fill="#f6ecd2"/><circle cx="266" cy="27" r="8" fill="#142640" opacity=".45"/>
      <path d="M0 92q40-26 86-10t92-4 86-14 56 10v26H0z" fill="#101a2c"/>
      <rect x="0" y="70" width="320" height="34" fill="url(#${P}hz)"/>
      <path d="M0 100q50-14 110-2t110-6 100 4v14H0z" fill="#0a1220"/>
      <g fill="#ffd27e" opacity=".55"><rect x="48" y="90" width="2" height="2"/><rect x="140" y="94" width="2" height="2"/><rect x="210" y="88" width="2" height="2"/></g>
      <rect x="0" y="104" width="320" height="46" fill="url(#${P}road)"/>
      <path d="M0 106h320M0 147h320" stroke="#5d6778" stroke-width="1.4"/>
      <g>${anim('0 0;-160 0', '4.4s')}<g fill="#2c3445"><rect x="40" y="40" width="3" height="66"/><rect x="200" y="40" width="3" height="66"/><rect x="360" y="40" width="3" height="66"/><path d="M41 42h10M201 42h10M361 42h10" stroke="#2c3445" stroke-width="2.4"/></g>
        <g fill="#ffe3a0"><rect x="46" y="42" width="12" height="3" rx="1.5"/><rect x="206" y="42" width="12" height="3" rx="1.5"/><rect x="366" y="42" width="12" height="3" rx="1.5"/></g>
        <g fill="url(#${P}lamp)"><ellipse cx="52" cy="110" rx="30" ry="6"/><ellipse cx="212" cy="110" rx="30" ry="6"/><ellipse cx="372" cy="110" rx="30" ry="6"/></g></g>
      <g>${anim('0 0;-40 0', '.5s')}<path d="M-20 128H420" stroke="#f3e3b8" stroke-width="2.6" stroke-dasharray="20 20" opacity=".75"/></g>
      <path d="M232 104l88-14v56l-88-30z" fill="url(#${P}beam)"/>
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
        <path d="M40 62.6h130" stroke="#ffe3a0" stroke-opacity=".75" stroke-width="1.2"/>
        <rect x="168" y="112" width="10" height="6" fill="#2a3442"/>
        <path d="M184 62v-8h4v8" fill="#4a5568"/><circle cx="187" cy="50" r="3" fill="#cfd6e0" opacity=".35"/><circle cx="183" cy="44" r="4" fill="#cfd6e0" opacity=".2"/>
        <path d="M176 62h33q6 0 9.4 5.4l13.2 21q3.4 5.6 3.4 11.2V120h-59z" fill="url(#${P}cab)"/>
        <path d="M176.5 62.6h32.4q5 0 8 4.6" stroke="#ffd0dc" stroke-opacity=".7" stroke-width="1.1" fill="none"/>
        <path d="M181 67h27.4q3 0 4.6 2.6l11 18q1.2 2 1.2 4.2V93h-44.2z" fill="#0b1622"/>
        <g clip-path="url(#${P}win)">${(() => { const [a, b] = pairOf(opt); return faceAt(b, 180, 69, 24, false) + faceAt(a, 202, 69.5, 24, false); })()}
          <path d="M181 67h46v26h-46z" fill="url(#${P}glass)" opacity=".38"/><path d="M196 67l-10 26h5l10-26zM214 67l-10 26h2.4l10-26z" fill="#fff" opacity=".22"/></g>
        <path d="M181 67h27.4q3 0 4.6 2.6l11 18q1.2 2 1.2 4.2V93h-44.2z" fill="none" stroke="#3a0d1c" stroke-width="1.6"/>
        <path d="M203 67v26" stroke="#3a0d1c" stroke-width="1.6"/>
        <path d="M203 96v22" stroke="#7a1430" stroke-width="1.2"/><rect x="207" y="99" width="7" height="2" rx="1" fill="#7a1430"/>
        <rect x="224" y="102" width="10" height="10" rx="2" fill="#3a1220"/><path d="M226 104v6M229 104v6M232 104v6" stroke="#ff9fb4" stroke-width=".8"/>
        <circle cx="231" cy="98" r="10" fill="url(#${P}hl)"/><circle cx="231" cy="98" r="3" fill="#fff"/>
        <rect x="172" y="118" width="64" height="5" rx="2" fill="#1f2632"/>
        <g fill="#141a24" stroke="#8fa0b4" stroke-width="2"><circle cx="62" cy="124" r="10"/><circle cx="86" cy="124" r="10"/><circle cx="210" cy="124" r="10"/></g>
        <g fill="#cfd6e0"><circle cx="62" cy="124" r="3"/><circle cx="86" cy="124" r="3"/><circle cx="210" cy="124" r="3"/></g>
        <path d="M72 116v12M220 116v12" stroke="#0c0f14" stroke-width="3"/></g>
      ${finish(P, 320, 150, '#ffe3a0')}`;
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
  // ---------- the HR Department seal: the game's narrator, deliberately not a player's face ----------
  // A desk-lamp-lit badge on a lanyard: gold rosette rim, "HR" in the display font, an arc of small caps and a ribbon.
  const hrSeal = (cls = '') => {
    const P = 'hr' + (++sceneSeq);
    const lobes = Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return `<circle cx="${(60 + 33.5 * Math.cos(a)).toFixed(2)}" cy="${(70 + 33.5 * Math.sin(a)).toFixed(2)}" r="5.4"/>`; }).join('');
    const dots = Array.from({ length: 36 }, (_, i) => { const a = i / 36 * Math.PI * 2; return `<circle cx="${(60 + 25.4 * Math.cos(a)).toFixed(2)}" cy="${(70 + 25.4 * Math.sin(a)).toFixed(2)}" r=".55"/>`; }).join('');
    return `<svg viewBox="0 0 120 120" class="ng-hrseal${cls ? ' ' + cls : ''}" role="img" aria-label="HR Department">
      <defs>${rg(P + 'bg', [[0, '#3a1830'], [.55, '#1c0c1a'], [1, '#090409']], .5, .22, .9)}
        ${lg(P + 'cone', [[0, '#ffe2a6', .55], [.7, '#ffcf80', .12], [1, '#ffcf80', 0]])}
        ${rg(P + 'pool', [[0, '#ffe7b8', .5], [1, '#ffe7b8', 0]])}
        ${lg(P + 'gold', [[0, '#fff3c4'], [.35, '#f2c457'], [.7, '#b07a22'], [1, '#6e4510']], 1, 1)}
        ${lg(P + 'goldR', [[0, '#7a4c12'], [.5, '#e9b44c'], [1, '#fff0b8']], 1, 1)}
        ${rg(P + 'disc', [[0, '#9c1f45'], [.6, '#5e0f2a'], [1, '#2a0614']], .42, .34, .75)}
        ${lg(P + 'strapL', [[0, '#6a1531'], [1, '#c2264f']], 1, 0)}${lg(P + 'strapR', [[0, '#c2264f'], [1, '#5a1029']], 1, 0)}
        ${lg(P + 'metal', [[0, '#f6f8fb'], [.5, '#a7afbd'], [1, '#5d6574']])}
        ${lg(P + 'rib', [[0, '#d63a62'], [1, '#7e1434']])}
        ${rg(P + 'spec', [[0, '#fff', .75], [1, '#fff', 0]])}
        <path id="${P}arc" d="M37.5 70a22.5 22.5 0 0 1 45 0"/></defs>
      <rect width="120" height="120" fill="url(#${P}bg)"/>
      <path d="M50 4h20l34 116H16z" fill="url(#${P}cone)"/>
      <path d="M46 0h28l-4 6H50z" fill="#140a10"/><path d="M50 6h20" stroke="#ffd98e" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="60" cy="7" rx="7" ry="2" fill="#fff4d2" opacity=".9"/>
      <ellipse cx="60" cy="74" rx="52" ry="40" fill="url(#${P}pool)"/>
      <path d="M36 -2L55 33h4L44 -2z" fill="url(#${P}strapL)"/><path d="M84 -2L65 33h-4L76 -2z" fill="url(#${P}strapR)"/>
      <path d="M40 0l16.4 30.6M80 0L63.6 30.6" stroke="#ffd0dc" stroke-opacity=".55" stroke-width=".7" stroke-dasharray="2 1.6"/>
      <path d="M38.5 -2l17.2 32.4" stroke="#ff9fb4" stroke-opacity=".45" stroke-width=".8"/>
      <rect x="54" y="30" width="12" height="8" rx="2" fill="url(#${P}metal)"/><circle cx="60" cy="40" r="3.4" fill="none" stroke="url(#${P}metal)" stroke-width="1.8"/>
      <ellipse cx="60" cy="112" rx="34" ry="5" fill="#000" opacity=".55"/>
      <g fill="url(#${P}gold)">${lobes}</g><circle cx="60" cy="70" r="33.5" fill="url(#${P}gold)"/>
      <circle cx="60" cy="70" r="30" fill="none" stroke="url(#${P}goldR)" stroke-width="2.4"/>
      <circle cx="60" cy="70" r="28" fill="url(#${P}disc)"/>
      <g fill="#f6d27a" opacity=".55">${dots}</g>
      <text font-family="QuarkSans,system-ui,sans-serif" font-weight="800" font-size="4.3" letter-spacing=".8" fill="#f6d27a"><textPath href="#${P}arc" startOffset="50%" text-anchor="middle">HUMAN RESOURCES</textPath></text>
      <text x="60" y="83" text-anchor="middle" font-family="QuarkDisplay,Fraunces,Georgia,serif" font-weight="800" font-size="27" letter-spacing="-1" fill="url(#${P}gold)" stroke="#3a0a1a" stroke-width=".7" paint-order="stroke">HR</text>
      <path d="M41.5 87.5h37" stroke="#f6d27a" stroke-opacity=".6" stroke-width=".7"/>
      <g fill="#f6d27a" transform="translate(0 6)"><path d="M37 63.4l.9 2 2.2.3-1.6 1.5.4 2.2-1.9-1.1-1.9 1.1.4-2.2-1.6-1.5 2.2-.3z"/><path d="M83 63.4l.9 2 2.2.3-1.6 1.5.4 2.2-1.9-1.1-1.9 1.1.4-2.2-1.6-1.5 2.2-.3z"/></g>
      <path d="M33 96l-6 3 4 3.6-3 4 8-1.6 1-6zM87 96l6 3-4 3.6 3 4-8-1.6-1-6z" fill="#5e0f2a"/>
      <path d="M33 94q27 7 54 0l-1.6 10q-25.4 6-50.8 0z" fill="url(#${P}rib)"/><path d="M34.2 95.6q25.8 6.6 51.6 0" stroke="#ffd0dc" stroke-opacity=".5" stroke-width=".6" fill="none"/>
      <text x="60" y="102.6" text-anchor="middle" font-family="QuarkSans,system-ui,sans-serif" font-weight="900" font-size="5" letter-spacing="1.4" fill="#fff1f4">DEPARTMENT</text>
      <ellipse cx="49" cy="55" rx="12" ry="7" fill="url(#${P}spec)" transform="rotate(-28 49 55)"/>
      <path d="M33 58a28 28 0 0 1 22-15" stroke="#fff8dc" stroke-opacity=".7" stroke-width="1.1" fill="none" stroke-linecap="round"/>
      <g fill="#fff6dc"><path d="M90 46l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z"/><path d="M27 80l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" opacity=".7"/></g>
    </svg>`;
  };
  // set dressing under the folders: a desk edge with a lamp, a coffee mug and a pen (viewBox 360 x 96)
  const desk = () => {
    const P = 'dk' + (++sceneSeq);
    return `<svg viewBox="0 0 360 96" preserveAspectRatio="xMidYMax slice" class="ng-desk__svg" aria-hidden="true">
      <defs>${lg(P + 'top', [[0, '#5a3a22'], [1, '#2e1c10']])}${lg(P + 'edge', [[0, '#8a5a34'], [1, '#3a2312']])}
        ${rg(P + 'pool', [[0, '#ffe2a6', .55], [.6, '#ffcf80', .14], [1, '#ffcf80', 0]], .5, .5, .5)}
        ${lg(P + 'shade', [[0, '#3c4a40'], [1, '#18211c']])}${lg(P + 'mug', [[0, '#f4efe6'], [1, '#bdb2a0']], 1, 0)}
        ${lg(P + 'brass', [[0, '#f6d27a'], [1, '#8a5a1c']])}</defs>
      <path d="M-10 38h380l-14 40H4z" fill="url(#${P}top)"/>
      <path d="M8 46h344M18 58h324" stroke="#000" stroke-opacity=".18" stroke-width="1.2"/>
      <path d="M40 52q60-4 120 0M200 64q70-4 130 0" stroke="#7a4e2c" stroke-opacity=".35" stroke-width="1"/>
      <path d="M-10 38h380" stroke="#c48a52" stroke-opacity=".6" stroke-width="1.2"/>
      <path d="M4 78h352v18H4z" fill="url(#${P}edge)"/><path d="M4 78.6h352" stroke="#e0a868" stroke-opacity=".55" stroke-width="1.2"/>
      <ellipse cx="62" cy="54" rx="70" ry="16" fill="url(#${P}pool)"/>
      <ellipse cx="44" cy="58" rx="16" ry="4" fill="#000" opacity=".45"/>
      <ellipse cx="44" cy="55" rx="14" ry="4" fill="url(#${P}brass)"/>
      <path d="M44 54L30 22" stroke="url(#${P}brass)" stroke-width="3" stroke-linecap="round"/><circle cx="30" cy="22" r="2.6" fill="#c9952e"/>
      <path d="M30 22l24-12" stroke="url(#${P}brass)" stroke-width="3" stroke-linecap="round"/>
      <path d="M46 4l22 6-6 14-22-6z" fill="url(#${P}shade)"/><path d="M40 18l22 6" stroke="#fff3c4" stroke-opacity=".8" stroke-width="1.4"/>
      <ellipse cx="300" cy="60" rx="18" ry="4" fill="#000" opacity=".45"/>
      <path d="M286 34h26v22q0 4-4 4h-18q-4 0-4-4z" fill="url(#${P}mug)"/><ellipse cx="299" cy="34" rx="13" ry="3" fill="#3a2414"/>
      <path d="M312 39q9 0 9 7t-9 7" stroke="#d8cfc0" stroke-width="3" fill="none"/>
      <text x="299" y="50" text-anchor="middle" font-family="QuarkSans,system-ui,sans-serif" font-weight="900" font-size="7" fill="#8a1e3c">QW</text>
      <path d="M294 28q-3-5 0-9t0-9M302 28q-3-5 0-9t0-9" stroke="#fff" stroke-opacity=".25" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <path d="M210 66l52-8" stroke="#16202c" stroke-width="3.2" stroke-linecap="round"/><path d="M256 59l6-1" stroke="url(#${P}brass)" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="150" y="56" width="30" height="16" rx="1" fill="#ffd166" transform="rotate(-6 165 64)" opacity=".9"/><path d="M154 62h20M154 66h14" stroke="#7a5a12" stroke-opacity=".5" stroke-width="1" transform="rotate(-6 165 64)"/>
    </svg>`;
  };
  // deal n different characters at random
  const deal = (n) => { const a = CHARS.map((_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
  return { scene, icon, hrSeal, desk, mystery, deal, CHARS, BASE, setCast, setOne, castOf, isEdited, DEFS, avatar, role, file, back, ship, rocket, svg };
})();
