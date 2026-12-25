/* ============================================================
   Data layer
   ------------------------------------------------------------
   The whole museum lives behind this module. Today it persists
   to IndexedDB in the visitor's own browser. To move it to a
   real backend later, reimplement the same handful of methods
   (listed on `store.api`) with fetch calls: no view imports
   IndexedDB, and no view touches storage directly.
   ============================================================ */

import { SEED, SEED_VERSION } from "./seed.js";

const DB_NAME = "museum-of-us";
const DB_VERSION = 1;
const STORES = ["exhibits", "media", "members", "guestbook", "meta"];

let dbPromise = null;
let persistent = true;
const urlCache = new Map();

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      persistent = false;
      resolve(null);
      return;
    }
    let req;
    try {
      req = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (err) {
      persistent = false;
      resolve(null);
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      STORES.forEach((name) => {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: name === "meta" ? "key" : "id" });
        }
      });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      persistent = false;
      resolve(null);
    };
  });
  return dbPromise;
}

function run(storeName, mode, fn) {
  return openDb().then((db) => {
    if (!db) return null;
    return new Promise((resolve, reject) => {
      let tx;
      try {
        tx = db.transaction(storeName, mode);
      } catch (err) {
        reject(err);
        return;
      }
      const os = tx.objectStore(storeName);
      let request;
      try {
        request = fn(os);
      } catch (err) {
        reject(err);
        return;
      }
      tx.oncomplete = () => resolve(request ? request.result : null);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  });
}

function readAll(storeName) {
  return run(storeName, "readonly", (os) => os.getAll());
}

function put(storeName, value) {
  return run(storeName, "readwrite", (os) => os.put(value));
}

function remove(storeName, key) {
  return run(storeName, "readwrite", (os) => os.delete(key));
}

const uid = (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const listeners = new Set();

function emit(change) {
  listeners.forEach((fn) => {
    try { fn(change); } catch (err) { console.warn(err); }
  });
}

const state = {
  exhibits: [],
  members: [],
  guestbook: [],
  seeded: false,
  persistent: true
};

async function seedIfNeeded() {
  const meta = (await run("meta", "readonly", (os) => os.get("seed"))) || null;
  const current = meta && meta.value ? meta.value : 0;
  if (current >= SEED_VERSION) return;

  const stored = await readAll("exhibits");
  // Sample pieces are refreshed when the sample set changes; anything a
  // visitor made is never touched.
  if (current > 0 && current < 4) {
    for (const item of stored) {
      if (item.seed) await remove("exhibits", item.id);
    }
  }
  const existing = new Set((await readAll("exhibits")).map((e) => e.id));
  for (const exhibit of SEED.exhibits) {
    if (!existing.has(exhibit.id)) await put("exhibits", exhibit);
  }
  const existingMembers = new Set((await readAll("members")).map((m) => m.id));
  for (const member of SEED.members) {
    if (!existingMembers.has(member.id)) await put("members", member);
  }
  const existingGuest = new Set((await readAll("guestbook")).map((g) => g.id));
  for (const entry of SEED.guestbook) {
    if (!existingGuest.has(entry.id)) await put("guestbook", entry);
  }
  await put("meta", { key: "seed", value: SEED_VERSION });
  state.seeded = true;
}

async function reload() {
  const [exhibits, members, guestbook] = await Promise.all([
    readAll("exhibits"),
    readAll("members"),
    readAll("guestbook")
  ]);
  state.exhibits = (exhibits || []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  state.members = (members || []).sort((a, b) => new Date(a.joinedAt || 0) - new Date(b.joinedAt || 0));
  state.guestbook = (guestbook || []).sort((a, b) => new Date(b.at) - new Date(a.at));
}

export const store = {
  get persistent() { return persistent; },
  get exhibits() { return state.exhibits; },
  get members() { return state.members; },
  get guestbook() { return state.guestbook; },

  async init() {
    await openDb();
    if (persistent) {
      await seedIfNeeded().catch((err) => console.warn("seed failed", err));
      await reload().catch((err) => console.warn("load failed", err));
    }
    if (!state.exhibits.length) {
      state.exhibits = [...SEED.exhibits].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      state.members = [...SEED.members];
      state.guestbook = [...SEED.guestbook];
    }
    return store;
  },

  onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  /* ---------- exhibits ---------- */

  getExhibit(id) {
    return state.exhibits.find((e) => e.id === id) || null;
  },

  exhibitsInRoom(roomId) {
    return state.exhibits.filter((e) => e.roomId === roomId);
  },

  visibleExhibits() {
    return state.exhibits.filter((e) => !e.hidden);
  },

  async addExhibit(input) {
    const now = new Date().toISOString();
    const exhibit = {
      id: uid("ex"),
      title: (input.title || "Untitled").trim(),
      roomId: input.roomId,
      description: (input.description || "").trim(),
      creatorId: input.creatorId || null,
      creatorName: input.creatorName || "Anonymous",
      anonymous: !!input.anonymous,
      media: input.media || [],
      tags: input.tags || [],
      reactions: {},
      comments: [],
      hidden: !!input.hidden,
      seed: false,
      unlockAt: input.unlockAt || null,
      createdAt: now,
      updatedAt: now
    };
    state.exhibits.unshift(exhibit);
    if (persistent) await put("exhibits", exhibit);
    emit({ type: "exhibit:add", id: exhibit.id });
    return exhibit;
  },

  async updateExhibit(id, patch) {
    const exhibit = store.getExhibit(id);
    if (!exhibit) return null;
    const next = { ...exhibit, ...patch, updatedAt: new Date().toISOString() };
    const idx = state.exhibits.findIndex((e) => e.id === id);
    if (idx >= 0) state.exhibits[idx] = next;
    if (persistent) await put("exhibits", next);
    emit({ type: "exhibit:update", id });
    return next;
  },

  async deleteExhibit(id) {
    const exhibit = store.getExhibit(id);
    if (!exhibit) return false;
    state.exhibits = state.exhibits.filter((e) => e.id !== id);
    if (persistent) await remove("exhibits", id);
    for (const item of exhibit.media || []) {
      if (item.blobId) await remove("media", item.blobId);
    }
    emit({ type: "exhibit:delete", id });
    return true;
  },

  async react(id, emoji, actorId) {
    const exhibit = store.getExhibit(id);
    if (!exhibit) return null;
    const reactions = { ...(exhibit.reactions || {}) };
    const list = new Set(reactions[emoji] || []);
    if (list.has(actorId)) list.delete(actorId);
    else list.add(actorId);
    reactions[emoji] = [...list];
    return store.updateExhibit(id, { reactions });
  },

  async addComment(id, comment) {
    const exhibit = store.getExhibit(id);
    if (!exhibit) return null;
    const entry = { id: uid("c"), at: new Date().toISOString(), ...comment };
    const comments = [...(exhibit.comments || []), entry];
    await store.updateExhibit(id, { comments });
    return entry;
  },

  /* ---------- media ---------- */

  async addMediaBlob(blob, kind, name) {
    const id = uid("m");
    const record = { id, blob, kind, name: name || "", mime: blob.type || "" };
    if (persistent) {
      try {
        await put("media", record);
      } catch (err) {
        console.warn("media store failed", err);
        return null;
      }
    } else {
      urlCache.set(id, URL.createObjectURL(blob));
      return { id, kind, mime: record.mime, name: record.name };
    }
    return { id, kind, mime: record.mime, name: record.name };
  },

  async mediaUrl(item) {
    if (!item || !item.blobId) return "";
    if (urlCache.has(item.blobId)) return urlCache.get(item.blobId);
    const record = persistent ? await run("media", "readonly", (os) => os.get(item.blobId)) : null;
    if (!record || !record.blob) return "";
    const url = URL.createObjectURL(record.blob);
    urlCache.set(item.blobId, url);
    return url;
  },

  /* ---------- members ---------- */

  getMember(id) {
    return state.members.find((m) => m.id === id) || null;
  },

  findMemberByName(name) {
    const clean = (name || "").trim().toLowerCase();
    if (!clean) return null;
    return state.members.find((m) => (m.name || "").toLowerCase() === clean) || null;
  },

  async upsertMember(member) {
    const existing = store.getMember(member.id);
    const next = { ...(existing || { joinedAt: new Date().toISOString() }), ...member };
    const idx = state.members.findIndex((m) => m.id === member.id);
    if (idx >= 0) state.members[idx] = next;
    else state.members.push(next);
    if (persistent) await put("members", next);
    emit({ type: "member:update", id: next.id });
    return next;
  },

  memberExhibits(id) {
    return state.exhibits.filter((e) => e.creatorId === id);
  },

  /* ---------- guestbook ---------- */

  async addGuestEntry(entry) {
    const record = { id: uid("g"), at: new Date().toISOString(), ...entry };
    state.guestbook.unshift(record);
    if (persistent) await put("guestbook", record);
    emit({ type: "guestbook:add", id: record.id });
    return record;
  },

  /* ---------- derived ---------- */

  contributors() {
    const ids = new Set(state.exhibits.map((e) => e.creatorId).filter(Boolean));
    return state.members.filter((m) => ids.has(m.id));
  },

  stats() {
    const exhibits = state.exhibits;
    const reactionCount = exhibits.reduce((sum, e) => {
      return sum + Object.values(e.reactions || {}).reduce((n, list) => n + list.length, 0);
    }, 0);
    const contributorIds = new Set(exhibits.map((e) => e.creatorId).filter(Boolean));
    return {
      exhibits: exhibits.length,
      contributors: contributorIds.size,
      rooms: new Set(exhibits.map((e) => e.roomId)).size,
      reactions: reactionCount,
      comments: exhibits.reduce((n, e) => n + (e.comments || []).length, 0),
      notes: state.guestbook.length
    };
  }
};
