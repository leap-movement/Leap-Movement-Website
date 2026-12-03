// Shared header, footer and app setup for every page.
import { SITE } from "./site-info.js";
import { LIVE } from "./data.js";

const NAV = [
  ["index.html", "Home"],
  ["about.html", "About"],
  ["arms.html", "Our Arms"],
  ["training.html", "Training"],
  ["media.html", "Media"],
  ["invite.html", "Invite Us"]
];

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function currentPage() {
  const p = location.pathname.split("/").pop();
  return p === "" ? "index.html" : p.endsWith(".html") ? p : p + ".html";
}

function header() {
  const here = currentPage();
  const links = NAV.map(([href, label]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ""}>${label}</a>`).join("");
  return `
  ${LIVE ? "" : '<div class="preview-banner">Preview version: sample content shown and forms are not sent anywhere yet.</div>'}
  <div class="wrap">
    <a class="brand" href="index.html" aria-label="${esc(SITE.name)} home">
      <img src="assets/img/logo-sm.webp" alt="" width="56" height="56">
      <div><strong>LEAP</strong><span>Movement for All</span></div>
    </a>
    <button class="menu-btn" aria-expanded="false" aria-controls="main-nav">Menu</button>
    <nav class="nav" id="main-nav" aria-label="Main">${links}<a class="btn small yellow" href="join.html">Join the Movement</a></nav>
  </div>`;
}

function footer() {
  const social = Object.entries(SITE.social).filter(([, url]) => url);
  const socialNames = { facebook: "Facebook", instagram: "Instagram", youtube: "YouTube", tiktok: "TikTok", x: "X" };
  return `
  <div class="wrap">
    <div class="grid">
      <div>
        <img src="assets/img/logo-sm.webp" alt="LEAP Movement for All" width="90" height="90" style="background:#fff;border-radius:50%;padding:6px;margin-bottom:14px">
        <p><strong style="color:#fff">${esc(SITE.name)}</strong><br>Empowering every Sierra Leonean with relevant, necessary and adequate knowledge for health, career and personal development.</p>
      </div>
      <div>
        <h3>Get involved</h3>
        <ul>
          <li><a href="join.html">Join LEAP Movement for All</a></li>
          <li><a href="invite.html">Invite LEAP Movement to your institution</a></li>
          <li><a href="training.html">Training modules</a></li>
          <li><a href="media.html">Photos and videos</a></li>
          <li><a href="privacy.html">Privacy</a></li>
        </ul>
      </div>
      <div>
        <h3>Contact</h3>
        <ul>
          <li>${esc(SITE.address)}</li>
          <li><a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a></li>
          ${SITE.phones.map((p) => `<li><a href="tel:${p.replace(/\s/g, "")}">${esc(p)}</a></li>`).join("")}
          <li><a href="https://wa.me/${esc(SITE.whatsapp)}">Chat on WhatsApp</a></li>
          ${social.map(([k, url]) => `<li><a href="${esc(url)}" rel="noopener">${socialNames[k]}</a></li>`).join("")}
        </ul>
      </div>
    </div>
  </div>
  <div class="footer-band">${esc(SITE.tagline)}</div>`;
}

export function initLayout() {
  const h = document.getElementById("site-header");
  const f = document.getElementById("site-footer");
  if (h) { h.className = "site-header"; h.innerHTML = header(); }
  if (f) { f.className = "site-footer"; f.innerHTML = footer(); }
  const btn = document.querySelector(".menu-btn");
  const nav = document.getElementById("main-nav");
  btn?.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", open);
    btn.textContent = open ? "Close" : "Menu";
  });
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}

initLayout();
