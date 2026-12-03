// Shared form handling: fills district lists, collects values, saves through data.js.
import { submit, LIVE } from "./data.js";
import { DISTRICTS, SITE } from "./site-info.js";

export function fillDistricts(select) {
  select.innerHTML = '<option value="">Choose…</option>' + DISTRICTS.map((d) => `<option>${d}</option>`).join("");
}

function values(form) {
  const out = {};
  const fd = new FormData(form);
  for (const [k, v] of fd.entries()) {
    if (k in out) out[k] = [].concat(out[k], v);
    else out[k] = typeof v === "string" ? v.trim() : v;
  }
  // checkbox groups always as arrays
  form.querySelectorAll("[data-multi]").forEach((g) => {
    const name = g.dataset.multi;
    out[name] = [].concat(out[name] || []);
  });
  form.querySelectorAll('input[type=checkbox]:not([data-multi] input)').forEach((c) => { out[c.name] = c.checked; });
  return out;
}

/**
 * Wires up a form. `collectionName` is the Firestore collection; `validate(data)` returns an error string or "".
 */
export function wireForm(form, collectionName, { validate = () => "", success = "" } = {}) {
  const msg = document.createElement("div");
  msg.setAttribute("role", "status");
  msg.setAttribute("aria-live", "polite");
  form.prepend(msg);
  form.querySelectorAll("select[data-districts]").forEach(fillDistricts);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.className = ""; msg.textContent = "";
    if (form.website && form.website.value) return; // spam trap
    const data = values(form);
    delete data.website;
    const err = validate(data);
    if (err) { msg.className = "notice err"; msg.textContent = err; msg.scrollIntoView({ block: "center" }); return; }
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true; const label = btn.textContent; btn.textContent = "Sending…";
    try {
      await submit(collectionName, data);
      form.reset();
      form.querySelectorAll("select[data-districts]").forEach(fillDistricts);
      msg.className = "notice ok";
      msg.textContent = (success || "Thank you! We have received your details and will contact you soon.") +
        (LIVE ? "" : " (Preview version: saved only on this device.)");
      msg.scrollIntoView({ block: "center" });
    } catch (ex) {
      console.error(ex);
      msg.className = "notice err";
      msg.textContent = `Sorry, that didn't send. Please check your internet connection and try again, or call/WhatsApp us on ${SITE.phones[0]}.`;
    } finally {
      btn.disabled = false; btn.textContent = label;
    }
  });
}

export const phoneOk = (p) => (p || "").replace(/[^\d+]/g, "").replace(/^\+/, "").length >= 8;
