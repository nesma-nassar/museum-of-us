import { store } from "../data/store.js";
import { ROOMS, roomOf } from "../data/rooms.js";
import * as ui from "../ui/components.js";
import { foundSet, openRandomDiscovery } from "./discover.js";

export function destroy() {}

const state = {
  query: "",
  room: "all",
  sort: "newest"
};

function matches(exhibit, query) {
  if (!query) return true;
  const q = query.toLowerCase().trim();
  const room = roomOf(exhibit.roomId);
  const haystack = [
    exhibit.title,
    exhibit.description,
    exhibit.creatorName,
    room.name,
    (exhibit.tags || []).join(" ")
  ].join(" ").toLowerCase();
  return haystack.includes(q);
}

function sortList(list) {
  const copy = [...list];
  if (state.sort === "loved") {
    copy.sort((a, b) => {
      const ra = Object.values(a.reactions || {}).reduce((n, arr) => n + arr.length, 0);
      const rb = Object.values(b.reactions || {}).reduce((n, arr) => n + arr.length, 0);
      return rb - ra;
    });
  } else if (state.sort === "oldest") {
    copy.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  } else {
    copy.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  return copy;
}

export async function render(root, params) {
  const found = foundSet();
  const all = store.exhibits.filter((e) => !e.hidden || found.has(e.id));
  const urls = await ui.urlsFor(all);
  state.query = params.q || "";
  state.room = params.room && ROOMS.some((r) => r.id === params.room) ? params.room : "all";
  state.sort = "newest";

  root.innerHTML = `
  <section class="section page-top">
    <div class="wrap">
      <div class="page-head view-in">
        <p class="eyebrow eyebrow--gold">Explore the museum</p>
        <h1>Everything we <em>left here</em></h1>
        <p class="lede">Search the whole building at once, or narrow it to one room. Titles, descriptions, names and tags are all searchable.</p>
      </div>

      <div style="display:grid;gap:16px;margin-top:clamp(24px,3.4vw,36px)">
        <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">
          <div class="search-bar" style="flex:1;min-width:240px">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4.2-4.2"/></svg>
            <label class="sr-only" for="exploreSearch">Search exhibits and contributors</label>
            <input id="exploreSearch" type="search" placeholder="Search exhibits, people, tags" autocomplete="off" value="${ui.esc(state.query)}" />
          </div>
          <button class="btn btn--ghost" type="button" id="surpriseBtn">Surprise me</button>
        </div>

        <div class="chip-row" id="roomChips">
          <button class="chip ${state.room === "all" ? "is-active" : ""}" type="button" data-room="all" aria-pressed="${state.room === "all"}">All rooms</button>
          ${ROOMS.map((r) => `<button class="chip ${state.room === r.id ? "is-active" : ""}" type="button" data-room="${r.id}" aria-pressed="${state.room === r.id}"><span style="width:8px;height:8px;border-radius:50%;background:${r.tint};box-shadow:inset 0 0 0 1px rgba(59,47,38,.15)"></span>${ui.esc(r.name)}</button>`).join("")}
        </div>

        <div style="display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap">
          <p class="eyebrow" id="resultCount"></p>
          <div style="display:flex;gap:8px;align-items:center">
            <label class="eyebrow" for="sortSelect">Sort</label>
            <select class="select" id="sortSelect" style="min-height:38px;padding:6px 40px 6px 12px;width:auto;font-size:12.5px">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="loved">Most loved</option>
            </select>
          </div>
        </div>
      </div>

      <div id="exploreResults" style="margin-top:26px"></div>
      <div id="peopleResults" style="margin-top:40px"></div>
    </div>
  </section>`;

  const grid = root.querySelector("#exploreResults");
  const people = root.querySelector("#peopleResults");
  const countEl = root.querySelector("#resultCount");
  const searchEl = root.querySelector("#exploreSearch");

  function paint() {
    const filtered = sortList(
      all.filter((e) => (state.room === "all" || e.roomId === state.room) && matches(e, state.query))
    );
    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "exhibit" : "exhibits"}${state.room !== "all" ? " in " + roomOf(state.room).name : ""}`;

    if (!filtered.length) {
      grid.innerHTML = ui.emptyState(
        "Nothing matches that yet",
        "Try a different word, or clear the room filter. If it truly does not exist, the museum is waiting for you to add it.",
        `<div class="btn-row" style="justify-content:center"><button class="btn btn--ghost" type="button" data-clear>Clear filters</button><a class="btn btn--gold" href="#/add">Add an exhibit</a></div>`
      );
      const clear = grid.querySelector("[data-clear]");
      if (clear) {
        clear.addEventListener("click", () => {
          state.query = "";
          state.room = "all";
          searchEl.value = "";
          root.querySelectorAll("[data-room]").forEach((chip) => {
            const on = chip.dataset.room === "all";
            chip.classList.toggle("is-active", on);
            chip.setAttribute("aria-pressed", String(on));
          });
          paint();
        });
      }
    } else {
      grid.innerHTML = `<div class="wall">${filtered.map((e) => ui.frameHtml(e, { url: urls.get(e.id) })).join("")}</div>`;
    }

    if (state.query) {
      const q = state.query.toLowerCase();
      const peopleHits = store.members.filter((m) => (m.name || "").toLowerCase().includes(q));
      people.innerHTML = peopleHits.length
        ? `<p class="eyebrow" style="margin-bottom:16px">People</p>
           <div class="member-grid">${peopleHits.map((m) => memberMini(m)).join("")}</div>`
        : "";
    } else {
      people.innerHTML = "";
    }
  }

  function memberMini(m) {
    const count = store.memberExhibits(m.id).length;
    return `<a class="member-card" href="#/member/${m.id}">
      ${ui.avatar(m)}
      <h3>${ui.esc(m.name)}</h3>
      <p class="member-role">${ui.esc(m.bio || "")}</p>
      <span class="member-stats"><span>${count} ${count === 1 ? "exhibit" : "exhibits"}</span></span>
    </a>`;
  }

  let timer = null;
  searchEl.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.query = searchEl.value;
      paint();
    }, 130);
  });

  root.querySelectorAll("[data-room]").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.room = chip.dataset.room;
      root.querySelectorAll("[data-room]").forEach((c) => {
        const on = c.dataset.room === state.room;
        c.classList.toggle("is-active", on);
        c.setAttribute("aria-pressed", String(on));
      });
      paint();
    });
  });

  root.querySelector("#sortSelect").addEventListener("change", (event) => {
    state.sort = event.target.value;
    paint();
  });

  root.querySelector("#surpriseBtn").addEventListener("click", () => {
    openRandomDiscovery(null);
  });

  paint();
}
