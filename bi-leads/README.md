# BI Leads

A simple lead manager + email broadcast tool for Branding Innovations.
React (Vite) + Tailwind frontend · Netlify Functions backend · Supabase (Postgres) database · Gmail API for sending.

- The browser **never** talks to Supabase. Everything goes through Netlify Functions, which use the service role key.
- All tables have Row Level Security on with **no public policies**.
- No user accounts. One shared access code (easy to switch off).
- Secrets live only in Netlify environment variables. See `.env.example`.

```
bi-leads/
  src/                    the app (pages, components)
  netlify/functions/
    api.ts                all /api/* routes (leads, tags, broadcasts, capture, unsubscribe…)
    send-scheduled.ts     runs every 5 min to finish big sends
    _lib/                 database, Gmail, capture parsing, email building
  supabase/migrations/001_init.sql   database setup
  supabase/seed.sql                  example tags + clearly-marked TEST leads (optional)
  tests/                  quick checks for the tricky logic (npm test)
```

---

## Setup (about 30 minutes)

### 1. Supabase (database)

1. Go to <https://supabase.com> → **New project**. Pick a region near you (London / Frankfurt). Save the database password somewhere safe.
2. When it's ready open **SQL Editor** → **New query**.
3. Paste the whole of `supabase/migrations/001_init.sql` and press **Run**. (Safe to run again.)
4. *(Optional, recommended for a first look)* Paste and run `supabase/seed.sql` for example tags and 4 TEST leads. They use `example.com` emails, are tagged **Test data**, and have marketing consent off so they can never receive a broadcast. To remove them later run:
   `delete from leads where details->>'test_data' = 'true';`
5. Go to **Project settings → API** and copy:
   - **Project URL** → this is `SUPABASE_URL`
   - **service_role** key (under "Project API keys", click Reveal) → this is `SUPABASE_SERVICE_ROLE_KEY`.
   Treat the service_role key like a password. It only goes into Netlify, never into code.

### 2. Gmail sending (Google Cloud OAuth, send-only)

We use a "refresh token" so the app can send as **info@brandinginnovations.co.uk** without ever knowing the password. The permission requested is `gmail.send` only: it can send email, but can't read your inbox.

1. Go to <https://console.cloud.google.com> signed in as **info@brandinginnovations.co.uk**. Create a **New project** called "BI Leads".
2. **APIs & Services → Library** → search **Gmail API** → **Enable**.
3. **APIs & Services → OAuth consent screen**
   - If info@ is a **Google Workspace** account choose user type **Internal** (best: no review, tokens don't expire). Otherwise choose **External**.
   - App name "BI Leads", support email = info@…, developer contact = info@….
   - **Scopes**: add `https://www.googleapis.com/auth/gmail.send` and nothing else.
   - External only: add info@ under **Test users**, then click **Publish app** (set to "In production"). If you leave it in "Testing", Google expires the token after 7 days. Google will show an "unverified app" warning when you authorise — that's expected for your own internal tool; click *Advanced → Go to BI Leads*.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID**
   - Application type: **Web application**
   - **Authorised redirect URIs**: `https://developers.google.com/oauthplayground`
   - Create, then copy the **Client ID** and **Client secret** → `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.
5. Get the refresh token with the OAuth Playground: <https://developers.google.com/oauthplayground>
   1. Click the ⚙ gear (top right) → tick **Use your own OAuth credentials** → paste your Client ID and secret.
   2. In the left box type `https://www.googleapis.com/auth/gmail.send` and click **Authorize APIs**. Sign in as info@ and allow.
   3. Click **Exchange authorization code for tokens**. Copy the **Refresh token** → `GMAIL_REFRESH_TOKEN`.

> Gmail sending limits: about **500/day for a free Gmail**, about **2,000/day for Workspace**. Your own manual emails from the same inbox count too, so keep the daily cap in Settings comfortably below your limit (default 400).

### 3. Netlify (use the **projects** Netlify account)

1. Put this folder in a GitHub repo (it can live in a sub-folder, like it does now).
2. In Netlify (projects account): **Add new site → Import an existing project** → pick the repo.
   - If `bi-leads` is a sub-folder, set **Base directory** to `bi-leads`.
   - Build command `npm run build`, publish directory `dist` (already set in `netlify.toml`).
3. **Site configuration → Environment variables** → add every value from `.env.example`:

   | Variable | What to put |
   |---|---|
   | `SUPABASE_URL` | from step 1 |
   | `SUPABASE_SERVICE_ROLE_KEY` | from step 1 |
   | `APP_ACCESS_CODE` | any code you choose (leave empty to switch the code screen off) |
   | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GMAIL_REFRESH_TOKEN` | from step 2 |
   | `CAPTURE_SECRET` | optional, see "Point your forms" below |
   | `CAPTURE_EXTRA_ORIGINS` | optional extra website domains allowed to post |
   | `APP_URL` | only if you use a custom domain, e.g. `https://leads.brandinginnovations.co.uk` |

   Mark the Supabase and Google values as **secret** (tick "contains secret values") so they're hidden.
4. **Deploy site**. Open the site URL, enter the access code.
5. Go to **Settings** in the app: the Gmail box should say **● Connected**. Then make a tiny broadcast and use **Send test to me**.

The scheduled job that continues big sends (`send-scheduled`) only runs on the **published/production** deploy, not on deploy previews.

---

## Point your website forms at `/api/capture`

Endpoint: `POST https://YOUR-SITE.netlify.app/api/capture` (JSON or form-encoded). Works from brandinginnovations.co.uk and .ae (and subdomains) in the browser, and from server webhooks.

**Fields** (aliases like `phone`, `your-email`, `full_name`, `first_name` + `last_name` are understood):

| Field | Notes |
|---|---|
| `email` | required |
| `name`, `whatsapp` | optional |
| `source` | a source name, e.g. `UK website contact form` or `UAE website contact form`. Unknown names go to "Other" (and the original text is kept in the lead's details) |
| `tags` | comma-separated tag names. Existing tags are matched; new names are created (max 5) |
| `message` | saved as a dated note on the lead |
| `consent` | ticked checkbox = consent to marketing emails. **No consent = no broadcasts** |
| `bi_hp` | honeypot (see below). Leave blank |
| anything else | saved on the lead under "Extra details" |

If the email already exists the lead is **updated, not duplicated**: blanks are filled, tags and the message note are added. Someone who unsubscribed is never silently re-subscribed.

**Elementor form (UK/UAE sites):** Form → Actions After Submit → **Webhook** → URL `https://YOUR-SITE.netlify.app/api/capture`. Give your fields IDs `name`, `email`, `whatsapp`, `message`, and add hidden fields `source` (e.g. `UAE website contact form`) and `tags`. Add an **Acceptance** field with ID `consent` for the marketing-consent tickbox. Add a hidden field `bi_hp` left empty.

**GoHighLevel workflow:** Action **Webhook** → POST → the same URL. Add custom data keys `email`, `name`, `phone`, `source`, `tags`, `consent`. If you set `CAPTURE_SECRET`, add header `x-capture-secret` (or put `?secret=…` on the URL).

**Plain HTML / any site:**

```html
<form id="bi-form">
  <input name="name" placeholder="Name" required>
  <input name="email" type="email" placeholder="Email" required>
  <input name="whatsapp" placeholder="WhatsApp">
  <input type="hidden" name="source" value="UK website contact form">
  <label><input type="checkbox" name="consent" value="yes"> Yes, send me emails about drinks development</label>
  <!-- honeypot: hidden from people, bots fill it in -->
  <input name="bi_hp" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px">
  <button>Send</button>
</form>
<script>
  document.getElementById("bi-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const res = await fetch("https://YOUR-SITE.netlify.app/api/capture", { method: "POST", body: new FormData(e.target) });
    alert(res.ok ? "Thanks, we'll be in touch!" : "Sorry, something went wrong.");
  });
</script>
```

**Protection:** honeypot field (`bi_hp`), rate limit (20 submissions / 10 min per visitor; 300 if the secret is used), browser CORS limited to the two sites, and the optional secret. Don't use `CAPTURE_SECRET` for browser forms: anything in page code is visible to visitors. Use it for server-to-server webhooks only (and leave it empty if the same endpoint also serves your website forms).

---

## Using it

- **Leads**: search, filter by stage / source / tag, click a lead for the side panel (fields, tags, follow-up date, notes, subscribe toggle). **Export CSV** respects the current filters. Import CSV columns: `name, email, whatsapp, source, tags`.
- **Broadcasts**: write the email, pick the audience (tag / source / stage; the recipient count updates live), **Send test to me**, then **Send now**. Each person gets their own individual email (no CC/BCC). `{{first_name}}` is replaced (falls back to "there"). A footer with your footer text and an unsubscribe link is always added. Only leads who are **subscribed AND have marketing consent** are included.
- **Daily cap**: the number in Settings is the most emails sent in any rolling 24 hours. If the audience is bigger, the page shows "waiting" and the scheduled function sends the rest automatically as the limit frees up. You can close the page.
- **Unsubscribe**: `/unsubscribe?token=…` is a one-click confirm page. It logs a note on the lead. Mail apps' built-in "Unsubscribe" button also works.
- **Looker Studio**: click **Export CSV**, upload it to a Google Sheet, and connect Looker Studio to the sheet (or use Looker's file-upload connector). Re-export whenever you want fresh numbers.

## Switching the access code off

Either untick it in **Settings → Access code**, or delete the `APP_ACCESS_CODE` variable in Netlify and redeploy.
The site also sends `noindex` headers + meta and `robots.txt` disallows everything, but remember that **without the code, anyone with the link sees your leads**.

## Running locally (optional)

```bash
npm install
cp .env.example .env        # fill in the values
npx netlify dev             # app + functions on http://localhost:8888
npm test                    # quick checks of the parsing / email logic
```

## Not included (on purpose, for later)

Multi-user accounts, automated email sequences, reply tracking, payments, AI features.
