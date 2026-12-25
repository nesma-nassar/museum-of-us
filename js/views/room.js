import { store } from "../data/store.js";
import { ROOMS, roomOf, motifSvg } from "../data/rooms.js";
import * as ui from "../ui/components.js";
import { foundSet } from "./discover.js";

export function destroy() {}

export async function render(root, params) {
  const room = roomOf(params.id);
  const found = foundSet();
  const all = store.exhibitsInRoom(room.id).filter((e) => !e.hidden || found.has(e.id));
  const sealed = all.filter((e) => ui.capsuleLocked(e)).length;
  const urls = await ui.urlsFor(all);
  const counts = Object.fromEntries(ROOMS.map((r) => [r.id, store.exhibitsInRoom(r.id).length]));

  const body = all.length
    ? `<div class="wall">${all.map((e) => ui.frameHtml(e, { url: urls.get(e.id) })).join("")}</div>`
    : ui.emptyState(
        "This room is still quiet",
        "Nothing has been left here yet. It only takes one thing to give a room a temperature.",
        `<a class="btn btn--gold" href="#/add?room=${room.id}">Add the first exhibit</a>`
      );

  root.innerHTML = `
  <section class="room-hero" style="--room-tint:${room.tint}">
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="#/rooms">Rooms</a><span>/</span><span>${ui.esc(room.name)}</span></nav>
      <div class="room-hero-inner" style="margin-top:22px">
        <div>
          <div class="room-motif">${motifSvg(room.motif, 64)}</div>
          <h1>${ui.esc(room.name)}</h1>
          <p class="room-line">${ui.esc(room.line)}</p>
          <p class="room-desc">${ui.esc(room.desc)}</p>
        </div>
        <div class="room-hero-aside">
          <div class="room-count-pill">${all.length}<span>${all.length === 1 ? "exhibit" : "exhibits"}</span></div>
          <a class="btn btn--gold" href="#/add?room=${room.id}">Add to this room</a>
          ${sealed ? `<p style="font-size:12px;color:var(--ink-3);max-width:24ch">${sealed} ${sealed === 1 ? "capsule is" : "capsules are"} still sealed until the day they were written for.</p>` : ""}
        </div>
      </div>
      <nav class="room-nav" aria-label="Other rooms">
        ${ROOMS.map((r) => `<a href="#/room/${r.id}" class="${r.id === room.id ? "is-current" : ""}"><span class="swatch" style="--room-tint:${r.tint}"></span>${ui.esc(r.name)} <span style="opacity:.55">${counts[r.id]}</span></a>`).join("")}
      </nav>
    </div>
  </section>

  <section class="section section--tight">
    <div class="wrap">
      ${all.length ? `<p class="eyebrow" style="margin-bottom:22px">On the walls</p>` : ""}
      ${body}
      ${all.length ? `<div class="btn-row" style="margin-top:40px;justify-content:center">
        <a class="btn btn--ghost" href="#/explore?room=${room.id}">Search inside this room</a>
        <a class="btn btn--quiet" href="#/rooms">All rooms</a>
      </div>` : ""}
    </div>
  </section>`;
}
