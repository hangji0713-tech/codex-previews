// Procedural intercom portraits. Oddities (fingers, feet, shadow, dryness,
// badges) are drawn large enough to read on a phone.

let seq = 0;

const HAIR = {
  bob: "#3a2c28",
  short: "#241e1c",
  bun: "#6a5c50",
  bowl: "#1a1a1a",
};

function xml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;",
  }[ch]));
}

function metrics(age) {
  if (age === "child") {
    return { headX: 200, headY: 126, headR: 40, shoulder: 162, hem: 198, foot: 268, half: 34 };
  }
  if (age === "elder") {
    return { headX: 200, headY: 116, headR: 33, shoulder: 146, hem: 206, foot: 268, half: 46 };
  }
  return { headX: 200, headY: 108, headR: 34, shoulder: 140, hem: 210, foot: 268, half: 44 };
}

function torsoPath(m, flare) {
  const x = m.headX;
  const top = m.half;
  const bot = m.half + flare;
  return `M ${x - top} ${m.shoulder} L ${x - bot} ${m.hem} L ${x + bot} ${m.hem} L ${x + top} ${m.shoulder} Z`;
}

function coatMarkup(p, m, id) {
  const flare = p.coat === "dress" ? 30 : p.coat === "raincoat" ? 22 : 16;
  const path = torsoPath(m, flare);
  const ink = "#14201a";
  let extra = "";
  if (p.coat === "cardigan") {
    const span = m.hem - m.shoulder;
    extra = `
      <path d="M ${m.headX} ${m.shoulder + 2} L ${m.headX - 18} ${m.shoulder + span * 0.42} L ${m.headX} ${m.shoulder + span * 0.32} L ${m.headX + 18} ${m.shoulder + span * 0.42} Z" fill="${p.shirtColor}"/>
      <circle cx="${m.headX}" cy="${m.shoulder + span * 0.55}" r="3.2" fill="${p.shirtColor}" stroke="${ink}"/>
      <circle cx="${m.headX}" cy="${m.shoulder + span * 0.72}" r="3.2" fill="${p.shirtColor}" stroke="${ink}"/>
      <circle cx="${m.headX}" cy="${m.shoulder + span * 0.88}" r="3.2" fill="${p.shirtColor}" stroke="${ink}"/>
    `;
  } else if (p.coat === "work") {
    extra = `
      <g clip-path="url(#${id}-body)">
        <rect x="120" y="${m.shoulder + 24}" width="160" height="9" fill="#f4f0e4"/>
        <rect x="120" y="${m.shoulder + 44}" width="160" height="9" fill="#f4f0e4"/>
      </g>
    `;
  } else if (p.coat === "suit") {
    extra = `
      <path d="M ${m.headX} ${m.shoulder + 4} L ${m.headX - 14} ${m.shoulder + 28} L ${m.headX + 14} ${m.shoulder + 28} Z" fill="${p.shirtColor}"/>
      <path d="M ${m.headX - 5} ${m.shoulder + 20} L ${m.headX} ${m.hem - 8} L ${m.headX + 5} ${m.shoulder + 20} Z" fill="#6e2430"/>
    `;
  } else if (p.coat === "uniform") {
    extra = `
      <path d="M ${m.headX - 16} ${m.shoulder + 2} L ${m.headX} ${m.shoulder + 22} L ${m.headX + 16} ${m.shoulder + 2} Z" fill="${p.shirtColor}"/>
    `;
  } else if (p.coat === "coat" || p.coat === "delivery" || p.coat === "dress") {
    extra = `
      <path d="M ${m.headX} ${m.shoulder + 2} L ${m.headX - 16} ${m.shoulder + 26} L ${m.headX + 16} ${m.shoulder + 26} Z" fill="${p.shirtColor}" opacity="0.95"/>
    `;
  } else if (p.coat === "raincoat") {
    extra = `
      <path d="M ${m.headX - 6} ${m.shoulder + 8} L ${m.headX - 2} ${m.hem - 6}" stroke="#f7f1cf" stroke-width="4" stroke-linecap="round" opacity="0.7"/>
    `;
  }
  const wetPatch = p.wet
    ? `<g clip-path="url(#${id}-body)"><ellipse cx="${m.headX}" cy="${m.shoulder + 18}" rx="${m.half + 10}" ry="16" fill="#06140e" opacity="0.32"/></g>`
    : "";
  return `
    <clipPath id="${id}-body"><path d="${path}"/></clipPath>
    <path d="${path}" fill="${p.coatColor}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>
    ${wetPatch}
    ${extra}
  `;
}

function legs(p, m) {
  if (!p.feet) return "";
  const ink = "#14201a";
  const shoe = p.coat === "cardigan" ? "#217246" : p.coat === "work" ? "#3a3228" : p.coat === "raincoat" ? "#8d7040" : "#241c18";
  const y1 = m.hem - 2;
  const y2 = 252;
  return `
    <path d="M ${m.headX - 16} ${y1} L ${m.headX - 20} ${y2} L ${m.headX - 4} ${y2} L ${m.headX - 2} ${y1} Z" fill="${p.coatColor}" stroke="${ink}" stroke-width="1.5"/>
    <path d="M ${m.headX + 2} ${y1} L ${m.headX + 4} ${y2} L ${m.headX + 22} ${y2} L ${m.headX + 16} ${y1} Z" fill="${p.coatColor}" stroke="${ink}" stroke-width="1.5"/>
    <rect x="${m.headX - 28}" y="248" width="26" height="14" rx="4" fill="${shoe}" stroke="${ink}"/>
    <rect x="${m.headX + 4}" y="248" width="26" height="14" rx="4" fill="${shoe}" stroke="${ink}"/>
  `;
}

function face(p, m, skin) {
  const ink = "#2a211c";
  const cx = 0;
  const distort = p.face === "distort";
  const smile = p.face === "smile";
  const eye = (x, y, sx, sy, pupil) => `
    <ellipse cx="${x}" cy="${y}" rx="${7 * sx}" ry="${5.2 * sy}" fill="#f7f4ee" stroke="${ink}" stroke-width="1.4"/>
    <circle cx="${x + pupil}" cy="${y + 0.5}" r="${2.3 * sy}" fill="#1a1614"/>
  `;
  let eyes = distort
    ? eye(-14, 7, 1.45, 1.25, -1.5) + eye(12, -11, 0.72, 0.7, 1)
    : eye(-13, -3, 1, 1, 0) + eye(13, -3, 1, 1, 0);
  let mouth = smile
    ? `<path d="M -14 12 Q 0 22 14 12" fill="none" stroke="#6a4038" stroke-width="2.4" stroke-linecap="round"/>`
    : distort
      ? `<ellipse cx="1" cy="16" rx="16" ry="5.5" fill="#2a2420"/><path d="M -10 15 H 12" stroke="#f0e6dc" stroke-width="1.2"/>`
      : `<path d="M -8 12 Q 0 17 8 12" fill="none" stroke="#6a4038" stroke-width="2" stroke-linecap="round"/>`;
  const brows = distort
    ? `<path d="M -24 0 Q -14 -6 -6 2" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>`
    : `<path d="M -20 -12 Q -13 -16 -6 -12" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
       <path d="M 6 -12 Q 13 -16 20 -12" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>`;
  const wrinkles = p.age === "elder"
    ? `<path d="M -18 6 Q -12 8 -8 6" fill="none" stroke="#b08978" stroke-width="1"/>
       <path d="M 8 6 Q 14 8 18 6" fill="none" stroke="#b08978" stroke-width="1"/>`
    : "";
  const glasses = p.glasses
    ? `<circle cx="-13" cy="-3" r="11" fill="none" stroke="#1c1a18" stroke-width="2"/>
       <circle cx="13" cy="-3" r="11" fill="none" stroke="#1c1a18" stroke-width="2"/>
       <path d="M -2 -3 H 2" stroke="#1c1a18" stroke-width="2"/>
       <path d="M -24 -3 H -20 M 20 -3 H 24" stroke="#1c1a18" stroke-width="2"/>`
    : "";
  return `
    <g transform="translate(${m.headX} ${m.headY})">
      ${eyes}
      ${brows}
      <path d="M 0 -2 Q 4 4 0 8" fill="none" stroke="#c4a090" stroke-width="1.6" stroke-linecap="round"/>
      ${mouth}
      ${wrinkles}
      ${glasses}
    </g>
  `;
}

function hairColor(p) {
  return p.wet ? "#1a1412" : (HAIR[p.hair] || HAIR.short);
}

function hairBack(p, m) {
  const color = hairColor(p);
  const r = m.headR;
  const x = m.headX;
  const y = m.headY;
  if (p.hair === "bun") {
    return `
      <circle cx="${x}" cy="${y - r * 0.2}" r="${r + 3}" fill="${color}"/>
      <circle cx="${x + 8}" cy="${y - r - 2}" r="${r * 0.5}" fill="${color}" stroke="#14201a" stroke-width="1.5"/>
    `;
  }
  if (p.hair === "bob") {
    const extra = p.face === "distort" ? 14 : 0;
    return `
      <path d="M ${x - r - 7} ${y + r * 0.35}
        Q ${x - r - 4} ${y - r - 10} ${x} ${y - r - 4}
        Q ${x + r + 8} ${y - r - 12} ${x + r + 4} ${y + r * 0.85 + extra}
        Q ${x + 8} ${y + 4} ${x - 4} ${y - 2}
        Q ${x - r} ${y + 8} ${x - r - 7} ${y + r * 0.35} Z" fill="${color}"/>
    `;
  }
  if (p.hair === "bowl") {
    return `<path d="M ${x - r - 3} ${y - 4} Q ${x} ${y - r - 16} ${x + r + 3} ${y - 4} Z" fill="${color}"/>`;
  }
  return `<path d="M ${x - r} ${y - 6} Q ${x} ${y - r - 12} ${x + r} ${y - 6} Q ${x} ${y - r * 0.35} ${x - r} ${y - 6} Z" fill="${color}"/>`;
}

function bangs(p, m) {
  const color = hairColor(p);
  const r = m.headR;
  const x = m.headX;
  const y = m.headY - r * 0.78;
  return `<path d="M ${x - r * 0.62} ${y} Q ${x} ${y + r * 0.16} ${x + r * 0.58} ${y}" fill="none" stroke="${color}" stroke-width="${Math.max(5, r * 0.16)}" stroke-linecap="round"/>`;
}

function cap(p, m) {
  if (!p.cap) return "";
  const color = p.coat === "work" ? "#1d4e98" : "#2c2824";
  const r = m.headR;
  const x = m.headX;
  const y = m.headY;
  const crownY = y - r * 0.92;
  return `
    <ellipse cx="${x}" cy="${crownY}" rx="${r * 0.92}" ry="${r * 0.4}" fill="${color}" stroke="#14201a" stroke-width="2"/>
    <ellipse cx="${x}" cy="${y - r * 0.62}" rx="${r + 14}" ry="5" fill="${color}" stroke="#14201a" stroke-width="2"/>
  `;
}

function badge(p, m) {
  if (!p.badgeKind) return "";
  const ink = "#241c18";
  let x = m.headX - 34;
  let y = m.shoulder + 36;
  let w = 68;
  let h = 28;
  if (p.badgePlace === "cap") {
    x = m.headX - 36;
    y = m.headY - m.headR - 8;
    w = 72;
    h = 26;
  } else if (p.badgePlace === "neck") {
    x = m.headX - 16;
    y = m.shoulder + 26;
    w = 32;
    h = 22;
  }
  if (p.badgeKind === "eye") {
    const cx = m.headX - 18;
    const cy = m.shoulder + 28;
    return `
      <g class="badge">
        <ellipse cx="${cx}" cy="${cy}" rx="18" ry="12" fill="#f7f4ea" stroke="${ink}" stroke-width="2"/>
        <circle cx="${cx}" cy="${cy}" r="5.5" fill="#1a1614"/>
        <circle cx="${cx + 2}" cy="${cy - 2}" r="1.6" fill="#fff"/>
      </g>
    `;
  }
  if (p.badgeKind === "blank") {
    return `
      <g class="badge">
        <path d="M ${x + w / 2} ${m.shoulder + 2} V ${y}" stroke="${ink}" stroke-width="2"/>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#f7f4ea" stroke="${ink}" stroke-width="2"/>
      </g>
    `;
  }
  const label = xml(p.badge || "");
  const size = label.length > 3 ? 11 : 16;
  return `
    <g class="badge">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#f7f4ea" stroke="${ink}" stroke-width="2"/>
      <text x="${x + w / 2}" y="${y + h / 2}" text-anchor="middle" dominant-baseline="middle" font-size="${size}" font-weight="700" fill="${ink}">${label}</text>
    </g>
  `;
}

function hand(count, cx, cy, scale, skin) {
  const s = scale;
  const ink = "#2a211c";
  const parts = [];
  const tips = [];
  const slots = count === 4 ? [0, 1, 3, 4] : [0, 1, 2, 3, 4];
  slots.forEach((i) => {
    const t = i / 4;
    const ang = (-150 + t * 120) * Math.PI / 180;
    const thumb = i === 4;
    const len = (thumb ? 22 : 36) * s;
    const width = (thumb ? 9 : 6.6) * s;
    const x2 = cx + Math.cos(ang) * len;
    const y2 = cy + Math.sin(ang) * len;
    parts.push(`<line class="digit" x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${skin}" stroke-width="${width.toFixed(1)}" stroke-linecap="round"/>`);
    tips.push([x2, y2]);
  });
  if (count >= 6) {
    const ang = -200 * Math.PI / 180;
    const len = 32 * s;
    const x1 = cx + Math.cos(ang) * 12 * s;
    const y1 = cy + Math.sin(ang) * 12 * s;
    const x2 = cx + Math.cos(ang) * (12 * s + len);
    const y2 = cy + Math.sin(ang) * (12 * s + len);
    parts.push(`<line class="digit extra" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${skin}" stroke-width="${(7 * s).toFixed(1)}" stroke-linecap="round"/>`);
    tips.push([x2, y2]);
  }
  parts.push(`<ellipse cx="${cx}" cy="${cy + 2 * s}" rx="${16 * s}" ry="${17 * s}" fill="${skin}" stroke="${ink}" stroke-width="1.6"/>`);
  tips.forEach(([x, y]) => {
    parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(4.3 * s).toFixed(1)}" fill="${skin}" stroke="${ink}" stroke-width="1.2"/>`);
    parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.6 * s).toFixed(1)}" fill="#fff" fill-opacity="0.45"/>`);
  });
  return `<g class="hand" data-fingers="${count}">${parts.join("")}</g>`;
}

function prop(p, m) {
  const ink = "#14201a";
  const wetDots = p.wet
    ? `<circle cx="86" cy="150" r="3" fill="#f4fff8" fill-opacity="0.7"/>
       <circle cx="98" cy="188" r="2.4" fill="#f4fff8" fill-opacity="0.65"/>
       <circle cx="78" cy="210" r="2.2" fill="#f4fff8" fill-opacity="0.55"/>`
    : "";
  if (p.prop === "umbrella") {
    return `
      <g class="prop">
        <path d="M 92 118 L 108 236" stroke="#2a241c" stroke-width="6" stroke-linecap="round"/>
        <path d="M 92 118 Q 70 104 74 126" fill="none" stroke="#2a241c" stroke-width="4" stroke-linecap="round"/>
        ${wetDots}
      </g>
      <line x1="${m.headX - m.half + 4}" y1="${m.shoulder + 16}" x2="100" y2="200" stroke="${p.coatColor}" stroke-width="14" stroke-linecap="round"/>
    `;
  }
  if (p.prop === "box") {
    return `
      <g class="prop">
        <rect x="96" y="168" width="52" height="42" rx="2" fill="${p.wet ? "#a89878" : "#e6d7b4"}" stroke="${ink}" stroke-width="2"/>
        <path d="M 96 184 H 148" stroke="#c4554a" stroke-width="3"/>
        <path d="M 122 168 V 210" stroke="#c4554a" stroke-width="3"/>
      </g>
      <line x1="${m.headX - m.half + 6}" y1="${m.shoulder + 18}" x2="124" y2="176" stroke="${p.coatColor}" stroke-width="14" stroke-linecap="round"/>
    `;
  }
  if (p.prop === "notebook") {
    return `
      <g class="prop">
        <rect x="98" y="158" width="42" height="54" rx="2" fill="${p.wet ? "#d9d0bc" : "#f7f3e8"}" stroke="${ink}" stroke-width="2"/>
        <text x="119" y="188" text-anchor="middle" font-size="13" font-weight="700" fill="#241c18">連絡</text>
      </g>
      <line x1="${m.headX - m.half + 4}" y1="${m.shoulder + 16}" x2="120" y2="176" stroke="${p.coatColor}" stroke-width="14" stroke-linecap="round"/>
    `;
  }
  if (p.prop === "paper") {
    return `
      <g class="prop">
        <rect x="96" y="160" width="48" height="58" rx="1" fill="#f7f4ea" stroke="${ink}" stroke-width="2"/>
        <path d="M 104 172 H 136 M 104 182 H 136 M 104 192 H 132 M 104 202 H 128" stroke="#8a8478" stroke-width="1.6"/>
      </g>
      <line x1="${m.headX - m.half + 4}" y1="${m.shoulder + 16}" x2="122" y2="178" stroke="${p.coatColor}" stroke-width="14" stroke-linecap="round"/>
    `;
  }
  if (p.prop === "folder") {
    return `
      <g class="prop">
        <path d="M 100 166 H 132 L 140 174 V 214 H 100 Z" fill="#d7c49a" stroke="${ink}" stroke-width="2"/>
        <rect x="108" y="178" width="22" height="28" fill="#f7f4ea" stroke="${ink}"/>
      </g>
      <line x1="${m.headX - m.half + 4}" y1="${m.shoulder + 16}" x2="124" y2="180" stroke="${p.coatColor}" stroke-width="14" stroke-linecap="round"/>
    `;
  }
  if (p.prop === "bag") {
    return `
      <g class="prop">
        <path d="M 104 176 H 148 L 142 230 H 110 Z" fill="#f3eee4" stroke="${ink}" stroke-width="2"/>
        <path d="M 116 176 V 164 Q 126 154 136 164 V 176" fill="none" stroke="${ink}" stroke-width="2"/>
        <rect x="118" y="168" width="8" height="16" fill="#3d8a45"/>
        ${p.wet ? `<circle cx="124" cy="196" r="2.5" fill="#f4fff8" fill-opacity="0.75"/><circle cx="136" cy="208" r="2" fill="#f4fff8" fill-opacity="0.6"/>` : ""}
      </g>
      <line x1="${m.headX - m.half + 4}" y1="${m.shoulder + 18}" x2="126" y2="186" stroke="${p.coatColor}" stroke-width="14" stroke-linecap="round"/>
    `;
  }
  return `<line x1="${m.headX - m.half + 2}" y1="${m.shoulder + 10}" x2="${m.headX - m.half - 6}" y2="${m.hem - 8}" stroke="${p.coatColor}" stroke-width="13" stroke-linecap="round"/>`;
}

function droplets(p, m) {
  if (!p.wet) return "";
  const spots = [
    [m.headX - 12, m.headY - m.headR + 10, 5],
    [m.headX + 16, m.headY - 4, 4],
    [m.headX - 28, m.shoulder + 8, 5.5],
    [m.headX + 26, m.shoulder + 14, 4.5],
    [m.headX - 6, m.shoulder + 30, 4],
    [m.headX + 18, m.hem - 18, 5],
    [m.headX - 20, m.hem - 8, 3.5],
  ];
  return spots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f4fff8" fill-opacity="0.72"/>`).join("");
}

function rain() {
  let out = "";
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 47) % 430 - 20;
    const y = (i * 61) % 250;
    const len = 16 + (i % 4) * 6;
    out += `<line x1="${x}" y1="${y}" x2="${x + 10}" y2="${y + len}" stroke="#d5eee0" stroke-opacity="0.38" stroke-width="1.6" stroke-linecap="round"/>`;
  }
  return out;
}

function lensRain() {
  return `
    <line x1="18" y1="36" x2="30" y2="58" stroke="#e8fff2" stroke-opacity="0.35" stroke-width="2" stroke-linecap="round"/>
    <line x1="360" y1="48" x2="374" y2="74" stroke="#e8fff2" stroke-opacity="0.3" stroke-width="2" stroke-linecap="round"/>
    <line x1="40" y1="240" x2="52" y2="258" stroke="#e8fff2" stroke-opacity="0.22" stroke-width="1.6" stroke-linecap="round"/>
  `;
}

export function drawVisitor(input = {}) {
  const p = {
    scaleMode: "full",
    wet: true,
    shadow: true,
    feet: true,
    fingers: 5,
    face: "normal",
    age: "adult",
    hair: "short",
    coat: "coat",
    coatColor: "#3c4248",
    shirtColor: "#efe6d4",
    skin: "warm",
    prop: "none",
    cap: false,
    glasses: false,
    badgeKind: "",
    badge: "",
    badgePlace: "chest",
    handScale: 1.15,
    ...input,
  };
  const id = `v${seq += 1}`;
  const m = metrics(p.age);
  const skin = p.skin === "pale" ? "#c9d0c6" : "#f0c9a8";
  const close = p.scaleMode === "close";
  const handX = m.headX + m.half + 18;
  const handY = m.shoulder + (p.age === "child" ? 28 : 36);
  const transform = close
    ? `translate(200 104) scale(1.86) translate(-200 -104)`
    : "";
  const shadow = p.shadow
    ? `<ellipse cx="${m.headX + 24}" cy="276" rx="68" ry="13" fill="#020806" opacity="0.78"/>
       <ellipse cx="${m.headX + 14}" cy="${m.shoulder + 24}" rx="${m.half * 0.7}" ry="36" fill="#000" opacity="0.18"/>`
    : "";
  const capBadge = p.badgePlace === "cap" ? badge(p, m) : "";
  const bodyBadge = p.badgePlace === "cap" ? "" : badge(p, m);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" data-fingers="${p.fingers}" data-feet="${p.feet ? 1 : 0}" data-shadow="${p.shadow ? 1 : 0}" data-wet="${p.wet ? 1 : 0}" role="img" aria-label="インターホンの映像">
    <defs>
      <style>
        text { font-family: "Hiragino Kaku Gothic ProN", "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", "WenQuanYi Micro Hei", "Droid Sans Fallback", sans-serif; }
      </style>
    </defs>
    <rect width="400" height="300" fill="#1a2e26"/>
    <rect x="58" y="16" width="284" height="250" rx="6" fill="#14241c" stroke="#0e1a14" stroke-width="3"/>
    <rect x="168" y="0" width="64" height="12" fill="#d5e4d0" opacity="0.35"/>
    ${rain()}
    <rect x="0" y="250" width="400" height="50" fill="#101c16"/>
    <line x1="24" y1="268" x2="376" y2="268" stroke="#8fd0b4" stroke-width="2.5"/>
    <line x1="48" y1="286" x2="352" y2="286" stroke="#234438" stroke-width="2"/>
    <g transform="${transform}">
      ${shadow}
      ${legs(p, m)}
      ${coatMarkup(p, m, id)}
      ${bodyBadge}
      ${prop(p, m)}
      <line x1="${m.headX + m.half - 8}" y1="${m.shoulder + 12}" x2="${handX}" y2="${handY}" stroke="${p.coatColor}" stroke-width="16" stroke-linecap="round"/>
      ${hairBack(p, m)}
      <circle cx="${m.headX - m.headR - 1}" cy="${m.headY + 4}" r="6" fill="${skin}" stroke="#14201a" stroke-width="1.2"/>
      <circle cx="${m.headX + m.headR + 1}" cy="${m.headY + 4}" r="6" fill="${skin}" stroke="#14201a" stroke-width="1.2"/>
      <circle cx="${m.headX}" cy="${m.headY}" r="${m.headR}" fill="${skin}" stroke="#14201a" stroke-width="2"/>
      ${bangs(p, m)}
      ${p.coat === "raincoat" ? `<path d="M ${m.headX - m.headR - 6} ${m.headY - 4} Q ${m.headX} ${m.headY - m.headR - 18} ${m.headX + m.headR + 6} ${m.headY - 4}" fill="none" stroke="${p.coatColor}" stroke-width="8" stroke-linecap="round"/>` : ""}
      ${cap(p, m)}
      ${capBadge}
      ${face(p, m, skin)}
      ${hand(p.fingers, handX, handY, p.handScale, skin)}
      ${droplets(p, m)}
    </g>
    ${lensRain()}
  </svg>`;
}
