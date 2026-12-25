import { store } from "../data/store.js";
import { ROOMS, roomOf, motifSvg } from "../data/rooms.js";
import * as ui from "../ui/components.js";
import { getSession } from "../session.js";
import { signIn } from "../identity.js";

export function destroy() {
  stopRecording(true);
}

const MAX_ITEMS = 4;
const MAX_VIDEO = 60 * 1024 * 1024;
const MAX_AUDIO = 25 * 1024 * 1024;

let recorder = null;
let chunks = [];
let recStart = 0;
let recTimer = null;
let recBlob = null;
let recUrl = null;

function stopRecording(silent) {
  if (recTimer) {
    clearInterval(recTimer);
    recTimer = null;
  }
  if (recorder && recorder.state !== "inactive") {
    try { recorder.stop(); } catch (err) { /* already stopped */ }
  }
  if (silent) {
    recorder = null;
    chunks = [];
  }
}

async function compressImage(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const max = 1400;
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.84));
    bitmap.close && bitmap.close();
    return blob || file;
  } catch (err) {
    return file;
  }
}

function tomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export async function render(root, params) {
  const editing = params.edit ? store.getExhibit(params.edit) : null;
  const session = getSession();
  if (params.edit && !editing) {
    root.innerHTML = `<section class="section page-top"><div class="wrap">${ui.emptyState("Nothing to edit", "That exhibit is not in the museum any more.", `<a class="btn btn--gold" href="#/explore">Back to the museum</a>`)}</div></section>`;
    return;
  }
  if (editing && (!session || editing.creatorId !== session.memberId)) {
    root.innerHTML = `<section class="section page-top"><div class="wrap">${ui.emptyState("This is not yours to edit", "Only the person who left an exhibit can change it. You can still look at it, and leave a comment.", `<a class="btn btn--gold" href="#/exhibit/${editing.id}">Look at it instead</a>`)}</div></section>`;
    return;
  }

  const presetRoom = editing ? editing.roomId : (params.room && ROOMS.some((r) => r.id === params.room) ? params.room : "memory-hall");
  const presetName = editing ? editing.creatorName : (session ? session.name : "");
  const presetAnon = editing ? !!editing.anonymous : false;
  let media = editing ? (editing.media || []).filter((m) => m.blobId) : [];
  const existingMedia = editing ? (editing.media || []).filter((m) => m.artSeed) : [];

  root.innerHTML = `
  <section class="section page-top">
    <div class="wrap">
      <div class="page-head view-in">
        <p class="eyebrow eyebrow--gold">${editing ? "Editing an exhibit" : "Add your exhibit"}</p>
        <h1>${editing ? "Change what you <em>left here</em>" : "Leave a little piece of <em>yourself</em>"}</h1>
        <p class="lede">${editing ? "Only you can see these controls. Whatever you change shows up straight away." : "Choose a room, give it a title, tell us what it is. It takes about two minutes, and the museum keeps it on this device."}</p>
      </div>

      <div class="exhibit-layout" style="margin-top:clamp(26px,4vw,44px);align-items:start">
        <form class="form" id="addForm" novalidate>
          <div class="field">
            <span class="field-label">Where does it belong</span>
            <div class="room-picker" id="roomPicker">
              ${ROOMS.map((r) => `<button class="room-opt" type="button" data-room="${r.id}" aria-pressed="${r.id === presetRoom}">
                <span class="room-opt-swatch" style="--room-tint:${r.tint};background:${r.tint}"></span>
                <strong>${ui.esc(r.name)}</strong>
                <span>${ui.esc(r.prompt)}</span>
              </button>`).join("")}
            </div>
          </div>

          <div class="field">
            <label for="title">Title</label>
            <input class="input" id="title" name="title" maxlength="90" required placeholder="Give it a name" value="${editing ? ui.esc(editing.title) : ""}" />
            <span class="hint">Short is better. "The last morning on the balcony" works.</span>
          </div>

          <div class="field">
            <label for="description">What is it</label>
            <textarea class="textarea" id="description" name="description" maxlength="2000" required placeholder="Tell us what we are looking at, and why you kept it.">${editing ? ui.esc(editing.description) : ""}</textarea>
            <span class="hint"><span id="descCount">0</span> / 2000</span>
          </div>

          <div class="field">
            <span class="field-label">Something to look at or listen to (optional)</span>
            <div class="drop" id="drop">
              <strong>Add photos, a video or a sound file</strong>
              <span>Up to ${MAX_ITEMS} files. Images are resized for you.</span>
              <input type="file" id="fileInput" accept="image/*,video/*,audio/*" multiple />
            </div>
            <div class="media-strip" id="mediaStrip"></div>
          </div>

          <div class="field">
            <span class="field-label">Or record your voice</span>
            <div class="recorder" id="recorder">
              <span class="rec-dot" aria-hidden="true"></span>
              <span class="rec-time" id="recTime">0:00</span>
              <button class="btn btn--ghost btn--small" type="button" id="recBtn">Start recording</button>
              <span class="hint" id="recHint">A voice note, a song, a sound from a place you miss.</span>
            </div>
          </div>

          <div class="field" id="capsuleField" ${presetRoom === "time-capsule" ? "" : "hidden"}>
            <label for="unlockAt">Seal it until</label>
            <input class="input" type="date" id="unlockAt" name="unlockAt" min="${tomorrowIso()}" value="${editing && editing.unlockAt ? editing.unlockAt.slice(0, 10) : ""}" />
            <span class="hint">The words stay hidden until this day. You can still see that something is sealed.</span>
          </div>

          <div class="form-row">
            <div class="field">
              <label for="creatorName">Your name</label>
              <input class="input" id="creatorName" name="creatorName" maxlength="40" placeholder="So people know who left it" value="${ui.esc(presetName)}" />
            </div>
            <div class="field">
              <label for="tags">Tags (optional)</label>
              <input class="input" id="tags" name="tags" maxlength="120" placeholder="family, alexandria, 2019" value="${editing ? ui.esc((editing.tags || []).join(", ")) : ""}" />
            </div>
          </div>

          <label class="switch">
            <input type="checkbox" id="anonymous" ${presetAnon ? "checked" : ""} />
            <span class="switch-track" aria-hidden="true"></span>
            <span>Contribute anonymously</span>
          </label>

          <div class="btn-row" style="margin-top:6px">
            <button class="btn btn--gold" type="submit" id="submitBtn">${editing ? "Save changes" : "Place it in the museum"}</button>
            <a class="btn btn--quiet" href="${editing ? `#/exhibit/${editing.id}` : "#/explore"}">Cancel</a>
          </div>
          <p class="hint" id="formError" style="color:#a4453a;min-height:18px"></p>
        </form>

        <aside>
          <p class="eyebrow" style="margin-bottom:12px">How it will hang</p>
          <div id="previewPlaque"></div>
          <p class="hint" style="margin-top:14px;line-height:1.7">Every exhibit gets a plaque with your name, the title, the room and the date. That is the whole frame.</p>
        </aside>
      </div>
    </div>
  </section>`;

  const form = root.querySelector("#addForm");
  const roomPicker = root.querySelector("#roomPicker");
  const capsuleField = root.querySelector("#capsuleField");
  const mediaStrip = root.querySelector("#mediaStrip");
  const descEl = root.querySelector("#description");
  const descCount = root.querySelector("#descCount");
  const previewEl = root.querySelector("#previewPlaque");
  const errorEl = root.querySelector("#formError");
  let roomId = presetRoom;

  descCount.textContent = String(descEl.value.length);
  descEl.addEventListener("input", () => {
    descCount.textContent = String(descEl.value.length);
    updatePreview();
  });

  function updatePreview() {
    const room = roomOf(roomId);
    const title = form.querySelector("#title").value.trim() || "Untitled, for now";
    const anon = form.querySelector("#anonymous").checked;
    const name = anon ? "Anonymous" : (form.querySelector("#creatorName").value.trim() || "You");
    previewEl.innerHTML = `<div class="frame-mat" style="padding:10px">
        <div class="frame-art" style="display:grid;place-items:center;background:linear-gradient(160deg, ${room.tint}, #fffdf8);color:${room.hue}">
          ${motifSvg(room.motif, 54)}
        </div>
      </div>
      <div class="plaque">
        <div class="plaque-title">${ui.esc(title)}</div>
        <div class="plaque-meta"><span>${ui.esc(name)}</span><span class="dot"></span><span>${ui.esc(room.name)}</span></div>
      </div>`;
  }

  form.querySelector("#title").addEventListener("input", updatePreview);
  form.querySelector("#creatorName").addEventListener("input", updatePreview);
  form.querySelector("#anonymous").addEventListener("change", (event) => {
    form.querySelector("#creatorName").disabled = event.target.checked;
    updatePreview();
  });

  roomPicker.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-room]");
    if (!btn) return;
    roomId = btn.dataset.room;
    roomPicker.querySelectorAll("[data-room]").forEach((el) => {
      el.setAttribute("aria-pressed", String(el.dataset.room === roomId));
    });
    capsuleField.hidden = roomId !== "time-capsule";
    updatePreview();
  });

  function paintMedia() {
    const items = [];
    existingMedia.forEach((item, i) => {
      items.push(`<div class="media-thumb">
        <div style="display:grid;place-items:center;height:100%;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3)">Sample art</div>
      </div>`);
    });
    media.forEach((item, index) => {
      const label = item.kind === "video" ? "Video" : item.kind === "audio" ? "Audio" : "Image";
      items.push(`<div class="media-thumb" data-index="${index}">
        ${item.previewUrl ? `<img src="${item.previewUrl}" alt="">` : `<div style="display:grid;place-items:center;height:100%;color:var(--ink-3)">${label}</div>`}
        <span class="media-kind">${label}</span>
        <button type="button" aria-label="Remove this file" data-remove="${index}">&times;</button>
      </div>`);
    });
    mediaStrip.innerHTML = items.join("");
    mediaStrip.querySelectorAll("[data-remove]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.remove);
        const [removed] = media.splice(idx, 1);
        if (removed && removed.previewUrl) URL.revokeObjectURL(removed.previewUrl);
        paintMedia();
      });
    });
  }

  paintMedia();
  updatePreview();

  async function handleFiles(files) {
    errorEl.textContent = "";
    for (const file of files) {
      if (media.length >= MAX_ITEMS) {
        errorEl.textContent = `You can attach up to ${MAX_ITEMS} files to one exhibit.`;
        break;
      }
      let kind = "image";
      if (file.type.startsWith("video/")) kind = "video";
      else if (file.type.startsWith("audio/")) kind = "audio";
      else if (!file.type.startsWith("image/")) {
        errorEl.textContent = "That file type is not supported. Try an image, a video or a sound file.";
        continue;
      }
      if (kind === "video" && file.size > MAX_VIDEO) {
        errorEl.textContent = "That video is over 60 MB. A shorter clip will load faster for everyone.";
        continue;
      }
      if (kind === "audio" && file.size > MAX_AUDIO) {
        errorEl.textContent = "That sound file is over 25 MB. Try a shorter one.";
        continue;
      }
      let blob = file;
      if (kind === "image") blob = await compressImage(file);
      const stored = await store.addMediaBlob(blob, kind, file.name);
      if (!stored) {
        errorEl.textContent = "This browser would not let the museum store that file.";
        continue;
      }
      media.push({
        kind,
        blobId: stored.id,
        mime: stored.mime,
        name: file.name,
        previewUrl: kind === "image" ? URL.createObjectURL(blob) : ""
      });
    }
    paintMedia();
  }

  root.querySelector("#fileInput").addEventListener("change", (event) => {
    handleFiles([...event.target.files]);
    event.target.value = "";
  });

  const drop = root.querySelector("#drop");
  ["dragenter", "dragover"].forEach((name) => {
    drop.addEventListener(name, (event) => {
      event.preventDefault();
      drop.classList.add("is-over");
    });
  });
  ["dragleave", "drop"].forEach((name) => {
    drop.addEventListener(name, (event) => {
      event.preventDefault();
      drop.classList.remove("is-over");
    });
  });
  drop.addEventListener("drop", (event) => {
    if (event.dataTransfer && event.dataTransfer.files) handleFiles([...event.dataTransfer.files]);
  });

  /* ---------- voice recorder ---------- */

  const recBtn = root.querySelector("#recBtn");
  const recTime = root.querySelector("#recTime");
  const recHint = root.querySelector("#recHint");
  const recBox = root.querySelector("#recorder");

  recBtn.addEventListener("click", async () => {
    if (recorder && recorder.state === "recording") {
      stopRecording(false);
      return;
    }
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      recHint.textContent = "This browser cannot record audio. You can upload a sound file instead.";
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size) chunks.push(event.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        recBox.classList.remove("is-live");
        recBtn.textContent = "Start recording";
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        recorder = null;
        if (!blob.size) return;
        recBlob = blob;
        const stored = await store.addMediaBlob(blob, "audio", "recording.webm");
        if (stored) {
          media.push({ kind: "audio", blobId: stored.id, mime: stored.mime, name: "recording", previewUrl: "" });
          paintMedia();
          recHint.textContent = "Recording saved to this exhibit. Record again to add another.";
          ui.toast("Recording added");
        }
      };
      recorder.start();
      recStart = Date.now();
      recBox.classList.add("is-live");
      recBtn.textContent = "Stop recording";
      recHint.textContent = "Recording. Press stop when you are done.";
      recTimer = setInterval(() => {
        const s = Math.floor((Date.now() - recStart) / 1000);
        recTime.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
        if (s >= 300) stopRecording(false);
      }, 500);
    } catch (err) {
      recHint.textContent = "Microphone access was blocked. You can upload a sound file instead.";
    }
  });

  /* ---------- submit ---------- */

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorEl.textContent = "";
    const title = form.querySelector("#title").value.trim();
    const description = descEl.value.trim();
    const anon = form.querySelector("#anonymous").checked;
    const nameValue = form.querySelector("#creatorName").value.trim();
    const tags = form.querySelector("#tags").value.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 6);

    if (!title) {
      errorEl.textContent = "Give it a title first.";
      form.querySelector("#title").focus();
      return;
    }
    if (!description) {
      errorEl.textContent = "Tell us what it is. A sentence is enough.";
      descEl.focus();
      return;
    }
    if (!anon && !nameValue && !session) {
      errorEl.textContent = "Add your name, or tick anonymous.";
      form.querySelector("#creatorName").focus();
      return;
    }

    let unlockAt = null;
    if (roomId === "time-capsule") {
      const value = form.querySelector("#unlockAt").value;
      if (!value) {
        errorEl.textContent = "A time capsule needs a date to open.";
        return;
      }
      const when = new Date(value + "T09:00:00");
      if (when.getTime() < Date.now()) {
        errorEl.textContent = "Pick a day in the future for the capsule to open.";
        return;
      }
      unlockAt = when.toISOString();
    }

    const submitBtn = root.querySelector("#submitBtn");
    submitBtn.disabled = true;
    submitBtn.textContent = editing ? "Saving..." : "Placing it...";

    let member = session;
    if (!anon && nameValue) {
      member = await signIn(nameValue);
    }

    const payload = {
      title,
      roomId,
      description,
      tags,
      anonymous: anon,
      creatorId: member ? member.memberId || member.id : null,
      creatorName: anon ? "Anonymous" : (member ? member.name : nameValue || "Anonymous"),
      unlockAt,
      media: [...existingMedia, ...media.map((m) => ({ kind: m.kind, blobId: m.blobId, mime: m.mime, name: m.name }))]
    };

    try {
      const saved = editing
        ? await store.updateExhibit(editing.id, payload)
        : await store.addExhibit(payload);
      ui.toast(editing ? "Changes saved" : "It is in the museum");
      window.location.hash = `#/exhibit/${saved.id}`;
    } catch (err) {
      submitBtn.disabled = false;
      submitBtn.textContent = editing ? "Save changes" : "Place it in the museum";
      errorEl.textContent = "Something went wrong saving that. Try again, or use a smaller file.";
    }
  });
}
