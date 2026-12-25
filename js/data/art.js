/* Deterministic procedural artwork.
   Every seeded exhibit gets a generated piece so the museum looks
   inhabited without shipping a pile of photographs. Same seed,
   same picture, every visit. */

function hash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function makeRng(seed) {
  let s = hash(seed) || 1;
  return function rnd() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

const PALETTES = {
  "memory-hall": ["#f4ded6", "#e0b3aa", "#b8786f", "#7a4741", "#fdf7f0"],
  "art-gallery": ["#e9efe2", "#bccdb2", "#7d9a72", "#41573c", "#f9faf1"],
  "sound-archive": ["#e3ecf4", "#b7cadd", "#7b9cba", "#3c5a76", "#f6fafd"],
  "dream-room": ["#eae3f3", "#c8b9dc", "#9480b8", "#544274", "#faf7fd"],
  "strange-things": ["#faeada", "#ecc9a4", "#c9925a", "#7d5628", "#fef8f1"],
  "time-capsule": ["#dcebe7", "#9dc0ba", "#5f938c", "#2f544f", "#f5fbf9"],
  "our-stories": ["#f4e2d6", "#d3ab93", "#a9745a", "#6b4030", "#fdf7f2"],
  "digital-collection": ["#e3efe7", "#b9d3c2", "#7fa98e", "#3d6b52", "#f7fbf8"]
};

function grain(id, opacity = 0.09) {
  return `<filter id="grain-${id}"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
  <rect width="800" height="1000" filter="url(#grain-${id})" opacity="${opacity}" style="mix-blend-mode:multiply"/>`;
}

function softBlob(cx, cy, r, fill, opacity) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" opacity="${opacity}" filter="url(#soft)"/>`;
}

function photo(p, r) {
  const variant = r();
  if (variant < 0.38) return photoLandscape(p, r);
  if (variant < 0.68) return photoWindow(p, r);
  return photoBokeh(p, r);
}

function photoLandscape(p, r) {
  const horizon = 430 + r() * 260;
  const skyA = r() > 0.5 ? p[4] : "#fdf6ea";
  const groundA = r() > 0.5 ? p[2] : p[3];
  let s = `<defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${skyA}"/>
      <stop offset="52%" stop-color="${p[0]}"/>
      <stop offset="100%" stop-color="${p[1]}"/>
    </linearGradient>
    <radialGradient id="sun"><stop offset="0%" stop-color="#fff8e6" stop-opacity=".95"/><stop offset="100%" stop-color="#fff8e6" stop-opacity="0"/></radialGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="24"/></filter>
    <filter id="soft2"><feGaussianBlur stdDeviation="6"/></filter>
    <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${groundA}" stop-opacity=".9"/>
      <stop offset="100%" stop-color="${p[3]}" stop-opacity="1"/>
    </linearGradient>
  </defs>`;
  s += `<rect width="800" height="1000" fill="url(#sky)"/>`;
  s += `<circle cx="${100 + r() * 600}" cy="${120 + r() * 240}" r="${200 + r() * 140}" fill="url(#sun)"/>`;
  s += `<path d="M0 ${horizon} Q ${150 + r() * 150} ${horizon - 60 - r() * 70} ${330 + r() * 120} ${horizon - 6} T 800 ${horizon - 20 - r() * 40} L800 ${horizon + 40} L0 ${horizon + 40} Z" fill="${p[3]}" opacity=".28" filter="url(#soft2)"/>`;
  s += `<rect y="${horizon}" width="800" height="${1000 - horizon}" fill="url(#ground)"/>`;
  for (let i = 0; i < 3; i++) {
    s += `<rect y="${horizon + 16 + i * (18 + r() * 26)}" width="800" height="${1 + r() * 2}" fill="${p[4]}" opacity="${0.12 + r() * 0.16}"/>`;
  }
  s += `<ellipse cx="${380 + (r() - 0.5) * 320}" cy="${1000 - r() * 90}" rx="${320 + r() * 200}" ry="${130 + r() * 70}" fill="${p[3]}" opacity=".26" filter="url(#soft)"/>`;
  s += `<rect x="${480 + r() * 120}" y="0" width="${30 + r() * 80}" height="1000" fill="${p[4]}" opacity=".1" transform="rotate(${6 + r() * 12} 600 500)"/>`;
  return s;
}

function photoWindow(p, r) {
  const winX = 120 + r() * 160;
  const winY = 110 + r() * 90;
  const winW = 220 + r() * 130;
  const winH = 300 + r() * 180;
  const skew = -20 - r() * 30;
  let s = `<defs>
    <filter id="soft"><feGaussianBlur stdDeviation="26"/></filter>
    <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${p[1]}"/><stop offset="100%" stop-color="${p[3]}"/>
    </linearGradient>
    <linearGradient id="light" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff7e4" stop-opacity=".85"/><stop offset="100%" stop-color="#fff7e4" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="glow"><stop offset="0%" stop-color="#fffaf0" stop-opacity=".9"/><stop offset="100%" stop-color="#fffaf0" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="800" height="1000" fill="url(#wall)"/>
  <rect x="${winX}" y="${winY}" width="${winW}" height="${winH}" fill="#fffaf0" opacity=".92"/>
  <rect x="${winX + winW / 2 - 3}" y="${winY}" width="6" height="${winH}" fill="${p[3]}" opacity=".5"/>
  <rect x="${winX}" y="${winY + winH / 2 - 3}" width="${winW}" height="6" fill="${p[3]}" opacity=".5"/>
  <rect x="${winX - 8}" y="${winY - 8}" width="${winW + 16}" height="${winH + 16}" fill="none" stroke="${p[3]}" stroke-width="10" opacity=".55"/>
  <circle cx="${winX + winW / 2}" cy="${winY + winH / 2}" r="${winW}" fill="url(#glow)" opacity=".55"/>
  <path d="M${winX + 20} ${winY + winH} L${winX + winW - 20} ${winY + winH} L${winX + winW + 200} 1000 L${winX - 60} 1000 Z" fill="url(#light)" opacity=".55"/>
  <rect y="${820 + r() * 60}" width="800" height="200" fill="${p[3]}" opacity=".35"/>
  <ellipse cx="${600 - r() * 100}" cy="${860 + r() * 60}" rx="${160 + r() * 90}" ry="${40 + r() * 30}" fill="${p[4]}" opacity=".2" filter="url(#soft)"/>
  <rect x="${winX + winW / 2 - 1}" y="${winY}" width="2" height="${winH}" fill="${p[4]}" opacity=".25" transform="skewX(${skew})"/>`;
  return s;
}

function photoBokeh(p, r) {
  let s = `<defs>
    <filter id="soft"><feGaussianBlur stdDeviation="18"/></filter>
    <filter id="soft2"><feGaussianBlur stdDeviation="5"/></filter>
    <radialGradient id="vig"><stop offset="55%" stop-color="${p[3]}" stop-opacity="0"/><stop offset="100%" stop-color="${p[3]}" stop-opacity=".7"/></radialGradient>
    <linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${p[3]}"/><stop offset="100%" stop-color="#2a1f18"/></linearGradient>
  </defs>
  <rect width="800" height="1000" fill="url(#bg2)"/>`;
  const n = 9 + Math.floor(r() * 7);
  for (let i = 0; i < n; i++) {
    const cx = r() * 800, cy = r() * 1000, rad = 20 + r() * 90;
    const col = r() > 0.45 ? "#fff3d6" : p[1];
    s += `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${col}" opacity="${0.14 + r() * 0.5}" filter="url(#soft)"/>`;
  }
  for (let i = 0; i < 4; i++) {
    s += `<circle cx="${r() * 800}" cy="${r() * 1000}" r="${6 + r() * 16}" fill="#fff8e8" opacity="${0.4 + r() * 0.4}" filter="url(#soft2)"/>`;
  }
  s += `<rect width="800" height="1000" fill="url(#vig)"/>`;
  return s;
}

function painting(p, r) {
  let s = `<defs><filter id="soft"><feGaussianBlur stdDeviation="30"/></filter>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${p[4]}"/><stop offset="100%" stop-color="${p[0]}"/></linearGradient></defs>
    <rect width="800" height="1000" fill="url(#bg)"/>`;
  const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const cx = r() * 800, cy = r() * 1000, rad = 110 + r() * 240;
    const fill = [p[1], p[2], p[3]][Math.floor(r() * 3)];
    s += `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${fill}" opacity="${0.55 + r() * 0.4}" filter="url(#soft)"/>`;
  }
  for (let i = 0; i < 3; i++) {
    const cx = 120 + r() * 560, cy = 140 + r() * 700, rad = 40 + r() * 120;
    if (r() > 0.5) {
      s += `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${p[3]}" opacity="${0.55 + r() * 0.35}"/>`;
    } else {
      s += `<rect x="${cx - rad}" y="${cy - rad * 0.7}" width="${rad * 2}" height="${rad * 1.4}" fill="${p[2]}" opacity="${0.5 + r() * 0.35}" transform="rotate(${(r() - 0.5) * 24} ${cx} ${cy})"/>`;
    }
  }
  const arcs = 2 + Math.floor(r() * 3);
  for (let i = 0; i < arcs; i++) {
    const y = 180 + r() * 700;
    s += `<path d="M${r() * 200} ${y} Q 400 ${y - 120 - r() * 120} ${700 + r() * 100} ${y + r() * 80}" fill="none" stroke="${p[3]}" stroke-width="${2 + r() * 7}" opacity="${0.45 + r() * 0.4}" stroke-linecap="round"/>`;
  }
  s += `<circle cx="${200 + r() * 400}" cy="${300 + r() * 400}" r="${30 + r() * 70}" fill="${p[3]}" opacity=".8"/>`;
  s += `<path d="M${80 + r() * 200} ${820 + r() * 80} L${620 + r() * 120} ${760 + r() * 100}" stroke="${p[3]}" stroke-width="${3 + r() * 5}" opacity=".5" stroke-linecap="round"/>`;
  return s;
}

function drawing(p, r) {
  let s = `<rect width="800" height="1000" fill="${p[4]}"/>`;
  s += `<rect x="24" y="24" width="752" height="952" fill="none" stroke="${p[3]}" stroke-width="1" opacity=".18"/>`;
  const lines = 5 + Math.floor(r() * 5);
  for (let i = 0; i < lines; i++) {
    const x0 = 80 + r() * 200, y0 = 120 + r() * 760;
    const cx1 = 100 + r() * 600, cy1 = r() * 1000;
    const cx2 = 100 + r() * 600, cy2 = r() * 1000;
    const x1 = 120 + r() * 600, y1 = 80 + r() * 820;
    s += `<path d="M${x0} ${y0} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x1} ${y1}" fill="none" stroke="${p[3]}" stroke-width="${0.9 + r() * 2.6}" opacity="${0.45 + r() * 0.5}" stroke-linecap="round"/>`;
  }
  const circ = 1 + Math.floor(r() * 3);
  for (let i = 0; i < circ; i++) {
    s += `<circle cx="${150 + r() * 500}" cy="${200 + r() * 600}" r="${40 + r() * 130}" fill="none" stroke="${p[3]}" stroke-width="${1 + r() * 2.4}" opacity="${0.35 + r() * 0.4}"/>`;
  }
  for (let i = 0; i < 40; i++) {
    const x = 60 + r() * 680, y = 60 + r() * 880;
    s += `<circle cx="${x}" cy="${y}" r="${0.6 + r() * 1.6}" fill="${p[3]}" opacity="${0.1 + r() * 0.35}"/>`;
  }
  return s;
}

function collage(p, r) {
  let s = `<rect width="800" height="1000" fill="${p[0]}"/>`;
  const n = 5 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const w = 160 + r() * 340, h = 120 + r() * 300;
    const x = r() * (800 - w), y = r() * (1000 - h);
    const rot = (r() - 0.5) * 26;
    const fill = [p[1], p[2], p[4], p[3]][Math.floor(r() * 4)];
    const op = 0.55 + r() * 0.4;
    s += `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" opacity="${op}" rx="2"/>`;
    if (r() > 0.6) {
      s += `<line x1="${x + 10}" y1="${y + 18}" x2="${x + w - 10}" y2="${y + 18}" stroke="${p[3]}" stroke-width="1.4" opacity=".35"/>`;
    }
    s += `</g>`;
  }
  s += `<circle cx="${620 - r() * 200}" cy="${240 + r() * 300}" r="${60 + r() * 90}" fill="${p[3]}" opacity=".22"/>`;
  return s;
}

function document(p, r) {
  let s = `<rect width="800" height="1000" fill="${p[0]}"/>
  <rect x="90" y="110" width="620" height="780" rx="6" fill="#fffdf8" stroke="${p[2]}" stroke-width="1.2"/>
  <rect x="90" y="110" width="620" height="120" rx="6" fill="${p[1]}" opacity=".5"/>
  <circle cx="400" cy="170" r="34" fill="none" stroke="${p[3]}" stroke-width="2" opacity=".7"/>
  <path d="M384 170l11 11 21-24" fill="none" stroke="${p[3]}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  for (let i = 0; i < 8; i++) {
    const w = 200 + r() * 340;
    s += `<rect x="150" y="${280 + i * 62}" width="${w}" height="${5 + r() * 4}" rx="3" fill="${p[3]}" opacity="${0.1 + r() * 0.14}"/>`;
  }
  s += `<rect x="150" y="810" width="120" height="4" rx="2" fill="${p[3]}" opacity=".3"/>
  <circle cx="640" cy="820" r="30" fill="none" stroke="${p[2]}" stroke-width="1.5" opacity=".55"/>`;
  return s;
}

function poster(p, r) {
  let s = `<rect width="800" height="1000" fill="${p[4]}"/>
  <circle cx="400" cy="420" r="270" fill="${p[1]}"/>
  <circle cx="400" cy="420" r="270" fill="none" stroke="${p[3]}" stroke-width="1.5" opacity=".35"/>`;
  for (let i = 0; i < 5; i++) {
    const y = 700 + i * 44;
    s += `<rect x="${180 + r() * 120}" y="${y}" width="${300 - i * 30 + r() * 120}" height="6" rx="3" fill="${p[3]}" opacity="${0.3 - i * 0.04}"/>`;
  }
  s += `<path d="M170 620h460" stroke="${p[3]}" stroke-width="1.2" opacity=".4"/>`;
  return s;
}

const STYLES = { photo, painting, drawing, collage, document, poster };

export function artwork(seed, roomId, style = "photo", tone) {
  const p = PALETTES[tone] || PALETTES[roomId] || PALETTES["memory-hall"];
  const r = makeRng(seed + style);
  const id = hash(seed + style).toString(36);
  const body = (STYLES[style] || photo)(p, r);
  const vignette = `<radialGradient id="vig-top" cx="0.5" cy="0.42" r="0.78"><stop offset="60%" stop-color="${p[3]}" stop-opacity="0"/><stop offset="100%" stop-color="${p[3]}" stop-opacity=".28"/></radialGradient>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000" preserveAspectRatio="xMidYMid slice">
  <defs><filter id="soft"><feGaussianBlur stdDeviation="26"/></filter>${vignette}</defs>
  ${body}
  <rect width="1000" height="1000" fill="none"/>
  <rect width="800" height="1000" fill="url(#vig-top)"/>
  ${grain(id, 0.1)}
</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

export function artworkThumb(seed, roomId, style) {
  return artwork(seed, roomId, style);
}

/* A wide, calm hero illustration used when WebGL is unavailable. */
export function heroFallbackSvg() {
  return `<svg viewBox="0 0 900 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="An illustration of the museum building">
  <defs>
    <linearGradient id="hf-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fffdf6"/><stop offset="100%" stop-color="#f0e5d2"/></linearGradient>
    <linearGradient id="hf-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fdf7ec"/><stop offset="100%" stop-color="#eadfc9"/></linearGradient>
    <linearGradient id="hf-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#d8b877"/><stop offset="100%" stop-color="#b99247"/></linearGradient>
    <radialGradient id="hf-glow"><stop offset="0%" stop-color="#ffe9bd" stop-opacity=".9"/><stop offset="100%" stop-color="#ffe9bd" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="900" height="560" fill="url(#hf-sky)"/>
  <circle cx="450" cy="300" r="300" fill="url(#hf-glow)"/>
  <g stroke="#c9b391" stroke-width="1.2" fill="none" opacity=".9">
    <rect x="250" y="250" width="400" height="180" fill="url(#hf-face)"/>
    <path d="M250 250l200-72 200 72z" fill="#f6ecda"/>
    <path d="M290 430v-96h320v96" fill="#f8f0e0"/>
    <path d="M330 430v-70a120 120 0 01120-52 120 120 0 01120 52v70" fill="url(#hf-gold)" opacity=".22"/>
  </g>
  <g stroke="#b99247" stroke-width="1.6" fill="none">
    <path d="M300 430v-92M340 430v-96M380 430v-96M420 430v-96M460 430v-96M500 430v-96M540 430v-96M580 430v-96"/>
    <path d="M240 430h420M228 446h444M216 462h468"/>
  </g>
  <g fill="#ffe1a8" opacity=".85">
    <rect x="356" y="300" width="20" height="34" rx="2"/>
    <rect x="524" y="300" width="20" height="34" rx="2"/>
  </g>
  <circle cx="450" cy="212" r="9" fill="url(#hf-gold)"/>
  <g fill="#b99247" opacity=".5">
    <circle cx="180" cy="470" r="2"/><circle cx="720" cy="470" r="2"/><circle cx="140" cy="430" r="1.4"/><circle cx="760" cy="430" r="1.4"/>
  </g>
</svg>`;
}
