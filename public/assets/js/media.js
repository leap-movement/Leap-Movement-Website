// Renders photo / video cards. Videos live on YouTube (free hosting); a thumbnail is shown first
// and the player only loads when tapped, to save mobile data.
import { esc } from "./layout.js";

export const ARMS = { youth: "Youth Arm", women: "Women's Wing", training: "Training Arm", general: "General" };

export function youtubeId(url) {
  const m = String(url || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export function renderMediaItem(m) {
  const arm = ARMS[m.arm] || "";
  let thumb = "", actions = "";
  if (m.type === "youtube" && youtubeId(m.url)) {
    const id = youtubeId(m.url);
    thumb = `<button class="thumb yt" data-yt="${esc(id)}" data-title="${esc(m.title)}" aria-label="Play video: ${esc(m.title)}" style="border:0;padding:0;cursor:pointer;background-image:url('https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg')"><span style="background:rgba(0,0,0,.65);color:#fff;border-radius:999px;padding:10px 18px">▶ Play</span></button>`;
    actions = `<a class="btn small ghost" href="https://www.youtube.com/watch?v=${esc(id)}" target="_blank" rel="noopener">Open on YouTube</a>`;
  } else if (m.type === "image" && m.url) {
    thumb = `<div class="thumb"><img src="${esc(m.url)}" alt="${esc(m.title)}" loading="lazy" decoding="async"></div>`;
    actions = `<a class="btn small ghost" href="${esc(m.url)}" target="_blank" rel="noopener" download>View / download</a>`;
  } else {
    thumb = `<div class="thumb placeholder">${esc(m.caption || "Photo or video goes here")}</div>`;
  }
  if (m.downloadUrl) actions += `<a class="btn small" href="${esc(m.downloadUrl)}" target="_blank" rel="noopener" download>Download</a>`;
  return `<article class="media-item">
    ${thumb}
    <div class="body">
      <h3>${esc(m.title)}</h3>
      ${arm ? `<span class="meta">${esc(arm)}</span>` : ""}
      ${m.type !== "placeholder" && m.caption ? `<p class="meta" style="margin:0">${esc(m.caption)}</p>` : ""}
      ${actions ? `<div class="row">${actions}</div>` : ""}
    </div>
  </article>`;
}

// Tap-to-play for YouTube thumbnails anywhere on the page.
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-yt]");
  if (!b) return;
  const wrap = document.createElement("div");
  wrap.className = "thumb";
  const frame = document.createElement("iframe");
  frame.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
  frame.title = b.dataset.title || "Video";
  frame.allow = "autoplay; encrypted-media; picture-in-picture";
  frame.allowFullscreen = true;
  wrap.append(frame);
  b.replaceWith(wrap);
});
