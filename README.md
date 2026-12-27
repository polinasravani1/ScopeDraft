# ScopeDraft

Turn rough call notes into a client proposal. For independent consultants. No login.

- Screen 1: fill in the details and call notes, then press "Draft my proposal".
- Screen 2: review the "Check before sending" list, edit any section, download an A4 PDF.
- The current draft is saved only in your own browser (localStorage). "Start new" clears it.
- Do not enter confidential client details. Notes are sent to the Google Gemini API.
  On the Gemini free tier, Google may use what you send to improve its products.

## Run locally

1. Get a free key at https://aistudio.google.com/apikey
2. Copy `.env.example` to `.env.local` and put your key after `GEMINI_API_KEY=`
3. `npm install`
4. `npm run dev` and open http://localhost:3000

## Deploy on Vercel

1. Push this repository to GitHub.
2. In Vercel, choose Add New > Project and import the repository. Vercel detects Next.js; keep the defaults.
3. Under Environment Variables add `GEMINI_API_KEY` with your key.
4. Press Deploy.

If a model is busy or slow, the app tries the next one: `gemini-3.8-flash`, then `gemini-3.6-flash`, then `gemini-3.5-flash-lite`, and always answers within 60 seconds. Optional: set `GEMINI_MODEL` to try a different model first.

## Where things are

- `app/page.js`: both screens, editing, saving to the browser
- `app/api/draft/route.js`: the server route that calls Gemini (the only place the key is read)
- `lib/pdf.js`: the PDF download
- `lib/sections.js`: section names and service types
- `lib/example.js`: the made-up example client
