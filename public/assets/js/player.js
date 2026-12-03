// Training module player.
// Each slide must be read before moving on. Two ways:
//  1. "Read aloud": the phone's microphone and speech recognition highlight each word as it is
//     spoken; the slide counts as read once most of its words have been heard (READ_TARGET).
//  2. Reading time: if the browser has no speech recognition, or the learner chooses to read
//     silently, Next unlocks after a reading time based on the number of words.
// "Listen" reads the slide out loud (or plays the slide's own audio file if one is set).
import { esc } from "./layout.js";
import { submit, LIVE } from "./data.js";

const READ_TARGET = 0.8;
const SECONDS_PER_WORD = 0.35;
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

export function startPlayer(root, mod) {
  const slides = mod.slides || [];
  const state = { i: 0, readPct: slides.map(() => 0), mode: SR ? "aloud" : "silent", learner: null };
  let rec = null, recOn = false, timer = null, audio = null;

  function stopAll() {
    recOn = false;
    try { rec && rec.stop(); } catch {}
    clearInterval(timer);
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (audio) { audio.pause(); audio = null; }
  }

  function intro() {
    root.innerHTML = `
      <div class="player">
        <p><a href="training.html">← All modules</a></p>
        <span class="badge">${esc(mod.level || "Module")}</span>
        <h2 style="margin-top:10px">${esc(mod.title)}</h2>
        <p class="muted">${esc(mod.summary || "")}</p>
        <div class="card">
          <h3>How this works</h3>
          <p style="flex:none">Read each slide <strong>out loud</strong>. The brain learns best when it reads aloud, and your phone will highlight each word as you say it. When the slide is read, tap <strong>Next</strong>. At the end there are a few short questions.</p>
          <p style="flex:none" class="muted">${SR ? "Your browser will ask to use the microphone. Nothing is recorded or saved; it only checks the words." : "Your browser can't listen to reading aloud, so each slide unlocks after a short reading time instead. Chrome on Android supports reading aloud."} Prefer to listen? Tap <strong>Listen</strong> on any slide.</p>
          <form id="learner" style="margin-top:8px">
            <div class="row2">
              <div class="field"><label for="ln">Your name</label><input id="ln" name="name" type="text" autocomplete="name"></div>
              <div class="field"><label for="lp">Phone / WhatsApp</label><input id="lp" name="phone" type="tel" autocomplete="tel"></div>
            </div>
            <p class="muted" style="font-size:.88rem">Optional: add your details so the Training Arm can record that you completed this module.</p>
            <button class="btn" type="submit">Start module</button>
          </form>
        </div>
      </div>`;
    root.querySelector("#learner").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      state.learner = { name: (f.get("name") || "").trim(), phone: (f.get("phone") || "").trim() };
      showSlide(0);
    });
  }

  function showSlide(i) {
    stopAll();
    state.i = i;
    const s = slides[i];
    const words = (s.text || "").split(/\s+/).filter(Boolean);
    const pct = Math.round((i / (slides.length + 1)) * 100);
    root.innerHTML = `
      <div class="player">
        <p class="muted" style="margin:0">${esc(mod.title)} · Slide ${i + 1} of ${slides.length}</p>
        <div class="progress" aria-hidden="true"><span style="width:${pct}%"></span></div>
        <div class="slide" aria-live="polite">
          ${s.heading ? `<h3>${esc(s.heading)}</h3>` : ""}
          <p>${words.map((w, k) => `<span class="w" data-k="${k}">${esc(w)}</span>`).join(" ")}</p>
        </div>
        <div class="controls">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${SR ? `<button class="btn small" id="aloud">🎤 Read aloud</button>` : ""}
            <button class="btn small ghost" id="listen">🔊 Listen</button>
          </div>
          <span class="status" id="status"></span>
          <div style="display:flex;gap:8px">
            ${i > 0 ? `<button class="btn small ghost" id="prev">Back</button>` : ""}
            <button class="btn small yellow" id="next" disabled>${i === slides.length - 1 ? "Go to questions" : "Next"}</button>
          </div>
        </div>
      </div>`;
    const spans = [...root.querySelectorAll(".slide .w")];
    const target = words.map(norm);
    const status = root.querySelector("#status");
    const next = root.querySelector("#next");
    const read = new Set();

    const update = () => {
      spans.forEach((sp, k) => sp.classList.toggle("read", read.has(k)));
      const p = words.length ? read.size / words.length : 1;
      state.readPct[i] = Math.max(state.readPct[i], p);
      if (state.readPct[i] >= READ_TARGET) { next.disabled = false; status.textContent = "✓ Slide read"; }
    };

    // Already read earlier (came back with Back): unlock straight away.
    if (state.readPct[i] >= READ_TARGET) { next.disabled = false; status.textContent = "✓ Slide read"; }

    // Silent reading fallback: highlight words at reading pace.
    function silentRead() {
      let k = 0;
      status.textContent = "Reading…";
      clearInterval(timer);
      timer = setInterval(() => {
        if (k >= words.length) { clearInterval(timer); return; }
        read.add(k++); update();
      }, SECONDS_PER_WORD * 1000);
    }

    if (SR) {
      const btn = root.querySelector("#aloud");
      btn.addEventListener("click", () => {
        if (recOn) { stopAll(); btn.textContent = "🎤 Read aloud"; status.textContent = ""; return; }
        rec = new SR();
        rec.lang = "en-GB"; rec.continuous = true; rec.interimResults = true;
        rec.onresult = (ev) => {
          let said = "";
          for (let r = 0; r < ev.results.length; r++) said += " " + ev.results[r][0].transcript;
          // Walk through the slide in order, allowing a few skipped/misheard words.
          let ptr = 0;
          for (const w of said.split(/\s+/).map(norm).filter(Boolean)) {
            for (let j = ptr; j < Math.min(ptr + 4, target.length); j++) {
              if (target[j] === w) {
                // Count one skipped/misheard word in between as read too; bigger gaps stay unread.
                if (j - ptr <= 1) for (let m = ptr; m < j; m++) read.add(m);
                read.add(j); ptr = j + 1; break;
              }
            }
          }
          update();
        };
        rec.onerror = (ev) => {
          if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
            recOn = false; btn.textContent = "🎤 Read aloud";
            status.textContent = "Microphone not allowed, so reading silently instead.";
            silentRead();
          }
        };
        rec.onend = () => { if (recOn) { try { rec.start(); } catch {} } };
        recOn = true;
        try { rec.start(); } catch {}
        btn.textContent = "⏹ Stop";
        status.textContent = "Listening… read the slide out loud";
      });
    } else if (state.readPct[i] < READ_TARGET) {
      silentRead();
    }

    root.querySelector("#listen").addEventListener("click", () => {
      stopAll();
      if (s.audioUrl) { audio = new Audio(s.audioUrl); audio.play(); }
      else if (window.speechSynthesis) {
        const u = new SpeechSynthesisUtterance(`${s.heading ? s.heading + ". " : ""}${s.text}`);
        u.lang = "en-GB"; u.rate = 0.9;
        speechSynthesis.speak(u);
      }
      // Listening counts as taking the slide in (for learners who can't read).
      let k = 0;
      clearInterval(timer);
      timer = setInterval(() => { if (k >= words.length) return clearInterval(timer); read.add(k++); update(); }, SECONDS_PER_WORD * 1000 * 1.2);
    });
    root.querySelector("#prev")?.addEventListener("click", () => showSlide(i - 1));
    next.addEventListener("click", () => (i === slides.length - 1 ? quiz() : showSlide(i + 1)));
  }

  function quiz() {
    stopAll();
    const qs = mod.quiz || [];
    if (!qs.length) return finish(null);
    root.innerHTML = `
      <div class="player">
        <p class="muted" style="margin:0">${esc(mod.title)} · Questions</p>
        <div class="progress" aria-hidden="true"><span style="width:${Math.round((slides.length / (slides.length + 1)) * 100)}%"></span></div>
        <form id="quiz" class="card">
          ${qs.map((q, n) => `
            <fieldset class="quiz-q field">
              <legend>${n + 1}. ${esc(q.q)}</legend>
              <div class="choices">${q.options.map((o, k) => `<label><input type="radio" name="q${n}" value="${k}"> ${esc(o)}</label>`).join("")}</div>
            </fieldset>`).join("")}
          <div role="status" id="qmsg"></div>
          <button class="btn" type="submit">Submit answers</button>
        </form>
      </div>`;
    root.querySelector("#quiz").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      if (qs.some((_, n) => f.get("q" + n) === null)) {
        const m = root.querySelector("#qmsg"); m.className = "notice err"; m.textContent = "Please answer every question."; return;
      }
      let score = 0;
      qs.forEach((q, n) => {
        const pick = +f.get("q" + n);
        if (pick === q.answer) score++;
        e.target.querySelectorAll(`input[name=q${n}]`).forEach((inp) => {
          const lab = inp.closest("label");
          if (+inp.value === q.answer) lab.classList.add("right");
          else if (+inp.value === pick) lab.classList.add("wrong");
        });
      });
      finish(score, e.target);
    });
  }

  async function finish(score, form) {
    const qs = mod.quiz || [];
    const pass = score === null || score >= (mod.passMark ?? Math.ceil(qs.length * 0.6));
    const readAvg = Math.round((state.readPct.reduce((a, b) => a + b, 0) / Math.max(1, slides.length)) * 100);
    if (state.learner && (state.learner.name || state.learner.phone)) {
      submit("trainingResults", {
        moduleId: mod.id, moduleTitle: mod.title, name: state.learner.name, phone: state.learner.phone,
        score, total: qs.length, passed: pass, readPercent: readAvg, mode: SR ? "aloud" : "timed"
      }).catch(() => {});
    }
    const box = document.createElement("div");
    box.className = "card mt";
    box.innerHTML = `
      <h3>${pass ? "🎉 Well done!" : "Almost there"}</h3>
      <p style="flex:none">${score === null ? "You completed this module." : `You scored <strong>${score} out of ${qs.length}</strong>.`}
      ${pass ? "You have completed this module." : "Go through the slides again and try once more."}</p>
      ${state.learner && (state.learner.name || state.learner.phone) ? `<p class="muted" style="flex:none">${LIVE ? "Your result has been recorded for the Training Arm." : "Preview version: result saved only on this device."}</p>` : ""}
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        ${pass ? '<a class="btn" href="training.html">More modules</a><a class="btn ghost" href="join.html">Join the Movement</a>' : '<button class="btn" id="again">Try again</button>'}
      </div>`;
    (form ? form.parentElement : root).appendChild(box);
    form?.querySelector("button[type=submit]").remove();
    box.querySelector("#again")?.addEventListener("click", () => showSlide(0));
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  intro();
}
