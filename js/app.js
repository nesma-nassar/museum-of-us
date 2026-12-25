/* The Museum of Us, application shell.
   Hash routing keeps the whole museum inside one static page, which
   is what lets it live on GitHub Pages with no server at all. */

import { store } from "./data/store.js";
import * as ui from "./ui/components.js";
import { getSession } from "./session.js";
import { signIn, signOut } from "./identity.js";

const viewEl = document.getElementById("view");
const head = document.getElementById("siteHead");
const chip = document.getElementById("visitorChip");
const chipName = document.getElementById("visitorName");
const menuToggle = document.getElementById("menuToggle");
const mobileMenu = document.getElementById("mobileMenu");

const VIEWS = {
  "": () => import("./views/home.js"),
  explore: () => import("./views/explore.js"),
  rooms: () => import("./views/rooms.js"),
  room: () => import("./views/room.js"),
  exhibit: () => import("./views/exhibit.js"),
  add: () => import("./views/add.js"),
  members: () => import("./views/members.js"),
  member: () => import("./views/members.js"),
  guestbook: () => import("./views/guestbook.js"),
  timeline: () => import("./views/timeline.js")
};

const NAV_KEY = {
  "": "home",
  explore: "explore",
  rooms: "rooms",
  room: "rooms",
  exhibit: "explore",
  add: "add",
  members: "members",
  member: "members",
  guestbook: "guestbook",
  timeline: "timeline"
};

let currentView = null;
let renderToken = 0;

function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const [pathPart, queryPart] = raw.split("?");
  const segments = pathPart.split("/").filter(Boolean);
  const params = {};
  if (queryPart) {
    new URLSearchParams(queryPart).forEach((value, key) => {
      params[key] = value;
    });
  }
  const route = segments[0] || "";
  if (segments[1]) params.id = decodeURIComponent(segments[1]);
  return { route, params };
}

function setNav(route) {
  const key = NAV_KEY[route] || "";
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === key) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function syncHeader(route) {
  const solid = route !== "" || window.scrollY > 24;
  head.classList.toggle("is-solid", solid);
}

function syncChip() {
  const session = getSession();
  if (!chip || !chipName) return;
  chip.classList.toggle("is-signed", !!session);
  chipName.textContent = session ? session.name : "Visitor";
  chip.setAttribute("aria-label", session ? `Visitor pass for ${session.name}` : "Set up your visitor pass");
}

function openPass() {
  const session = getSession();
  ui.openModal(`
    ${ui.modalHead(session ? "Your visitor pass" : "Make a visitor pass", session ? "This is the name on your exhibits." : "A name is all the museum asks for. It stays on this device.")}
    <form class="form" id="passForm">
      <div class="field">
        <label for="passName">Name</label>
        <input class="input" id="passName" maxlength="40" required placeholder="Your name" value="${session ? ui.esc(session.name) : ""}" />
        <span class="hint">Use the same name next time and your exhibits stay yours.</span>
      </div>
      <div class="btn-row">
        <button class="btn btn--gold" type="submit">${session ? "Save" : "Take the pass"}</button>
        ${session ? `<button class="btn btn--quiet" type="button" id="signOutBtn">Leave the museum</button>` : ""}
      </div>
      ${session ? `<p class="hint">Leaving only clears the pass on this device. Your exhibits stay where they are.</p>` : ""}
    </form>`, (body) => {
    const form = body.querySelector("#passForm");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const name = body.querySelector("#passName").value.trim();
      if (!name) return;
      await signIn(name);
      syncChip();
      ui.closeModal();
      ui.toast(`Welcome, ${name}`);
      render();
    });
    const out = body.querySelector("#signOutBtn");
    if (out) {
      out.addEventListener("click", () => {
        signOut();
        syncChip();
        ui.closeModal();
        ui.toast("Pass cleared");
        render();
      });
    }
  });
}

function notFound() {
  viewEl.innerHTML = `<section class="section page-top"><div class="wrap">${ui.emptyState(
    "This corridor does not exist",
    "The museum has eight rooms and no basements. Try the map instead.",
    `<a class="btn btn--gold" href="#/rooms">All the rooms</a>`
  )}</div></section>`;
}

async function render() {
  const token = ++renderToken;
  const { route, params } = parseHash();
  const loader = VIEWS[route];

  if (currentView && typeof currentView.destroy === "function") {
    try { currentView.destroy(); } catch (err) { console.warn(err); }
  }
  currentView = null;

  setNav(route);
  syncHeader(route);

  if (!loader) {
    notFound();
    return;
  }

  try {
    const mod = await loader();
    if (token !== renderToken) return;
    currentView = mod;
    viewEl.innerHTML = "";
    await mod.render(viewEl, params);
    if (token !== renderToken) return;
  } catch (err) {
    console.error(err);
    viewEl.innerHTML = `<section class="section page-top"><div class="wrap">${ui.emptyState(
      "The museum dropped a key",
      "Something went wrong loading this room. Reloading usually fixes it.",
      `<a class="btn btn--gold" href="#/">Back to the entrance</a>`
    )}</div></section>`;
  }
}

function onRouteChange() {
  window.scrollTo({ top: 0, behavior: "auto" });
  render();
}

function toggleMenu(force) {
  const open = typeof force === "boolean" ? force : mobileMenu.hidden;
  if (open) {
    mobileMenu.hidden = false;
    requestAnimationFrame(() => mobileMenu.classList.add("is-open"));
    menuToggle.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
  } else {
    mobileMenu.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    setTimeout(() => {
      if (menuToggle.getAttribute("aria-expanded") === "false") mobileMenu.hidden = true;
    }, 300);
  }
}

async function boot() {
  await store.init();
  syncChip();

  window.addEventListener("hashchange", onRouteChange);
  window.addEventListener("scroll", () => syncHeader(parseHash().route), { passive: true });

  if (chip) chip.addEventListener("click", openPass);
  if (menuToggle) {
    menuToggle.addEventListener("click", () => toggleMenu());
  }
  if (mobileMenu) {
    mobileMenu.addEventListener("click", (event) => {
      if (event.target.closest("a")) toggleMenu(false);
    });
  }
  const dialog = document.getElementById("modal");
  if (dialog) {
    dialog.addEventListener("close", () => {
      document.getElementById("modalBody").innerHTML = "";
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !mobileMenu.hidden) toggleMenu(false);
  });

  if (!window.location.hash) {
    window.location.hash = "#/";
  }
  render();
}

boot();
