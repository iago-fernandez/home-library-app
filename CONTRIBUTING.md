# Contributing

Thank you for contributing to Home Library App. Changes should prioritize strict typing, clear component boundaries, and minimal complexity.

## Engineering Standards

* **TypeScript Strictness:** Type new variables, parameters, and component props explicitly. Keep shared interfaces under `src/lib/types`.
* **Component Modularity:** Keep Svelte components focused and scoped. Avoid global CSS outside shared tokens and layout utilities in `src/app.css`.
* **Minimal Comments:** Rely on clear naming and strict typing. Use comments only to explain non-obvious invariants or constraints, and keep single-line comments free of trailing periods or numbered prefixes.
* **State Management:** Manage shared application state (authentication, active library, preferences, dialogs) through Svelte stores in `src/lib/stores`.
* **Localization:** Place all user-facing strings in `src/lib/i18n/en.ts` and `src/lib/i18n/es.ts` and keep `src/lib/i18n/types.ts` synchronized.

## Development Workflow

1. **Fork and Clone** the repository.
2. **Branching Strategy:** Create a focused branch from an up-to-date `main` using a descriptive prefix:
   * `feat/`: New components, UI flows, or API integrations.
   * `fix/`: Bug fixes in reactivity, layout, routing, or state handling.
   * `refactor/`: Component cleanup, helper extraction, or styling simplification.
   * `chore/`: Dependency, build, formatting, or maintenance updates.
   * `docs/`: Documentation or user guide updates.
3. **Validation:** Run the same checks executed by CI before pushing:
   ```bash
   npm test
   npm run check
   npm run build
   ```

## Commit Guidelines

Use Conventional Commits in English without forced scopes:

* `feat: add transfer library confirmation modal`
* `fix: align mobile cover button layout`
* `refactor: extract shared book store update helpers`
* `chore: update nginx upload body size limit`

## Pull Request Process

* Use a Conventional Commit title in English.
* Write the description as a bulleted list using imperative verbs, ending each bullet with a period.
* Ensure tests, `svelte-check`, and the production build pass with zero errors or warnings.
* Keep commits atomic and branches focused on a single concern.
