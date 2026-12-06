# Home Library App

Static Single Page Application (SPA) frontend for the Home Library platform, built with SvelteKit, TypeScript, and Vite, and served via Nginx in Docker.

[![Status](https://img.shields.io/badge/status-stable-green?style=flat-square)](https://github.com/iago-fernandez/home-library-app/releases)
[![Framework](https://img.shields.io/badge/framework-SvelteKit-ff3e00?style=flat-square)](https://kit.svelte.dev/)
[![Language](https://img.shields.io/badge/language-TypeScript-3178c6?style=flat-square)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/license-MIT-orange?style=flat-square)](LICENSE)

## Architecture

* **Static SPA Build:** Compiled ahead of time with `@sveltejs/adapter-static` into static HTML, CSS, and JavaScript, requiring no Node.js runtime in production.
* **Progressive Web App (PWA):** Configured with `@vite-pwa/sveltekit` for installability and offline static asset caching.
* **State Management:** Uses Svelte stores for JWT session state, active library selection, and synchronized UI updates.
* **Internationalization (i18n):** Typed English (`en`) and Spanish (`es`) dictionaries covering all views, forms, and localized export filenames.
* **Metadata Lookup and Scanning:** Integrates camera barcode scanning (`html5-qrcode`) and backend metadata proxy calls to pre-fill book entries from ISBN or OCLC identifiers.

## Deployment Topology

The application is built and served via a multi-stage Docker pipeline:

1. **Build Stage (`node:20-alpine`):** Installs locked dependencies with `npm ci` and runs `npm run build` via `@sveltejs/adapter-static`.
2. **Runtime Stage (`nginx:alpine`):** Copies only the compiled static assets and serves them through `nginx.conf` with SPA fallback routing to `index.html`.

## Local Development

### Prerequisites
* Node.js 20+ (22 LTS recommended)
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
| `npm run check` | Run `svelte-kit sync` and TypeScript/Svelte typechecking (`svelte-check`). |
| `npm run build` | Compile the production static SPA into `./build/`. |
| `npm run preview` | Preview the compiled production build locally. |

## Key Components

* **API Client (`src/lib/api/client.ts`):** Typed `fetch` wrapper handling JWT headers, relative `/api/*` routing, and structured error handling.
* **DataGrid and Forms:** Dual-container scrollable DataGrid with inline editing, bulk selection, and unified form sections (`CollapsibleFieldset`, `ChipInput`, `BarcodeScannerModal`).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for branching conventions, semantic versioning, and Conventional Commits guidelines.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
