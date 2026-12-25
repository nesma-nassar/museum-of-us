/* Small, reusable pieces of the museum: plaques, frames, avatars,
   modals, toasts and the little formatting helpers everything uses. */

import { store } from "../data/store.js";
import { artwork } from "../data/art.js";
import { roomOf, motifSvg } from "../data/rooms.js";

export function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });
const shortFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const monthFmt = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });

export function fmtDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return dateFmt.format(d);
}
export function fmtShort(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return shortFmt.format(d);
}
export function fmtMonth(iso) {
  const d = new Date(iso);
  return monthFmt.format(d);
}

export function timeAgo(iso) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const mins = Math.round(diff / 60000);
  if (mins < 2) return "just now";
  if (mins < 60) return `${mins} minutes ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return hours === 1 ? "an hour ago" : `${hours} hours ago`;
  const days = Math.round(hours / 24);
  if (days < 31) return days === 1 ? "yesterday" : `${days} days ago`;
  const months = Math.round(days / 30);
  if (months < 12) return months === 1 ? "a month ago" : `${months} months ago`;
  const years = Math.round(months / 12);
  return years === 1 ? "a year ago" : `${years} years ago`;
}

export function initials(name) {
  const parts = String(name || "?").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function avatar(member, size = "") {
  const name = member && member.name ? member.name : "Visitor";
  const accent = (member && member.accent) || "#eadfcb";
  return `<span class="avatar ${size}" style="background:${esc(accent)}" aria-hidden="true">${esc(initials(name))}</span>`;
}

/* ---------- media ---------- */

export function artFor(item, roomId) {
  return artwork(item.artSeed, roomId, item.style || "photo", item.tone);
}

export async function mediaUrl(exhibit, item) {
  if (!item) return "";
  if (item.artSeed) return artFor(item, exhibit.roomId);
  if (item.blobId) return store.mediaUrl(item);
  return "";
}

export async function urlsFor(exhibits) {
  const map = new Map();
  for (const exhibit of exhibits) {
    const item = primaryMedia(exhibit);
    if (!item) continue;
    map.set(exhibit.id, await mediaUrl(exhibit, item));
  }
  return map;
}

export function primaryMedia(exhibit) {
  if (!exhibit || !exhibit.media || !exhibit.media.length) return null;
  return exhibit.media.find((m) => m.kind === "image") || exhibit.media[0];
}

export function capsuleLocked(exhibit) {
  if (!exhibit || !exhibit.unlockAt) return false;
  return new Date(exhibit.unlockAt).getTime() > Date.now();
}

export function countdown(toIso) {
  const ms = new Date(toIso).getTime() - Date.now();
  if (ms <= 0) return "open";
  const days = Math.ceil(ms / 86400000);
  if (days < 1) {
    const hours = Math.ceil(ms / 3600000);
    return hours <= 1 ? "less than an hour" : `${hours} hours`;
  }
  if (days < 45) return days === 1 ? "1 day" : `${days} days`;
  const months = Math.round(days / 30);
  if (months < 24) return months === 1 ? "1 month" : `${months} months`;
  return `${Math.round(months / 12)} years`;
}

export function waveform(seed = "w") {
  let bars = "";
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 997;
  for (let i = 0; i < 34; i++) {
    h = (h * 1103515245 + 12345) % 2147483648;
    const v = 22 + (h % 62);
    bars += `<i style="height:${v}%;animation-delay:${(i % 9) * 0.12}s"></i>`;
  }
  return `<div class="waveform" aria-hidden="true">${bars}</div>`;
}

/* ---------- exhibit frame ---------- */

export function frameHtml(exhibit, opts = {}) {
  const room = roomOf(exhibit.roomId);
  const url = opts.url || "";
  const locked = capsuleLocked(exhibit);
  const media = primaryMedia(exhibit);
  const isAudio = media && media.kind === "audio";
  const isVideo = media && media.kind === "video";

  let art = "";
  if (isAudio) {
    art = `<div class="frame-art frame-art--audio">${waveform(exhibit.id)}</div>`;
  } else if (url) {
    art = `<div class="frame-art"><img src="${url}" alt="${esc(exhibit.title)}" loading="lazy" decoding="async"></div>`;
  } else {
    art = `<div class="frame-art" style="display:grid;place-items:center;color:${room.hue};opacity:.6">${motifSvg(room.motif, 46)}</div>`;
  }
  if (locked) {
    art = `<div class="frame-art frame-art--locked"><div class="frame-art-inner" style="height:100%">${art}</div>
      <div class="frame-lock">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>
        <span>Opens ${esc(fmtShort(exhibit.unlockAt))}</span>
      </div></div>`;
  }
  if (isVideo && !locked) {
    art = art.replace("</div>", `<span class="frame-flag">Video</span></div>`);
  }

  const meta = locked
    ? `<span>Sealed</span><span class="dot"></span><span>${esc(countdown(exhibit.unlockAt))} to go</span>`
    : `<span>${esc(exhibit.creatorName)}</span><span class="dot"></span><span>${esc(fmtShort(exhibit.createdAt))}</span>`;

  return `<a class="frame" href="#/exhibit/${exhibit.id}" data-id="${exhibit.id}">
    <div class="frame-mat">${art}</div>
    <div class="plaque">
      <div class="plaque-title">${esc(exhibit.title)}</div>
      <div class="plaque-meta">${meta}</div>
    </div>
  </a>`;
}

export function rowCard(exhibit, opts = {}) {
  const url = opts.url || "";
  const room = roomOf(exhibit.roomId);
  const media = primaryMedia(exhibit);
  let thumb = `<div class="row-card-thumb" style="display:grid;place-items:center;color:${room.hue}">${motifSvg(room.motif, 26)}</div>`;
  if (url && media && media.kind === "image") {
    thumb = `<div class="row-card-thumb"><img src="${url}" alt="" loading="lazy"></div>`;
  }
  return `<a class="row-card" href="#/exhibit/${exhibit.id}">
    ${thumb}
    <div>
      <h4>${esc(exhibit.title)}</h4>
      <p>${esc(room.name)} &middot; ${esc(exhibit.creatorName)} &middot; ${esc(fmtShort(exhibit.createdAt))}</p>
    </div>
  </a>`;
}

export function roomCard(room, count) {
  return `<a class="room-card" href="#/room/${room.id}" style="--room-tint:${room.tint}">
    <span class="room-card-motif">${motifSvg(room.motif, 44)}</span>
    <h3>${esc(room.name)}</h3>
    <span class="room-card-line">${esc(room.line)}</span>
    <span class="room-card-count">${count} ${count === 1 ? "exhibit" : "exhibits"}</span>
  </a>`;
}

export function sampleBadge(exhibit) {
  return exhibit && exhibit.seed ? `<span class="badge-sample">Sample</span>` : "";
}

/* ---------- toast + modal ---------- */

let toastTimer = null;
export function toast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-on"), 3200);
}

export function openModal(html, onMount) {
  const dialog = document.getElementById("modal");
  const body = document.getElementById("modalBody");
  if (!dialog || !body) return;
  body.innerHTML = html;
  if (typeof dialog.showModal === "function") {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
  dialog.onclick = (event) => {
    if (event.target === dialog) closeModal();
  };
  body.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", closeModal);
  });
  if (onMount) onMount(body, dialog);
  const firstField = body.querySelector("input, textarea, select, button");
  if (firstField) firstField.focus({ preventScroll: true });
}

export function closeModal() {
  const dialog = document.getElementById("modal");
  if (!dialog) return;
  if (typeof dialog.close === "function" && dialog.open) dialog.close();
  else dialog.removeAttribute("open");
}

export function modalHead(title, sub) {
  return `<div class="modal-head">
    <div>
      <h3>${esc(title)}</h3>
      ${sub ? `<p class="hint" style="margin-top:6px">${esc(sub)}</p>` : ""}
    </div>
    <button class="modal-close" type="button" data-close aria-label="Close">&times;</button>
  </div>`;
}

export function emptyState(title, text, actionHtml = "") {
  return `<div class="empty"><h3>${esc(title)}</h3><p>${esc(text)}</p>${actionHtml}</div>`;
}
