import { store } from "../data/store.js";
import { ROOMS } from "../data/rooms.js";
import * as ui from "../ui/components.js";

export function destroy() {}

export async function render(root) {
  const counts = Object.fromEntries(ROOMS.map((r) => [r.id, store.exhibitsInRoom(r.id).length]));
  const stats = store.stats();

  root.innerHTML = `
  <section class="section page-top">
    <div class="wrap">
      <div class="page-head view-in">
        <p class="eyebrow eyebrow--gold">Exhibition rooms</p>
        <h1>Eight rooms, <em>eight kinds of keeping</em></h1>
        <p class="lede">The museum is arranged by what a thing is, not by when it arrived. Walk into whichever room you need today.</p>
      </div>

      <div class="exhibit-grid exhibit-grid--wide" style="margin-top:clamp(28px,4vw,48px);grid-template-columns:repeat(auto-fill,minmax(228px,1fr))">
        ${ROOMS.map((r) => ui.roomCard(r, counts[r.id])).join("")}
      </div>

      <div class="stat-grid" style="margin-top:clamp(34px,5vw,58px)">
        <div><div class="stat-num">${stats.exhibits}</div><div class="stat-label">Exhibits in the building</div></div>
        <div><div class="stat-num">${stats.contributors}</div><div class="stat-label">People who left something</div></div>
        <div><div class="stat-num">${stats.notes}</div><div class="stat-label">Guestbook notes</div></div>
        <div><div class="stat-num">${stats.comments}</div><div class="stat-label">Comments on walls</div></div>
      </div>
    </div>
  </section>`;
}
