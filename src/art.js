/* HR Has Entered the Chat art: small inline SVG chibi drawings. All original. */
var Art = (() => {
  const svg = (inner, vb = '0 0 40 40', cls = '') => `<svg viewBox="${vb}" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${inner}</svg>`;
  // big shiny chibi eyes, blush and a small smile
  const eye = (x, y, r = 2.6) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.15}" fill="#1b1b24"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.45}" r="${r * 0.42}" fill="#fff"/><circle cx="${x - r * 0.35}" cy="${y + r * 0.4}" r="${r * 0.18}" fill="#fff"/>`;
  const eyes = (x1, x2, y, r = 2.6) => [x1, x2].map((x) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.15}" fill="#1b1b24"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.45}" r="${r * 0.42}" fill="#fff"/><circle cx="${x - r * 0.35}" cy="${y + r * 0.4}" r="${r * 0.18}" fill="#fff"/>`).join('');
  const blush = (x1, x2, y, r = 2.4) => `<ellipse cx="${x1}" cy="${y}" rx="${r}" ry="${r * 0.6}" fill="#ff8fa3" opacity=".75"/><ellipse cx="${x2}" cy="${y}" rx="${r}" ry="${r * 0.6}" fill="#ff8fa3" opacity=".75"/>`;
  const smile = (x, y, w = 3) => `<path d="M${x - w} ${y}q${w} ${w * 0.9} ${w * 2} 0" stroke="#1b1b24" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
  const face = (cx, cy, gap = 5.5, r = 2.6) => eyes(cx - gap, cx + gap, cy, r) + blush(cx - gap - 2.8, cx + gap + 2.8, cy + 4, 2.3) + smile(cx - 1.5, cy + 4.2, 1.5);

  // ---- chibi humans, drawn in a 40x40 box ----
  const dk = (h, a = 0.75) => { const n = parseInt(h.slice(1), 16); const f = (v) => Math.round(v * a).toString(16).padStart(2, '0'); return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };
  const INK = '#1b1b24';
  const HAIR_BACK = {
    bob: (c) => `<path d="M8 19q0-12.5 12-12.5T32 19v9.5q-2.2 1.2-4.4 0V20H12.4v8.5Q10.2 29.7 8 28.5z" fill="${c}"/>`,
    long: (c) => `<path d="M7.8 19q0-12.5 12.2-12.5T32.2 19v14.5q-3.2 2-6.4 0V22H14.2v11.5q-3.2 2-6.4 0z" fill="${c}"/>`,
    pony: (c) => `<path d="M28 11q10 1 7.5 17-1.8-5.5-6.5-7.5z" fill="${c}"/>`,
    waves: (c) => `<path d="M7.6 19q0-12.5 12.4-12.5T32.4 19q1.8 4 0 8 1.8 4-1.2 7.5-3 .8-4.6-1.5V22H13.4v11q-1.6 2.3-4.6 1.5-3-3.5-1.2-7.5-1.8-4 0-8z" fill="${c}"/>`,
  };
  const HAIR_FRONT = {
    short: (c) => `<path d="M9.2 19Q8.6 7.5 20 7.5T30.8 19q-1.6-5.4-5.6-6.6-4.6 3.2-11.6 1.8-3 1.6-4.4 4.8z" fill="${c}"/>`,
    side: (c) => `<path d="M9.2 19.5Q8.4 7.6 20 7.4t10.8 11.6q-1.2-5-3.4-6.8-6.4 2.6-14.4-.4-2.6 2.6-3.8 7.7z" fill="${c}"/><path d="M14 9.5q-1 3-4.6 7.2" stroke="${dk(c, .8)}" stroke-width=".7" fill="none"/>`,
    spiky: (c) => `<path d="M9.3 19l-.6-6.2-2.4-1.6 4-.6.8-4.2 3.2 2.6 2.4-4.6 2.6 4.4 3.4-3.6.6 4.6 4.2-1.2-1.8 4 2.6 1.8-1.8 1.2.6 3.4q-3.8-4.8-10.6-4.6T9.3 19z" fill="${c}"/>`,
    bun: (c) => `<circle cx="20" cy="6.2" r="4.4" fill="${c}"/><path d="M9.2 19Q8.8 7.8 20 7.8T30.8 19q-2.4-6-10.8-6.4T9.2 19z" fill="${c}"/>`,
    fringe: (c) => `<path d="M9.4 18.4Q9 8 20 8t10.6 10.4q-2.8-2.6-4.6-6.2-1.6 3-6 3.6 1.2-1.8.8-3.6-3.2 3.4-9.6 6.2z" fill="${c}"/>`,
    curly: (c) => `<g fill="${c}">${[[11, 13, 3.6], [14.5, 9.6, 3.8], [19.6, 8, 4], [24.8, 9.4, 3.8], [28.6, 12.6, 3.6], [9.6, 17.4, 2.6], [30.4, 17.2, 2.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`,
    slick: (c) => `<path d="M9.3 18Q9 7.4 20.4 7.4q10.6 0 10.3 10.6-3.2-6-10.2-6.2-6 0-11.2 6.2z" fill="${c}"/><path d="M14 10.6q6-3.4 14 1.4" stroke="#fff" stroke-width=".7" opacity=".45" fill="none"/>`,
    buzz: (c) => `<path d="M9.6 16.6Q10.6 8 20 8t10.4 8.6Q26.6 12.6 20 12.6t-10.4 4z" fill="${c}"/>`,
    white: (c) => `<path d="M8.8 20q-1.8-4 .6-6.6Q10 7.4 20 7.6q9.6.2 10.6 5.8 2.4 2.6.6 6.6-1.2-4.6-3-5.6-7.6 1.8-16.4 0-2 1-3 5.6z" fill="${c}"/>`,
  };
  const MOUTH = {
    smile: () => smile(20, 24.4, 1.6),
    grin: () => `<path d="M17.6 23.8q2.4 3.2 4.8 0z" fill="#7a2235"/><path d="M18.3 24.1h3.4" stroke="#fff" stroke-width=".8"/>`,
    smirk: () => `<path d="M18.2 24.9q2.6 1 4.4-1.2" stroke="${INK}" stroke-width="1.2" fill="none" stroke-linecap="round"/>`,
    o: () => `<ellipse cx="20" cy="24.8" rx="1.2" ry="1.5" fill="#7a2235"/>`,
    flat: () => `<path d="M18.4 24.6h3.2" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>`,
  };
  const EYES = {
    open: () => eyes(15.9, 24.1, 19.6, 1.9),
    wink: () => eye(15.9, 19.6, 1.9) + `<path d="M22.4 19.8q1.7-1.6 3.4 0" stroke="${INK}" stroke-width="1.2" fill="none" stroke-linecap="round"/>`,
    happy: () => `<path d="M14.3 20.2q1.6-2 3.2 0M22.5 20.2q1.6-2 3.2 0" stroke="${INK}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`,
    lash: () => eyes(15.9, 24.1, 19.6, 1.9) + `<path d="M13.6 18.2l-1-.8M14.2 17.4l-.7-1M26.4 18.2l1-.8M25.8 17.4l.7-1" stroke="${INK}" stroke-width=".7" stroke-linecap="round"/>`,
  };
  const TOP = {
    tee: (c) => `<path d="M5 41q.6-10.4 15-10.4T35 41z" fill="${c}"/><path d="M16.8 30.9q3.2 2.6 6.4 0" stroke="${dk(c)}" stroke-width="1" fill="none"/>`,
    hoodie: (c) => `<path d="M5 41q.6-10.4 15-10.4T35 41z" fill="${c}"/><path d="M12.6 32.4q7.4 5.6 14.8 0" stroke="${dk(c)}" stroke-width="2.4" fill="none"/><path d="M18 35v4.6M22 35v4.6" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>`,
    tie: (c) => `<path d="M5 41q.6-10.4 15-10.4T35 41z" fill="#f4f7fb"/><path d="M16.6 30.8l3.4 3.2 3.4-3.2-1 3.6-2.4-.6-2.4.6z" fill="#dfe6ee"/><path d="M19 33.4h2l.8 1.4-1.8 5.8-1.8-5.8z" fill="${c}"/>`,
    blazer: (c) => `<path d="M5 41q.6-10.4 15-10.4T35 41z" fill="${c}"/><path d="M16.4 30.8l3.6 9.6 3.6-9.6q-3.6 1.4-7.2 0z" fill="#f4f7fb"/><path d="M16.4 30.8l2.2 6-3.4-1.2zM23.6 30.8l-2.2 6 3.4-1.2z" fill="${dk(c, .8)}"/>`,
    blazerTie: (c) => TOP.blazer(c) + `<path d="M19.2 32.4h1.6l.6 1.2-1.4 5-1.4-5z" fill="#e63946"/>`,
    lab: (c) => `<path d="M5 41q.6-10.4 15-10.4T35 41z" fill="#fff"/><path d="M5 41q.6-10.4 15-10.4T35 41" stroke="#d3dde8" stroke-width=".8" fill="none"/><path d="M16.6 30.8l3.4 9.4 3.4-9.4q-3.4 1.4-6.8 0z" fill="${c}"/><path d="M16.6 30.8l1.8 7.6-3.2-1.8zM23.4 30.8l-1.8 7.6 3.2-1.8z" fill="#e9eff5"/><rect x="25.4" y="35.4" width="4" height="3" rx=".6" fill="#e9eff5"/><path d="M26.4 35.6v-2" stroke="#3a86ff" stroke-width="1"/>`,
    apron: (c) => `<path d="M5 41q.6-10.4 15-10.4T35 41z" fill="${c}"/><path d="M14.4 41v-7.4q5.6 1.6 11.2 0V41z" fill="#fff"/><path d="M14.4 33.6l-1.8-2.4M25.6 33.6l1.8-2.4" stroke="#fff" stroke-width="1"/>`,
    uniform: (c) => `<path d="M5 41q.6-10.4 15-10.4T35 41z" fill="${c}"/><path d="M16.8 30.8l3.2 3 3.2-3" stroke="${dk(c, .7)}" stroke-width="1.2" fill="none"/><path d="M24.4 34.4l1.4-.8 1.4.8v1.8l-1.4 1-1.4-1z" fill="#ffd166"/><path d="M7.4 33.4l4-1.6M32.6 33.4l-4-1.6" stroke="#ffd166" stroke-width="1.2"/>`,
    trench: (c) => `<path d="M5 41q.6-10.4 15-10.4T35 41z" fill="${c}"/><path d="M13.6 30.6l6.4 10 6.4-10-3.4-.8-3 4.6-3-4.6z" fill="${dk(c, .82)}"/><path d="M20 34.4v6.6" stroke="${dk(c, .65)}" stroke-width=".9"/><circle cx="17.6" cy="37.6" r=".7" fill="${dk(c, .55)}"/><circle cx="22.4" cy="37.6" r=".7" fill="${dk(c, .55)}"/>`,
    zip: (c) => `<path d="M5 41q.6-10.4 15-10.4T35 41z" fill="${c}"/><path d="M16.4 30.8q3.6 3.4 7.2 0v-.6l-3.6 1.2-3.6-1.2z" fill="${dk(c, .85)}"/><path d="M20 32v9" stroke="#e9f5f3" stroke-width=".9"/>`,
    bunny: () => `<path d="M5 41q.6-10.4 15-10.4T35 41z" fill="#f4f7fb"/><path d="M5 41q.6-10.4 15-10.4T35 41" stroke="#cfd8e3" stroke-width=".8" fill="none"/><path d="M20 31.4V41" stroke="#cfd8e3" stroke-width=".8"/><rect x="23" y="34" width="5" height="3.2" rx=".8" fill="#7fd3ff"/>`,
    bowtie: (c) => `<path d="M5 41q.6-10.4 15-10.4T35 41z" fill="${c}"/><path d="M16.4 30.8l3.6 9.6 3.6-9.6q-3.6 1.4-7.2 0z" fill="#f4f7fb"/><path d="M17.2 32.2l2.8 1.2 2.8-1.2v3l-2.8-1.2-2.8 1.2z" fill="#e63946"/><circle cx="25.6" cy="34.2" r=".9" fill="#457b9d"/>`,
  };
  const HEADWEAR = {
    cap: (c) => `<path d="M9 15.6q.4-8.6 11-8.6t11 8.6z" fill="${c}"/><path d="M8.4 15.4h23.4q-.2 1.8-1.4 1.8H9.8q-1.2 0-1.4-1.8z" fill="${dk(c, .7)}"/><circle cx="20" cy="11.2" r="1.6" fill="#ffd166"/>`,
    hardhat: () => `<path d="M8.6 14.6q0-8 11.4-8t11.4 8z" fill="#ffb703"/><rect x="6.8" y="13.8" width="26.4" height="2.4" rx="1.2" fill="#f59e0b"/><path d="M20 6.8v7" stroke="#f59e0b" stroke-width="1.4"/>`,
    beanie: (c) => `<path d="M8.8 16.4Q8.4 6 20 6t11.2 10.4z" fill="${c}"/><rect x="8.4" y="14.2" width="23.2" height="3.4" rx="1.6" fill="${dk(c, .78)}"/><circle cx="20" cy="5.4" r="2" fill="${dk(c, .78)}"/>`,
    fedora: () => `<path d="M5.6 13.4h28.8l-2.6 2.8H8.2z" fill="#2b2d42"/><path d="M11 13.4q1-9 9-9t9 9z" fill="#2b2d42"/><rect x="11" y="10.4" width="18" height="2.6" fill="#ef476f"/>`,
    hood: () => `<path d="M7 22q-1.4-16 13-16t13 16q1 7-3 9H10q-4-2-3-9z" fill="#f4f7fb" stroke="#cfd8e3" stroke-width=".8"/><ellipse cx="20" cy="19.6" rx="8.8" ry="6.6" fill="#ffe0c7"/>`,
    goggles: () => `<rect x="9.6" y="11.4" width="20.8" height="3" rx="1.5" fill="#3a86ff"/><circle cx="15.4" cy="12.9" r="2.8" fill="#dff1ff" stroke="#1f5fbf" stroke-width="1"/><circle cx="24.6" cy="12.9" r="2.8" fill="#dff1ff" stroke="#1f5fbf" stroke-width="1"/>`,
  };
  const GEAR = {
    glasses: () => `<g fill="none" stroke="#333" stroke-width="1"><circle cx="15.9" cy="19.8" r="3.4"/><circle cx="24.1" cy="19.8" r="3.4"/><path d="M19.3 19.6h1.4M12.5 19.4l-2.4-.8M27.5 19.4l2.4-.8"/></g>`,
    bigglasses: () => `<g fill="#ffffff22" stroke="#7c5a2a" stroke-width="1.2"><circle cx="15.6" cy="19.8" r="4.2"/><circle cx="24.4" cy="19.8" r="4.2"/></g><path d="M19.8 19.6h.4" stroke="#7c5a2a" stroke-width="1.2"/>`,
    shades: () => `<path d="M11.2 18.2h17.6" stroke="#111" stroke-width="1.2"/><rect x="11.6" y="17.6" width="7.4" height="4.6" rx="2" fill="#111"/><rect x="21" y="17.6" width="7.4" height="4.6" rx="2" fill="#111"/><path d="M13 19l2-1M22.4 19l2-1" stroke="#fff" stroke-width=".8" opacity=".8"/>`,
    catEye: () => `<path d="M11.2 18.4q4-1.6 7.8.2l-.6 3.2q-3.4 1-6.4-.6zM28.8 18.4q-4-1.6-7.8.2l.6 3.2q3.4 1 6.4-.6z" fill="#2b2d42"/><path d="M19 18.8h2" stroke="#2b2d42" stroke-width="1"/><path d="M12.6 19.2l1.6-.6" stroke="#ff8fd8" stroke-width=".8"/>`,
    phones: () => `<path d="M8.6 19q0-11.6 11.4-11.6T31.4 19" stroke="#2b2d42" stroke-width="1.8" fill="none"/><rect x="6.4" y="17" width="4" height="6.4" rx="2" fill="#ef476f"/><rect x="29.6" y="17" width="4" height="6.4" rx="2" fill="#ef476f"/>`,
    lanyard: () => `<path d="M15.4 31.2l4.6 6.4 4.6-6.4" stroke="#3a86ff" stroke-width="1" fill="none"/><rect x="18" y="37" width="4" height="3.6" rx=".6" fill="#fff" stroke="#3a86ff" stroke-width=".6"/>`,
    mask: () => `<path d="M13.6 21.6q6.4 2.2 12.8 0v3.4q-6.4 3.2-12.8 0z" fill="#e9f0f7" stroke="#c4cfdb" stroke-width=".6"/>`,
    earring: () => `<circle cx="9.4" cy="23.4" r="1" fill="#ffd166"/><circle cx="30.6" cy="23.4" r="1" fill="#ffd166"/>`,
    mole: () => `<circle cx="26.6" cy="23.8" r=".55" fill="#5a3b2e"/>`,
    stubble: () => `<path d="M14.2 25.4q5.8 4.6 11.6 0" stroke="#5a4636" stroke-width="1.6" fill="none" opacity=".12"/>`,
    mustache: () => `<path d="M17.2 23.4q1.6-1.4 2.8-.2 1.2-1.2 2.8.2-1.4 1-2.8.2-1.4.8-2.8-.2z" fill="#e8e8e8" stroke="#bdbdbd" stroke-width=".4"/>`,
  };
  const SKIN = ['#ffe0c7', '#f9d1b0', '#eab58f', '#c98c62', '#8d5a3b', '#f6d7c3'];
  function person(o) {
    const sk = o.skin || SKIN[0]; const hc = o.hc || '#3b2a20';
    let s = '';
    if (o.back) s += HAIR_BACK[o.back](hc);
    s += `<rect x="17.2" y="26.4" width="5.6" height="5.4" rx="2" fill="${dk(sk, .9)}"/>`;
    s += TOP[o.top || 'tee'](o.tc || '#3a86ff');
    if ((o.gear || []).includes('lanyard')) s += GEAR.lanyard();
    if (o.head === 'hood') s += HEADWEAR.hood();
    else s += `<circle cx="9.5" cy="20.4" r="2.2" fill="${sk}"/><circle cx="30.5" cy="20.4" r="2.2" fill="${sk}"/><ellipse cx="20" cy="18.8" rx="10.6" ry="10.1" fill="${sk}"/>`;
    s += (EYES[o.eyes || 'open'])();
    s += blush(13.4, 26.6, 23, 1.7);
    if ((o.gear || []).includes('mask')) s += GEAR.mask(); else s += (MOUTH[o.mouth || 'smile'])();
    if (o.head !== 'hood' && o.hair) s += HAIR_FRONT[o.hair](hc);
    for (const g of (o.gear || [])) if (g !== 'lanyard' && g !== 'mask') s += GEAR[g]();
    if (o.head && o.head !== 'hood') s += HEADWEAR[o.head](o.hatc || '#2b2d42');
    return s;
  }

  const CHARS = [
    { name: 'Intern Ivy', line: 'Started on Monday. Already knows too much.', bg: '#ffd6e8', p: { hair: 'fringe', back: 'pony', hc: '#5b3a29', top: 'hoodie', tc: '#ff8fab', gear: ['lanyard'], mouth: 'grin' } },
    { name: 'Kopi Ken', line: 'Runs on kopi and stack traces.', bg: '#e8c9a8', p: { hair: 'short', hc: '#2b2b2b', skin: SKIN[1], top: 'tee', tc: '#2a9d8f', gear: ['glasses', 'stubble'] } },
    { name: 'Solder Sam', line: 'Fixes everything except trust issues.', bg: '#a0c4ff', p: { hair: 'buzz', hc: '#2b2b2b', skin: SKIN[3], top: 'tee', tc: '#457b9d', head: 'hardhat', mouth: 'grin' } },
    { name: 'Cleanroom Cleo', line: 'Only her eyes show. Suspicious.', bg: '#bde0fe', p: { head: 'hood', top: 'bunny', gear: ['mask'], eyes: 'lash' } },
    { name: 'Glam Gigi', line: 'Head of Sales. Sunglasses indoors, always.', bg: '#ffc8dd', p: { back: 'waves', hair: 'side', hc: '#d4a017', skin: SKIN[0], top: 'blazer', tc: '#e63973', gear: ['catEye', 'earring'], mouth: 'smirk' } },
    { name: 'Debug Dan', line: 'Breaks it, fixes it, takes the credit.', bg: '#ffd166', p: { hair: 'spiky', hc: '#7b4b2a', skin: SKIN[1], top: 'tie', tc: '#3a86ff', mouth: 'o' } },
    { name: 'HR Hana', line: 'Has a file on everyone.', bg: '#cdb4db', p: { back: 'bob', hair: 'fringe', hc: '#1f1b2e', skin: SKIN[0], top: 'blazer', tc: '#6c4ab6', gear: ['glasses'], mouth: 'smirk' } },
    { name: 'Smooth Sid', line: 'Promised a client a chip that does not exist.', bg: '#b9fbc0', p: { hair: 'slick', hc: '#1b1b1b', skin: SKIN[2], top: 'blazerTie', tc: '#264653', mouth: 'grin', eyes: 'wink' } },
    { name: 'Auntie Mei', line: 'Runs the canteen. Hears every secret at lunch.', bg: '#ffe5b4', p: { hair: 'bun', hc: '#4a4a4a', skin: SKIN[1], top: 'apron', tc: '#e76f51', eyes: 'happy', mouth: 'grin' } },
    { name: 'Gantry Gary', line: 'Guards the door. Naps at the door.', bg: '#90e0ef', p: { hair: 'short', hc: '#2b2b2b', skin: SKIN[4], top: 'uniform', tc: '#1d3557', head: 'cap', hatc: '#1d3557', mouth: 'smile' } },
    { name: 'Lumi Lim', line: 'Full of bright ideas. Some of them legal.', bg: '#fff3b0', p: { hair: 'curly', hc: '#3d2b1f', skin: SKIN[2], top: 'lab', tc: '#ffd166', gear: ['phones'], mouth: 'grin' } },
    { name: 'Rocket Rina', line: 'Ships on Fridays. Brave or reckless?', bg: '#d8f3a6', p: { back: 'long', hair: 'side', hc: '#a0522d', skin: SKIN[5], top: 'zip', tc: '#7b2cbf', gear: ['earring'], eyes: 'lash' } },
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
  const avatar = (i) => { const c = CHARS[((i % CHARS.length) + CHARS.length) % CHARS.length];
    return svg(`<circle cx="20" cy="20" r="19.5" fill="${c.bg}"/>${c.img ? `<image href="${c.img}" x="0.5" y="0.5" width="39" height="39" preserveAspectRatio="xMidYMid slice" clip-path="url(#avc)"/>` : `<g clip-path="url(#avc)">${person(c.p)}</g>`}`); };

  // Big role portraits (80x80): the same chibi people at double size, with props
  const big = (bg, p, extra = '') => `<circle cx="40" cy="40" r="39" fill="${bg}"/><g clip-path="url(#pcc)"><g transform="translate(0 2) scale(2)">${person(p)}</g>${extra}</g>`;
  const R = {
    eng: big('#bde0fe', { hair: 'short', hc: '#4a3426', skin: SKIN[1], top: 'lab', tc: '#3a86ff', head: 'goggles', mouth: 'grin' },
      `<g transform="rotate(-12 64 64)"><rect x="56" y="54" width="16" height="20" rx="2" fill="#c8a165"/><rect x="58.5" y="57" width="11" height="15" fill="#fff"/><path d="M60.5 61h7M60.5 64.5h7M60.5 68h5" stroke="#9aa9b8" stroke-width="1.2"/><rect x="61" y="52" width="6" height="4" rx="1" fill="#8a96a3"/></g>`),
    mole: big('#ffadad', { hair: 'short', hc: '#2b2b2b', skin: SKIN[2], top: 'hoodie', tc: '#2b2d42', head: 'beanie', hatc: '#3d405b', gear: ['shades'], mouth: 'smirk' },
      `<g transform="rotate(-20 62 64)"><rect x="56" y="58" width="12" height="17" rx="2.5" fill="#ffd166" stroke="#b8862f" stroke-width="1.3"/><rect x="59" y="54" width="6" height="5" fill="#adb5bd"/><path d="M60 63h4M60 66h4" stroke="#b8862f" stroke-width="1.2"/></g><ellipse cx="60" cy="74" rx="5.5" ry="4.2" fill="${SKIN[2]}"/>`),
    fixer: big('#cdb4db', { back: 'waves', hair: 'side', hc: '#6b1d2f', skin: SKIN[0], top: 'trench', tc: '#c8a165', head: 'fedora', eyes: 'wink', mouth: 'smirk', gear: ['earring'] },
      `<g transform="translate(58 56)"><rect x="0" y="0" width="14" height="10" rx="2" fill="#2b2d42"/><path d="M4 0v-2.4h6V0" stroke="#2b2d42" stroke-width="1.6" fill="none"/><rect x="5.6" y="3.6" width="2.8" height="2.4" rx=".6" fill="#ffd166"/></g>`),
    congress: big('#c7e8d5', { hair: 'white', hc: '#f1f1f1', skin: SKIN[1], top: 'bowtie', tc: '#1d3557', gear: ['bigglasses', 'mustache'], mouth: 'o' },
      `<rect x="6" y="64" width="68" height="16" rx="3" fill="#8d5a3b"/><rect x="6" y="64" width="68" height="4.5" rx="2" fill="#a86f4b"/><rect x="26" y="68.6" width="28" height="7" rx="1.2" fill="#e9d6b8"/><text x="40" y="73.8" font-size="4.6" text-anchor="middle" fill="#5a3b26" font-family="sans-serif" font-weight="700">SEN. HOOT</text><g transform="rotate(-30 64 56)"><rect x="56" y="51" width="15" height="8" rx="2" fill="#6b3f26"/><rect x="62" y="58" width="3" height="11" rx="1.5" fill="#6b3f26"/></g>`),
    ceo: big('#ffe8a3', { hair: 'side', hc: '#4a3426', skin: SKIN[1], top: 'zip', tc: '#2a9d8f', gear: ['glasses'], mouth: 'smile' },
      `<rect x="55" y="60" width="12" height="13" rx="2.5" fill="#fff" stroke="#888"/><path d="M67 63h2.5a3 3 0 0 1 0 6H67" stroke="#888" stroke-width="1.5" fill="none"/><text x="61" y="69" font-size="5" text-anchor="middle" fill="#e76f51" font-family="sans-serif" font-weight="700">#1</text>`),
  };
  const DEFS = `<svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none" aria-hidden="true"><defs><linearGradient id="wv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9ad5"/><stop offset=".35" stop-color="#9ad7ff"/><stop offset=".7" stop-color="#b9ffb0"/><stop offset="1" stop-color="#ffe59a"/></linearGradient><clipPath id="avc" clipPathUnits="userSpaceOnUse"><circle cx="20" cy="20" r="19.5"/></clipPath><clipPath id="pcc" clipPathUnits="userSpaceOnUse"><circle cx="40" cy="40" r="39"/></clipPath></defs></svg>`;
  const role = (k) => svg(R[k], '0 0 80 80', 'portrait');

  // files and track icons
  const file = (kind) => kind === 'C'
    ? svg(`<path d="M8 3h17l7 7v27H8z" fill="#eafff3" stroke="#1f9d61" stroke-width="1.6"/><path d="M25 3v7h7" fill="#c9f5dc" stroke="#1f9d61" stroke-width="1.6"/><path d="M13 22l5 5 9-10" stroke="#1f9d61" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)
    : svg(`<path d="M8 3h17l7 7v27H8z" fill="#fff0f0" stroke="#d62839" stroke-width="1.6"/><path d="M25 3v7h7" fill="#ffd1d6" stroke="#d62839" stroke-width="1.6"/><path d="M20 13c4 6 6 8.5 6 11.5a6 6 0 0 1-12 0c0-3 2-5.5 6-11.5z" fill="#d62839"/><circle cx="17.8" cy="25.5" r="1.5" fill="#fff" opacity=".8"/>`);
  const back = () => svg(`<rect x="6" y="3" width="28" height="34" rx="3" fill="#2f3b48" stroke="#8aa0b6" stroke-width="1.4"/><path d="M12 12h16M12 17h16M12 22h10" stroke="#8aa0b6" stroke-width="2" stroke-linecap="round"/><circle cx="27" cy="29" r="3.5" fill="#ffd166"/>`);
  const ship = () => svg(`<rect x="3" y="17" width="34" height="13" rx="2" fill="#ef476f"/><path d="M9 17v13M15 17v13M21 17v13M27 17v13" stroke="#c22f55" stroke-width="1.4"/><path d="M2 31h36l-4 6H6z" fill="#264653"/>`);
  const rocket = () => svg(`<path d="M20 3q9 7 8 20l-8 5-8-5q-1-13 8-20z" fill="#fff" stroke="#1f9d61" stroke-width="1.5"/><circle cx="20" cy="15" r="3.5" fill="#7fd3ff" stroke="#1f9d61" stroke-width="1.3"/><path d="M12 23l-5 6 6-1M28 23l5 6-6-1" fill="#1f9d61"/><path d="M17 29q3 9 3 9t3-9" fill="#ffb703"/>`);
  const mystery = () => svg(`<circle cx="20" cy="20" r="19.5" fill="#ffffff22"/><text x="20" y="27.5" text-anchor="middle" font-size="21" font-weight="800" fill="#ffffffcc" font-family="system-ui,sans-serif">?</text>`);
  // deal n different characters at random
  const deal = (n) => { const a = CHARS.map((_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
  return { mystery, deal, CHARS, BASE, setCast, setOne, castOf, isEdited, DEFS, avatar, role, file, back, ship, rocket, svg };
})();
