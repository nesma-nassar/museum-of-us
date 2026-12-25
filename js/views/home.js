import { store } from "../data/store.js";
import { ROOMS } from "../data/rooms.js";
import { heroFallbackSvg, artwork } from "../data/art.js";
import * as ui from "../ui/components.js";
import { hasSeen, setFlag } from "../session.js";
import { mountMuseum } from "../three/museum.js";

let scene = null;

export function destroy() {
  if (scene && scene.dispose) scene.dispose();
  scene = null;
}

function pickFeatured(limit) {
  const list = store.visibleExhibits().filter((e) => !ui.capsuleLocked(e));
  const scored = list.map((e) => {
    const reactions = Object.values(e.reactions || {}).reduce((n, arr) => n + arr.length, 0);
    return { e, score: reactions * 10 + (e.comments || []).length * 6 + Math.random() * 8 };
  });
  scored.sort((a, b) => b.score - a.score);
  const rooms = new Set();
  const out = [];
  for (const item of scored) {
    if (out.length >= limit) break;
    if (rooms.has(item.e.roomId) && out.length < limit - 1) continue;
    rooms.add(item.e.roomId);
    out.push(item.e);
  }
  return out;
}

function statHtml(stats) {
  return `<div class="stat-strip" role="group" aria-label="Museum figures">
    <div class="stat"><div class="stat-num">${stats.exhibits}</div><div class="stat-label">Exhibits</div></div>
    <div class="stat-sep" aria-hidden="true"></div>
    <div class="stat"><div class="stat-num">${stats.contributors}</div><div class="stat-label">Contributors</div></div>
    <div class="stat-sep" aria-hidden="true"></div>
    <div class="stat"><div class="stat-num">${stats.rooms}</div><div class="stat-label">Rooms open</div></div>
    <div class="stat-sep" aria-hidden="true"></div>
    <div class="stat"><div class="stat-num">${stats.reactions}</div><div class="stat-label">Reactions</div></div>
  </div>`;
}

export async function render(root) {
  const stats = store.stats();
  const featured = pickFeatured(6);
  const urls = await ui.urlsFor(featured);
  const counts = Object.fromEntries(ROOMS.map((r) => [r.id, store.exhibitsInRoom(r.id).length]));
  const introArt = artwork("museum-cover-two", "memory-hall", "painting");

  root.innerHTML = `
  <section class="hero">
    <div class="hero-canvas" id="heroCanvas" aria-hidden="true"></div>
    <div class="hero-glow" aria-hidden="true"></div>
    <div class="hero-inner view-in">
      <p class="hero-kicker">A collaborative museum</p>
      <h1>The Museum <em>of Us</em></h1>
      <p class="hero-tag">Everyone leaves a little piece of themselves.</p>
      <div class="hero-actions">
        <a class="btn btn--gold" href="#/explore">Enter the Museum</a>
        <a class="btn btn--ghost" href="#/add">Add your exhibit</a>
      </div>
    </div>
    <div class="scroll-cue" aria-hidden="true"><span>Scroll</span><i></i></div>
  </section>

  <div class="hero-counters">
    <div class="wrap">${statHtml(stats)}</div>
  </div>

  <div class="wrap" id="noticeSlot"></div>

  <section class="section">
    <div class="wrap intro-grid">
      <div class="intro-copy">
        <p class="eyebrow eyebrow--gold">What this place is</p>
        <h2>Eight rooms. Nothing to buy. Just what we chose to keep.</h2>
        <p>This is a museum with no building and no opening hours. Friends leave things here: a photograph of a grandmother's kitchen, a voice note, a drawing made at two in the morning, a letter sealed until 2030.</p>
        <p>Every room keeps its own kind of thing. Walk in, look around, and if something is missing, that is because you have not added it yet.</p>
        <p>Nothing here is permanent in the way a museum usually is. It grows, it gets edited, and sometimes it is deleted by the person who made it.</p>
        <div class="btn-row" style="margin-top:26px">
          <a class="btn btn--ink" href="#/rooms">Walk the rooms</a>
          <a class="btn btn--quiet" href="#/timeline">See how it grew</a>
        </div>
      </div>
      <figure class="intro-figure">
        <img src="${introArt}" alt="A soft, abstract evening in warm tones" />
        <figcaption>Room I, Memory Hall. A wall that keeps what the day did not.</figcaption>
      </figure>
    </div>
  </section>

  <section class="section section--tight">
    <div class="wrap">
      <div class="section-head">
        <div>
          <p class="eyebrow eyebrow--gold">In the museum tonight</p>
          <h2>Six things worth stopping for</h2>
        </div>
        <p class="section-sub">A few pieces from different rooms, chosen by the museum rather than a curator.</p>
      </div>
      <div class="rail">
        ${featured.map((e) => ui.frameHtml(e, { url: urls.get(e.id) })).join("")}
      </div>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="section-head">
        <div>
          <p class="eyebrow eyebrow--gold">Exhibition rooms</p>
          <h2>Every room has its own weather</h2>
        </div>
        <p class="section-sub">Each room holds a different kind of thing. The light changes when you walk in.</p>
      </div>
      <div class="rooms-preview">
        ${ROOMS.map((r) => ui.roomCard(r, counts[r.id])).join("")}
      </div>
      <div class="btn-row" style="margin-top:30px;justify-content:center">
        <a class="btn btn--ghost" href="#/rooms">All eight rooms</a>
      </div>
    </div>
  </section>

  <section class="section section--tight">
    <div class="wrap">
      <div class="discover-card">
        <p class="eyebrow" style="color:rgba(247,240,226,.6)">Random discovery</p>
        <h3>There are pieces in here that are not on any wall.</h3>
        <p>Some things were left in the museum without a label. Press the button and the museum will open one at random, including the ones nobody has found yet.</p>
        <button class="btn" type="button" id="discoverBtn">Open something at random</button>
        <div class="discover-result" id="discoverResult"></div>
      </div>
    </div>
  </section>

  <section class="section section--tight">
    <div class="wrap">
      <div class="quote-block">
        <blockquote>"A museum is just a building that agreed to remember for us."</blockquote>
        <cite>Written on the first page of the guestbook</cite>
      </div>
    </div>
  </section>
  `;

  if (!hasSeen("intro-notice")) {
    const notice = document.createElement("div");
    notice.style.marginTop = "26px";
    notice.innerHTML = `<div class="notice">
      <p>The museum opens with ${stats.exhibits} example exhibits written for this first version. They are marked <span class="badge-sample">Sample</span> and they are not real contributions from real people. Anything you add is yours, and it stays in this browser.</p>
      <button type="button" id="dismissNotice">Got it</button>
    </div>`;
    const slot = root.querySelector("#noticeSlot");
    if (slot) slot.appendChild(notice); else root.appendChild(notice);
    const btn = notice.querySelector("#dismissNotice");
    if (btn) {
      btn.addEventListener("click", () => {
        setFlag("intro-notice", true);
        notice.remove();
      });
    }
  }

  const holder = root.querySelector("#heroCanvas");
  const result = await mountMuseum(holder, {
    onEnter: () => {
      window.location.hash = "#/explore";
    }
  });
  if (result && result.ok) {
    scene = result;
  } else if (holder) {
    holder.innerHTML = `<div class="hero-fallback">${heroFallbackSvg()}</div>`;
  }

  const discoverBtn = root.querySelector("#discoverBtn");
  if (discoverBtn) {
    discoverBtn.addEventListener("click", async () => {
      const mod = await import("./discover.js");
      mod.openRandomDiscovery(root.querySelector("#discoverResult"));
    });
  }
}
