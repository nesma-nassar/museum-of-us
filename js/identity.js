/* The visitor pass. A name, kept on this device, the way a paper
   badge works at a real museum. Signing in with a name that already
   exists in the members list reuses that member, so a person who
   comes back on the same phone keeps their exhibits. */

import { store } from "./data/store.js";
import { getSession, setSession } from "./session.js";

const ACCENTS = ["#e3c2bd", "#c5d2be", "#c2d1de", "#d3c7e0", "#eed3b5", "#a9c3bf", "#d8b7a3", "#c9dccf"];

export function currentName() {
  const s = getSession();
  return s ? s.name : "";
}

export async function signIn(name) {
  const clean = String(name || "").trim().replace(/\s+/g, " ").slice(0, 40);
  if (!clean) return null;
  const existing = store.findMemberByName(clean);
  if (existing) {
    setSession({ name: existing.name, memberId: existing.id });
    return existing;
  }
  const member = {
    id: "m_" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3),
    name: clean,
    bio: "",
    joinedAt: new Date().toISOString(),
    accent: ACCENTS[Math.floor(Math.random() * ACCENTS.length)],
    seed: false
  };
  await store.upsertMember(member);
  setSession({ name: member.name, memberId: member.id });
  return member;
}

export function signOut() {
  setSession(null);
}
