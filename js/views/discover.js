import { store } from "../data/store.js";
import { roomOf } from "../data/rooms.js";
import * as ui from "../ui/components.js";
import { flags, setFlag } from "../session.js";

export function foundSet() {
  const f = flags();
  return new Set(f.found || []);
}

export function markFound(id) {
  const found = foundSet();
  if (!found.has(id)) {
    found.add(id);
    setFlag("found", [...found]);
  }
}

function pick() {
  const all = store.exhibits;
  if (!all.length) return null;
  const found = foundSet();
  const unseen = all.filter((e) => !found.has(e.id));
  const pool = unseen.length ? unseen : all;
  const weighted = [];
  pool.forEach((e) => {
    const weight = e.hidden ? 4 : 1;
    for (let i = 0; i < weight; i++) weighted.push(e);
  });
  return weighted[Math.floor(Math.random() * weighted.length)];
}

export async function openRandomDiscovery(container) {
  const exhibit = pick();
  if (!exhibit) {
    if (container) container.innerHTML = ui.emptyState("Nothing to open yet", "The rooms are still empty. Add the first exhibit and the museum will have something to show you.");
    return;
  }
  const wasHidden = exhibit.hidden && !foundSet().has(exhibit.id);
  markFound(exhibit.id);

  const room = roomOf(exhibit.roomId);
  const locked = ui.capsuleLocked(exhibit);
  const url = await ui.mediaUrl(exhibit, ui.primaryMedia(exhibit));
  const media = ui.primaryMedia(exhibit);
  const preview = locked
    ? `<div class="frame-mat"><div class="frame-art frame-art--locked"><div class="frame-art-inner" style="height:100%"><img src="${url}" alt=""></div>
        <div class="frame-lock"><span>Sealed until ${ui.fmtShort(exhibit.unlockAt)}</span></div></div></div>`
    : media && media.kind === "audio"
      ? `<div class="frame-mat"><div class="frame-art frame-art--audio">${ui.waveform(exhibit.id)}</div></div>`
      : `<div class="frame-mat"><div class="frame-art"><img src="${url}" alt="${ui.esc(exhibit.title)}"></div></div>`;

  const shortDesc = locked ? "This one is sealed. You can see the shape of it, not the words." : ui.esc(exhibit.description);
  const html = `
    <div class="discover-result view-in">
      <p class="eyebrow" style="color:rgba(247,240,226,.6)">${wasHidden ? "You found something that was not on the map" : "From " + ui.esc(room.name)}</p>
      <div style="max-width:260px">${preview}</div>
      <h3 style="font-size:26px;color:#fbf6ec;margin:0">${ui.esc(exhibit.title)}</h3>
      <p style="margin:0">${shortDesc.slice(0, 260)}${shortDesc.length > 260 ? "..." : ""}</p>
      <p class="eyebrow" style="color:rgba(247,240,226,.5);margin:0">${ui.esc(exhibit.creatorName)} &middot; ${ui.esc(room.name)} &middot; ${ui.esc(ui.fmtShort(exhibit.createdAt))}</p>
      <div class="btn-row">
        <a class="btn" href="#/exhibit/${exhibit.id}">Look at it properly</a>
        <button class="btn" type="button" data-again>Another one</button>
      </div>
      ${wasHidden ? `<p style="font-size:12px;color:rgba(247,240,226,.55);margin:0">This piece is now in your collection. It will appear in ${ui.esc(room.name)} when you walk back in.</p>` : ""}
    </div>`;

  const target = container || document.getElementById("discoverResult");
  if (target) {
    target.innerHTML = html;
    const again = target.querySelector("[data-again]");
    if (again) again.addEventListener("click", () => openRandomDiscovery(target));
    target.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } else {
    ui.openModal(`<div class="modal-head"><div><h3>Random discovery</h3></div><button class="modal-close" data-close aria-label="Close">&times;</button></div>${html}`, (body) => {
      const again = body.querySelector("[data-again]");
      if (again) again.addEventListener("click", () => openRandomDiscovery(body.querySelector(".discover-result")));
    });
  }
}
