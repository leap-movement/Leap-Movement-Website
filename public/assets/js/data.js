import { SITE } from "./site-info.js";
// Data layer. Uses Firebase (Firestore + Auth) when firebase-config.js is filled in,
// otherwise runs in preview mode with sample content and browser-only storage.
import { firebaseConfig } from "./firebase-config.js";
import { SAMPLE_MEDIA, SAMPLE_NEWS, SAMPLE_MODULES } from "./samples.js";

const V = "10.12.2";
export const LIVE = !!(firebaseConfig && firebaseConfig.projectId);

let _fb = null;
async function fb() {
  if (_fb) return _fb;
  const [{ initializeApp }, fs, auth] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`)
  ]);
  const app = initializeApp(firebaseConfig);
  _fb = { fs, auth, db: fs.getFirestore(app), au: auth.getAuth(app) };
  return _fb;
}

const SAMPLES = { media: SAMPLE_MEDIA, news: SAMPLE_NEWS, modules: SAMPLE_MODULES };
const local = {
  get(k) { try { return JSON.parse(localStorage.getItem("leap:" + k) || "[]"); } catch { return []; } },
  set(k, v) { try { localStorage.setItem("leap:" + k, JSON.stringify(v)); } catch {} }
};
const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const ts = (d) => (d && d.toMillis ? d.toMillis() : d || 0);

/** Public submission (join, invite). Visitors can create but never read these. */
export async function submit(collectionName, data) {
  const clean = { ...data, source: location.pathname };
  if (!LIVE) {
    const all = local.get(collectionName);
    all.push({ id: newId(), ...clean, createdAt: Date.now() });
    local.set(collectionName, all);
    return { preview: true };
  }
  const { fs, db } = await fb();
  await fs.addDoc(fs.collection(db, collectionName), { ...clean, createdAt: fs.serverTimestamp() });
  if (collectionName === "invites") emailAlert(clean);
  return { preview: false };
}

/** Emails LEAP about a saved invitation. The invitation is already safe in the database, so a failure here is only logged. */
async function emailAlert(data) {
  // The link is set under admin > Site details; read it fresh in case the page loaded before it arrived.
  const url = SITE.inviteAlertUrl || (await getSiteInfo().catch(() => ({}))).inviteAlertUrl;
  if (!url) return;
  // no-cors + plain text: Apps Script doesn't answer the browser's cross-site permission check
  fetch(url, { method: "POST", mode: "no-cors", keepalive: true, body: JSON.stringify(data) })
    .catch((e) => console.error("Invitation email not sent", e));
}

/** Published content for public pages: media, news, modules. Newest first (or by `order` when set). */
export async function listPublished(collectionName) {
  let items;
  if (!LIVE) {
    const own = local.get("content:" + collectionName).filter((x) => x.published);
    items = own.length ? own : SAMPLES[collectionName] || [];
  } else {
    const { fs, db } = await fb();
    const snap = await fs.getDocs(fs.query(fs.collection(db, collectionName), fs.where("published", "==", true)));
    items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  return sortItems(items);
}

export async function getPublished(collectionName, id) {
  const all = await listPublished(collectionName);
  return all.find((x) => x.id === id) || null;
}

function sortItems(items) {
  return [...items].sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || ts(b.createdAt) - ts(a.createdAt));
}

/* ---------- Admin ---------- */

export async function onAdmin(cb) {
  if (!LIVE) { cb({ preview: true, user: { displayName: "Preview admin", email: "preview" }, isAdmin: true }); return; }
  const { auth, au, fs, db } = await fb();
  auth.onAuthStateChanged(au, async (user) => {
    if (!user) return cb({ user: null, isAdmin: false });
    let isAdmin = false;
    try { isAdmin = (await fs.getDoc(fs.doc(db, "admins", user.uid))).exists(); } catch { isAdmin = false; }
    cb({ user, isAdmin });
  });
}
export async function signIn() {
  const { auth, au } = await fb();
  await auth.signInWithPopup(au, new auth.GoogleAuthProvider());
}
export async function signOut() {
  if (!LIVE) return;
  const { auth, au } = await fb();
  await auth.signOut(au);
}

/** Everything in a collection (admins only — Firestore rules enforce this). */
export async function listAll(collectionName) {
  if (!LIVE) {
    const key = ["join", "invites", "trainingResults"].includes(collectionName) ? collectionName : "content:" + collectionName;
    let items = local.get(key);
    if (!items.length && SAMPLES[collectionName]) items = SAMPLES[collectionName];
    return [...items].sort((a, b) => ts(b.createdAt) - ts(a.createdAt));
  }
  const { fs, db } = await fb();
  const snap = await fs.getDocs(fs.collection(db, collectionName));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ts(b.createdAt) - ts(a.createdAt));
}

export async function saveContent(collectionName, item) {
  const { id, ...data } = item;
  if (!LIVE) {
    const key = "content:" + collectionName;
    let all = local.get(key);
    if (!all.length && SAMPLES[collectionName]) all = SAMPLES[collectionName].map((x) => ({ ...x }));
    if (id) all = all.map((x) => (x.id === id ? { ...x, ...data, updatedAt: Date.now() } : x));
    else all.push({ id: newId(), ...data, createdAt: Date.now() });
    local.set(key, all);
    return;
  }
  const { fs, db } = await fb();
  if (id) await fs.updateDoc(fs.doc(db, collectionName, id), { ...data, updatedAt: fs.serverTimestamp() });
  else await fs.addDoc(fs.collection(db, collectionName), { ...data, createdAt: fs.serverTimestamp() });
}

export async function removeItem(collectionName, id) {
  if (!LIVE) {
    const key = ["join", "invites", "trainingResults"].includes(collectionName) ? collectionName : "content:" + collectionName;
    let all = local.get(key);
    if (!all.length && SAMPLES[collectionName]) all = SAMPLES[collectionName].map((x) => ({ ...x }));
    local.set(key, all.filter((x) => x.id !== id));
    return;
  }
  const { fs, db } = await fb();
  await fs.deleteDoc(fs.doc(db, collectionName, id));
}

export function fmtDate(v) {
  const ms = ts(v);
  if (!ms) return "";
  return new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/* ---------- Site details (vision, mission, contact) ---------- */

// Fields the admin page can change. Anything not saved there keeps the value in site-info.js.
export const SITE_FIELDS = ["vision", "mission", "tagline", "address", "email", "phones", "whatsapp", "facebook", "instagram", "youtube", "tiktok", "x", "inviteAlertUrl"];

/**
 * Saved site details, or {} if none. Public pages read them with one small request
 * (Firestore's REST API) instead of loading the whole Firebase library.
 */
export async function getSiteInfo() {
  if (!LIVE) { try { return JSON.parse(localStorage.getItem("leap:site") || "{}"); } catch { return {}; } }
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/site/info?key=${firebaseConfig.apiKey}`;
  const r = await fetch(url);
  if (r.status === 404) return {};
  if (!r.ok) throw new Error("Couldn't load site details.");
  const out = {};
  for (const [k, v] of Object.entries((await r.json()).fields || {})) {
    if (!SITE_FIELDS.includes(k)) continue;
    if ("stringValue" in v) out[k] = v.stringValue;
    else if (v.arrayValue) out[k] = (v.arrayValue.values || []).map((x) => x.stringValue).filter(Boolean);
  }
  return out;
}

export async function saveSiteInfo(info) {
  const clean = {};
  for (const k of SITE_FIELDS) if (k in info) clean[k] = info[k];
  if (!LIVE) { localStorage.setItem("leap:site", JSON.stringify(clean)); return; }
  const { fs, db } = await fb();
  await fs.setDoc(fs.doc(db, "site", "info"), { ...clean, updatedAt: fs.serverTimestamp() });
}
