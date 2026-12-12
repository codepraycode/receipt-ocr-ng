# receipt-ocr-ng

AI receipt reader for Nigerian fintech apps. Turns a photo of an OPay, PalmPay, Kuda, Moniepoint or bank receipt into structured JSON, using a vision model on Groq.

| Path | What it is |
|---|---|
| [`packages/receipt-ocr-ng`](packages/receipt-ocr-ng) | The npm package. Install it with `npm install receipt-ocr-ng groq-sdk` |
| [`apps/demo`](apps/demo) | Next.js demo app that uses the package. Live at [dispacc-ocr.vercel.app](https://dispacc-ocr.vercel.app) |
| [`evals`](evals) | Plan and tooling for measuring how accurately the package reads receipts |

## Working in this repo

Needs Node 22 and pnpm 10.

```bash
pnpm install
pnpm build            # build the package
cp apps/demo/.env.example apps/demo/.env.local   # then set GROQ_API_KEY
pnpm dev:demo         # builds the package, then runs the demo
```

The demo imports the package from this repo (not from npm), so changes to the package show up in the demo.

## License

MIT
