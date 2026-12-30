// Emails LEAP whenever someone sends the "Invite LEAP Movement" form.
// Google Apps Script web app that runs from LEAP's own Google account (setup steps: HANDOVER.md, "Invitation emails").
// Its /exec link goes in the admin page: Site details > Invitation email link.
// The recipient is fixed here, so the public link can never be used to email anyone else.
const TO = "leapmovementforall@gmail.com";
const FIELDS = [
  ["institution", "Institution"], ["institutionType", "Type"], ["district", "District"], ["location", "Address"],
  ["contactName", "Contact person"], ["contactRole", "Role"], ["phone", "Phone / WhatsApp"], ["email", "Email"],
  ["topics", "Topics"], ["preferredDate", "Preferred date"], ["audienceSize", "Expected people"],
  ["audience", "Audience"], ["message", "Message"]
];

function clean(v) {
  return (Array.isArray(v) ? v.join(", ") : String(v == null ? "" : v)).slice(0, 2000).trim();
}

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const institution = clean(d.institution).replace(/\s+/g, " ").slice(0, 100);
  if (!institution || !clean(d.phone) || d.consent !== true) return ContentService.createTextOutput("ignored");
  const lines = FIELDS.map(([k, label]) => [label, clean(d[k])]).filter(([, v]) => v).map(([l, v]) => l + ": " + v);
  const mail = {
    to: TO,
    name: "LEAP website",
    subject: "New invitation: " + institution,
    body: "Someone has invited LEAP Movement through the website.\n\n" + lines.join("\n") +
      "\n\nAll invitations: https://leapmovementforall.org/admin"
  };
  const from = clean(d.email);
  if (/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(from)) mail.replyTo = from;
  MailApp.sendEmail(mail);
  return ContentService.createTextOutput("ok");
}

// Press Run on this once: it asks for permission to send email, then sends a sample.
function sendTest() {
  doPost({ postData: { contents: JSON.stringify({ institution: "TEST - please ignore", phone: "+232 00 000000", consent: true, message: "Invitation emails are working." }) } });
}
