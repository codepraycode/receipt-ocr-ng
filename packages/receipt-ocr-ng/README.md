# receipt-ocr-ng

**AI‑powered receipt OCR for Nigerian fintech transactions** (Opay, PalmPay, Kuda, Moniepoint, GTBank, etc.). Extracts structured transaction data directly from receipt images.

[![npm version](https://badge.fury.io/js/receipt-ocr-ng.svg)](https://www.npmjs.com/package/receipt-ocr-ng)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## 🚀 Features

- 📸 **Vision‑based extraction** – sends the image to a vision model hosted on Groq (Qwen by default) and reads the text from it.
- 🇳🇬 **Nigerian fintech focus** – works with OPay, PalmPay, Kuda, Moniepoint, GTB, Access, Zenith, UBA, etc.
- 🧾 **Structured output** – returns a clean JSON object (amount, sender, recipient, reference, date, status, etc.).
- ⚡ **Fast & low‑cost** – runs on Groq. Limits and pricing depend on the model and your Groq plan: see Groq's documentation.
- 🔌 **Simple API** – `extractFromBase64` and `extractFromUrl` methods.

## 📦 Installation

```bash
npm install receipt-ocr-ng groq-sdk
# or
pnpm add receipt-ocr-ng groq-sdk
```

## 🔑 Setup

1. Get a **Groq API key** from [console.groq.com](https://console.groq.com/keys).
2. Set the key in your environment (e.g., `.env`):

```bash
GROQ_API_KEY=gsk_your_key_here
```

## 🧪 Usage

### TypeScript / JavaScript

```typescript
import { createExtractor } from 'receipt-ocr-ng';

const extractor = createExtractor({
    groqApiKey: process.env.GROQ_API_KEY!,
});

// From base64 image string
const base64Image = 'iVBORw0KGgoAAAANS...'; // your image base64
const result = await extractor.extractFromBase64(base64Image, 'image/jpeg');

console.log(result.transaction);
// {
//   amount_raw: "₦2,000.00",
//   amount: 2000,
//   fee: null,
//   currency: "NGN",
//   direction: "debit",
//   sender_name: "JANE DOE",
//   sender_account: null,
//   sender_bank: "OPay",
//   recipient_name: "JOHN SMITH",
//   recipient_account: "0123******",
//   recipient_bank: "Guaranty Trust Bank",
//   reference: "EXAMPLE-REF-0001",
//   transaction_date: "2026-01-15 10:01",
//   transaction_type: "transfer",
//   status: "successful",
//   platform: "opay",
//   platform_raw: "OPay",
//   narration: "Example narration"
// }
```

### From a public image URL

```typescript
const result = await extractor.extractFromUrl('https://example.com/receipt.jpg');
```

## ⚙️ Options

```typescript
const extractor = createExtractor({
    groqApiKey: process.env.GROQ_API_KEY!,
    model: 'your/groq-model-id', // optional, defaults to DEFAULT_MODEL
});
```

- **`model`**: the Groq model id to use. Leave it out for the default (`DEFAULT_MODEL`, exported from the package). The reasoning options the package sends (`reasoning_format`, `reasoning_effort`) are only set for `qwen/` models. If you switch to another model, check it with a few of your own receipts first: output quality differs between models, and the output is not validated against the schema below.

## 💰 Model and token usage

Every result reports which model produced it and how many tokens the call used, so you can compare models and estimate cost:

```typescript
const { transaction, model, usage } = await extractor.extractFromBase64(base64Image);
console.log(model); // e.g. "qwen/qwen3.6-27b"
console.log(usage); // { promptTokens, completionTokens, totalTokens }, or undefined if Groq did not report it
```

`usage` is also returned when the model's answer could not be parsed (`transaction` is `null` and `error` is set), because those calls are still billed.

## 🧠 Output Schema

```typescript
interface TransactionRecord {
    amount_raw: string | null; // exactly as written on the receipt
    amount: number | null; // in Naira, including kobo
    fee: number | null;
    currency: string; // "NGN"
    direction: 'debit' | 'credit' | 'unknown';
    sender_name: string | null;
    sender_account: string | null;
    sender_bank: string | null;
    recipient_name: string | null;
    recipient_account: string | null;
    recipient_bank: string | null;
    reference: string | null;
    transaction_date: string | null; // as it appears on the receipt, not normalised
    transaction_type: string | null;
    status: 'successful' | 'failed' | 'pending' | 'reversed' | null;
    platform: string | null;
    platform_raw: string | null; // the name exactly as printed
    narration: string | null;
}
```

Any field can be `null` when the receipt is partial, cropped or unreadable.

> **Note:** `transaction_type` and `platform` are free strings in the type. The prompt asks the model for one of a fixed list (for example `transfer`, `payment`, `airtime`, `data`, `bill`, `cashout`, `withdrawal`, `deposit`, `other`), but the output is **not validated** against it, so treat unexpected values as possible.

## ⚠️ Limits

Rate limits, image size limits and pricing come from Groq and depend on the model and your plan. Check [Groq's documentation](https://console.groq.com/docs) for current values, and add a queue or rate limiter for higher volumes.

## 🛠️ Development

```bash
git clone https://github.com/codepraycode/receipt-ocr-ng.git
cd receipt-ocr-ng
pnpm install
pnpm --filter receipt-ocr-ng build
```

## 📝 Changelog

### 1.5.0

- New `model` option, and `DEFAULT_MODEL` is exported.
- Results now include `model` and `usage` (token counts), including when the answer could not be parsed.
- The reasoning options are sent only to `qwen/` models.
- The README now has the correct default model and output schema, and made-up example data.

## 📄 License

MIT © [codepraycode](https://github.com/codepraycode)

## 🤝 Contributing

Issues and pull requests are welcome! Please open an issue first to discuss changes.

## 🙏 Acknowledgements

- [Groq](https://groq.com) for the fast, free vision inference.
