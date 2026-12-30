// Admin page. Only people listed in the Firestore "admins" collection can read sign-ups or change content
// (the Firestore security rules enforce this; this page only hides what they can't use anyway).
import { onAdmin, signIn, signOut, listAll, saveContent, removeItem, fmtDate, LIVE, getSiteInfo, saveSiteInfo } from "./data.js";
import { SITE } from "./site-info.js";
import { esc } from "./layout.js";
import { ARMS } from "./media.js";

const root = document.getElementById("admin-root");

const TABS = [
  { key: "join", label: "Sign-ups", hidden: true, kind: "rows", cols: [["createdAt", "Date"], ["fullName", "Name"], ["phone", "Phone"], ["email", "Email"], ["age", "Age"], ["gender", "Gender"], ["district", "District"], ["community", "Community"], ["arm", "Arm"], ["trainingMode", "Training"], ["language", "Language"], ["availability", "Available"], ["interests", "Topics"], ["heardFrom", "Heard from"]] },
  { key: "invites", label: "Invitations", kind: "rows", cols: [["createdAt", "Date"], ["institution", "Institution"], ["institutionType", "Type"], ["district", "District"], ["location", "Location"], ["contactName", "Contact"], ["contactRole", "Role"], ["phone", "Phone"], ["email", "Email"], ["topics", "Topics"], ["preferredDate", "Preferred date"], ["audienceSize", "People"], ["audience", "Audience"], ["message", "Message"]] },
  { key: "media", label: "Photos & videos", kind: "content" },
  { key: "news", label: "News", kind: "content" },
  { key: "modules", label: "Modules", kind: "content" },
  { key: "site", label: "Site details", kind: "site" }
];

let session = null;
let active = "invites";

onAdmin((s) => { session = s; render(); });

function render() {
  if (!session.user) {
    root.innerHTML = `<div class="form-card"><h2>Sign in</h2><p>Sign in with the Google account the LEAP team added as an admin.</p><button class="btn" id="signin">Sign in with Google</button><div id="m" role="status"></div></div>`;
    root.querySelector("#signin").onclick = () => signIn().catch((e) => { root.querySelector("#m").className = "notice err mt"; root.querySelector("#m").textContent = e.message; });
    return;
  }
  if (!session.isAdmin) {
    root.innerHTML = `<div class="form-card"><h2>Not an admin yet</h2><p>You're signed in as <strong>${esc(session.user.email)}</strong>, but this account hasn't been given admin access.</p><p class="muted">An existing admin adds you in the Firebase console: Firestore → <code>admins</code> collection → new document with ID <code>${esc(session.user.uid)}</code> (see the handover guide).</p><button class="btn ghost" id="out">Sign out</button></div>`;
    root.querySelector("#out").onclick = signOut;
    return;
  }
  root.innerHTML = `
    ${LIVE ? "" : '<p class="notice info">Preview version: what you see and change here is stored only in this browser.</p>'}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:8px">
      <p class="muted" style="margin:0">Signed in as ${esc(session.user.email)}</p>
      ${LIVE ? '<button class="btn small ghost" id="out">Sign out</button>' : ""}
    </div>
    <div class="tabs" role="tablist">${TABS.filter((t) => !t.hidden).map((t) => `<button role="tab" aria-selected="${t.key === active}" data-tab="${t.key}">${t.label}</button>`).join("")}</div>
    <div id="panel"></div>`;
  root.querySelector("#out")?.addEventListener("click", signOut);
  root.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { active = b.dataset.tab; render(); }));
  const tab = TABS.find((t) => t.key === active);
  (tab.kind === "rows" ? rowsPanel : tab.kind === "site" ? sitePanel : contentPanel)(tab, root.querySelector("#panel"));
}

const show = (v) => (Array.isArray(v) ? v.join(", ") : typeof v === "boolean" ? (v ? "Yes" : "No") : v ?? "");

async function rowsPanel(tab, el) {
  el.innerHTML = '<p class="muted">Loading…</p>';
  let rows;
  try { rows = await listAll(tab.key); } catch (e) { el.innerHTML = `<p class="notice err">${esc(e.message)}</p>`; return; }
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
      <strong>${rows.length} ${rows.length === 1 ? "entry" : "entries"}</strong>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <input type="search" id="q" placeholder="Search…" style="padding:8px 12px;border:2px solid var(--line);border-radius:999px;font:inherit">
        <button class="btn small" id="csv" ${rows.length ? "" : "disabled"}>Download spreadsheet (CSV)</button>
      </div>
    </div>
    <div class="table-scroll"><table class="data"><thead><tr>${tab.cols.map(([, l]) => `<th>${l}</th>`).join("")}<th></th></tr></thead><tbody></tbody></table></div>`;
  const body = el.querySelector("tbody");
  const draw = (list) => {
    body.innerHTML = list.length
      ? list.map((r) => `<tr>${tab.cols.map(([k]) => `<td>${esc(k === "createdAt" ? fmtDate(r[k]) : k === "arm" ? ARMS[r[k]] || r[k] : show(r[k]))}</td>`).join("")}<td><button class="btn small ghost" data-del="${esc(r.id)}">Delete</button></td></tr>`).join("")
      : `<tr><td colspan="${tab.cols.length + 1}" class="muted">Nothing yet.</td></tr>`;
  };
  draw(rows);
  el.querySelector("#q").oninput = (e) => {
    const q = e.target.value.toLowerCase();
    draw(rows.filter((r) => tab.cols.some(([k]) => String(show(r[k])).toLowerCase().includes(q))));
  };
  el.querySelector("#csv").onclick = () => {
    const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [tab.cols.map(([, l]) => cell(l)).join(",")].concat(
      rows.map((r) => tab.cols.map(([k]) => cell(k === "createdAt" ? fmtDate(r[k]) : show(r[k]))).join(","))
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv" }));
    a.download = `leap-${tab.key}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };
  body.onclick = async (e) => {
    const id = e.target.dataset?.del;
    if (!id) return;
    if (e.target.dataset.confirm !== "1") { e.target.dataset.confirm = "1"; e.target.textContent = "Tap again to delete"; return; }
    await removeItem(tab.key, id);
    rowsPanel(tab, el);
  };
}

/* ---------- Content editors ---------- */

const EDITORS = {
  media: {
    blank: { type: "youtube", title: "", url: "", arm: "general", caption: "", downloadUrl: "", published: true, order: 10 },
    summary: (m) => `${m.type === "youtube" ? "🎬 Video" : m.type === "image" ? "🖼 Photo" : "▫️ Placeholder"} · ${ARMS[m.arm] || ""}`,
    fields: (m) => `
      <div class="row2">
        <div class="field"><label>Type</label><select name="type">
          <option value="youtube" ${m.type === "youtube" ? "selected" : ""}>YouTube video</option>
          <option value="image" ${m.type === "image" ? "selected" : ""}>Photo (link to image)</option>
          <option value="placeholder" ${m.type === "placeholder" ? "selected" : ""}>Placeholder</option></select></div>
        <div class="field"><label>Arm</label><select name="arm">${Object.entries(ARMS).map(([k, l]) => `<option value="${k}" ${m.arm === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      </div>
      <div class="field"><label>Title</label><input type="text" name="title" value="${esc(m.title)}" required></div>
      <div class="field"><label>Link</label><p class="hint">YouTube: the video's link. Photo: a direct link to the image file.</p><input type="url" name="url" value="${esc(m.url)}"></div>
      <div class="field"><label>Caption</label><input type="text" name="caption" value="${esc(m.caption)}"></div>
      <div class="field"><label>Download link (optional)</label><p class="hint">e.g. a Google Drive link to the original video, so people can download it.</p><input type="url" name="downloadUrl" value="${esc(m.downloadUrl)}"></div>`
  },
  news: {
    blank: { title: "", body: "", published: true, order: 999 },
    summary: (n) => fmtDate(n.createdAt),
    fields: (n) => `
      <div class="field"><label>Title</label><input type="text" name="title" value="${esc(n.title)}" required></div>
      <div class="field"><label>Text</label><textarea name="body" rows="6">${esc(n.body)}</textarea></div>`
  },
  modules: {
    blank: { title: "", level: "", summary: "", covers: [], audience: "", length: "", published: false, order: 10 },
    summary: (m) => [m.level, m.length].filter(Boolean).join(" · ") || "Module",
    fields: (m) => `
      <div class="field"><label>Title</label><input type="text" name="title" value="${esc(m.title)}" required></div>
      <div class="row2">
        <div class="field"><label>Level (optional)</label><p class="hint">e.g. Foundation, Leaders</p><input type="text" name="level" value="${esc(m.level)}"></div>
        <div class="field"><label>Length (optional)</label><p class="hint">e.g. 2 hours, one day, 3 sessions</p><input type="text" name="length" value="${esc(m.length)}"></div>
      </div>
      <div class="field"><label>Who it's for (optional)</label><p class="hint">e.g. Secondary school students, women's groups, church and mosque leaders</p><input type="text" name="audience" value="${esc(m.audience)}"></div>
      <div class="field"><label>Description</label><p class="hint">A few sentences on what the module is about. Only this description is shown, never the slides.</p><textarea name="summary" rows="4">${esc(m.summary)}</textarea></div>
      <div class="field"><label>What it covers (optional)</label><p class="hint">One topic per line.</p><textarea name="coversText" rows="6">${esc((m.covers || []).join("\n"))}</textarea></div>`
  }
};

async function contentPanel(tab, el) {
  el.innerHTML = '<p class="muted">Loading…</p>';
  const items = await listAll(tab.key);
  const ed = EDITORS[tab.key];
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px">
      <strong>${items.length} item${items.length === 1 ? "" : "s"}</strong>
      <button class="btn small" id="add">+ Add new</button>
    </div>
    <div class="grid" id="list">${items.map((it) => `
      <div class="card" style="flex-direction:row;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px">
        <div><strong>${esc(it.title)}</strong> ${it.published ? '<span class="badge">Live</span>' : '<span class="badge gold">Hidden</span>'}<br><span class="muted" style="font-size:.88rem">${esc(ed.summary(it))}</span></div>
        <div style="display:flex;gap:8px;flex:none"><button class="btn small ghost" data-edit="${esc(it.id)}">Edit</button></div>
      </div>`).join("") || '<p class="muted">Nothing yet.</p>'}</div>
    <div id="editor"></div>`;
  const open = (item) => {
    const isNew = !item.id;
    const box = el.querySelector("#editor");
    box.innerHTML = `
      <form class="form-card mt" style="max-width:none">
        <h2 style="font-size:1.3rem">${isNew ? "Add new" : "Edit"}</h2>
        ${ed.fields(item)}
        <div class="row2">
          <div class="field"><label>Order on page (lower shows first)</label><input type="number" name="order" value="${esc(item.order ?? 10)}"></div>
          <div class="field"><label class="check" style="margin-top:34px"><input type="checkbox" name="published" ${item.published ? "checked" : ""}> Show on the website</label></div>
        </div>
        <div role="status" id="msg"></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn" type="submit">Save</button>
          <button class="btn ghost" type="button" id="cancel">Cancel</button>
          ${isNew ? "" : '<button class="btn ghost" type="button" id="del" style="margin-left:auto;border-color:var(--err);color:var(--err)!important">Delete</button>'}
        </div>
      </form>`;
    const form = box.querySelector("form");
    form.scrollIntoView({ behavior: "smooth" });
    box.querySelector("#cancel").onclick = () => (box.innerHTML = "");
    const del = box.querySelector("#del");
    if (del) del.onclick = async () => {
      if (del.dataset.c !== "1") { del.dataset.c = "1"; del.textContent = "Tap again to delete"; return; }
      await removeItem(tab.key, item.id); contentPanel(tab, el);
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const data = { id: item.id };
      for (const [k, v] of f.entries()) data[k] = typeof v === "string" ? v.trim() : v;
      data.published = form.published.checked;
      data.order = +data.order || 0;
      if (tab.key === "modules") {
        data.covers = (data.coversText || "").split("\n").map((x) => x.trim()).filter(Boolean); delete data.coversText;
      }
      if (!data.title) return msg(form, "Please add a title.");
      try { await saveContent(tab.key, data); contentPanel(tab, el); }
      catch (ex) { msg(form, ex.message); }
    };
  };
  el.querySelector("#add").onclick = () => open({ ...ed.blank });
  el.querySelector("#list").onclick = (e) => {
    const id = e.target.dataset?.edit;
    if (id) open(items.find((x) => x.id === id));
  };
}
function msg(form, text) { const m = form.querySelector("#msg"); m.className = "notice err"; m.textContent = text; }

/* Vision, mission and contact details. Saving updates every page straight away; no code or deploy needed. */
async function sitePanel(_tab, el) {
  el.innerHTML = '<p class="muted">Loading…</p>';
  let saved = {};
  try { saved = await getSiteInfo(); } catch (e) { el.innerHTML = `<p class="notice err">${esc(e.message)}</p>`; return; }
  const v = {
    vision: saved.vision ?? SITE.vision, mission: saved.mission ?? SITE.mission,
    tagline: saved.tagline ?? SITE.tagline, address: saved.address ?? SITE.address, email: saved.email ?? SITE.email,
    phones: (saved.phones ?? SITE.phones).join("\n"), whatsapp: saved.whatsapp ?? SITE.whatsapp,
    facebook: saved.facebook ?? SITE.social.facebook, instagram: saved.instagram ?? SITE.social.instagram,
    youtube: saved.youtube ?? SITE.social.youtube, tiktok: saved.tiktok ?? SITE.social.tiktok, x: saved.x ?? SITE.social.x,
    inviteAlertUrl: saved.inviteAlertUrl ?? SITE.inviteAlertUrl
  };
  const area = (k, label, help, rows = 5) => `<div class="field"><label for="s-${k}">${label}</label><textarea id="s-${k}" name="${k}" rows="${rows}" maxlength="2000">${esc(v[k])}</textarea>${help ? `<p class="muted" style="font-size:.85rem;margin:4px 0 0">${help}</p>` : ""}</div>`;
  const line = (k, label, help = "", type = "text") => `<div class="field"><label for="s-${k}">${label}</label><input id="s-${k}" name="${k}" type="${type}" maxlength="300" value="${esc(v[k])}">${help ? `<p class="muted" style="font-size:.85rem;margin:4px 0 0">${help}</p>` : ""}</div>`;
  el.innerHTML = `
    <form class="form-card" style="max-width:none">
      <h2 style="font-size:1.3rem">Site details</h2>
      <p class="muted">Changes show on every page as soon as you press Save.</p>
      ${area("vision", "Our vision", "Shown on the Home and About pages.")}
      ${area("mission", "Our mission", "Shown on the Home and About pages.")}
      ${area("tagline", "Footer line", "The line along the bottom of every page.", 2)}
      <h3 class="mt">Contact details</h3>
      ${area("phones", "Phone numbers", "One number per line, e.g. +232 88 235566.", 3)}
      ${line("whatsapp", "WhatsApp number", "Digits only, with the country code and no + or spaces, e.g. 23276960666.")}
      ${line("email", "Email", "", "email")}
      ${line("address", "Address")}
      <h3 class="mt">Social media</h3>
      <p class="muted" style="font-size:.9rem">Paste the full link to each page. Leave empty to hide it.</p>
      <div class="row2">${line("facebook", "Facebook", "", "url")}${line("instagram", "Instagram", "", "url")}</div>
      <div class="row2">${line("youtube", "YouTube", "", "url")}${line("tiktok", "TikTok", "", "url")}</div>
      ${line("x", "X (Twitter)", "", "url")}
      <h3 class="mt">Invitation emails</h3>
      ${line("inviteAlertUrl", "Invitation email link", "Paste the Apps Script web app link (it ends in /exec) to email every new invitation to LEAP's inbox. Leave empty to stop the emails. Setup steps: HANDOVER.md, \"Invitation emails\".", "url")}
      <div role="status" id="msg"></div>
      <button class="btn" type="submit">Save</button>
    </form>`;
  const form = el.querySelector("form");
  form.onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries([...new FormData(form).entries()].map(([k, x]) => [k, String(x).trim()]));
    const out = {};
    for (const k of ["vision", "mission", "tagline", "address", "email"]) if (f[k]) out[k] = f[k];
    out.phones = f.phones.split("\n").map((x) => x.trim()).filter(Boolean);
    if (!out.phones.length) return msg(form, "Please keep at least one phone number.");
    const wa = f.whatsapp.replace(/\D/g, "");
    if (f.whatsapp && wa.length < 8) return msg(form, "The WhatsApp number should be digits with the country code, e.g. 23276960666.");
    if (wa) out.whatsapp = wa;
    for (const k of ["facebook", "instagram", "youtube", "tiktok", "x"]) {
      if (f[k] && !/^https:\/\//.test(f[k])) return msg(form, "Social media links should start with https://");
      out[k] = f[k];
    }
    if (f.inviteAlertUrl && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(f.inviteAlertUrl))
      return msg(form, "The invitation email link should look like https://script.google.com/macros/s/…/exec");
    out.inviteAlertUrl = f.inviteAlertUrl;
    const b = form.querySelector("button[type=submit]"); b.disabled = true; b.textContent = "Saving…";
    try {
      await saveSiteInfo(out);
      try { localStorage.removeItem("leap:site-cache"); } catch {}
      const m = form.querySelector("#msg"); m.className = "notice ok"; m.textContent = "Saved. The website now shows these details.";
    } catch (ex) { msg(form, ex.message); }
    b.disabled = false; b.textContent = "Save";
  };
}
