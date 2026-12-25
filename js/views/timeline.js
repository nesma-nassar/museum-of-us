import { store } from "../data/store.js";
import { roomOf } from "../data/rooms.js";
import * as ui from "../ui/components.js";

export function destroy() {}

export async function render(root) {
  const all = [...store.exhibits].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const urls = await ui.urlsFor(all);

  const groups = new Map();
  all.forEach((e) => {
    const key = ui.fmtMonth(e.createdAt);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
  });

  const first = all.length ? all[all.length - 1].createdAt : null;

  root.innerHTML = `
  <section class="section page-top">
    <div class="wrap">
      <div class="page-head view-in">
        <p class="eyebrow eyebrow--gold">How the museum grew</p>
        <h1>A building, <em>one thing at a time</em></h1>
        <p class="lede">Every exhibit, in the order it arrived.${first ? ` The first thing here was left on ${ui.esc(ui.fmtDate(first))}.` : ""}</p>
      </div>

      <div style="margin-top:clamp(28px,4vw,48px)">
        ${all.length ? `<div class="timeline">${[...groups.entries()].map(([month, items]) => `
          <div class="tl-group">
            <h3 class="tl-month">${ui.esc(month)}</h3>
            ${items.map((e) => {
              const room = roomOf(e.roomId);
              const url = urls.get(e.id);
              return `<a class="tl-item" href="#/exhibit/${e.id}">
                <span class="tl-thumb">${url ? `<img src="${url}" alt="" loading="lazy">` : ""}</span>
                <span>
                  <h4>${ui.esc(e.title)}</h4>
                  <span class="tl-meta">${ui.esc(room.name)} &middot; ${ui.esc(e.creatorName)}</span>
                </span>
                <span class="tl-date">${ui.esc(ui.fmtShort(e.createdAt))}</span>
              </a>`;
            }).join("")}
          </div>`).join("")}</div>`
        : ui.emptyState("Nothing has arrived yet", "The first exhibit starts the timeline.", `<a class="btn btn--gold" href="#/add">Add the first one</a>`)}
      </div>
    </div>
  </section>`;
}
