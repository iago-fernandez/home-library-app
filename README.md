# Home Library App

Static Single Page Application (SPA) frontend for the Home Library platform, built with SvelteKit, TypeScript, and Vite, and served via Nginx in Docker.

[![Status](https://img.shields.io/badge/status-stable-green?style=flat-square)](https://github.com/iago-fernandez/home-library-app/releases)
[![Framework](https://img.shields.io/badge/framework-SvelteKit-ff3e00?style=flat-square)](https://kit.svelte.dev/)
[![Language](https://img.shields.io/badge/language-TypeScript-3178c6?style=flat-square)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/license-MIT-orange?style=flat-square)](LICENSE)

## Architecture

* **Static SPA Build:** Compiled ahead of time with `@sveltejs/adapter-static` into static HTML, CSS, and JavaScript, requiring no Node.js runtime in production.
* **Progressive Web App (PWA):** Configured with `@vite-pwa/sveltekit` for installability and static asset caching.
* **State and Preference Sync:** Uses Svelte stores for JWT session state, active library selection, and server-synced user preferences (`theme`, `locale`, shortcuts, autofill groups, and column layout) backed by local cache.
* **Internationalization (i18n):** Typed English (`en`) and Spanish (`es`) dictionaries covering all views, dialogs, user guide entries, and localized export filenames.
* **Metadata Lookup and Scanning:** Integrates camera barcode scanning (`html5-qrcode`), multi-provider lookup controls (Google Books, BNE, Open Library, OpenBD, Crossref), canonical normalization, per-item multi-value selection with add or replace modes, and a cover gallery lightbox.
* **Library Management:** Supports isolated libraries, member roles (`owner`, `editor`, `viewer`), password-confirmed ownership transfer and deletion, last-library protection, and duplicate detection.

## Deployment Topology

The application is built and served via a multi-stage Docker pipeline:

1. **Build Stage (`node:22-alpine`):** Installs locked dependencies with `npm ci` and runs `npm run build` via `@sveltejs/adapter-static`.
2. **Runtime Stage (`nginx:alpine`):** Copies only the compiled static assets and serves them through `nginx.conf` with `client_max_body_size 6M`, gzip compression, reverse proxying for `/api/`, `/auth/`, and `/static/`, and SPA fallback routing to `index.html`.

## Local Development

### Prerequisites
* Node.js 22 LTS
* npm

### Setup

```bash
git clone https://github.com/iago-fernandez/home-library-app.git
cd home-library-app
cp .env.example .env
npm ci
npm run dev
```

Adjust `VITE_API_URL` and `VITE_AUTH_URL` in `.env` (see `.env.example`) to point to your local or remote backend instance.

| Command | Action |
| :--- | :--- |
| `npm run dev` | Start the local Vite development server. |
| `npm test` | Run Node unit tests for date formatting, sanitizer, subject taxonomy, and metadata normalization. |
| `npm run check` | Run `svelte-kit sync` and TypeScript/Svelte typechecking (`svelte-check`). |
| `npm run build` | Compile the production static SPA into `./build/`. |
| `npm run preview` | Preview the compiled production build locally. |

## Key Modules

* **API Client (`src/lib/api/client.ts`):** Typed `fetch` wrapper handling JWT headers, password-confirmed destructive requests, relative `/api/*` routing, and structured `ApiError` responses.
* **Views and Forms:** Virtualized Table (`DataGrid`) and Mosaic (`MosaicGrid`) views, `BookForm` with unsaved-changes guard, `ChipInput` with bulk clear, `AutofillCollisionModal`, `LibraryManagerModal`, `TransferLibraryModal`, and `SettingsModal`.
* **Normalization (`src/lib/utils/`):** Bilingual subject taxonomy, metadata normalization, multi-value merge/replace helpers, and timezone-safe date formatting.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for branching conventions, validation commands, and Conventional Commits guidelines.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
