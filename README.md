# AutoDamage AI Estimator

AI-assisted vehicle damage inspection and repair-cost estimation for the Georgian market. The app accepts multiple vehicle photos, sends them to Gemini Vision on the server, and returns a structured damage report with parts, labor, safety notes, and an editable appraisal draft.

## Architecture

- React 19 + Vite + Tailwind CSS frontend
- Express API server
- Google Gemini API (`gemini-3.8-flash`) for multimodal analysis
- Browser localStorage for client-side report history
- Node.js deployment via usectl automatic stack detection

## Local development

Requirements: Node.js 20+

```bash
npm install
cp .env.example .env
# set GEMINI_API_KEY in .env
npm run dev
```

Open `http://localhost:3000`.

## Production build

```bash
npm ci
npm run build
NODE_ENV=production GEMINI_API_KEY=... npm start
```

The production server listens on `PORT` (default `3000`).

## usectl deployment without a Dockerfile

Use the `feature/dockerless-deploy` branch, set the web app port to `3000`, and inject `GEMINI_API_KEY` at runtime only. The root `app.vite.config.ts` is intentionally named differently to prevent static-only Vite detection. Node starts the Express API and serves the built React app. If `dist/` is absent, `npm start` builds it first. Verify `GET /api/health` and the UI before promoting this experimental branch.

## Important product notes

- AI damage detection and prices are estimates, not a substitute for an in-person inspection. Hidden damage may only become visible after disassembly.
- The generated appraisal document is explicitly a **draft** and is not a government or certified expert document.
- Marketplace data in this version is demonstrational; it must not be presented as live partner inventory, ratings, discounts, or confirmed prices until backed by real integrations/agreements.
- Currency switching uses the app's configured display rates. For production financial accuracy, replace these static rates with a live FX source.

## Environment

See `.env.example`. Never commit `.env` or a real Gemini API key.
