// Album cards and a simple photo viewer for the built-in photo albums (gallery.js).
import { ALBUMS } from "./gallery.js";
import { esc } from "./layout.js";

export { ALBUMS };

const fmt = (d) => new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export function renderAlbumCard(a) {
  const cover = a.photos[0];
  return `<article class="media-item">
    <button class="thumb album-open" data-album="${esc(a.id)}" aria-label="View ${a.photos.length} photos: ${esc(a.title)}">
      <img src="${esc(cover.thumb)}" alt="" loading="lazy">
      <span class="count">${a.photos.length} photos</span>
    </button>
    <div class="body">
      <h3>${esc(a.title)}</h3>
      <span class="meta">${esc(fmt(a.date))}</span>
      <div class="row"><button class="btn small ghost album-open" data-album="${esc(a.id)}">View photos</button></div>
    </div>
  </article>`;
}

let dlg, album, idx;
function ensureDialog() {
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.className = "viewer";
  dlg.innerHTML = `
    <div class="viewer-top"><h2 id="v-title"></h2><button class="v-close" aria-label="Close">✕</button></div>
    <div class="v-stage">
      <button class="v-nav v-prev" aria-label="Previous photo">‹</button>
      <img id="v-img" alt="">
      <button class="v-nav v-next" aria-label="Next photo">›</button>
    </div>
    <div class="v-foot"><span id="v-count"></span><a id="v-dl" class="btn small ghost" download>Download photo</a></div>
    <div class="v-strip" id="v-strip"></div>`;
  document.body.appendChild(dlg);
  dlg.querySelector(".v-close").onclick = () => dlg.close();
  dlg.querySelector(".v-prev").onclick = () => show(idx - 1);
  dlg.querySelector(".v-next").onclick = () => show(idx + 1);
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(idx - 1);
    if (e.key === "ArrowRight") show(idx + 1);
  });
  let x0 = null;
  const stage = dlg.querySelector(".v-stage");
  stage.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
  });
  return dlg;
}

function show(i) {
  const n = album.photos.length;
  idx = (i + n) % n;
  const p = album.photos[idx];
  const img = dlg.querySelector("#v-img");
  img.src = p.src;
  img.alt = `${album.title}, photo ${idx + 1} of ${n}`;
  dlg.querySelector("#v-count").textContent = `${idx + 1} of ${n}`;
  dlg.querySelector("#v-dl").href = p.src;
  dlg.querySelectorAll(".v-strip button").forEach((b, j) => b.setAttribute("aria-current", j === idx));
}

export function openAlbum(id, start = 0) {
  album = ALBUMS.find((a) => a.id === id);
  if (!album) return;
  ensureDialog();
  dlg.querySelector("#v-title").textContent = album.title;
  dlg.querySelector("#v-strip").innerHTML = album.photos
    .map((p, j) => `<button data-i="${j}" aria-label="Photo ${j + 1}"><img src="${esc(p.thumb)}" alt="" loading="lazy"></button>`).join("");
  dlg.querySelectorAll(".v-strip button").forEach((b) => (b.onclick = () => show(+b.dataset.i)));
  show(start);
  dlg.showModal();
}

document.addEventListener("click", (e) => {
  const b = e.target.closest(".album-open");
  if (b) openAlbum(b.dataset.album);
});
