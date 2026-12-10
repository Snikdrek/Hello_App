# Setting up and deploying Revscam: step by step

Allow about 15 minutes. You need a GitHub account, a Google account and Node.js 20 or newer (`node -v`).

---

## Step 1: Get a Gemini API key (2 min)

1. Open https://aistudio.google.com/apikey and sign in with Google.
2. Click **Create API key** and copy it. Keep it private; never paste it into code or a commit.
3. Check the model name: in AI Studio, open the model picker and confirm that **gemini-3.8-flash** is listed. If it isn't, note the newest "Flash" model ID and use it as `GEMINI_MODEL` below.

> Free-tier note: Google may use content sent on the free tier to improve its products. The app's privacy section says this.

## Step 2: Push the code to GitHub (1 min)

From the project folder:

```powershell
git add -A
git commit -m "Revscam"
git push origin main
```

## Step 3: Create the Vercel project (3 min)

1. Go to https://vercel.com and choose **Continue with GitHub**.
2. Click **Add New… → Project**, find **Hello_App** and click **Import**. If it's not listed, click **Adjust GitHub App Permissions** and allow the repo.
3. Framework preset: **Next.js** (detected automatically). Leave the build settings as they are.
4. Open **Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `GEMINI_API_KEY` | the key from Step 1 |
   | `GEMINI_MODEL` | `gemini-3.8-flash` (or the ID you found) |
   | `GEMINI_FALLBACK_MODEL` | `gemini-3.6-flash` |
   | `AUTH_SECRET` | a long random string (see below) |

   To generate `AUTH_SECRET`:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

5. Click **Deploy**. The first build takes 1–2 minutes.

## Step 4: Add the database (2 min)

Accounts and the dashboard need Postgres. Vercel's filesystem is temporary, so the data has to live in a database.

1. In your Vercel project, open the **Storage** tab, click **Create Database**, choose **Neon** (Serverless Postgres), then **Continue**.
2. Accept the free plan, pick the region closest to your Vercel region (e.g. Singapore), and **Create**.
3. When asked, **Connect** it to the project for all environments. This adds `DATABASE_URL` automatically.
4. Go to **Deployments**, open the menu (⋯) on the latest deployment, and choose **Redeploy**. Environment variables only apply to new deployments.

The tables (`users`, `checks`) are created automatically on the first request. There's no migration step.

## Step 5: Check that it works (2 min)

Replace `<app>` with your Vercel URL (Project → Domains).

1. `https://<app>.vercel.app/health` should show `{"status":"ok"}`.
2. Open the site, choose a sample under **Common scams right now**, and run it. You should see four progress steps, then a result.
3. Click **Sign in → Create an account**, run a check, then open **Dashboard**. The check should be listed.
4. Optional API test:

   ```powershell
   curl.exe -s -X POST "https://<app>.vercel.app/api/check?stream=0" -H "content-type: application/json" -d "{\"type\":\"link\",\"content\":\"http://paypa1-secure-login.xyz/account/verify\"}"
   ```

## Step 6: Submit, then freeze

1. Get the commit hash of the deployed version:

   ```powershell
   git rev-parse HEAD
   ```

   It should match the commit shown on the Vercel deployment.
2. Submit the **live URL**, the **GitHub repo URL** and the **commit hash** before 10:00 PM.
3. **Don't change the deployment until results are announced (14 Dec, 10:00 PM).** Every push to `main` redeploys automatically. Either don't push, or turn it off in Vercel → Settings → Git → **Ignored Build Step** → set the behaviour to "Don't build anything". If the repo is private, make it public after the deadline (GitHub → Settings → Danger Zone → Change visibility).

---

## Run it on your own computer (optional)

1. Clone into a folder **without `#` in its path** (Turbopack fails on paths like `F:\#ruethackathon\…`):

   ```powershell
   git clone https://github.com/Snikdrek/Hello_App.git C:\dev\revscam
   cd C:\dev\revscam
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill it in. Copy `DATABASE_URL` from Vercel → Storage → your Neon database → **.env.local** tab.

   ```powershell
   Copy-Item .env.example .env.local
   ```

3. Start it:

   ```powershell
   npm run dev
   ```

   Open http://localhost:3000. Without `DATABASE_URL`, checks still work but sign-in and the dashboard are disabled.

---

## Troubleshooting

| What you see | Cause | Fix |
|---|---|---|
| "The analysis service isn't configured yet" (503) | `GEMINI_API_KEY` missing | Add it in Vercel → Settings → Environment Variables, then **Redeploy** |
| "The AI service rejected the request (400/403)" | wrong key, or the model isn't available to you | Re-copy the key; set `GEMINI_MODEL` to a model listed in AI Studio |
| "The analysis service is busy" (429) | free-tier rate limit | wait a minute; the app already falls back to `GEMINI_FALLBACK_MODEL` |
| "Accounts are not available" (503) | `DATABASE_URL` missing | do Step 4, then Redeploy |
| Build fails: `AUTH_SECRET is not set` at sign-in | missing secret | add `AUTH_SECRET` and Redeploy |
| "That file is too large" (413) | screenshot over 4 MB after compression | crop the screenshot |
| "The analysis took too long" (504) | slow model response | try again; the function limit is 60 s |
| Local build error "loader path F:\\ is outside configured roots" | `#` in the folder path | clone into a path without `#` |
