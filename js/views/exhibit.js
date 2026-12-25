import { store } from "../data/store.js";
import { roomOf, motifSvg } from "../data/rooms.js";
import * as ui from "../ui/components.js";
import { getSession, actorId } from "../session.js";
import { signIn } from "../identity.js";
import { markFound } from "./discover.js";
import { markSvg, REACTION_MARKS } from "../ui/marks.js";

export function destroy() {}

const REACTIONS = REACTION_MARKS.map((r) => ({ key: r.mark, label: r.label }));

function stageHtml(exhibit, media, url, locked) {
  if (locked) {
    return `<div class="exhibit-stage-inner frame-art--locked">
      <div class="frame-art-inner" style="height:100%"><img src="${url}" alt="" style="width:100%;height:100%;object-fit:cover"></div>
      <div class="frame-lock">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>
        <span>Sealed until ${ui.esc(ui.fmtDate(exhibit.unlockAt))}</span>
      </div>
    </div>`;
  }
  if (!media) {
    const room = roomOf(exhibit.roomId);
    return `<div class="exhibit-stage-inner" style="color:${room.hue};opacity:.55;display:grid;place-items:center">${motifSvg(room.motif, 90)}</div>`;
  }
  if (media.kind === "audio") {
    if (media.sample) {
      return `<div class="exhibit-stage-inner is-audio">
        <div class="audio-stage">
          ${ui.waveform(exhibit.id)}
          <p style="font-size:12px;color:var(--ink-3);text-align:center;max-width:34ch">This is a sample exhibit, so the recording itself is not included.${media.duration ? " It runs about " + ui.esc(media.duration) + "." : ""} Your own recordings will play right here.</p>
        </div>
      </div>`;
    }
    return `<div class="exhibit-stage-inner is-audio">
      <div class="audio-stage">
        ${ui.waveform(exhibit.id)}
        <audio controls preload="metadata" src="${url}"></audio>
      </div>
    </div>`;
  }
  if (media.kind === "video") {
    if (media.sample) {
      return `<div class="exhibit-stage-inner"><img src="${url}" alt="${ui.esc(exhibit.title)}"></div>`;
    }
    return `<div class="exhibit-stage-inner"><video controls playsinline preload="metadata" src="${url}"></video></div>`;
  }
  const isDoc = media.style === "document" || media.style === "poster";
  return `<div class="exhibit-stage-inner ${isDoc ? "is-doc" : ""}"><img src="${url}" alt="${ui.esc(exhibit.title)}"></div>`;
}

function reactionsHtml(exhibit) {
  const actor = actorId();
  return REACTIONS.map((r) => {
    const list = (exhibit.reactions && exhibit.reactions[r.key]) || [];
    const mine = list.includes(actor);
    return `<button class="react-btn ${mine ? "is-mine" : ""}" type="button" data-react="${r.key}" aria-pressed="${mine}" title="${r.label}">
      ${markSvg(r.key, 17)}<span class="react-count">${list.length}</span><span class="sr-only">${r.label}</span>
    </button>`;
  }).join("");
}

function commentsHtml(exhibit) {
  const comments = exhibit.comments || [];
  return comments.length
    ? comments.map((c) => `<div class="comment">
        <div class="comment-head"><strong>${ui.esc(c.name)}</strong><time>${ui.esc(ui.timeAgo(c.at))}</time></div>
        <p>${ui.esc(c.text)}</p>
      </div>`).join("")
    : `<p style="font-size:13.5px;color:var(--ink-4)">No one has written on this wall yet.</p>`;
}

export async function render(root, params) {
  const exhibit = store.getExhibit(params.id);
  if (!exhibit) {
    root.innerHTML = `<section class="section page-top"><div class="wrap">${ui.emptyState(
      "This exhibit is not here",
      "It may have been taken down by the person who made it, or the link is wrong.",
      `<a class="btn btn--gold" href="#/explore">Back to the museum</a>`
    )}</div></section>`;
    return;
  }

  markFound(exhibit.id);
  const room = roomOf(exhibit.roomId);
  const locked = ui.capsuleLocked(exhibit);
  const media = ui.primaryMedia(exhibit);
  const url = await ui.mediaUrl(exhibit, media);
  const session = getSession();
  const mine = session && exhibit.creatorId === session.memberId;
  const related = store
    .exhibitsInRoom(room.id)
    .filter((e) => e.id !== exhibit.id && !ui.capsuleLocked(e))
    .slice(0, 3);
  const relatedUrls = await ui.urlsFor(related);
  const member = exhibit.creatorId ? store.getMember(exhibit.creatorId) : null;

  root.innerHTML = `
  <section class="exhibit-page">
    <div class="wrap">
      <nav class="crumbs" style="margin-bottom:18px" aria-label="Breadcrumb">
        <a href="#/explore">Explore</a><span>/</span><a href="#/room/${room.id}">${ui.esc(room.name)}</a>
      </nav>

      <div class="exhibit-layout view-in">
        <div>
          <div class="exhibit-stage">${stageHtml(exhibit, media, url, locked)}</div>
          ${locked ? `<div class="capsule-box" style="margin-top:16px">
              <p class="countdown">${ui.esc(ui.countdown(exhibit.unlockAt))}<small>until this capsule opens</small></p>
            </div>` : ""}
        </div>

        <div class="exhibit-info">
          <p class="eyebrow eyebrow--gold">${ui.esc(room.name)}</p>
          <h1>${ui.esc(exhibit.title)}</h1>
          <div class="exhibit-meta">
            ${exhibit.anonymous ? `<span>Anonymous</span>` : member
              ? `<a href="#/member/${member.id}">${ui.esc(exhibit.creatorName)}</a>`
              : `<span>${ui.esc(exhibit.creatorName)}</span>`}
            <span style="width:3px;height:3px;border-radius:50%;background:var(--ink-4)"></span>
            <span>${ui.esc(ui.fmtDate(exhibit.createdAt))}</span>
            ${ui.sampleBadge(exhibit)}
            ${exhibit.hidden ? `<span class="badge-sample" style="border-style:solid">Found by you</span>` : ""}
          </div>

          ${locked
            ? `<p class="exhibit-desc" style="color:var(--ink-3)">This capsule is sealed. ${ui.esc(exhibit.anonymous ? "Someone" : exhibit.creatorName)} wrote it on ${ui.esc(ui.fmtDate(exhibit.createdAt))} and asked the museum to keep it until ${ui.esc(ui.fmtDate(exhibit.unlockAt))}. The words open on that day.</p>`
            : `<p class="exhibit-desc">${ui.esc(exhibit.description)}</p>`}

          ${(exhibit.tags || []).length ? `<div class="chip-row" style="margin-bottom:22px">${exhibit.tags.map((t) => `<a class="tag" href="#/explore?q=${encodeURIComponent(t)}">${ui.esc(t)}</a>`).join("")}</div>` : ""}

          <div class="exhibit-side-block">
            <h3>Leave a mark</h3>
            <div class="reactions" id="reactions">${reactionsHtml(exhibit)}</div>
          </div>

          <div class="exhibit-side-block">
            <h3>Written on the wall</h3>
            <div id="comments">${commentsHtml(exhibit)}</div>
            <form class="form" id="commentForm" style="margin-top:16px;gap:10px">
              ${session ? "" : `<div class="field"><label for="commentName">Your name</label><input class="input" id="commentName" name="name" maxlength="40" placeholder="Who is writing?" required></div>`}
              <div class="field">
                <label class="sr-only" for="commentText">Your comment</label>
                <textarea class="textarea" id="commentText" name="text" maxlength="600" placeholder="Say something about this piece" style="min-height:90px" required></textarea>
              </div>
              <div class="btn-row">
                <button class="btn btn--ink btn--small" type="submit">Post comment</button>
                <button class="btn btn--quiet btn--small" type="button" id="copyLink">Copy link</button>
              </div>
            </form>
          </div>

          ${mine ? `<div class="owner-tools">
            <a class="btn btn--ghost btn--small" href="#/add?edit=${exhibit.id}">Edit this exhibit</a>
            <button class="btn btn--quiet btn--small" type="button" id="deleteExhibit" style="color:#a4453a">Delete it</button>
          </div>` : ""}
        </div>
      </div>

      ${related.length ? `<section class="section section--tight" style="padding-top:clamp(40px,6vw,72px)">
        <div class="section-head"><div><p class="eyebrow eyebrow--gold">In the same room</p><h2 style="font-size:clamp(24px,3vw,34px)">More from ${ui.esc(room.name)}</h2></div>
        <a class="btn btn--quiet" href="#/room/${room.id}">See the whole room</a></div>
        <div class="exhibit-grid">${related.map((e) => ui.frameHtml(e, { url: relatedUrls.get(e.id) })).join("")}</div>
      </section>` : ""}
    </div>
  </section>`;

  const reactionsEl = root.querySelector("#reactions");
  reactionsEl.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-react]");
    if (!btn) return;
    const emoji = btn.dataset.react;
    const updated = await store.react(exhibit.id, emoji, actorId());
    if (!updated) return;
    reactionsEl.innerHTML = reactionsHtml(updated);
    const fresh = reactionsEl.querySelector(`[data-react="${emoji}"]`);
    if (fresh) {
      fresh.classList.add("pop");
      setTimeout(() => fresh.classList.remove("pop"), 420);
    }
  });

  const form = root.querySelector("#commentForm");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = form.querySelector("#commentText").value.trim();
    if (!text) return;
    let name = session ? session.name : "";
    if (!session) {
      const nameField = form.querySelector("#commentName");
      const value = nameField ? nameField.value.trim() : "";
      if (!value) return;
      const created = await signIn(value);
      name = created ? created.name : value;
    }
    const comment = await store.addComment(exhibit.id, { name, text });
    if (comment) {
      root.querySelector("#comments").innerHTML = commentsHtml(store.getExhibit(exhibit.id));
      form.querySelector("#commentText").value = "";
      ui.toast("Written on the wall");
      const nameField = form.querySelector("#commentName");
      if (nameField) nameField.closest(".field").remove();
    }
  });

  const copyBtn = root.querySelector("#copyLink");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const link = `${location.origin}${location.pathname}#/exhibit/${exhibit.id}`;
      try {
        await navigator.clipboard.writeText(link);
        ui.toast("Link copied");
      } catch (err) {
        ui.toast("Copy failed, the address is in your browser bar");
      }
    });
  }

  const del = root.querySelector("#deleteExhibit");
  if (del) {
    del.addEventListener("click", () => {
      ui.openModal(`
        ${ui.modalHead("Delete this exhibit?")}
        <p style="color:var(--ink-2);font-size:14.5px;line-height:1.7">"${ui.esc(exhibit.title)}" will be removed from the museum, along with its comments and reactions. This cannot be undone.</p>
        <div class="btn-row" style="margin-top:22px;justify-content:flex-end">
          <button class="btn btn--ghost" type="button" data-close>Keep it</button>
          <button class="btn btn--ink" type="button" id="confirmDelete">Delete it</button>
        </div>`, (body) => {
        body.querySelector("#confirmDelete").addEventListener("click", async () => {
          await store.deleteExhibit(exhibit.id);
          ui.closeModal();
          ui.toast("Exhibit removed");
          location.hash = `#/room/${room.id}`;
        });
      });
    });
  }
}
