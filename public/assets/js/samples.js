// Sample content shown in PREVIEW MODE only, until LEAP adds its own through the admin page.
export const SAMPLE_MEDIA = []; // the real photos are built in (gallery.js); placeholders no longer needed

export const SAMPLE_NEWS = [
  { id: "n1", title: "Welcome to the LEAP Movement for All website", body: "This is where LEAP Movement for All will share news of trainings, outreaches and events. (Sample post: replace it from the admin page.)", published: true, createdAt: Date.parse("2026-12-01") }
];

export const SAMPLE_MODULES = [
  {
    id: "m1",
    order: 1,
    published: true,
    title: "Discovering Your Purpose",
    level: "Foundation",
    summary: "A short starter module on vision and purpose. (Sample module: LEAP's real modules will replace it.)",
    minutes: 8,
    slides: [
      { heading: "Why purpose matters", text: "Every person was created with a purpose. When you discover your purpose, you can plan your life instead of only surviving from day to day." },
      { heading: "Where there is no vision", text: "Where there is no vision, the people perish. A vision is a clear picture of the future you are called to build." },
      { heading: "Our vision", text: "Our vision is to see all Sierra Leoneans discover their God-ordained purpose for living, and willingly take individual responsibility that makes economic and personal independence a reality." },
      { heading: "Knowledge that empowers", text: "Relevant, necessary and adequate knowledge helps every person bring out their own gifts and ingenuity, and use them to serve their family and community." },
      { heading: "Your next step", text: "Write down one gift you have, one problem around you that it could solve, and one small step you will take this week." }
    ],
    quiz: [
      { q: "What happens when people have no vision?", options: ["They perish", "They get rich quickly", "Nothing changes"], answer: 0 },
      { q: "What helps people bring out their gifts and ingenuity?", options: ["Luck", "Relevant, necessary and adequate knowledge", "Waiting for others"], answer: 1 },
      { q: "What is the 'next step' this module asks you to take?", options: ["Do nothing", "Write down a gift, a problem it could solve and one small step", "Share the module online"], answer: 1 }
    ],
    passMark: 2
  }
];
