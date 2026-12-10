# Revscam

Revscam checks whether a **link, message, email, phone number or screenshot** is likely a scam. It gives a verdict (Looks safe / Suspicious / Likely scam), a 0–100 risk score, the reasons, the evidence, and what to do next in English and Bangla.

Built for **Byte City AI Hackathon, RUET CSE Fest 2K27** (Mission 01).

- Live app: `https://<your-project>.vercel.app`
- Health check: `GET /health` → `200 {"status":"ok"}`

## How it works

```
input ─▶ 1. Evidence (code, not AI)        ─▶ 2. Analyst (Gemini call 1)   ─▶ 3. Reviewer (Gemini call 2)    ─▶ final verdict
         • URL parsing, look-alike brands       • reads text / screenshot       • audits call 1 against the
         • domain age via RDAP                  • few-shot scam examples          evidence, can overrule it
         • phone numbering plan (BD operators)  • JSON schema output            • writes Bangla explanation,
         • email sender / reply-to checks                                         next steps, report draft
```

- **Facts are never invented.** Domain age, registrar, number validity and look-alike detection are computed by code from public data. If a fact can't be verified, the UI says "Couldn't verify".
- **Two AI passes.** The reviewer can overrule the analyst. The UI shows when it did and why. The review and the guidance share one call to stay within the Gemini free-tier rate limits.
- **Real progress.** `/api/check` streams each pipeline step (NDJSON) as it finishes.
- **Accounts.** Sign up or sign in (email + password, scrypt hashing, httpOnly JWT cookie). Signed-in users get a dashboard of their saved checks, with search and filters.

## API

| Method | Path | Body / notes | Response |
|---|---|---|---|
| GET | `/health` | | `200 {"status":"ok"}` |
| POST | `/api/check` | `{"type":"link"\|"message"\|"email"\|"phone"\|"screenshot","content":"…","image":{"mimeType":"image/jpeg","data":"<base64>"}}` | NDJSON stream of `{"type":"step",…}` then `{"type":"result","data":CheckResult}`. Add `?stream=0` for a single JSON `CheckResult`. |
| GET | `/api/checks/:id` | | `{"result":CheckResult,"feedback":…}` |
| POST | `/api/checks/:id` | `{"feedback":"right"\|"wrong"}` | `{"ok":true}` |
| DELETE | `/api/checks/:id` | signed in | `{"ok":true}` |
| POST | `/api/auth/signup` | `{"name","email","password"}` | `201 {"user":…}` + session cookie |
| POST | `/api/auth/login` | `{"email","password"}` | `{"user":…}` + session cookie |
| POST | `/api/auth/logout` | | `{"ok":true}` |
| GET / PATCH / DELETE | `/api/me` | PATCH `{"name"}`; DELETE `?what=history\|account` | user + saved checks |

Errors are always `{"error":{"code","message"}}` with status 400 (invalid input), 401, 403, 404, 413 (image too large), 429 (AI busy), 502/503/504.

Example:

```bash
curl -s -X POST "https://<your-project>.vercel.app/api/check?stream=0" \
  -H "content-type: application/json" \
  -d '{"type":"link","content":"http://paypa1-secure-login.xyz/account/verify"}'
```

## Run locally

See **[DEPLOY.md](DEPLOY.md)** for the full step-by-step guide. Short version:

```bash
npm install
cp .env.example .env.local   # then fill in GEMINI_API_KEY, DATABASE_URL, AUTH_SECRET
npm run dev                  # http://localhost:3000
```

> If your folder path contains `#` (for example `F:\#ruethackathon\…`), Turbopack can't build it. Clone the repo into a folder without `#`.

## Tech stack

- **Next.js 16** (App Router, TypeScript, route handlers) on **Vercel**
- **Tailwind CSS v4** with a custom token-based design system (light and dark themes, CSS variables)
- **Google Gemini** (`gemini-3.8-flash`, fallback `gemini-3.6-flash`) through the `@google/genai` SDK, with structured JSON output
- **Neon Postgres** through `@neondatabase/serverless`
- Auth: Node `crypto.scrypt` for password hashing, `jose` for signed session cookies

## Libraries and credits

| Library | Use |
|---|---|
| [next](https://nextjs.org), [react](https://react.dev) | framework |
| [tailwindcss](https://tailwindcss.com) | styling |
| [@google/genai](https://www.npmjs.com/package/@google/genai) | Gemini API client |
| [@neondatabase/serverless](https://github.com/neondatabase/serverless) | Postgres over HTTP |
| [jose](https://github.com/panva/jose) | JWT session cookies |
| [zod](https://zod.dev) | input and AI-output validation, JSON schemas |
| [tldts](https://github.com/remusao/tldts) | registrable-domain parsing (Public Suffix List) |
| [libphonenumber-js](https://gitlab.com/catamphetamine/libphonenumber-js) | phone number validation |
| [lucide-react](https://lucide.dev) | icons |
| [next-themes](https://github.com/pacocoursey/next-themes) | light/dark theme |
| [sonner](https://sonner.emilkowal.ski) | toasts |
| clsx, tailwind-merge | class name helpers |
| [rdap.org](https://rdap.org) | public domain registration lookups |
| Fonts: Geist, Geist Mono, Instrument Serif, Noto Sans Bengali (Google Fonts) | typography |

## AI models and tools used

- **In the product:** Google Gemini (`gemini-3.8-flash`) for the analyst call and the reviewer call (audit + guidance), with low thinking level for speed.
- **AI coding assistant:** Claude Code (Anthropic, Claude Opus 5.5) helped write this code. Every team member has reviewed it and can explain it.
