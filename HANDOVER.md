# LEAP Movement for All: website handover guide

For the LEAP Information Technology Arm.

This website belongs to LEAP Movement for All. It runs entirely on LEAP's own accounts:
- **Firebase** (Google) for hosting and the database
- **YouTube** for videos
- **GitHub** for the code
- **The domain** you buy yourselves

There is no server to maintain and no monthly bill at this size. The only regular cost is the domain renewal, about US$15 a year.

---

## 1. What the site does

| Page | What it's for |
|---|---|
| Home, About, Our Arms | Vision, mission, the Youth Arm, Women's Wing and Training Arm |
| Media | Photos and videos (videos play from LEAP's YouTube channel) |
| Training | A description of each training module (never the slides), with an "Invite us to teach this" button |
| Invite Us | "Invite LEAP Movement to your institution" form |
| Privacy | How personal details are handled |
| Admin (`/admin`) | For the team only: see invitations, download them as a spreadsheet, and add photos, videos, news and module descriptions |

The site installs on phones like an app ("Add to Home screen"). Once someone has visited, it keeps working on a weak connection.

**Keep this site non-political.** It is the education and consultancy arm. It must not mention the party, elections or link to any party website, and invitation details collected here must not be passed on to any other organisation (the Privacy page promises this).

---

## 2. One-time setup

> **Status (26 Dec 2026):** steps a and b are done. Project ID `leapmovementforall-20994`, database in europe-west1 (Belgium), Google sign-in on, site live at **https://leapmovementforall.org** (also leapmovementforall.web.app; www redirects to the main address; domain connected 26 Dec 2026) (hosting site `leapmovementforall`). Deploy with `firebase deploy` from this folder.


### a. Create the Firebase project
1. Go to https://console.firebase.google.com and sign in with **leapmovementforall@gmail.com**.
2. **Add project**, name it `leap-movement-for-all`. Google Analytics is not needed.
3. **Build → Firestore Database → Create database.** Choose **production mode** and a location (europe-west is closest to Sierra Leone).
4. **Build → Authentication → Get started → Google → Enable.**
5. **Project settings (gear icon) → Your apps → Web (`</>`)**. Register the app and copy the `firebaseConfig` block.
6. Paste it into `public/assets/js/firebase-config.js`, replacing `null`.

### b. Publish the site
You need Node.js installed (https://nodejs.org). Then, in this folder:

```bash
npm install -g firebase-tools
firebase login                      # sign in as leapmovementforall@gmail.com
firebase use --add                  # pick leap-movement-for-all
firebase deploy                     # uploads the website AND the security rules
```

The site is now live at `https://leap-movement-for-all.web.app`.

### c. Connect your domain
Firebase console → **Hosting → Add custom domain**. Enter the domain, then add the DNS records it shows at the company you bought the domain from. HTTPS is set up automatically, usually within a few hours.

Also add the domain under **Authentication → Settings → Authorized domains** so admin sign-in works there.

### d. Make the first admin
1. Open `https://<your-site>/admin` and sign in with Google. The page will say "Not an admin yet" and show a **user ID**.
2. In the Firebase console: **Firestore → Start collection** `admins` → **Document ID** = that user ID → add any field (e.g. `name` = the person's name) → Save.
3. Refresh the admin page. You're in.

Repeat step 2 for each team member who needs admin access. To remove someone, delete their document in `admins`.

---

## 3. Everyday use (admin page)

- **Invitations:** search, and use **Download spreadsheet (CSV)** to open in Excel or Google Sheets. Follow up from there by phone, SMS or WhatsApp.
- **Photos & videos**
  - **Videos:** upload to LEAP's YouTube channel first, then add the YouTube link here. To let people download the original file, also put it in Google Drive (shared as "Anyone with the link") and paste that link in "Download link".
  - **Photos:** paste a direct link to the image. Choose the arm so it shows on that arm's section.
- **Photo albums (built in):** the "Innovation for Salvation" albums on the Media page are part of the website itself, not the admin page. Their photos are in `public/assets/img/gallery/<album>/` (`01.jpg` full size, `01-t.jpg` small version) and the list is in `public/assets/js/gallery.js`. To add an album, resize the photos (about 1600 pixels wide), put them in a new folder, add an entry to `gallery.js`, and publish with `firebase deploy`.
- **News:** title and text. Newest shows first.
- **Modules**
  - **Slides:** leave a blank line between slides. Start a line with `#` for the slide's heading. For an audio version (e.g. recorded in Krio, Temne or Mende), add a line `audio: <link to the mp3>`.
  - **Questions:** start with `Q:`, list answers with `-`, and mark the correct answer with `*`. Leave a blank line between questions.
  - Untick **Show on the website** to keep something hidden while you work on it.

Example module text:

```
# Why purpose matters
Every person was created with a purpose.
audio: https://example.com/slide1-krio.mp3

# Your next step
Write down one gift you have.
```

```
Q: What happens when people have no vision?
* They perish
- They get rich quickly
- Nothing changes
```

### How "read aloud" works
On phones with Chrome (most Android phones), the microphone listens while the learner reads, and each word lights up as it is spoken. **Next** unlocks once about 80% of the words have been read. Nothing is recorded or stored. Where read-aloud isn't available (some iPhones and older browsers), the words light up at reading pace instead. **Listen** reads the slide out loud, or plays the slide's own audio recording if one is set.

---

## Invitation emails

Every invitation sent through the **Invite LEAP Movement** form is saved in the database (admin page → Invitations). It can also be emailed to **leapmovementforall@gmail.com** with all its details; replying to that email goes to the person who sent the invitation, if they gave an email address.

The email is sent by a small Google Apps Script web app, `tools/invite-email.gs`, which runs from **LEAP's own Google account** (free). The recipient is fixed inside the script, so its public link can never be used to email anyone else. If the email ever fails, the invitation is still saved and shows on the admin page.

**Setting it up (about 10 minutes, once):**
1. Sign in to Google as **leapmovementforall@gmail.com** and open **script.google.com** → **New project**. Click "Untitled project" at the top and name it "LEAP invite emails".
2. Delete everything in the editor. Open `tools/invite-email.gs` on GitHub, copy all of it, paste it into the editor, and press **Save** (the disk icon).
3. In the function menu next to **Run**, choose **sendTest**, then press **Run**. Google asks for permission: **Review permissions** → choose the LEAP account → **Advanced** → **Go to LEAP invite emails (unsafe)** → **Allow**. ("Unsafe" only means Google hasn't reviewed your own script.) A "New invitation: TEST - please ignore" email should arrive in the LEAP inbox; check Spam too.
4. **Deploy → New deployment** → click the gear → **Web app**. Execute as: **Me**. Who has access: **Anyone**. Press **Deploy** and copy the **Web app URL** (it ends in `/exec`).
5. On the website's admin page → **Site details** → **Invitation email link**, paste the link and press **Save**. Emails start straight away; nothing to publish.
6. Send one test invitation from the website's Invite page and check the email arrives. Then delete the test invitation on the admin page.

To stop the emails, empty the **Invitation email link** box and press Save. If you change the script later, use **Deploy → Manage deployments → Edit → New version** so the link stays the same.

---

## 4. Changing text and contact details

**The easy way (no code):** admin page → **Site details**. Change the vision, mission, footer line, phone numbers, WhatsApp, email, address or social media links and press **Save**. Every page shows the change straight away. Nothing to deploy.

**In the code** (for anything else, such as other page text):

- **Starting values for phone numbers, email, address, WhatsApp, social media links, vision and mission:** `public/assets/js/site-info.js` (what's saved under Site details takes priority)
- **Colours:** the top of `public/assets/css/site.css`
- **Page text:** the `.html` files in `public/`

**Publishing is automatic.** Any change saved to the `main` branch on GitHub publishes the website by itself within about two minutes. That includes edits made on github.com in the browser: open the file, click the pencil, make the change, and press **Commit changes**. You can watch it under the repository's **Actions** tab ("Publish website"); a green tick means it's live. Each publish also gives the site a new version, so there's no need to change `VERSION` in `public/sw.js` by hand.

How it works: `.github/workflows/publish.yml` uses the repository secret `FIREBASE_SERVICE_ACCOUNT`, a key for the service account `github-deploy@leapmovementforall-20994.iam.gserviceaccount.com`, which can only publish the website (Firebase Hosting). To stop automatic publishing, delete that secret or disable the workflow under Actions. Changes to `firestore.rules` still need `firebase deploy --only firestore:rules` from a computer.

---

## 5. Costs and limits

The Firebase free ("Spark") plan includes, per day: 50,000 database reads, 20,000 writes, and 10 GB a month of hosting transfer. That is far more than this site needs. Videos are on YouTube, so they cost nothing.

If you ever need file uploads stored in Firebase itself, you'd have to switch to the "Blaze" plan, which requires a card. If you do, set a **budget alert** (Google Cloud console → Billing → Budgets) at e.g. US$5.

---

## 6. Not built yet (later phases)

- **Paid lectures:** Stripe doesn't operate in Sierra Leone. Use Orange Money / Africell Money through a local payment provider, to be chosen.
- **Automatic SMS/WhatsApp follow-up** to people trained at events. For now, use the CSV download and send from your phones or a bulk-SMS service.
- **App Store / Play Store versions:** the site already installs on phones from the browser.

---

## 7. Files

```
firebase.json          hosting settings
firestore.rules        who may read/write what (public can only SEND forms, never read them)
public/                the website itself
  *.html               pages
  assets/css/site.css  styles
  assets/js/           page code; firebase-config.js and site-info.js are the ones you edit
  sw.js                offline support
  manifest.webmanifest phone "app" settings
```

## Videos and training modules

- **Videos:** upload them to LEAP's YouTube channel as **Public** or **Unlisted** (both can be shown on the website; Unlisted ones don't appear in YouTube search). Keep **Allow embedding** switched on (YouTube Studio → the video → Details → Show more → License). Then on the admin page: **Photos & videos → + Add new → Type: YouTube video**, paste the video's link, add a title, choose the arm, and Save. It appears on the Media page, and on the Home and Arms pages.
- **Training modules:** the website shows only a description of each module, never its slides. Admin page → **Modules → + Add new**: title, level, length, who it's for, a short description and the topics it covers (one per line). Tick **Show on the website** when it's ready. Each module has an "Invite us to teach this" button that opens the Invite form with the module's name filled in.

**Membership:** the site has no public Join form (LEAP decided on 26 Dec 2026 that membership is not open to anyone who signs up). Old links to /join go to the Invite page.

## Domain: leapmovementforall.org

Registered at Hostinger (LEAP's account). Added to Firebase Hosting on 26 Dec 2026, and to Authentication → Authorized domains. DNS records needed at Hostinger (Domains → leapmovementforall.org → DNS / Nameservers):

| Action | Type | Name | Value |
|---|---|---|---|
| Delete | A | @ | 2.57.91.91 |
| Add | A | @ | 199.36.158.100 |
| Add | TXT | @ | hosting-site=leapmovementforall |
| Change | CNAME | www | leapmovementforall.web.app (was leapmovementforall.org) |

Keep the existing SPF TXT record (`v=spf1 include:_spf.mail.hostinger.com ~all`) so Hostinger email keeps working. After the records are in, Firebase verifies the domain and sets up HTTPS, usually within a few hours. www redirects to leapmovementforall.org.
