import { store } from "../data/store.js";
import * as ui from "../ui/components.js";
import { getSession } from "../session.js";
import { signIn } from "../identity.js";
import { markSvg, GUEST_MARKS } from "../ui/marks.js";

export function destroy() {}

const MARKS = GUEST_MARKS;

export async function render(root) {
  const session = getSession();
  const entries = store.guestbook;

  root.innerHTML = `
  <section class="section page-top">
    <div class="wrap">
      <div class="page-head view-in">
        <p class="eyebrow eyebrow--gold">Guestbook</p>
        <h1>Sign the <em>book</em></h1>
        <p class="lede">A line at the door. Tell whoever comes next that you were here, and what you thought of the place.</p>
      </div>

      <div class="exhibit-layout" style="margin-top:clamp(26px,4vw,44px);align-items:start">
        <div class="guestbook-list">
          ${entries.length ? entries.map((entry) => `
            <article class="guest-entry">
              <p>${ui.esc(entry.message)}</p>
              <footer>
                <span class="guest-emoji" aria-hidden="true">${markSvg(entry.mark || "star", 17)}</span>
                <strong style="font-weight:500">${ui.esc(entry.name)}</strong>
                <span style="width:3px;height:3px;border-radius:50%;background:var(--ink-4)"></span>
                <span>${ui.esc(ui.fmtShort(entry.at))}</span>
              </footer>
            </article>`).join("")
            : ui.emptyState("The book is blank", "Be the first to write in it.")}
        </div>

        <aside>
          <form class="form" id="guestForm" style="padding:22px;border:1px solid var(--line-soft);border-radius:var(--radius);background:rgba(255,253,248,.7)">
            <div class="field">
              <label for="guestName">Your name</label>
              <input class="input" id="guestName" maxlength="40" required placeholder="Who is signing?" value="${ui.esc(session ? session.name : "")}" ${session ? "disabled" : ""} />
            </div>
            <div class="field">
              <label for="guestMessage">Your note</label>
              <textarea class="textarea" id="guestMessage" maxlength="400" required placeholder="One line for the door."></textarea>
            </div>
            <div class="field">
              <span class="field-label">Pick a mark</span>
              <div class="chip-row" id="emojiRow">
                ${MARKS.map((m, i) => `<button class="chip ${i === 0 ? "is-active" : ""}" type="button" data-mark="${m}" aria-pressed="${i === 0}" aria-label="${m}" style="min-width:44px;justify-content:center">${markSvg(m, 17)}</button>`).join("")}
              </div>
            </div>
            <button class="btn btn--gold btn--block" type="submit">Sign the guestbook</button>
            <p class="hint" id="guestError" style="color:#a4453a;min-height:16px"></p>
          </form>
        </aside>
      </div>
    </div>
  </section>`;

  let chosen = MARKS[0];
  const emojiRow = root.querySelector("#emojiRow");
  emojiRow.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-mark]");
    if (!btn) return;
    chosen = btn.dataset.mark;
    emojiRow.querySelectorAll("[data-mark]").forEach((el) => {
      const on = el.dataset.mark === chosen;
      el.classList.toggle("is-active", on);
      el.setAttribute("aria-pressed", String(on));
    });
  });

  const form = root.querySelector("#guestForm");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = root.querySelector("#guestMessage").value.trim();
    const nameField = root.querySelector("#guestName");
    const errorEl = root.querySelector("#guestError");
    errorEl.textContent = "";
    if (!message) {
      errorEl.textContent = "Write something first.";
      return;
    }
    let name = session ? session.name : "";
    if (!session) {
      const value = nameField.value.trim();
      if (!value) {
        errorEl.textContent = "Add your name, or use a nickname.";
        return;
      }
      const member = await signIn(value);
      name = member ? member.name : value;
    }
    await store.addGuestEntry({ name, message, mark: chosen });
    ui.toast("Signed. Welcome to the museum.");
    render(root);
  });
}
