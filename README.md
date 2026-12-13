# Maheshkumar S — Portfolio

Personal software engineering portfolio for **Maheshkumar S** (3 years experience across Angular, React.js, Flutter, Python, Django REST Framework, PostgreSQL, and Electron.js), built with **Angular** (`@angular/core ^22.3.0`) and deployed to **Firebase Hosting**.

Live URL: https://maheshprofile-portfolio.web.app/

## Features

- **Scroll-Scrubbed Background Video**: In-memory Blob-preloaded MP4 video scrubbed smoothly on scroll (`seekAt += (seekTo - seekAt) * 0.115`) with loading meter and iOS playback unlock (`src/app/components/video-stage/video-stage.component.ts`).
- **Multi-Theme Editorial UI**: Instant switching between **Paper**, **Sage**, and **Charcoal** themes via CSS custom properties and Angular signals.
- **Structured Resume Sections**:
  - **Numerical Career Ledger**: `03+` Years Experience, `07` Shipped Projects, `04` Platforms, `25` Core Technologies.
  - **Experience Timeline**: Roles at *MyFluiditi Software Solutions* and *Yangoos Technologies*.
  - **Filterable Projects (`07`)**: Signal-driven filtering across *All*, *Enterprise Web*, *Flutter Mobile*, and *Desktop*.
  - **Stack & Academic Record**: Categorized 25-tool index, B.E-ECE / HSC / SSLC timeline, 1-click email copy, and direct PDF resume download (`public/Maheshkumar_Apple_Python_Full_Stack_Resume.pdf`).

## Local Development

```bash
npm install
npm start
```

Open `http://localhost:4200/` in your browser.

## Build & Test

```bash
npm run build
npm test -- --watch=false
```

Production build artifacts are generated in `dist/profile-website/browser`.

## Firebase Hosting Deployment

Configured for Firebase project `maheshprofile-portfolio` (`https://maheshprofile-portfolio.web.app/`):

```bash
npm run build
firebase deploy --only hosting
```
