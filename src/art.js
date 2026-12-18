/* Mole in the Fab art: small inline SVG chibi drawings. All original. */
var Art = (() => {
  const svg = (inner, vb = '0 0 40 40', cls = '') => `<svg viewBox="${vb}" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${inner}</svg>`;
  // big shiny chibi eyes, blush and a small smile
  const eye = (x, y, r = 2.6) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.15}" fill="#1b1b24"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.45}" r="${r * 0.42}" fill="#fff"/><circle cx="${x - r * 0.35}" cy="${y + r * 0.4}" r="${r * 0.18}" fill="#fff"/>`;
  const eyes = (x1, x2, y, r = 2.6) => [x1, x2].map((x) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.15}" fill="#1b1b24"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.45}" r="${r * 0.42}" fill="#fff"/><circle cx="${x - r * 0.35}" cy="${y + r * 0.4}" r="${r * 0.18}" fill="#fff"/>`).join('');
  const blush = (x1, x2, y, r = 2.4) => `<ellipse cx="${x1}" cy="${y}" rx="${r}" ry="${r * 0.6}" fill="#ff8fa3" opacity=".75"/><ellipse cx="${x2}" cy="${y}" rx="${r}" ry="${r * 0.6}" fill="#ff8fa3" opacity=".75"/>`;
  const smile = (x, y, w = 3) => `<path d="M${x - w} ${y}q${w} ${w * 0.9} ${w * 2} 0" stroke="#1b1b24" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
  const face = (cx, cy, gap = 5.5, r = 2.6) => eyes(cx - gap, cx + gap, cy, r) + blush(cx - gap - 2.8, cx + gap + 2.8, cy + 4, 2.3) + smile(cx - 1.5, cy + 4.2, 1.5);

  const CHARS = [
    { name: 'Wafer Wally', line: 'Shiny on the outside, nervous on the inside.', bg: '#7fd3ff',
      g: `<circle cx="20" cy="22" r="14" fill="#d9e3ee"/><circle cx="20" cy="22" r="14" fill="url(#wv)" opacity=".7"/><circle cx="20" cy="22" r="14" fill="none" stroke="#9fb0c4" stroke-width="1.2"/><path d="M14 9l12 0" stroke="#9fb0c4" stroke-width="1.5"/>${face(20, 21)}` },
    { name: 'Bitsy Bot', line: 'Beeps when it lies. Beeps a lot.', bg: '#ffd166',
      g: `<path d="M20 5v5" stroke="#5a6b7c" stroke-width="2"/><circle cx="20" cy="5" r="2.4" fill="#ff5d73"/><rect x="8" y="10" width="24" height="21" rx="7" fill="#e8eef5" stroke="#5a6b7c" stroke-width="1.2"/><rect x="11" y="14" width="18" height="11" rx="5" fill="#26344a"/>${eyes(16, 24, 19.5, 2.2).replace(/#1b1b24/g, '#7ff3e0')}${blush(10.5, 29.5, 27, 2)}<rect x="15" y="32" width="10" height="4" rx="2" fill="#5a6b7c"/>` },
    { name: 'Chippy', line: 'A tiny chip with big dreams.', bg: '#9be7a8',
      g: `${[13, 18, 23, 28].map((y) => `<path d="M5 ${y - 1}h4M31 ${y - 1}h4" stroke="#b8862f" stroke-width="2.2" stroke-linecap="round"/>`).join('')}<rect x="8" y="8" width="24" height="25" rx="5" fill="#2f3b48"/><rect x="11" y="11" width="18" height="19" rx="3" fill="#e6fff0"/>${face(20, 20, 4.6, 2.4)}<circle cx="14" cy="13.5" r="1" fill="#ffd166"/>` },
    { name: 'Byte Bunny', line: 'Hops between departments.', bg: '#ffb3c7',
      g: `<ellipse cx="14" cy="9" rx="3.6" ry="8" fill="#fff" stroke="#e3c7d1"/><ellipse cx="26" cy="9" rx="3.6" ry="8" fill="#fff" stroke="#e3c7d1"/><ellipse cx="14" cy="10" rx="1.6" ry="5" fill="#ffc6d6"/><ellipse cx="26" cy="10" rx="1.6" ry="5" fill="#ffc6d6"/><ellipse cx="20" cy="24" rx="13" ry="11.5" fill="#fff" stroke="#e3c7d1"/>${face(20, 23)}<path d="M19 26.5l1 .8 1-.8" fill="#ff8fa3"/>` },
    { name: 'Kopi Koder', line: 'Runs on kopi and stack traces.', bg: '#e8b98a',
      g: `<path d="M15 10q-2-3 0-6M21 10q-2-3 0-6M27 10q-2-3 0-6" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".9"/><path d="M8 12h24l-2.5 19a4 4 0 0 1-4 3.5h-11a4 4 0 0 1-4-3.5z" fill="#fff" stroke="#8a5a34" stroke-width="1.2"/><path d="M32 16h2.5a4 4 0 0 1 0 8H31" stroke="#8a5a34" stroke-width="2" fill="none"/><rect x="8.5" y="12.5" width="23" height="4" fill="#9b6a3d"/>${face(20, 23, 5, 2.3)}` },
    { name: 'Solder Sam', line: 'Fixes everything except trust issues.', bg: '#a0c4ff',
      g: `<ellipse cx="20" cy="23" rx="13" ry="12.5" fill="#2b2d42"/><ellipse cx="20" cy="26" rx="8.5" ry="8.5" fill="#fff"/><rect x="9" y="11" width="22" height="6" rx="3" fill="#ffb703"/><circle cx="15" cy="14" r="3.6" fill="#bde0fe" stroke="#ffb703" stroke-width="1.4"/><circle cx="25" cy="14" r="3.6" fill="#bde0fe" stroke="#ffb703" stroke-width="1.4"/>${eyes(16, 24, 22, 2.2)}${blush(12.5, 27.5, 26, 2)}<path d="M18 25.5l2 2 2-2z" fill="#fb8500"/>` },
    { name: 'Cable Cat', line: 'Unplugs things on purpose.', bg: '#cdb4db',
      g: `<path d="M9 17L10 5l8 7zM31 17L30 5l-8 7z" fill="#f4a261"/><path d="M11.5 13L12 8l3.5 3zM28.5 13L28 8l-3.5 3z" fill="#ffd6c2"/><ellipse cx="20" cy="22" rx="13" ry="11" fill="#f4a261"/><path d="M5 33q6-6 12-1t13-2" stroke="#3a86ff" stroke-width="2.4" fill="none" stroke-linecap="round"/>${face(20, 21)}<path d="M8 22l-5-1M8 24l-5 1M32 22l5-1M32 24l5 1" stroke="#7a4b2a" stroke-width=".9"/>` },
    { name: 'Pixel Panda', line: 'Sees everything in 8 bits.', bg: '#b9fbc0',
      g: `<circle cx="10" cy="11" r="4.5" fill="#222"/><circle cx="30" cy="11" r="4.5" fill="#222"/><ellipse cx="20" cy="22" rx="13.5" ry="12" fill="#fff" stroke="#ddd"/><ellipse cx="14.5" cy="21" rx="3.8" ry="4.4" fill="#222" transform="rotate(-20 14.5 21)"/><ellipse cx="25.5" cy="21" rx="3.8" ry="4.4" fill="#222" transform="rotate(20 25.5 21)"/><circle cx="15" cy="20.5" r="1.6" fill="#fff"/><circle cx="25" cy="20.5" r="1.6" fill="#fff"/>${blush(11, 29, 26.5, 2)}<ellipse cx="20" cy="25" rx="1.6" ry="1.1" fill="#222"/>${smile(18.5, 26.5, 1.5)}` },
    { name: 'Lumi Bulb', line: 'Full of bright ideas. Some legal.', bg: '#fff3b0',
      g: `<path d="M20 4a12 12 0 0 1 7.5 21.3V29h-15v-3.7A12 12 0 0 1 20 4z" fill="#ffe066" stroke="#e0a800" stroke-width="1.2"/><rect x="13" y="29" width="14" height="6" rx="2" fill="#adb5bd"/><path d="M13 31.5h14" stroke="#868e96"/>${face(20, 16, 4.6, 2.3)}` },
    { name: 'Bao Bun', line: 'Soft, fluffy, keeps secrets inside.', bg: '#ffc8a2',
      g: `<path d="M6 26q0-17 14-17t14 17q0 7-14 7T6 26z" fill="#fff8ef" stroke="#e6d3bd" stroke-width="1.2"/><path d="M17 10q3 3 6 0M15 12q2 3 3 0M22 12q1 3 3 0" stroke="#e6d3bd" stroke-width="1" fill="none"/>${face(20, 23)}` },
    { name: 'Otter Ops', line: 'Holds hands so nobody drifts off.', bg: '#90e0ef',
      g: `<circle cx="10" cy="13" r="4" fill="#8d5b3c"/><circle cx="30" cy="13" r="4" fill="#8d5b3c"/><ellipse cx="20" cy="22" rx="13" ry="11.5" fill="#8d5b3c"/><ellipse cx="20" cy="26" rx="8.5" ry="6.5" fill="#f1dcc0"/>${eyes(14.5, 25.5, 19.5, 2.3)}${blush(11, 29, 24, 2)}<ellipse cx="20" cy="23.6" rx="2" ry="1.3" fill="#3a2418"/>${smile(18.5, 25.5, 1.5)}<path d="M6 17q0-11 14-11t14 11" stroke="#222" stroke-width="1.6" fill="none"/><rect x="4" y="15" width="4" height="6" rx="1.5" fill="#222"/><path d="M6 21q1 5 6 6" stroke="#222" stroke-width="1.2" fill="none"/><circle cx="12.5" cy="27" r="1.3" fill="#222"/>` },
    { name: 'Durian Dev', line: 'Prickly code review, sweet heart.', bg: '#d8f3a6',
      g: `<ellipse cx="20" cy="22" rx="14" ry="13" fill="#9bbf3b"/><g fill="#c7e07a">${[...Array(12)].map((_, k) => { const a = k * Math.PI / 6, x = 20 + Math.cos(a) * 12, y = 22 + Math.sin(a) * 11; return `<path d="M${(x - 2.4).toFixed(1)} ${(y + 1.6).toFixed(1)}L${x.toFixed(1)} ${(y - 3.4).toFixed(1)}L${(x + 2.4).toFixed(1)} ${(y + 1.6).toFixed(1)}Z"/>`; }).join('')}</g><ellipse cx="20" cy="23" rx="9" ry="8" fill="#fff1a8"/>${face(20, 22, 4.5, 2.2)}` },
  ];
  const DEFS = `<svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none" aria-hidden="true"><defs><linearGradient id="wv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9ad5"/><stop offset=".35" stop-color="#9ad7ff"/><stop offset=".7" stop-color="#b9ffb0"/><stop offset="1" stop-color="#ffe59a"/></linearGradient></defs></svg>`;
  const avatar = (i) => { const c = CHARS[((i % CHARS.length) + CHARS.length) % CHARS.length]; return svg(`<circle cx="20" cy="20" r="19.5" fill="${c.bg}"/>${c.g}`); };

  // Big role portraits (80x80)
  const R = {
    eng: `<circle cx="40" cy="40" r="39" fill="#bde0fe"/>
      <path d="M14 78q0-22 26-22t26 22z" fill="#fff" stroke="#c6d4e2" stroke-width="1.5"/>
      <path d="M33 58l7 8 7-8" fill="#e8f1fa"/><rect x="34" y="62" width="12" height="9" rx="2" fill="#2f3b48"/><rect x="36.5" y="64.5" width="7" height="4" rx="1" fill="#7ff3e0"/>
      <ellipse cx="40" cy="36" rx="24" ry="23" fill="#fff" stroke="#c6d4e2" stroke-width="1.5"/>
      <ellipse cx="40" cy="39" rx="17" ry="15" fill="#ffe0c7"/>
      <rect x="20" y="17" width="40" height="9" rx="4.5" fill="#3a86ff"/><circle cx="31" cy="21.5" r="5.5" fill="#dff1ff" stroke="#1f5fbf" stroke-width="1.6"/><circle cx="49" cy="21.5" r="5.5" fill="#dff1ff" stroke="#1f5fbf" stroke-width="1.6"/>
      ${eyes(33, 47, 39, 3.3)}${blush(28, 52, 45, 3)}${smile(38, 46, 2)}`,
    mole: `<circle cx="40" cy="40" r="39" fill="#ffadad"/>
      <ellipse cx="40" cy="50" rx="27" ry="25" fill="#6b4a3a"/><ellipse cx="40" cy="56" rx="17" ry="15" fill="#c9a28a"/>
      <circle cx="16" cy="32" r="6" fill="#6b4a3a"/><circle cx="64" cy="32" r="6" fill="#6b4a3a"/><circle cx="16" cy="32" r="3" fill="#ffb4b4"/><circle cx="64" cy="32" r="3" fill="#ffb4b4"/>
      <path d="M22 37h36" stroke="#111" stroke-width="2.4"/><rect x="23" y="35" width="15" height="9" rx="4" fill="#111"/><rect x="42" y="35" width="15" height="9" rx="4" fill="#111"/><path d="M26 37l4 0" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/><path d="M45 37l4 0" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
      <ellipse cx="40" cy="50" rx="5" ry="3.6" fill="#ff7b9c"/>${blush(27, 53, 51, 3)}<path d="M36 55q4 3 8 0" stroke="#3a2418" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      <g transform="rotate(-20 62 64)"><rect x="56" y="58" width="12" height="17" rx="2.5" fill="#ffd166" stroke="#b8862f" stroke-width="1.3"/><rect x="59" y="54" width="6" height="5" fill="#adb5bd"/></g>
      <ellipse cx="22" cy="68" rx="6" ry="4.5" fill="#c9a28a"/>`,
    fixer: `<circle cx="40" cy="40" r="39" fill="#cdb4db"/>
      <path d="M12 78q2-20 28-22t28 22z" fill="#c8a165"/><path d="M28 57l12 14 12-14" fill="#a68148"/><path d="M40 60v18" stroke="#8a6935" stroke-width="2"/>
      <path d="M19 35L21 15l13 10zM61 35L59 15 46 25z" fill="#5c5f66"/><path d="M22.5 30L23.5 20l6 5zM57.5 30L56.5 20l-6 5z" fill="#ffb4c6"/>
      <ellipse cx="40" cy="42" rx="22" ry="19" fill="#5c5f66"/><ellipse cx="40" cy="49" rx="11" ry="8" fill="#e9ecef"/>
      <path d="M14 22h52l-3 5H17z" fill="#2b2d42"/><path d="M22 22q2-14 18-14t18 14z" fill="#2b2d42"/><rect x="22" y="17" width="36" height="4" fill="#ef476f"/>
      ${eye(32, 39, 3.1)}<path d="M45 39q3-3 6 0" stroke="#1b1b24" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      ${blush(27, 53, 46, 3)}<path d="M38 47l2 1.6 2-1.6z" fill="#ff7b9c"/><path d="M37 51q3 2.5 6 0" stroke="#1b1b24" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <path d="M22 48l-8-2M22 51l-8 1M58 48l8-2M58 51l8 1" stroke="#e9ecef" stroke-width="1"/>`,
    congress: `<circle cx="40" cy="40" r="39" fill="#c7e8d5"/>
      <rect x="10" y="62" width="60" height="18" rx="4" fill="#8d5a3b"/><rect x="10" y="62" width="60" height="5" rx="2" fill="#a86f4b"/>
      <ellipse cx="40" cy="44" rx="21" ry="20" fill="#9c7a5b"/><ellipse cx="40" cy="50" rx="12" ry="11" fill="#e9d6b8"/>
      <path d="M21 30l-3-10 10 6zM59 30l3-10-10 6z" fill="#7d5e44"/>
      <circle cx="32" cy="38" r="8" fill="#fff"/><circle cx="48" cy="38" r="8" fill="#fff"/>
      <circle cx="33" cy="39" r="4.2" fill="#2b2b2b"/><circle cx="47" cy="39" r="4.2" fill="#2b2b2b"/><circle cx="34.5" cy="37.5" r="1.5" fill="#fff"/><circle cx="48.5" cy="37.5" r="1.5" fill="#fff"/>
      <path d="M38 45l2 4 2-4z" fill="#f4a261"/><ellipse cx="26" cy="47" rx="3" ry="2" fill="#ff8fab" opacity=".6"/><ellipse cx="54" cy="47" rx="3" ry="2" fill="#ff8fab" opacity=".6"/>
      <path d="M36 58l4 6 4-6z" fill="#e63946"/><rect x="38.6" y="57" width="2.8" height="3" fill="#457b9d"/>
      <g transform="rotate(-30 62 56)"><rect x="54" y="52" width="14" height="8" rx="2" fill="#6b3f26"/><rect x="60" y="59" width="3" height="12" rx="1.5" fill="#6b3f26"/></g>`,
    ceo: `<circle cx="40" cy="40" r="39" fill="#ffe8a3"/>
      <path d="M13 78q2-22 27-22t27 22z" fill="#2a9d8f"/><path d="M30 57q10 9 20 0" fill="none" stroke="#21867a" stroke-width="3"/><path d="M35 62v10M45 62v10" stroke="#e9f5f3" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="40" cy="38" rx="20" ry="19" fill="#ffd8b5"/><path d="M20 34q0-18 20-18t20 18q-6-8-20-8t-20 8z" fill="#4a3426"/>
      <circle cx="32" cy="39" r="6.5" fill="none" stroke="#333" stroke-width="1.8"/><circle cx="48" cy="39" r="6.5" fill="none" stroke="#333" stroke-width="1.8"/><path d="M38.5 39h3" stroke="#333" stroke-width="1.8"/>
      ${eyes(32, 48, 39, 2.6)}${blush(27, 53, 47, 3)}<path d="M36 49q4 2.6 8 0" stroke="#1b1b24" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      <path d="M33 31.5q-3-2-6 0M47 31.5q3-2 6 0" stroke="#4a3426" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <rect x="55" y="60" width="12" height="13" rx="2.5" fill="#fff" stroke="#888"/><path d="M67 63h2.5a3 3 0 0 1 0 6H67" stroke="#888" stroke-width="1.5" fill="none"/><text x="61" y="69" font-size="5" text-anchor="middle" font-family="sans-serif" font-weight="800" fill="#ef476f">#1</text>`,
  };
  const role = (k) => svg(R[k], '0 0 80 80', 'portrait');

  // files and track icons
  const file = (kind) => kind === 'C'
    ? svg(`<path d="M8 3h17l7 7v27H8z" fill="#eafff3" stroke="#1f9d61" stroke-width="1.6"/><path d="M25 3v7h7" fill="#c9f5dc" stroke="#1f9d61" stroke-width="1.6"/><path d="M13 22l5 5 9-10" stroke="#1f9d61" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)
    : svg(`<path d="M8 3h17l7 7v27H8z" fill="#fff0f0" stroke="#d62839" stroke-width="1.6"/><path d="M25 3v7h7" fill="#ffd1d6" stroke="#d62839" stroke-width="1.6"/><path d="M20 13c4 6 6 8.5 6 11.5a6 6 0 0 1-12 0c0-3 2-5.5 6-11.5z" fill="#d62839"/><circle cx="17.8" cy="25.5" r="1.5" fill="#fff" opacity=".8"/>`);
  const back = () => svg(`<rect x="6" y="3" width="28" height="34" rx="3" fill="#2f3b48" stroke="#8aa0b6" stroke-width="1.4"/><path d="M12 12h16M12 17h16M12 22h10" stroke="#8aa0b6" stroke-width="2" stroke-linecap="round"/><circle cx="27" cy="29" r="3.5" fill="#ffd166"/>`);
  const ship = () => svg(`<rect x="3" y="17" width="34" height="13" rx="2" fill="#ef476f"/><path d="M9 17v13M15 17v13M21 17v13M27 17v13" stroke="#c22f55" stroke-width="1.4"/><path d="M2 31h36l-4 6H6z" fill="#264653"/>`);
  const rocket = () => svg(`<path d="M20 3q9 7 8 20l-8 5-8-5q-1-13 8-20z" fill="#fff" stroke="#1f9d61" stroke-width="1.5"/><circle cx="20" cy="15" r="3.5" fill="#7fd3ff" stroke="#1f9d61" stroke-width="1.3"/><path d="M12 23l-5 6 6-1M28 23l5 6-6-1" fill="#1f9d61"/><path d="M17 29q3 9 3 9t3-9" fill="#ffb703"/>`);
  return { CHARS, DEFS, avatar, role, file, back, ship, rocket, svg };
})();
