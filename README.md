# DataVista

Upload a CSV or Excel file (or a batch of PDF resumes), explore it, and ask questions about it in plain English.

**Live demo:** https://datavistan.netlify.app/ · No file handy? Click **Explore with sample data**.

<!-- Add after recording (see docs/screenshots/):
![DataVista dashboard](docs/screenshots/dashboard.png)
![Ask your data](docs/screenshots/ask-your-data.gif)
-->

## Features

| Feature | What it does |
|---|---|
| **Ask your data** | Type "average revenue by region" or "top 5 orders by revenue" and get a short answer, a table and a chart. |
| **Auto summary** | A few plain-English insights appear as soon as a dataset loads. |
| **Column profile** | Type, missing values, distinct values, min, max and average for every column. |
| **Upload** | CSV and Excel (up to 10 MB) with clear errors. Several datasets can be open at once. |
| **Resume scanner** | Reads PDF resumes and extracts 12th %, skills, projects and experience, with a score out of 100. |
| **Filters and search** | Combine filters, save them by name, search across all columns, and star favourite rows. |
| **Table and charts** | Paged table, duplicate finder, bar, line and pie charts, and CSV or Excel export. |
| **Sample data** | One click loads a small sales dataset that includes blanks and repeated rows. |

## How "Ask your data" works

The language model never does the maths. It only turns the question into a plan, and ordinary code calculates the numbers.

```mermaid
flowchart LR
  A[Question] --> B[Netlify function]
  B -->|column names and a few example values| C[Gemini writes a query plan]
  C --> D[Plan is checked against the real columns]
  D --> E[Code calculates the result from your rows]
  E -->|calculated result only| F[Gemini words the answer]
  F --> G[Answer, table and chart]
```

- A plan that names a column that does not exist is rejected, not guessed at.
- Blank cells are left out of averages, not counted as zero, and the answer says so.
- If the wording step fails, the calculated table and chart are still shown.
- The **Auto summary** works the same way: facts are calculated in the browser, and an insight is dropped if it contains a number that is not in those facts. If Gemini is unavailable, the calculated insights are shown instead.
- The LLM sits behind a small interface (`netlify/lib/llm/`), so another provider is one new file.

## Tech stack

React 19 · TypeScript · Create React App · Tailwind CSS · Recharts · PapaParse · SheetJS (`xlsx`) · `react-pdftotext` · Netlify Functions · Google Gemini API

## Run it locally

Built and tested with Node 22.

```bash
git clone https://github.com/naveenc-04/datavista-dashboard.git
cd datavista-dashboard
npm install
npm start
```

The app opens at `http://localhost:3000`. Everything works this way except **Ask your data** and the AI wording of the **Auto summary**, which need the Netlify function.

To run those too:

```bash
echo "GEMINI_API_KEY=your-key-here" > .env     # already in .gitignore
npx netlify-cli dev                            # app and functions at http://localhost:8888
```

## Deploy on Netlify

1. Connect the repository. The build command (`npm run build`) and publish directory (`build`) come from `netlify.toml`.
2. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/), in a project **with billing disabled** so it stays on the free tier. Check the current free limits and which models are included.
3. In Netlify, add the environment variable `GEMINI_API_KEY`. Never give it a `REACT_APP_` prefix, because those values are visible in the browser.
4. Redeploy.

| Variable | Default | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | none | Required for the AI features. Stays on the server. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Which Gemini model to use. |
| `LLM_PROVIDER` | `gemini` | Which provider to use. |
| `ASK_DAILY_LIMIT` | `200` | Daily cap on AI requests (resets if the function restarts). |

## Limits and quota

Everything runs on Gemini's free tier, so there are limits, and the app says so when one is reached.

- 5 questions a minute per visitor, and 3 summaries a minute (enforced by Netlify).
- 30 questions a day per browser (a courtesy limit in the app).
- Up to 5,000 rows and 4 MB per question. Filter large datasets first.
- When Gemini's free quota is used up, you get a clear message, and the calculated summary still works.

## Privacy

- Your files are read in the browser. They are not uploaded or stored.
- For a question, the server receives your rows to do the calculation, but they are not stored. Gemini receives the question, column names, some example category values and the calculated result.
- For the summary, only calculated facts are sent.
- Columns that look private (email, phone, address, password, resume text) are removed in the browser and never sent.
- Names and other category values **can** be sent, and Google's free tier may use data to improve its products. **Do not use confidential data.**

## Tests

```bash
npm test -- --watchAll=false   # React: upload handling, sample data, column profile
npm run test:server            # calculations, plan checks, Gemini errors, privacy
npm run typecheck:server
```

## Project structure

```
src/
  components/    AskData, AutoSummary, ColumnProfile, DataTable, FilterPanel, ...
  shared/        code used by both the browser and the server (column types, facts)
  utils/         file reading and resume parsing
netlify/
  functions/     /api/ask and /api/summary
  lib/           query-plan checks, calculations, request handling, llm/ providers
```

## Known limitations

- Excel date cells can appear as plain numbers, which affects trend questions.
- The resume parser is a set of heuristics, so scores are a guide and not a verdict.
- Follow-up questions are not supported. Each question stands alone.
