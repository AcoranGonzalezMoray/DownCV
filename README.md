<p align="center">
  <img src="./public/icon.jpg" width="128" height="128" alt="DownCV Logo" />
</p>

<h1 align="center">DownCV</h1>

<p align="center">
  <strong>The Local-First, Privacy-Focused Markdown CV Builder & ATS Optimizer</strong>
</p>

<p align="center">
  <a href="#license"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License MIT"></a>
  <a href="https://reactjs.org/"><img src="https://img.shields.io/badge/React-18.3-61dafb.svg?logo=react" alt="React 18"></a>
  <a href="https://vitejs.dev/"><img src="https://img.shields.io/badge/Vite-6.0-646cff.svg?logo=vite" alt="Vite 6"></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-4.0-38bdf8.svg?logo=tailwindcss" alt="Tailwind CSS"></a>
  <a href="https://eslint.org/"><img src="https://img.shields.io/badge/ESLint-10.0-4b32c3.svg?logo=eslint" alt="ESLint"></a>
  <a href="https://vitest.dev/"><img src="https://img.shields.io/badge/Tested_with-Vitest-729b1b.svg?logo=vitest" alt="Vitest"></a>
  <a href="https://playwright.dev/"><img src="https://img.shields.io/badge/E2E-Playwright-2ead33.svg?logo=playwright" alt="Playwright"></a>
  <a href="#privacy"><img src="https://img.shields.io/badge/Privacy-100%25_Local_--_No_Server-emerald.svg" alt="100% Local"></a>
</p>

<p align="center">
  <a href="https://acorangonzalezmoray.github.io/DownCV/"><img src="https://img.shields.io/badge/🚀_Live_Demo-Try_it_now-6366f1?style=for-the-badge" alt="Live Demo"></a>
</p>

<img src="./public/captures/DownCV.png" alt="DownCV application screenshot" style="border-radius: 12px">

## 📌 Overview

**DownCV** is an open-source, local-first web application for creating, formatting, and optimizing professional resumes in **Markdown**.

Unlike web resume builders that process sensitive personal data on third-party servers, **DownCV runs 100% client-side in your browser**. It includes an isolated **Applicant Tracking System (ATS) evaluation engine** that generates real vector PDFs, reads back the text layer using `pdf.js` (exactly as real ATS parsers do), scores the resume across 19 ATS checks grouped into 5 dimensions, lets you extend it with your own custom rule groups, and provides **one-click automatic Markdown fixes**.

## ✨ Key Features

### ⚡ Bi-directional Markdown Editor & Live Preview

Edit raw Markdown or select text on the A4 page preview to format elements directly without breaking document syntax.

<p align="center">
  <img src="https://github.com/user-attachments/assets/0b66cdbf-fbd1-4343-92c0-12ca76c21f9e" alt="Bi-directional Markdown Editor Demo" width="800" style="border-radius: 12px" />
</p>

### 🛡️ Integrated ATS Simulator & Scorer

Scores your generated PDF against realistic ATS rules (text layer integrity, keyword density, action verbs, contact information, bullet quality, etc.). Also analyses a PDF you already have, and exports the report. The score is the sum of the rules that pass, out of 100. Both lexicons are measured together, so a bilingual CV is not punished just for the language of its headings or interface; the `language` rule only fails when headings and bullets use different languages.

| Rule         | Points | What it fails on                                                                                                                                                              |
| ------------ | -----: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `text`       |     10 | The PDF has almost no selectable text (a scan or an image)                                                                                                                    |
| `pages`      |      8 | More than two pages                                                                                                                                                           |
| `length`     |      3 | Fewer than 200 or more than 900 words                                                                                                                                         |
| `contact`    |      9 | Fewer than two of email, phone and profile link                                                                                                                               |
| `sections`   |      9 | Fewer than three standard sections found **as headings**                                                                                                                      |
| `headings`   |      4 | A source heading that never reaches the sheet as a heading (a title too long, wrapped into loose lines)                                                                       |
| `residue`    |      6 | Markdown or HTML syntax visible in the text layer                                                                                                                             |
| `emoji`      |      3 | An emoji or an image/table placeholder a parser cannot read                                                                                                                   |
| `verbs`      |     10 | Fewer than four action verbs                                                                                                                                                  |
| `metrics`    |      8 | Fewer than two numbers behind the achievements                                                                                                                                |
| `phrasing`   |      5 | Fillers such as "responsible for" or "hard-working", with the verb that says it better                                                                                        |
| `duplicates` |      3 | The same bullet copied into two jobs                                                                                                                                          |
| `keywords`   |      5 | Fewer than four relevant terms (role-specific keywords are suggested as gaps, not required)                                                                                   |
| `bullets`    |      4 | More than 30% of the experience bullets with no verb and no number                                                                                                            |
| `language`   |      2 | Headings in one language and bullets in another                                                                                                                               |
| `dates`      |      4 | A date in the future, two date styles mixed, or two jobs claiming the same months                                                                                             |
| `filename`   |      2 | An imported PDF whose file name lacks your name, has spaces, or is marked "final" / "v2" (the auto-generated export name always includes your name, underscores and the date) |
| `density`    |      3 | A single page over 750 words (the densest page, not the average)                                                                                                              |
| `stuffing`   |      2 | A term repeated four times in one line, or appearing at least six times while eating 6% of the document                                                                       |

The panel also groups them into five dimensions (structure, contact, verbs, metrics, keywords), lists what is missing sorted by points lost, and can download the whole report as HTML.

<p align="center">
  <img src="https://github.com/user-attachments/assets/ba69470c-031a-46fe-8080-7322b9347b9f" alt="ATS Simulator & Scorer Demo" width="800" style="border-radius: 12px" />
</p>

### 🧩 Custom ATS Rule Groups

The gear button in the ATS sidebar opens the **rules manager**. The 19 base checks above are permanent, but you can add your own rule groups and rules, enable or disable each one, and edit them in place inside their own card. Custom rules support term matching, minimum/maximum counts, word-count ranges and regular expressions, and every group name, group description, title and message has to be written in both English and Spanish. Their points are added on top of the base 100 and the final score is normalized back to a percentage, so the panel keeps showing a 0–100 score. Export your groups as JSON to reuse them in another browser, or import a rule pack and choose whether to append it or replace the current groups.

<p align="center">
  <img src="https://github.com/user-attachments/assets/e87aea63-773a-4166-8b8c-a2b6a32c2363" alt="Custom ATS Rule Groups Demo" width="800" style="border-radius: 12px" />
</p>

### ✅ Contact Review & Verification

Scans your Markdown for every email, phone and link and makes you approve each one explicitly — flagging missing domain extensions, numbers without a country code, links written without `https://`, and URLs hidden behind link text that the ATS parser never reads. Export stays blocked until every item is verified or dismissed.

<p align="center">
  <img src="https://github.com/user-attachments/assets/d52c0967-7bf6-46ca-b83d-55009b0fb490" alt="Contact Review and Verify Demo" width="800" style="border-radius: 12px" />
</p>

### 🗂️ CV Versions per Job Offer

Keep one tailored CV per position instead of overwriting a single document. Name each version after the offer (`Acme · Frontend Engineer`), then open, rename, duplicate or delete them independently — each one shows the keywords it adds or removes versus the CV on screen, and can be linked to a real `.md` file on disk.

<p align="center">
  <img src="https://github.com/user-attachments/assets/cf3a709b-1571-4af7-aff8-a1da863f4229" alt="CV Versions per Job Offer Demo" width="800" style="border-radius: 12px" />
</p>

### 🤖 ATS Rewriting with Local Ollama

Select any paragraph or bullet in the preview and let your own `Ollama` model rewrite it for ATS parsing — same meaning, stronger action verbs, quantified impact. Point the endpoint to `http://localhost:11434/v1/chat/completions`, pick a model and test the connection: no data ever leaves your machine.

<p align="center">
  <img src="https://github.com/user-attachments/assets/4c2e1c39-3a41-489f-a403-704fbbe2d67a" alt="ATS Rewriting with Local Ollama Demo" width="800" style="border-radius: 12px" />
</p>

### 📄 Cover Letter Generator

Automatically drafts a tailored, professional cover letter derived from your resume's key achievements and contact information.

<p align="center">
  <img src="https://github.com/user-attachments/assets/db4a8a82-caa3-4df6-a632-6176c1751804" alt="Cover Letter Generator Demo" width="800" style="border-radius: 12px" />
</p>

### 📤 Multi-Format Export

Export to vector PDF through your browser's native print dialog (the same A4 file an ATS receives), Microsoft Word (`.docx` via OOXML), or Rich Text Format (`.rtf`). The ATS engine builds the exact PDF it evaluates with `jsPDF` under the hood.

<p align="center">
  <img src="https://github.com/user-attachments/assets/dd5c4ff6-d0ae-4b23-bd5c-67880cf6db82" alt="Multi-Format Export Demo" width="800" style="border-radius: 12px" />
</p>

### 📥 Universal Resume Importer

Import existing resumes from `.pdf`, `.docx`, `.txt`, `.md`, `.json` (JSON Resume), or raw text into clean, structured Markdown.

<p align="center">
  <img src="https://github.com/user-attachments/assets/2c1ec74a-4fdb-490e-90b5-0cbd59144a4b" alt="Universal Resume Importer Demo" width="800" style="border-radius: 12px" />
</p>

---

## 🛠️ Tech Stack

| Layer                      | Technology                                    | Purpose                                                                                                            |
| -------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Frontend Framework**     | React 18 & Vite 6                             | Fast SPA rendering & modern build pipeline                                                                         |
| **Styling & UI**           | Tailwind CSS 4 + Lucide Icons                 | Responsive layout, dark mode, CSS custom properties                                                                |
| **Markdown Processing**    | Marked.js (Custom Renderer)                   | AST block tagging & bi-directional source mapping                                                                  |
| **PDF Generation**         | jsPDF                                         | Native vector text streams (WinAnsi fallback, standard A4 layout)                                                  |
| **ATS Text Extraction**    | PDF.js (`pdfjs-dist`)                         | Worker-based text layer parsing mimicking Workday/Taleo                                                            |
| **Word / RTF Export**      | `docx` (OOXML)                                | Native `.docx` block generation and `.rtf` document creation                                                       |
| **Testing**                | Vitest 5 + React Testing Library + Playwright | Unit & integration tests for the parser, builders and UI, plus real-browser E2E checks (desktop & mobile Chromium) |
| **Deployment / Container** | Docker + Nginx Alpine                         | Lightweight containerized production distribution                                                                  |

---

## 📐 Architecture & ATS Pipeline

```mermaid
flowchart TD
    subgraph Editor ["Markdown Workspace"]
        MD[Markdown Source] --> MP[marked Parser + Offset Mapping]
        MP --> PREVIEW[A4 Interactive Preview]
        PREVIEW -. Selection Sync .-> MD
    end

    subgraph PDFEngine ["PDF & Export Layer"]
        MD --> PM[pdfModel.js - Styled Blocks]
        PM --> PB[pdfBuilder.js - jsPDF Vector Stream]
        PB --> PA[pdfArtifact.js - Content-Keyed Cache]
        PA --> EXPORT[Export: PDF / DOCX / RTF]
    end

    subgraph ATSPipeline ["ATS Analyzer Engine (Local)"]
        PA --> PT[pdfText.js - pdf.js Text Layer Extractor]
        PT -->         EVAL[atsPdfEvaluation.js - 19 Base Scoring Rules]
        EVAL --> SCORE[ATS Score % + Gaps + Report]
        SCORE --> FIXES[markdownFixes.js - 1-Click Fixes]
        FIXES -. Apply Fix .-> MD
    end
```

### How the ATS Evaluation Works

1. **Vector Document Build**: `pdfModel.js` converts Markdown into structured style blocks. `pdfBuilder.js` renders real vector text via `jsPDF`.
2. **Content-Keyed Caching**: `pdfArtifact.js` caches generated binary blobs based on a hash of the Markdown text and layout settings, ensuring scores and downloads never drift.
3. **Text Layer Extraction**: `pdfText.js` invokes `pdf.js` to extract plain text per page, replicating how Enterprise ATS software (Workday, Taleo, Greenhouse) ingests resumes.
4. **Scoring & Diagnostics**: `atsPdfEvaluation.js` checks 19 base rules worth 100 points (see the table above): text layer existence, page count, length, contact info, section structure, headings the parser cannot read, Markdown residue, exotic characters, action verbs, numbers, weak phrasing, duplicated bullets, keywords, bullet formatting, document language, dates and chronology, file name, page density and keyword stuffing. It can also score any PDF you already have (`evaluatePdfFile`). User-defined groups from `atsCustomRules.js` are evaluated after the base rules; their points extend the total and the result is normalized to a percentage.
5. **Undoable Pure Fixes**: Detected issues trigger single-click fixes applied via pure Markdown string transformations: `insertContact` adds a contact line and `insertSummary` adds a summary section. The page-count rule instead offers a layout `fit` that scales typography and margins until the CV fits, without rewriting the Markdown.

### How the Local AI Rewriter Works

The AI assistant is **entirely optional and entirely local**. DownCV never proxies your CV to anyone: it only issues one `POST` request to the endpoint _you_ configure, and it talks to Ollama's OpenAI-compatible API, so any local runtime exposing `/v1/chat/completions` works.

1. **Enable it**: open the **AI Assistant** dialog (sparkles icon or `Ctrl+K` → _Open AI assistant_) and turn on _Enable AI in the preview_.
2. **Configure it**: set the endpoint (default `http://localhost:11434/v1/chat/completions`), the model name and, if your runtime requires it, an API key. Press **Test connection** to confirm the model answers.
3. **Select and rewrite**: highlight any paragraph, bullet or heading in the A4 preview and press **Improve with AI**. DownCV first offers instant offline suggestions from `enhanceBulletPoint()` (weak-verb replacement, metric detection), then **Generate with Ollama** asks your model to rewrite the fragment keeping the exact same meaning but with stronger action verbs and quantified impact.
4. **Apply it**: the answer arrives as one more suggestion; clicking it replaces only the selected range in the Markdown, so it stays undoable with `Ctrl+Z`.

The system prompt (`aiEnhancer.js`) is set to _"You are an expert ATS resume writer and career coach"_, and the AI response is stripped of quotes so the result can be pasted straight back into the document.

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** >= 22.0.0
- **npm** >= 9.0.0

### Local Development

1. **Clone the repository**:

   ```bash
   git clone https://github.com/AcoranGonzalezMoray/DownCV.git
   cd DownCV
   ```

2. **Install dependencies**:

   ```bash
   npm install
   ```

3. **Start the development server**:

   ```bash
   npm run dev
   ```

   Open your browser at `http://localhost:3000`.

4. **Run the tests**:

   ```bash
   npm run test:run       # Vitest, single run
   npm run test:e2e       # Playwright E2E (builds and previews the app)
   npm run test:all       # Vitest + Playwright
   ```

   See [🧪 Testing](#-testing) below for the watch mode, Playwright browser install and the difference between each command.

5. **Lint and format code**:
   ```bash
   npm run lint
   npm run format
   ```

### Optional: Enable the Local AI Rewriter

The ATS rewriter needs a local model runtime. With [Ollama](https://ollama.com):

```bash
ollama serve            # start the server (default port 11434)
ollama pull llama3      # or any other chat model you prefer
```

Then in DownCV open the **AI Assistant** dialog, enable it, and press **Test connection**. Any runtime that speaks the OpenAI `/v1/chat/completions` schema (Ollama, LM Studio, llama.cpp server, vLLM…) works by changing the endpoint.

---

## 🧪 Testing

DownCV keeps unit/integration tests and browser E2E tests in separate suites, so each one runs in the right environment:

| Command                    | What it runs                                          | When to use it                                  |
| -------------------------- | ----------------------------------------------------- | ----------------------------------------------- |
| `npm test`                 | Vitest in **watch mode** (`tests/**/*.test.{js,jsx}`) | Local TDD: re-runs affected tests as you edit   |
| `npm run test:run`         | Vitest once                                           | CI / pre-commit / full unit & integration check |
| `npm run test:e2e`         | Playwright once (`e2e/**/*.spec.js`)                  | End-to-end checks in a real browser             |
| `npm run test:e2e:ui`      | Playwright UI mode                                    | Debug or watch E2E specs interactively          |
| `npm run test:all`         | `test:run` then `test:e2e`                            | Validate everything before pushing              |
| `npm run test:e2e:install` | Downloads Playwright's Chromium                       | One-time setup (or after upgrading Playwright)  |

- **`npm test` stays in watch mode** and does **not** run Playwright. Use `npm run test:run` for a one-shot Vitest run. E2E specs live in `e2e/` with a separate `playwright.config.js`, and `vitest.config.mjs` only includes `tests/**/*.test.{js,jsx}`.
- **First E2E run**: install the browser once with `npm run test:e2e:install` (on Linux CI use `npx playwright install --with-deps chromium`). `npm run test:e2e` builds the production bundle and serves it with `vite preview` on `http://127.0.0.1:4173`; locally an already running server on that port is reused.
- **What E2E covers**: desktop and mobile Chromium projects; boot/views, language and theme persistence, editor undo/redo/search, draft persistence, XSS sanitization, section reordering, import (file, pasted text, unsupported file), real downloads (DOCX, RTF, JSON Resume, web portfolio HTML, PNG, Markdown), contact verification blocking/unlocking exports, print layout (with `window.print` stubbed and print media emulated), ATS evaluation/report/job matcher, ATS rules persistence, cover letter PDF, command palette, modals/focus/Escape, guided tour, and compact mobile menu/sheets without horizontal overflow.
- **Hermetic runs**: each test starts with a clean, isolated `localStorage` and blocks external network/API requests, so results are deterministic and never send your data anywhere. Failure traces, screenshots and the HTML report are written to `test-results/` and `playwright-report/` (both git-ignored).
- **CI**: the GitHub Actions workflow runs ESLint, Prettier check, Vitest, the production build, and a separate Playwright Chromium E2E job.

---

## 🐳 Docker Setup

DownCV can be easily containerized and served using Nginx.

### Using Docker Compose

```bash
npm run docker:up
```

Access DownCV in your browser at `http://localhost:8080`.

### Manual Docker Build

```bash
docker build -t down-cv --build-arg VITE_APP_COMMIT=$(git rev-parse HEAD) .
docker run -d --name DownCV -p 8080:80 down-cv
```

---

## 📂 Project Structure

```
DownCV/
├── public/                 # Static assets, app icons & PWA manifest
├── src/
│   ├── components/         # React components
│   │   ├── ATSAnalyzer.jsx       # ATS score display, recommendations, 1-click fixes
│   │   ├── AtsRulesModal.jsx     # Base/custom ATS rule groups, EN/ES editor & import/export
│   │   ├── AIAssistantModal.jsx  # Ollama endpoint / model settings & connection test
│   │   ├── AiRewritePopover.jsx  # AI rewrite suggestions popover
│   │   ├── ContactWarnings.jsx   # Unverified email/phone/link banner & validator
│   │   ├── CoverLetterModal.jsx  # Cover letter generator & PDF exporter
│   │   ├── CVPreview.jsx         # A4 paper preview with direct formatting tools
│   │   ├── ExportMenu.jsx        # Dropdown menu for PDF, DOCX, RTF, PNG, JSON, HTML
│   │   ├── ImportModal.jsx       # Import PDF, DOCX, TXT, MD, or JSON into Markdown
│   │   ├── MarkdownEditor.jsx    # Caret shortcuts, sample CVs, search, draft history
│   │   ├── StyleControls.jsx     # Font, color palette, margin, line height & layout presets
│   │   ├── ThemeToggle.jsx       # Dark / light mode toggle
│   │   └── VariantsPanel.jsx     # Named CV versions per job offer & local .md file
│   ├── data/               # Static seed data & i18n strings
│   │   ├── sampleCVs.js         # Ready-to-edit sample CVs per language
│   │   ├── snippets.js          # Reusable section snippets
│   │   ├── templates.js         # Layout template presets
│   │   └── translations.js      # English & Spanish UI strings
│   ├── hooks/              # Custom React hooks
│   │   ├── useContactVerification.js # Verification logic for email/phone/URLs
│   │   ├── useKeyboardShortcuts.js   # Global hotkeys (Ctrl+S, Ctrl+Z, etc.)
│   │   ├── useLocalFile.js           # File System Access API .md linking
│   │   ├── useLocalStorage.js        # Synced localStorage state
│   │   └── useMarkdownHistory.js     # Pure undo/redo state stack
│   ├── utils/              # Pure business logic & formatting modules
│   │   ├── aiEnhancer.js        # Local bullet enhancer + Ollama OpenAI-compatible client
│   │   ├── atsBaseRules.js       # Permanent ATS check weights & label keys
│   │   ├── atsCustomRules.js     # User rule groups: schema, validation, evaluation, import/export
│   │   ├── atsDimensions.js     # Rule groups behind the radar chart
│   │   ├── atsPdfEvaluation.js   # Main ATS evaluation orchestration (19 rules / 100 pts)
│   │   ├── atsReport.js          # Standalone HTML score report
│   │   ├── atsScorer.js          # Action verbs, keywords & weak phrase lexicons
│   │   ├── contactScan.js        # Contact parser & regex scanner
│   │   ├── coverLetter.js        # Template logic for cover letter creation
│   │   ├── cvImport.js           # Converter from arbitrary text to clean MD
│   │   ├── cvVariants.js         # CV version creation & keyword diffing
│   │   ├── docxGenerator.js      # OOXML (.docx) and RTF document exporter
│   │   ├── jobMatcher.js         # Job description keyword match score
│   │   ├── jsonResume.js         # JSON Resume (jsonresume.org) import/export
│   │   ├── markdownFixes.js      # Pure 1-click Markdown issue resolution
│   │   ├── markdownParser.js     # marked AST parser with source line offsets
│   │   ├── pdfArtifact.js        # Content-keyed cache of generated PDF blobs
│   │   ├── pdfBuilder.js         # Vector PDF rendering engine using jsPDF
│   │   ├── pdfModel.js           # Markdown → styled PDF block model
│   │   └── pdfText.js            # pdf.js text layer reader worker
│   ├── App.jsx             # Main application layout & state coordinator
│   └── main.jsx            # Application entry point
├── e2e/                    # Playwright E2E specs, helpers and fixtures
│   ├── helpers/app.js      # Isolated storage, blocked external network, shared actions
│   ├── fixtures/           # Import fixtures
│   └── *.spec.js           # Desktop specs + mobile.spec.js for the Pixel 7 project
├── tests/                  # Vitest unit & integration tests (jsdom)
├── playwright.config.js    # Desktop/mobile Chromium projects + build & preview webServer
├── vitest.config.mjs       # Vitest config (only tests/**/*.test.{js,jsx})
├── Dockerfile              # Multi-stage production build
├── docker-compose.yml      # Local Docker configuration
└── vite.config.js          # Vite build configuration
```

---

## 🗺️ Roadmap & Improvement Plan

We have an active product roadmap! Check out our planned features and technical improvements:

- 🎨 **Multi-column & Visual Template System** (Sidebar skills/contacts vs main timeline).
- 🌍 **More languages**: the interface ships in English and Spanish today (a handful of style-preset labels are still English-only); French, German and Portuguese are next.
- 🧪 **Snapshot tests for the generated PDF text layer**, to lock the ATS score against regressions.
- ⌨️ **Richer keyboard navigation** across the preview, the variants panel and the command palette.

---

## 🤝 Contributing

Contributions are warmly welcomed! See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for the workflow, the pull request checklist and where to put your change.

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](./LICENSE) for more information.

<p align="center">
  Crafted with ❤️ for privacy and career success.
</p>
