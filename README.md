# ProposalZero

[![CI](https://github.com/yipyipperton/proposalzero/actions/workflows/ci.yml/badge.svg)](https://github.com/yipyipperton/proposalzero/actions/workflows/ci.yml)

Professional proposals. Zero friction.

ProposalZero is a free, privacy-first business proposal builder that runs entirely in the browser. Create proposals, customize templates, and export PDFs without an account, subscription, or server.

Repository: [https://github.com/yipyipperton/proposalzero](https://github.com/yipyipperton/proposalzero)

## Screenshots

![Desktop landing](docs/screenshots/desktop-landing.png)
![Editor](docs/screenshots/editor-light.png)
![Template gallery](docs/screenshots/template-gallery.png)
![Dashboard](docs/screenshots/dashboard.png)
![Mobile landing](docs/screenshots/mobile-landing.png)
![Mobile preview](docs/screenshots/mobile-preview.png)

## Features

- Eight original proposal templates
- Live paginated document preview
- Section editing, reordering, hide, duplicate, and custom sections
- Pricing tables, discounts, tax, recurring fees, and packages
- Timelines, deliverables, payment schedules, terms, and printable acceptance
- Local logo and image uploads
- PDF export and print
- Dashboard search, sort, status, JSON import/export, and backups
- Light, dark, and system appearance
- Installable PWA with offline support after the first visit

## Architecture

- React, TypeScript, and Vite
- Zustand for editor state
- IndexedDB for proposals, clients, and images
- localStorage for theme and defaults
- `@react-pdf/renderer` for client-side PDF generation
- Fonts bundled locally under `public/fonts`

There is no backend, database server, authentication, analytics, or external API.

## Install and develop

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — start the development server
- `npm run typecheck` — TypeScript checks
- `npm test` — unit tests
- `npm run build` — production build
- `npm run preview` — preview the production build

## Deploy

The production build is a static site in `dist/`.

- Vercel: import the repository. `vercel.json` rewrites routes to `index.html`.
- Netlify: `netlify.toml` publishes `dist` and redirects routes to `index.html`.
- GitHub Pages: build with `npm run build` and publish `dist`. `public/404.html` restores client-side routes.

No environment variables are required.

## Privacy

Proposals stay in the browser that created them. Clearing site data can delete them. Export a backup from the dashboard or settings if you need a copy. ProposalZero does not sync devices automatically.

## Limitations

- PDF export embeds PNG and JPEG images. SVG logos are sanitized for on-screen use, but they are omitted from PDF export.
- Very long unbroken sections can still be tight on a single preview page; the PDF renderer paginates independently.
- Libre Baskerville and Outfit do not include a rupee glyph. Pricing that uses INR is safest with Manrope, IBM Plex Sans, or Source Serif 4.
- The acceptance block is printable. It is not an electronic signature service.

## Contributing

Open an issue or pull request on the GitHub repository. Keep the app client-side, and do not add tracking or required network calls.

## License

Original project code is MIT licensed. See [LICENSE](LICENSE).

Bundled fonts are under the SIL Open Font License: Manrope, Source Serif 4, IBM Plex Sans, Libre Baskerville, Space Grotesk, DM Sans, Fraunces, and Outfit.
