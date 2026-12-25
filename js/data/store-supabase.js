/* ============================================================
   Supabase data adapter, phase 1 (read only)
   ------------------------------------------------------------
   Same method names as js/data/store.js, so a view can be pointed at
   either one. In phase 1 this adapter only reads: the live site keeps
   using the local store until the schema has been reviewed and the demo
   content imported.

   Every write method exists and throws `read_only_phase_1`, so a view
   that calls one fails loudly instead of silently pretending to save.
   ============================================================ */

import { getSupabase, currentSession, myProfile, isConfigured } from "./supabase-client.js";

const READ_ONLY = "read_only_phase_1";

function notYet(method) {
  const error = new Error(READ_ONLY);
  error.detail = `${method} is not enabled in phase 1. Writes arrive in phase 3, after the schema and RLS are reviewed.`;
  throw error;
}

const EXHIBIT_FIELDS = [
  "id",
  "room_slug",
  "author_id",
  "title",
  "description",
  "kind",
  "media_path",
  "media_mime",
  "poster_path",
  "tags",
  "event_date",
  "is_hidden",
  "unlock_at",
  "created_at",
  "is_demo",
  "author:profiles!author_id(display_name, avatar_path)"
].join(", ");

function toExhibit(row, reactionRows) {
  const reactions = { heart: [], star: [], laugh: [], moon: [], spark: [] };
  (reactionRows || []).forEach((r) => {
    if (!reactions[r.kind]) reactions[r.kind] = [];
    reactions[r.kind].push(r.user_id);
  });
  const isDemo = Boolean(row.is_demo);
  return {
    id: row.id,
    title: row.title,
    roomId: row.room_slug,
    description: row.description || "",
    creatorId: row.author_id,
    /* Demo pieces say so in the attribution itself, so a sample can never be
       mistaken for something a member left. */
    creatorName: isDemo
      ? "The Museum, demo exhibit"
      : (row.author && row.author.display_name) || "A member",
    anonymous: !isDemo && !row.author_id,
    demo: isDemo,
    media: row.media_path
      ? [{ kind: row.kind === "video" ? "video" : row.kind === "audio" ? "audio" : "image", path: row.media_path, mime: row.media_mime }]
      : [],
    tags: row.tags || [],
    reactions,
    comments: [],
    hidden: row.is_hidden,
    seed: isDemo,
    unlockAt: row.unlock_at,
    createdAt: row.created_at
  };
}

export const storeSupabase = {
  mode: "read-only",
  configured: false,
  session: null,
  profile: null,

  async init() {
    this.configured = isConfigured();
    if (!this.configured) {
      return { ready: false, reason: "not_configured", mode: this.mode };
    }
    this.session = await currentSession();
    this.profile = this.session ? await myProfile() : null;
    const approved = Boolean(this.profile && this.profile.status === "approved");
    return {
      ready: Boolean(this.session),
      approved,
      status: this.profile ? this.profile.status : "signed_out",
      role: this.profile ? this.profile.role : null,
      mode: this.mode
    };
  },

  /* ---------- reads ---------- */

  async rooms() {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from("rooms")
      .select("slug, name, line, description, tint, hue, motif, position")
      .eq("is_active", true)
      .order("position");
    if (error) throw error;
    return data;
  },

  async exhibits(options = {}) {
    const supabase = await getSupabase();
    let query = supabase
      .from("exhibits")
      .select(`${EXHIBIT_FIELDS}, reactions(kind, user_id)`)
      .order("created_at", { ascending: false })
      .limit(options.limit || 200);
    if (options.room) query = query.eq("room_slug", options.room);
    if (options.author) query = query.eq("author_id", options.author);
    if (!options.includeHidden) query = query.eq("is_hidden", false);
    if (options.search) query = query.or(`title.ilike.%${options.search}%,description.ilike.%${options.search}%`);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map((row) => toExhibit(row, row.reactions));
  },

  async exhibit(id) {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from("exhibits")
      .select(`${EXHIBIT_FIELDS}, reactions(kind, user_id), comments(id, body, created_at, author:profiles!author_id(display_name))`)
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const exhibit = toExhibit(data, data.reactions);
    exhibit.comments = (data.comments || []).map((c) => ({
      id: c.id,
      name: (c.author && c.author.display_name) || "A member",
      text: c.body,
      at: c.created_at
    }));
    return exhibit;
  },

  /* A sealed capsule's words live in capsule_bodies and RLS returns them only
     once the date has passed (or to the author). A missing row means sealed. */
  async capsuleBody(exhibitId) {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from("capsule_bodies")
      .select("body")
      .eq("exhibit_id", exhibitId)
      .maybeSingle();
    if (error) throw error;
    return data ? data.body : null;
  },

  async members() {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from("profiles")
      .select("id, display_name, bio, avatar_path, joined_at")
      .eq("status", "approved")
      .order("joined_at");
    if (error) throw error;
    return data;
  },

  async guestbook() {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from("guestbook")
      .select("id, body, mark, created_at, author:profiles!author_id(display_name)")
      .eq("is_visible", true)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw error;
    return (data || []).map((row) => ({
      id: row.id,
      name: (row.author && row.author.display_name) || "A member",
      message: row.body,
      mark: row.mark,
      at: row.created_at
    }));
  },

  async timeline() {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from("timeline_events")
      .select("id, title, description, happened_on, exhibit_id")
      .order("happened_on", { ascending: false });
    if (error) throw error;
    return data;
  },

  async constellation() {
    const supabase = await getSupabase();
    const [members, edges] = await Promise.all([
      this.members(),
      supabase.from("constellation_edges").select("member_a, member_b, strength, note")
    ]);
    if (edges.error) throw edges.error;
    return { members, edges: edges.data || [] };
  },

  async stats() {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc("museum_stats");
    if (error) throw error;
    return data;
  },

  /* Private bucket: a short-lived signed URL, created on demand. */
  async mediaUrl(media) {
    if (!media || !media.path) return "";
    const supabase = await getSupabase();
    const { data, error } = await supabase.storage.from("museum").createSignedUrl(media.path, 3600);
    if (error) throw error;
    return data.signedUrl;
  },

  /* ---------- writes, phase 3 ---------- */

  async addExhibit() { return notYet("addExhibit"); },
  async updateExhibit() { return notYet("updateExhibit"); },
  async deleteExhibit() { return notYet("deleteExhibit"); },
  async react() { return notYet("react"); },
  async addComment() { return notYet("addComment"); },
  async addGuestEntry() { return notYet("addGuestEntry"); },
  async addMediaBlob() { return notYet("addMediaBlob"); },
  async recordDiscovery() { return notYet("recordDiscovery"); }
};

export default storeSupabase;
