<div align="center">
  <img src="./public/logo.svg" alt="receipt-ocr-ng demo logo" width="240" />
</div>

<p align="center">
  <strong>The demo app for <a href="https://github.com/codepraycode/receipt-ocr-ng/tree/main/packages/receipt-ocr-ng">receipt-ocr-ng</a>: drop in a Nigerian bank or fintech receipt, get structured JSON back.</strong>
</p>

<p align="center">
  <a href="https://dispacc-ocr.vercel.app">Live demo</a> ·
  <a href="https://www.npmjs.com/package/receipt-ocr-ng">npm package</a>
</p>

## Overview

This is a [Next.js](https://nextjs.org) app that shows what the `receipt-ocr-ng` package does. You upload a screenshot or photo of a transfer receipt, and the app returns the amount, date, sender, recipient, banks, reference and status as normalised data.

It also works as a small reference implementation: the whole integration is one API route, [`app/api/extract/route.ts`](app/api/extract/route.ts), which takes an image and returns the package's result.

> This is a demo, not a production service. It has no authentication or rate limiting, and every upload is sent to Groq for processing. Don't upload receipts you don't have the right to share.

## Features

- Drag-and-drop or file-picker upload (images up to 4 MB).
- A receipt view and a raw **JSON** view of exactly what the package returned.
- Loading states, and clear errors when the model's answer can't be parsed or the request fails.
- Built with Next.js 16, React 19 and Tailwind CSS 4.

## Run it locally

You need [Node.js](https://nodejs.org) 22 or newer, [pnpm](https://pnpm.io) 10, and a [Groq API key](https://console.groq.com/keys).

```bash
git clone https://github.com/codepraycode/receipt-ocr-ng.git
cd receipt-ocr-ng
pnpm install

cp apps/demo/.env.example apps/demo/.env.local
```

Open `apps/demo/.env.local` and set your key:

```env
GROQ_API_KEY=your_key_here
```

Then, from the repository root:

```bash
pnpm dev:demo
```

and open [http://localhost:3000](http://localhost:3000).

`pnpm dev:demo` builds the package in this repository first, so the demo always runs against your local copy of it, not the version on npm.

## Deployment

The live demo runs on Vercel. For a deployment, set the project's **Root Directory** to `apps/demo` and add `GROQ_API_KEY` as an environment variable.

## Contributing

Bug reports and pull requests are welcome. Please open an issue first for anything large. Before sending a pull request, run `pnpm lint` and `pnpm test` from the repository root.

## License

MIT. See the [LICENSE](../../LICENSE) file at the repository root.
