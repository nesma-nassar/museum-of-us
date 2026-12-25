import { store } from "../data/store.js";
import * as ui from "../ui/components.js";
import { getSession } from "../session.js";

export function destroy() {}

export async function render(root, params) {
  if (params.id) return renderProfile(root, params.id);

  const contributors = store.members
    .map((m) => ({ m, count: store.memberExhibits(m.id).length }))
    .sort((a, b) => b.count - a.count || a.m.name.localeCompare(b.m.name));

  root.innerHTML = `
  <section class="section page-top">
    <div class="wrap">
      <div class="page-head view-in">
        <p class="eyebrow eyebrow--gold">Members</p>
        <h1>The people who <em>left something</em></h1>
        <p class="lede">Every name here is attached to at least one thing in the building. Open a name to see everything that person gave the museum.</p>
      </div>

      <div class="member-grid" style="margin-top:clamp(26px,4vw,44px)">
        ${contributors.map(({ m, count }) => `
          <a class="member-card" href="#/member/${m.id}">
            ${ui.avatar(m)}
            <h3>${ui.esc(m.name)}</h3>
            <p class="member-role">${ui.esc(m.bio || "No note yet.")}</p>
            <span class="member-stats">
              <span>${count} ${count === 1 ? "exhibit" : "exhibits"}</span>
              <span>since ${ui.esc(ui.fmtShort(m.joinedAt))}</span>
            </span>
          </a>`).join("")}
      </div>

      <div class="notice" style="margin-top:34px">
        <p>The names in this first version are part of the sample collection. When you add something, your name joins this list and stays on this device.</p>
      </div>
    </div>
  </section>`;
}

async function renderProfile(root, id) {
  const member = store.getMember(id);
  if (!member) {
    root.innerHTML = `<section class="section page-top"><div class="wrap">${ui.emptyState("No one by that name", "This member is not in the museum's list.", `<a class="btn btn--gold" href="#/members">All members</a>`)}</div></section>`;
    return;
  }
  const exhibits = store.memberExhibits(member.id);
  const urls = await ui.urlsFor(exhibits);
  const session = getSession();
  const isYou = session && session.memberId === member.id;
  const reactionTotal = exhibits.reduce((n, e) => n + Object.values(e.reactions || {}).reduce((a, b) => a + b.length, 0), 0);

  root.innerHTML = `
  <section class="section page-top">
    <div class="wrap">
      <nav class="crumbs" style="margin-bottom:22px" aria-label="Breadcrumb"><a href="#/members">Members</a><span>/</span><span>${ui.esc(member.name)}</span></nav>

      <div class="member-hero view-in">
        ${ui.avatar(member, "avatar--lg")}
        <div>
          <p class="eyebrow eyebrow--gold">${isYou ? "This is your visitor pass" : "Member"}</p>
          <h1>${ui.esc(member.name)}</h1>
          <p class="member-bio">${ui.esc(member.bio || "Has not written a note about themselves yet.")}</p>
        </div>
      </div>

      <div class="stat-grid" style="margin-bottom:clamp(30px,4vw,48px)">
        <div><div class="stat-num">${exhibits.length}</div><div class="stat-label">Exhibits</div></div>
        <div><div class="stat-num">${new Set(exhibits.map((e) => e.roomId)).size}</div><div class="stat-label">Rooms visited</div></div>
        <div><div class="stat-num">${reactionTotal}</div><div class="stat-label">Reactions received</div></div>
        <div><div class="stat-num">${ui.esc(ui.fmtShort(member.joinedAt))}</div><div class="stat-label">In the museum since</div></div>
      </div>

      ${exhibits.length
        ? `<div class="wall">${exhibits.map((e) => ui.frameHtml(e, { url: urls.get(e.id) })).join("")}</div>`
        : ui.emptyState("Nothing on the walls yet", `${member.name} has not left an exhibit yet.`, `<a class="btn btn--gold" href="#/add">Add one</a>`)}
    </div>
  </section>`;
}
