/* ============================================================
   Sample collection
   ------------------------------------------------------------
   The museum opens with a believable collection so it feels
   inhabited on the first visit. Every one of these is clearly
   marked as a sample in the interface. They are invented, not
   contributed by real people.
   ============================================================ */

export const SEED_VERSION = 4;

const member = (id, name, bio, joinedAt, accent) => ({ id, name, bio, joinedAt, accent, seed: true });

export const SEED_MEMBERS = [
  member("seed-m-1", "Yara", "Keeps receipts, ticket stubs and every voice note anyone ever sent her.", "2025-11-14", "#e3c2bd"),
  member("seed-m-2", "Omar", "Architecture student. Draws buildings he will never build.", "2025-11-16", "#c5d2be"),
  member("seed-m-3", "Hana", "Collects sounds. Four hundred recordings of rain and counting.", "2025-12-02", "#c2d1de"),
  member("seed-m-4", "Seif", "Says he is not a photographer. Is a photographer.", "2026-01-08", "#d8b7a3"),
  member("seed-m-5", "Nour", "Writes letters she never sends, then sends them a year later.", "2026-02-19", "#d3c7e0"),
  member("seed-m-6", "Malak", "Finds strange objects on the street and takes them home.", "2026-03-27", "#eed3b5"),
  member("seed-m-7", "Karim", "Makes things at three in the morning and shows nobody until morning.", "2026-05-11", "#c9dccf"),
  member("seed-m-8", "Layla", "Has kept a list of dreams in her notes app since 2019.", "2026-07-04", "#a9c3bf")
];

const exhibit = (o) => ({
  id: o.id,
  title: o.title,
  roomId: o.roomId,
  description: o.description,
  creatorId: o.creatorId,
  creatorName: o.creatorName,
  anonymous: !!o.anonymous,
  media: o.media || [],
  tags: o.tags || [],
  reactions: o.reactions || {},
  comments: o.comments || [],
  hidden: !!o.hidden,
  seed: true,
  unlockAt: o.unlockAt || null,
  createdAt: o.createdAt,
  updatedAt: o.createdAt
});

const img = (seed, style, tone) => ({ kind: "image", artSeed: seed, style: style || "photo", tone: tone || null });
const aud = (seed, duration) => ({ kind: "audio", sample: true, artSeed: seed, duration });
const vid = (seed, duration) => ({ kind: "video", sample: true, artSeed: seed, duration });

const like = (...ids) => ({ heart: ids, star: ids.slice(0, 2), moon: ids.slice(0, 1) });

export const SEED_EXHIBITS = [
  /* ---------------- Memory Hall ---------------- */
  exhibit({
    id: "seed-ex-01", roomId: "memory-hall", creatorId: "seed-m-1", creatorName: "Yara",
    title: "The last morning on the balcony",
    description: "We emptied the flat in Alexandria in a single day. My grandmother made tea on a camping stove and said, look, we are still fine. The shutters cut the light into stripes across the floor. I took this before we locked the door.",
    createdAt: "2026-11-28T09:14:00+02:00", media: [img("mem-balcony", "photo")],
    tags: ["alexandria", "grandmother", "moving out"],
    reactions: like("seed-m-3", "seed-m-5", "seed-m-6"),
    comments: [{ id: "c1", name: "Nour", text: "The tea on a camping stove broke me a little.", at: "2026-11-29T21:02:00+02:00" }]
  }),
  exhibit({
    id: "seed-ex-02", roomId: "memory-hall", creatorId: "seed-m-2", creatorName: "Omar",
    title: "Bus 47 at 6:40",
    description: "The same driver for four years. He used to wait when he saw me running, even though he was not supposed to. On the morning of my last exam he stopped the bus, stood up, and clapped. Then everyone clapped. I have never been so embarrassed and so happy at the same time.",
    createdAt: "2026-10-03T07:02:00+02:00", media: [img("mem-bus", "photo")],
    tags: ["commute", "kindness"],
    reactions: like("seed-m-1", "seed-m-4", "seed-m-7", "seed-m-8")
  }),
  exhibit({
    id: "seed-ex-03", roomId: "memory-hall", creatorId: "seed-m-5", creatorName: "Nour",
    title: "My father's handwriting on a shopping list",
    description: "Pasta, tomatoes, something sweet for the girls. The last line is the whole man.",
    createdAt: "2026-08-22T18:40:00+02:00", media: [img("mem-list", "collage")],
    tags: ["family", "small things"],
    reactions: like("seed-m-1", "seed-m-6")
  }),
  exhibit({
    id: "seed-ex-04", roomId: "memory-hall", creatorId: "seed-m-7", creatorName: "Karim",
    title: "The photocopy room, third floor",
    description: "It smelled like hot paper and it was the only room in the faculty with working air conditioning. We used to sit on the floor between lectures and pretend to study.",
    createdAt: "2026-06-15T13:20:00+02:00", media: [img("mem-copy", "photo")],
    tags: ["faculty", "summer"],
    reactions: like("seed-m-2", "seed-m-3")
  }),
  exhibit({
    id: "seed-ex-05", roomId: "memory-hall", creatorId: "seed-m-3", creatorName: "Hana",
    title: "The night the power went out",
    description: "No internet, no television, nothing to charge. My mother lit candles and we played cards for four hours. I remember thinking, this is the best night we have had in years, and being a little sad about it.",
    createdAt: "2026-02-07T22:05:00+02:00", media: [img("mem-candles", "photo")],
    tags: ["family", "winter"],
    reactions: like("seed-m-5", "seed-m-8")
  }),

  /* ---------------- Art Gallery ---------------- */
  exhibit({
    id: "seed-ex-06", roomId: "art-gallery", creatorId: "seed-m-6", creatorName: "Malak",
    title: "Study in ultramarine",
    description: "I painted the same blue fourteen times until it stopped looking like sadness and started looking like the sea at five in the morning.",
    createdAt: "2026-12-09T23:30:00+02:00", media: [img("art-ultra", "painting", "sound-archive")],
    tags: ["painting", "blue"],
    reactions: like("seed-m-1", "seed-m-3", "seed-m-7"),
    comments: [{ id: "c2", name: "Karim", text: "Fourteen was the right number.", at: "2026-12-10T09:12:00+02:00" }]
  }),
  exhibit({
    id: "seed-ex-07", roomId: "art-gallery", creatorId: "seed-m-7", creatorName: "Karim",
    title: "Hands, after midnight",
    description: "I could not sleep, so I drew my own hand holding a pencil, which is a strange thing to do at two in the morning. It took forty minutes and I still like it, which almost never happens.",
    createdAt: "2026-09-18T02:10:00+02:00", media: [img("art-hands", "drawing", "our-stories")],
    tags: ["ink", "insomnia"],
    reactions: like("seed-m-4", "seed-m-6")
  }),
  exhibit({
    id: "seed-ex-08", roomId: "art-gallery", creatorId: "seed-m-4", creatorName: "Seif",
    title: "The skyline through a scratched window",
    description: "Shot on a phone, from a bus, with a scratch on the glass I did not notice until later. Now it looks like a signature nobody asked for.",
    createdAt: "2026-07-21T17:48:00+02:00", media: [img("art-skyline", "photo", "our-stories")],
    tags: ["photography", "cairo"],
    reactions: like("seed-m-2", "seed-m-8")
  }),
  exhibit({
    id: "seed-ex-09", roomId: "art-gallery", creatorId: "seed-m-1", creatorName: "Yara",
    title: "Portrait of my sister not looking at me",
    description: "She hates being drawn. This is the only one I have managed in eleven years, and it exists because she was watching a cat outside and forgot about me.",
    createdAt: "2026-04-30T19:25:00+02:00", media: [img("art-sister", "drawing")],
    tags: ["portrait", "sister"],
    reactions: like("seed-m-5", "seed-m-6", "seed-m-8")
  }),
  exhibit({
    id: "seed-ex-10", roomId: "art-gallery", creatorId: "seed-m-2", creatorName: "Omar",
    title: "Small architecture, scale 1:50",
    description: "A house for a family of four that will never be built. The stairs go nowhere on purpose. The model took three weeks and one ruined cutting mat.",
    createdAt: "2026-03-12T16:00:00+02:00", media: [img("art-model", "collage")],
    tags: ["model", "architecture"],
    reactions: like("seed-m-7")
  }),

  /* ---------------- Sound Archive ---------------- */
  exhibit({
    id: "seed-ex-11", roomId: "sound-archive", creatorId: "seed-m-5", creatorName: "Nour",
    title: "My mother humming while she cooks",
    description: "She does not know the words to the song. She has never known the words. Forty-two seconds recorded from the hallway, standing very still.",
    createdAt: "2026-11-02T14:35:00+02:00", media: [aud("snd-hum", "0:42")],
    tags: ["mother", "kitchen"],
    reactions: like("seed-m-1", "seed-m-2", "seed-m-3", "seed-m-6")
  }),
  exhibit({
    id: "seed-ex-12", roomId: "sound-archive", creatorId: "seed-m-2", creatorName: "Omar",
    title: "Three minarets at once, 6:12 p.m.",
    description: "I stood on the roof for this one. The three mosques near us are a few seconds apart from each other, and for about a minute they overlap in a way I cannot describe to anyone who was not there.",
    createdAt: "2026-08-04T18:12:00+02:00", media: [aud("snd-maghrib", "1:20")],
    tags: ["cairo", "evening"],
    reactions: like("seed-m-4", "seed-m-5")
  }),
  exhibit({
    id: "seed-ex-13", roomId: "sound-archive", creatorId: "seed-m-1", creatorName: "Yara",
    title: "The voicemail I did not delete",
    description: "Thirty-one seconds. It starts with my grandfather saying my name wrong on purpose, the way he always did.",
    createdAt: "2026-05-19T20:40:00+02:00", media: [aud("snd-voicemail", "0:31")],
    tags: ["grandfather", "voice"],
    reactions: like("seed-m-3", "seed-m-5", "seed-m-7", "seed-m-8")
  }),
  exhibit({
    id: "seed-ex-14", roomId: "sound-archive", creatorId: "seed-m-3", creatorName: "Hana",
    title: "Rain on the roof of the chalet",
    description: "Ras Sedr, the night the power went out and nobody minded. Recorded from inside a sleeping bag with the phone on the windowsill.",
    createdAt: "2026-01-24T23:50:00+02:00", media: [aud("snd-rain", "2:05")],
    tags: ["rain", "sea"],
    reactions: like("seed-m-6", "seed-m-8")
  }),

  /* ---------------- Dream Room ---------------- */
  exhibit({
    id: "seed-ex-15", roomId: "dream-room", creatorId: "seed-m-8", creatorName: "Layla",
    title: "A bakery that only sells what I baked that morning",
    description: "Small room, six tables, one wooden counter, everything gone by noon. In the dream there is always a queue of people I know and a moment where I burn something and laugh about it.",
    createdAt: "2026-12-14T22:10:00+02:00", media: [img("dream-bakery", "painting")],
    tags: ["bakery", "someday"],
    reactions: like("seed-m-1", "seed-m-5", "seed-m-7")
  }),
  exhibit({
    id: "seed-ex-16", roomId: "dream-room", creatorId: "seed-m-4", creatorName: "Seif",
    title: "Learn to sail properly",
    description: "Not once on a boat with someone else steering. Properly. I want to be the one who knows what to do when the wind changes.",
    createdAt: "2026-10-11T11:00:00+02:00", media: [img("dream-sail", "photo", "sound-archive")],
    tags: ["sea", "learn"],
    reactions: like("seed-m-2")
  }),
  exhibit({
    id: "seed-ex-17", roomId: "dream-room", creatorId: "seed-m-5", creatorName: "Nour",
    title: "Take my father to see the northern lights",
    description: "He has watched a documentary about them at least nine times. He says he does not care about travelling. He is lying, and I love that he is lying.",
    createdAt: "2026-09-02T21:15:00+02:00", media: [img("dream-lights", "photo", "digital-collection")],
    tags: ["father", "travel"],
    reactions: like("seed-m-1", "seed-m-3", "seed-m-6", "seed-m-8")
  }),
  exhibit({
    id: "seed-ex-18", roomId: "dream-room", creatorId: "seed-m-7", creatorName: "Karim",
    title: "Teach one class that changes one person's mind",
    description: "About mathematics, probably. I remember the teacher who did it for me, and I have never told her.",
    createdAt: "2026-06-27T18:30:00+02:00", media: [img("dream-class", "drawing")],
    tags: ["teaching", "maths"],
    reactions: like("seed-m-2", "seed-m-4")
  }),

  /* ---------------- Strange Things ---------------- */
  exhibit({
    id: "seed-ex-19", roomId: "strange-things", creatorId: "seed-m-6", creatorName: "Malak",
    title: "A stone shaped like a sleeping cat",
    description: "Found on the pavement outside a pharmacy in Maadi. I have carried it in my bag for two years. It has never brought me luck but it has never left either.",
    createdAt: "2026-11-19T15:20:00+02:00", media: [img("strange-stone", "photo")],
    tags: ["found object"],
    reactions: like("seed-m-1", "seed-m-7")
  }),
  exhibit({
    id: "seed-ex-20", roomId: "strange-things", creatorId: "seed-m-1", creatorName: "Yara",
    title: "Every word my sister mispronounces, an ongoing list",
    description: "Seventeen entries so far. She is twenty-two and still says it wrong. I will update this list until one of us dies.",
    createdAt: "2026-07-08T20:00:00+02:00", media: [img("strange-list", "document")],
    tags: ["sister", "list"],
    reactions: like("seed-m-3", "seed-m-5", "seed-m-6", "seed-m-8"),
    comments: [{ id: "c3", name: "Hana", text: "Please never stop updating this.", at: "2026-07-09T08:15:00+02:00" }]
  }),
  exhibit({
    id: "seed-ex-21", roomId: "strange-things", creatorId: "seed-m-3", creatorName: "Hana",
    title: "A jar of air from the last day of the old house",
    description: "Labelled, sealed, and completely ordinary air. My brother says this is the stupidest thing I have ever done. He also asked for one.",
    createdAt: "2026-04-02T12:00:00+02:00", media: [img("strange-jar", "collage")],
    tags: ["house", "jar"],
    reactions: like("seed-m-5", "seed-m-7")
  }),
  exhibit({
    id: "seed-ex-22", roomId: "strange-things", creatorId: "seed-m-4", creatorName: "Seif",
    title: "The key that opens nothing",
    description: "I have carried this key for six years. I do not remember which door it was for. I am not sure I ever knew. It is heavy in a way that small keys should not be.",
    createdAt: "2026-03-05T09:40:00+02:00", media: [img("strange-key", "photo", "our-stories")],
    tags: ["key", "mystery"], hidden: true,
    reactions: like("seed-m-6")
  }),
  exhibit({
    id: "seed-ex-23", roomId: "strange-things", creatorId: "seed-m-8", creatorName: "Layla",
    title: "Things I was afraid of and did anyway",
    description: "One, the deep end. Two, speaking first in a room of people who already knew each other. Three, sending the message. Four, the lift in the old building. Five, telling my mother the truth about the major.",
    createdAt: "2026-05-30T23:10:00+02:00", media: [img("strange-fears", "document")],
    tags: ["courage", "list"], hidden: true,
    reactions: like("seed-m-1", "seed-m-2", "seed-m-5")
  }),

  /* ---------------- Time Capsule ---------------- */
  exhibit({
    id: "seed-ex-24", roomId: "time-capsule", creatorId: "seed-m-2", creatorName: "Omar",
    title: "To whoever is here in 2030",
    description: "I hope the buildings you are drawing are kinder than the ones we had to study. I hope you still take the bus. If you are reading this and you never became an architect, I want you to know I am not angry with you.",
    createdAt: "2026-12-01T19:00:00+02:00", media: [img("capsule-2030", "document")],
    unlockAt: "2030-01-01T00:00:00+02:00",
    tags: ["letter", "future"],
    reactions: like("seed-m-1", "seed-m-5")
  }),
  exhibit({
    id: "seed-ex-25", roomId: "time-capsule", creatorId: "seed-m-5", creatorName: "Nour",
    title: "Open when you graduate",
    description: "You are probably tired. You are probably convinced you chose wrong. Read the second paragraph again, the one about the reason you started, and then go to sleep.",
    createdAt: "2026-10-20T22:30:00+02:00", media: [img("capsule-grad", "document")],
    unlockAt: "2027-06-15T00:00:00+02:00",
    tags: ["letter", "future"],
    reactions: like("seed-m-7", "seed-m-8")
  }),
  exhibit({
    id: "seed-ex-26", roomId: "time-capsule", creatorId: "seed-m-1", creatorName: "Yara",
    title: "To my future self, from the worst week of last year",
    description: "It is three in the morning and I am writing this on my phone because the laptop is broken. If you are reading it, then the week ended. It always ends. You are so dramatic, and also you were right to be scared, and also it was fine.",
    createdAt: "2025-12-14T03:05:00+02:00", media: [img("capsule-worst", "document")],
    unlockAt: "2026-01-01T00:00:00+02:00",
    tags: ["letter", "hard week"],
    reactions: like("seed-m-2", "seed-m-3", "seed-m-5", "seed-m-6"),
    comments: [{ id: "c4", name: "Malak", text: "The 'you are so dramatic' part is very you.", at: "2026-01-02T10:00:00+02:00" }]
  }),
  exhibit({
    id: "seed-ex-27", roomId: "time-capsule", creatorId: "seed-m-4", creatorName: "Seif",
    title: "For the version of us that is still friends in ten years",
    description: "Nothing important. Just this: the rooftop, the broken chair, the mango, the argument about the film that nobody won. If we are not friends, then this letter is the last thing I have to say about it, and it is a good thing.",
    createdAt: "2026-06-06T23:40:00+02:00", media: [img("capsule-friends", "document")],
    unlockAt: "2036-06-06T00:00:00+02:00",
    tags: ["friendship", "letter"],
    reactions: like("seed-m-1", "seed-m-7", "seed-m-8")
  }),

  /* ---------------- Our Stories ---------------- */
  exhibit({
    id: "seed-ex-28", roomId: "our-stories", creatorId: "seed-m-8", creatorName: "Layla",
    title: "The summer I learned to swim at nineteen",
    description: "I was the only person in the pool who could not swim and the only person pretending not to care. On the fourth day an old man with a whistle taught me in forty minutes, using the word trust far too many times. I cried in the car afterwards, from relief, and then I went back the next day.",
    createdAt: "2026-11-11T18:00:00+02:00", media: [img("story-swim", "photo", "sound-archive")],
    tags: ["story", "summer"],
    reactions: like("seed-m-1", "seed-m-3", "seed-m-5", "seed-m-6", "seed-m-7")
  }),
  exhibit({
    id: "seed-ex-29", roomId: "our-stories", creatorId: "seed-m-1", creatorName: "Yara",
    title: "How my parents met, as my mother tells it",
    description: "He was wrong about the price of something and she corrected him in front of everyone. He came back the next day to be corrected again. My father's version involves none of this, is much shorter, and is also about a car.",
    createdAt: "2026-09-25T21:30:00+02:00", media: [img("story-parents", "collage")],
    tags: ["family", "story"],
    reactions: like("seed-m-5", "seed-m-8")
  }),
  exhibit({
    id: "seed-ex-30", roomId: "our-stories", creatorId: "seed-m-4", creatorName: "Seif",
    title: "The night we drove to the sea with no plan",
    description: "Four of us, one car, no booking. We arrived at two in the morning and slept on the beach in our clothes. Someone's shoe floated away. It is the only night I can still remember in full, which is strange, because nothing happened.",
    createdAt: "2026-08-15T03:00:00+02:00", media: [img("story-sea", "photo", "sound-archive")],
    tags: ["friends", "road trip"],
    reactions: like("seed-m-2", "seed-m-7")
  }),
  exhibit({
    id: "seed-ex-31", roomId: "our-stories", creatorId: "seed-m-7", creatorName: "Karim",
    title: "The year I was the new kid in three schools",
    description: "Same year, three schools, three sets of names to learn. I got very good at the first week and very bad at the second. I can still tell you exactly how a lunch table decides where you sit, and I am still not sure I have unlearned it.",
    createdAt: "2026-02-28T20:20:00+02:00", media: [img("story-schools", "drawing")],
    tags: ["school", "story"],
    reactions: like("seed-m-1", "seed-m-6")
  }),

  /* ---------------- Digital Collection ---------------- */
  exhibit({
    id: "seed-ex-32", roomId: "digital-collection", creatorId: "seed-m-7", creatorName: "Karim",
    title: "Python for Everybody, finished",
    description: "Eight weeks of five in the morning and one very patient friend. The certificate is not impressive to anyone who does this for a living. I look at it more often than is reasonable.",
    createdAt: "2026-10-08T08:00:00+02:00", media: [img("dig-cert", "document")],
    tags: ["certificate", "python"],
    reactions: like("seed-m-2", "seed-m-8")
  }),
  exhibit({
    id: "seed-ex-33", roomId: "digital-collection", creatorId: "seed-m-2", creatorName: "Omar",
    title: "The waveform appeared at 3:47 a.m.",
    description: "Fourteen hours of errors on a hardware project. Then the simulation finally ran and the waveform drew itself across the screen. I woke my roommate up to show him. He was not as excited as I was, but he did look at it.",
    createdAt: "2026-12-19T03:47:00+02:00", media: [img("dig-wave", "poster")],
    tags: ["vhdl", "university"],
    reactions: like("seed-m-3", "seed-m-4", "seed-m-7"),
    comments: [{ id: "c5", name: "Seif", text: "The three a.m. screenshot is always the best one.", at: "2026-12-19T11:20:00+02:00" }]
  }),
  exhibit({
    id: "seed-ex-34", roomId: "digital-collection", creatorId: "seed-m-3", creatorName: "Hana",
    title: "A website that listens to the sea",
    description: "Built in a weekend for a challenge that had nothing to do with the sea. It reads live buoy data and turns it into sound. Two hundred people used it. Nobody knew what to do with it. I am still proud of it.",
    createdAt: "2026-05-04T17:30:00+02:00", media: [img("dig-sea", "poster")],
    tags: ["project", "web"],
    reactions: like("seed-m-1", "seed-m-2")
  }),
  exhibit({
    id: "seed-ex-35", roomId: "digital-collection", creatorId: "seed-m-4", creatorName: "Seif",
    title: "First place, and the photo nobody took",
    description: "We won. There is no picture of the moment because we were all too surprised to think of it. This is the certificate on a kitchen table at midnight, photographed by me, badly, on purpose.",
    createdAt: "2026-01-19T00:20:00+02:00", media: [img("dig-award", "document")],
    tags: ["hackathon", "win"],
    reactions: like("seed-m-5", "seed-m-6", "seed-m-8")
  })
];

export const SEED_GUESTBOOK = [
  { id: "seed-g-1", name: "Hana", mark: "leaf", message: "I came to look at one photograph and stayed for an hour. The sound room is my favourite place on the internet right now.", at: "2026-12-21T19:40:00+02:00" },
  { id: "seed-g-2", name: "Omar", mark: "candle", message: "Someone put a letter in the capsule that opens in ten years and I have been thinking about it all week.", at: "2026-12-18T22:15:00+02:00" },
  { id: "seed-g-3", name: "Malak", mark: "shell", message: "Found the stone cat. Found the key. Still looking for whatever the key opens.", at: "2026-12-12T16:05:00+02:00" },
  { id: "seed-g-4", name: "Layla", mark: "moon", message: "I added a dream and it felt like putting something down instead of carrying it.", at: "2026-11-30T23:55:00+02:00" },
  { id: "seed-g-5", name: "Seif", mark: "camera", message: "This is the only place I have ever posted a photo without checking it eleven times first.", at: "2026-11-08T14:20:00+02:00" }
];

export const SEED = {
  members: SEED_MEMBERS,
  exhibits: SEED_EXHIBITS,
  guestbook: SEED_GUESTBOOK
};
