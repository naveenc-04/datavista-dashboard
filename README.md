# Datavista

Datavista is a resume insights tool that parses raw resume text to extract skills, projects, education, and experience.

🔗 **Live demo:** https://datavistan.netlify.app/

---

## Tech Stack

- React + TypeScript
- React Scripts (`create-react-app`)
- Hosted on Netlify

---

## Getting Started

```bash
git clone <your-repo-url>
cd datavista
npm install
npm start
```

App runs at `http://localhost:3000`.

---

## Build & Deploy

```bash
npm run build
```

On Netlify:

- Build command: `npm run build`
- Publish directory: `build`

---

## Key Files

- `src/utils/parseResumeText.ts` – resume parsing logic
- `src/components/ExportPanel/ExportPanel.tsx` – export UI

---

## Ask your data

Ask a question about the selected dataset. Gemini turns it into a query plan, the Netlify function calculates the numbers, and Gemini words the answer.

**Setup**

1. Create an API key in Google AI Studio, in a project **without billing enabled** so it stays on the free tier.
2. In Netlify, add the environment variable `GEMINI_API_KEY` (never prefix it with `REACT_APP_`), then redeploy.
3. Optional: `GEMINI_MODEL` (default `gemini-3.5-flash-lite`), `ASK_DAILY_LIMIT` (default 200).

For local development use `npx netlify-cli dev`; `npm start` alone does not run the function.

**Limits:** 5 questions a minute per visitor, 30 a day per browser, up to 5000 rows and 4 MB per question.

**Privacy:** questions, column names, some category values and results are sent to Google. Do not use confidential data.

**Tests:** `npm run test:server`

## Auto summary

After a dataset loads, DataVista shows a few plain-English insights. The facts (row counts, blanks, ranges, common values, strong relationships) are calculated in your browser, and only those facts are sent to `/api/summary` for Gemini to word. Any insight containing a number that is not in the facts is dropped. If Gemini is unavailable or out of quota, the calculated insights are shown instead. Results are cached per dataset for the browser session.
