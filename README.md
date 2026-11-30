# Allot

Allot is a commercial freight brokerage and live fleet-tracking frontend.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Getting started

```sh
npm ci
npm run dev
```

Vite serves the app at `http://localhost:5173`.

## Checks

```sh
npm test
npm run build
```

## Deployment

The project is configured for Vercel with `vercel.json`. Build with `npm run build`; the production output is in `dist/`.

Keep local environment files and credentials out of Git. Configure any required environment variables in the deployment platform instead.
