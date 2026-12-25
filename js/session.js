/* Who is visiting, and the small flags this device remembers.
   The visitor pass is a demo identity: a name kept in this browser,
   the way a paper guest badge would be. */

const SESSION_KEY = "mou.session";
const DEVICE_KEY = "mou.device";
const FLAGS_KEY = "mou.flags";

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    /* storage full or blocked: the session just will not survive a reload */
  }
}

export function getSession() {
  const s = read(SESSION_KEY, null);
  if (!s || !s.name) return null;
  return s;
}

export function setSession(session) {
  if (!session) {
    try { localStorage.removeItem(SESSION_KEY); } catch (err) { /* ignore */ }
    return;
  }
  write(SESSION_KEY, { name: session.name, memberId: session.memberId, at: new Date().toISOString() });
}

export function deviceId() {
  let id = read(DEVICE_KEY, null);
  if (!id) {
    id = "dev_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    write(DEVICE_KEY, id);
  }
  return id;
}

export function actorId() {
  const s = getSession();
  return s && s.memberId ? s.memberId : deviceId();
}

export function flags() {
  return read(FLAGS_KEY, {});
}

export function setFlag(key, value) {
  const next = { ...flags(), [key]: value };
  write(FLAGS_KEY, next);
  return next;
}

export function hasSeen(key) {
  return !!flags()[key];
}
