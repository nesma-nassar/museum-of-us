/* The eight exhibition rooms. Each one owns a tint, a line of poetry,
   a short description and a hand-drawn motif. */

export const ROOMS = [
  {
    id: "memory-hall",
    name: "Memory Hall",
    line: "The light of an ordinary afternoon, kept.",
    desc: "Photographs, fragments, the small things you would not want to forget. A hallway of ordinary days that turned out to matter.",
    tint: "#e3c2bd",
    hue: "#a96a63",
    motif: "frame",
    prompt: "A photograph, a moment, a thing someone said on a Tuesday."
  },
  {
    id: "art-gallery",
    name: "Art Gallery",
    line: "Whatever your hands made when nobody asked.",
    desc: "Drawings, digital art, photography, half-finished things. The gallery has no jury and the walls are endless.",
    tint: "#c5d2be",
    hue: "#6d8767",
    motif: "brush",
    prompt: "A drawing, a painting, a photo you took, a design you are proud of."
  },
  {
    id: "sound-archive",
    name: "Sound Archive",
    line: "Voices we kept because we could not keep them.",
    desc: "Recordings, voice notes, a song, a hum in a kitchen. Press play and let a room sound like someone you love.",
    tint: "#c2d1de",
    hue: "#5b7690",
    motif: "wave",
    prompt: "A voice note, a recording, a song, a sound from a place you miss."
  },
  {
    id: "dream-room",
    name: "Dream Room",
    line: "Everything you are quietly planning.",
    desc: "Dreams, ambitions, the plan you tell people and the one you keep. Written down so the room can hold it with you.",
    tint: "#d3c7e0",
    hue: "#7b679b",
    motif: "moon",
    prompt: "A dream, a goal, something you want and have not said out loud yet."
  },
  {
    id: "strange-things",
    name: "Strange Things",
    line: "The shelf of things that make no sense, kept anyway.",
    desc: "Funny, odd, unexplained. A stone shaped like a sleeping cat. A list of every word your sister mispronounces.",
    tint: "#eed3b5",
    hue: "#b0803f",
    motif: "spiral",
    prompt: "Something odd, funny, unexplained or completely yours."
  },
  {
    id: "time-capsule",
    name: "Time Capsule",
    line: "Letters that wait for the right day.",
    desc: "Sealed messages to a future date. The room holds them until the day you chose, then opens them for whoever is still here.",
    tint: "#a9c3bf",
    hue: "#4c7a73",
    motif: "key",
    prompt: "A letter to your future self, or to whoever is here in five years."
  },
  {
    id: "our-stories",
    name: "Our Stories",
    line: "Told the way you tell them, not the way they happened.",
    desc: "Personal stories, long ones, the ones with a beginning you remember and an ending you are still deciding.",
    tint: "#d8b7a3",
    hue: "#9c6a52",
    motif: "book",
    prompt: "A story about you, your family, a summer, a beginning, an ending."
  },
  {
    id: "digital-collection",
    name: "Digital Collection",
    line: "Proof that you were here and you made things.",
    desc: "Projects, certificates, achievements, screenshots of the moment it finally worked. The evidence of your own hands.",
    tint: "#c9dccf",
    hue: "#4f7f63",
    motif: "grid",
    prompt: "A project, a certificate, an achievement, a screenshot of a win."
  }
];

export const ROOM_BY_ID = Object.fromEntries(ROOMS.map((r) => [r.id, r]));

export function roomOf(id) {
  return ROOM_BY_ID[id] || ROOMS[0];
}

const MOTIF_PATHS = {
  frame: `<rect x="7" y="9" width="34" height="30" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 31l9-9 7 7 5-5 13 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="33" cy="18" r="2.6" fill="currentColor" opacity=".8"/>`,
  brush: `<path d="M13 35c0-9 7-14 14-14 6 0 11 4 11 9 0 4-3 6-6 6-2 0-3-1-3-3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M31 10l7 7-11 11-7-7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M20 21l7 7" stroke="currentColor" stroke-width="1.4"/>`,
  wave: `<path d="M6 24c4 0 4-7 8-7s4 14 8 14 4-14 8-14 4 7 8 7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M6 32c4 0 4-4 8-4s4 8 8 8 4-8 8-8 4 4 8 4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>`,
  moon: `<path d="M30 8a16 16 0 100 32 13 13 0 010-32z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="15" cy="15" r="1.5" fill="currentColor"/><circle cx="11" cy="26" r="1" fill="currentColor"/><circle cx="38" cy="12" r="1" fill="currentColor"/>`,
  spiral: `<path d="M24 24a4 4 0 014 4 8 8 0 01-8 8 12 12 0 01-12-12 16 16 0 0116-16 20 20 0 0120 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  key: `<circle cx="18" cy="18" r="8" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M24 24l14 14M32 32l4-4M36 36l4-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  book: `<path d="M24 12c-6-3-12-3-16-2v24c4-1 10-1 16 2 6-3 12-3 16-2V10c-4-1-10-1-16 2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M24 12v24" stroke="currentColor" stroke-width="1.4" opacity=".6"/>`,
  grid: `<rect x="9" y="9" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="27" y="9" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="9" y="27" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="27" y="27" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/>`
};

export function motifSvg(motif, size = 40) {
  return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">${MOTIF_PATHS[motif] || MOTIF_PATHS.frame}</svg>`;
}
