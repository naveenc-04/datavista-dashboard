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
