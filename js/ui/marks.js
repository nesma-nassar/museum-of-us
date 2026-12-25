/* Hand-drawn line marks used instead of emoji, so they render the same
   on every phone and match the museum's ink. */

const PATHS = {
  heart: `<path d="M12 20.5s-7.2-4.6-7.2-10A4.1 4.1 0 0112 8.2a4.1 4.1 0 017.2 2.3c0 5.4-7.2 10-7.2 10z"/>`,
  star: `<path d="M12 3.2l2.3 5.7 5.9 2.1-5.9 2.3-2.3 5.5-2.3-5.5L3.8 11l5.9-2.1z"/>`,
  laugh: `<circle cx="12" cy="12" r="8.6"/><path d="M8.2 13.6c1 1.7 2.3 2.5 3.8 2.5s2.8-.8 3.8-2.5"/><path d="M9 9.4v1.4M15 9.4v1.4"/>`,
  moon: `<path d="M20 14.6A8.6 8.6 0 019.4 4 8.6 8.6 0 1020 14.6z"/>`,
  spark: `<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.2 6.2l2.8 2.8M15 15l2.8 2.8M17.8 6.2L15 9M9 15l-2.8 2.8"/>`,
  leaf: `<path d="M5 19c0-7.2 5.2-13 14-14 0 9-5.8 14.2-13 14.2z"/><path d="M5.4 18.6C8.6 14.6 12 12 16 10"/>`,
  candle: `<path d="M12 3c1.8 1.8 1.8 3.6 0 4.8-1.8-1.2-1.8-3 0-4.8z"/><path d="M9.2 9.4h5.6v10.8H9.2z"/><path d="M11 20.2h2"/>`,
  shell: `<path d="M12 20.4c-4.8 0-7.6-3.6-7.6-7.8A7.6 7.6 0 0112 5a7.6 7.6 0 017.6 7.6c0 4.2-2.8 7.8-7.6 7.8z"/><path d="M12 5v15.4M7.4 7.6l3 12.6M16.6 7.6l-3 12.6"/>`,
  camera: `<path d="M4 8.6h3l1.6-2.2h6.8L17 8.6h3v10H4z"/><circle cx="12" cy="13.2" r="3.2"/>`,
  feather: `<path d="M20 4.4c-8 0-13.6 5.6-13.6 13.4"/><path d="M6.4 17.8L18.4 5.8"/><path d="M9.6 14.6h4.6"/>`,
  stone: `<ellipse cx="12" cy="13" rx="7.4" ry="5.6"/><path d="M9 10.4c1-.8 2.4-1.2 3.8-1.2"/>`,
  lock: `<rect x="4.6" y="10.4" width="14.8" height="9.8" rx="2"/><path d="M8.4 10.4V7.8a3.6 3.6 0 017.2 0v2.6"/>`
};

export function markSvg(name, size = 18, strokeWidth = 1.5) {
  const path = PATHS[name] || PATHS.star;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

export const REACTION_MARKS = [
  { mark: "heart", label: "Love" },
  { mark: "star", label: "Moved" },
  { mark: "laugh", label: "Laughed" },
  { mark: "moon", label: "Dreamy" },
  { mark: "spark", label: "Applause" }
];

export const GUEST_MARKS = ["leaf", "candle", "shell", "moon", "camera", "star"];
