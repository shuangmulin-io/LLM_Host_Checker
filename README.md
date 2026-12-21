# LLM Host Checker

Check whether your PC, laptop, or Mac can run local open-source AI models (such as Gemma, Llama, DeepSeek-R1, Qwen, Mistral, and Phi via **Ollama**, **LM Studio**, or **llama.cpp**) smoothly.

Built for both **non-technical beginners** and **local AI enthusiasts** — **100% free with zero AI API keys required**.

---

## Features

- **Manual Hardware Portal & Presets** — Because web browsers intentionally hide exact RAM, CPU models, and GPU VRAM, the app starts on a clean manual hardware form with instant preset profiles for Windows, macOS (Apple Silicon unified memory), and Linux (including dual-GPU setups).
- **Live Hugging Face Top 50 + Curated Catalog** — Dynamically pulls the top 50 trending text and multimodal models from the public Hugging Face Model Hub (cached weekly) with a one-click toggle to the curated offline catalog.
- **Plain-English Compatibility Analysis** — Scores every model across `Q4_K_M`, `Q8_0`, and `FP16` quantizations with:
  - Hosting Pool Tier (`Full GPU` / `Unified Memory`, `Hybrid`, `CPU Fallback`, or `Out of Memory`)
  - Everyday Generation Speed analogies (`~tok/s` and `~words/s`)
  - Recommended Inference Engine (`Ollama CUDA`, `Metal`, `ROCm`, or `llama.cpp`)
  - One-click copyable `ollama run` commands
- **Free AI Model Checker** — Look up any unlisted model via the free public Hugging Face search API with instant offline heuristic fallback, then pin it straight into the compatibility matrix.
- **Zero-Cost Local AI Quick Guide** — Built-in expandable beginner FAQ covering VRAM vs. System RAM, quantization formats, 3-step local setup, and a dynamic upgrade recommendation tailored to your entered specs.
- **Polished UX & Accessibility** — Full Light & Dark Mode (with OS `color-scheme` sync and FOUC prevention), smooth CSS-contained scrolling in the matrix, WAI-ARIA roving tabindex keyboard navigation (`Tab` in → `↑` / `↓` / `Home` / `End` to browse & preview → `Tab` out), and a native `<dialog>` Analytics modal with `Escape` and backdrop light-dismiss.
- **Server-Side Rate Limiting & Request Analytics** — Tracks API request volume and active endpoints with IP masking, CSV formula-injection protection, and rate-limit preservation across resets.

---

## Tech Stack

- **Frontend:** React 19, TypeScript (`strict: true`), Vite 6, Tailwind CSS v4, Lucide Icons
- **Backend:** Express 4, Node.js (TSX for dev, esbuild CJS bundle for prod)
- **Deployment:** Vercel Serverless ready ([vercel.json](vercel.json), [api/index.ts](api/index.ts))

---

## Quick Start (Local)

```bash
npm install
npm run dev
```

Open **http://localhost:3000** in your browser.

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the Express + Vite dev server on `http://localhost:3000` |
| `npm run lint` | Runs strict TypeScript type-checking (`tsc --noEmit`) |
| `npm run build` | Builds the frontend (`dist/`) and bundles `dist/server.cjs` |
| `npm start` | Runs the production Node server (`node dist/server.cjs`) |
| `npm run clean` | Cross-platform removal of the `dist/` build directory |

---

## Environment Variables (All Optional)

No AI API key is required! Copy [.env.example](.env.example) to `.env` only if you want to configure optional settings:

- `APP_URL` — Optional hosted application URL.
- `ANALYTICS_ADMIN_TOKEN` — Optional Bearer token protecting `POST /api/analytics/reset` and `GET /api/analytics/export`. When unset, admin analytics actions work locally in development and are disabled (read-only) in production/Vercel.

---

## Deploying to Vercel

This repo includes [vercel.json](vercel.json) and [api/index.ts](api/index.ts) so it deploys to Vercel out of the box with no extra configuration. On serverless runtimes, both the weekly Hugging Face cache and analytics store use ephemeral temp storage (`/tmp`).

---

## Project Structure

```text
├── api/index.ts                        # Vercel serverless entrypoint
├── server.ts                           # Express API (HF Top 50, search, rate limits, analytics)
├── index.html                          # Document shell & theme FOUC prevention
├── src/
│   ├── App.tsx                         # Main application state & layout orchestrator
│   ├── index.css                       # Tailwind v4 config, dark mode tokens & containment rules
│   ├── types.ts                        # Shared TypeScript interfaces
│   ├── components/
│   │   ├── Header.tsx                  # Branding, API Analytics trigger & theme toggle
│   │   ├── AnalyticsModal.tsx          # Native <dialog> rate-limit & request analytics modal
│   │   ├── HardwareSpecsPanel.tsx      # Manual specs form, presets, readout & system score
│   │   ├── CustomModelChecker.tsx      # Free HF search / heuristic custom model analyzer
│   │   ├── CompatibilityMatrix.tsx     # Filterable, sortable matrix with roving tabindex
│   │   ├── SelectedModelReport.tsx     # Hosting tier, speed, engine, command & resource bars
│   │   └── LocalAiQuickGuide.tsx       # Built-in spec-aware beginner FAQ
│   ├── data/
│   │   ├── models.ts                   # Curated offline fallback model catalog
│   │   └── presets.ts                  # Hardware preset profiles
│   └── utils/
│       ├── hardware_detector.ts        # Browser probe & compatibility scoring engine
│       └── fit_helpers.ts              # Pure scoring, GPU class, projection & backend helpers
```
